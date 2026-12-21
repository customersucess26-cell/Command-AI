<?php
/* Funções do sistema de acesso do Modo Offline. Guarda só o necessário para liberar o app:
   e-mail do comprador, código da compra, situação da compra e os aparelhos liberados.
   Nenhum dado da família passa por aqui: esses dados ficam só no aparelho. */
declare(strict_types=1);

function cfg(): array {
  static $c = null;
  if ($c === null) {
    $f = __DIR__ . '/config.php';
    if (!is_file($f)) { http_response_code(503); exit('Sistema de acesso ainda não configurado: falta licenca/config.php.'); }
    $c = require $f;
    if (strlen((string)$c['segredo']) < 32 || str_starts_with((string)$c['segredo'], 'TROQUE')) { http_response_code(503); exit('Configure um "segredo" com mais de 32 caracteres em licenca/config.php.'); }
  }
  return $c;
}

function db(): PDO {
  static $p = null;
  if ($p) return $p;
  $c = cfg();
  if (str_starts_with($c['banco'], 'sqlite:')) { $dir = dirname(substr($c['banco'], 7)); if (!is_dir($dir)) mkdir($dir, 0700, true); }
  $p = new PDO($c['banco'], $c['banco_usuario'], $c['banco_senha'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $p->exec('CREATE TABLE IF NOT EXISTS compras (transacao VARCHAR(64) PRIMARY KEY, email VARCHAR(190) NOT NULL, status VARCHAR(32) NOT NULL, evento VARCHAR(64), produto VARCHAR(64), origem VARCHAR(16), atualizado INTEGER NOT NULL)');
  $p->exec('CREATE TABLE IF NOT EXISTS aparelhos (id VARCHAR(64) PRIMARY KEY, transacao VARCHAR(64) NOT NULL, criado INTEGER NOT NULL, visto INTEGER NOT NULL, ativo INTEGER NOT NULL)');
  $p->exec('CREATE TABLE IF NOT EXISTS tentativas (chave VARCHAR(64) NOT NULL, ts INTEGER NOT NULL)');
  return $p;
}

const LIBERA = ['ativo'];

/* Traduz o evento da Hotmart para a situação do acesso. Eventos não listados não mudam nada. */
function situacao_do_evento(string $ev, string $st): ?string {
  $ev = strtoupper($ev); $st = strtoupper($st);
  if (in_array($ev, ['PURCHASE_APPROVED', 'PURCHASE_COMPLETE'], true)) return 'ativo';
  if (in_array($ev, ['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_CANCELED', 'PURCHASE_PROTEST', 'PURCHASE_DELAYED', 'PURCHASE_EXPIRED'], true)) return 'bloqueado';
  if ($ev === '' ) { // formato antigo (1.0): só o status
    if (in_array($st, ['APPROVED', 'COMPLETE', 'COMPLETED'], true)) return 'ativo';
    if (in_array($st, ['REFUNDED', 'CHARGEBACK', 'CANCELED', 'CANCELLED', 'DISPUTE', 'BLOCKED', 'DELAYED', 'EXPIRED'], true)) return 'bloqueado';
  }
  return null;
}

function json_out(array $d, int $code = 200): never {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($d, JSON_UNESCAPED_UNICODE);
  exit;
}

function ip(): string { return (string)($_SERVER['REMOTE_ADDR'] ?? '0'); }

/* No máximo $max tentativas em $janela segundos por chave (o IP vira um resumo, não é guardado puro). */
function limite(string $tipo, int $max, int $janela): void {
  $k = $tipo . ':' . substr(hash_hmac('sha256', ip(), cfg()['segredo']), 0, 32);
  $p = db(); $agora = time();
  $p->prepare('DELETE FROM tentativas WHERE ts < ?')->execute([$agora - 86400]);
  $q = $p->prepare('SELECT COUNT(*) FROM tentativas WHERE chave = ? AND ts > ?'); $q->execute([$k, $agora - $janela]);
  if ((int)$q->fetchColumn() >= $max) json_out(['ok' => false, 'erro' => 'Muitas tentativas. Espere alguns minutos e tente de novo.'], 429);
  $p->prepare('INSERT INTO tentativas (chave, ts) VALUES (?, ?)')->execute([$k, $agora]);
}

const COOKIE = 'tb_acesso';

function assinar(string $id): string { return $id . '.' . hash_hmac('sha256', $id, cfg()['segredo']); }

function aparelho_do_cookie(): ?string {
  $v = (string)($_COOKIE[COOKIE] ?? '');
  if (!preg_match('/^([a-f0-9]{32})\.([a-f0-9]{64})$/', $v, $m)) return null;
  return hash_equals(hash_hmac('sha256', $m[1], cfg()['segredo']), $m[2]) ? $m[1] : null;
}

function por_cookie(string $caminho, string $valor, int $dias): void {
  setcookie(COOKIE, $valor, ['expires' => $valor === '' ? time() - 3600 : time() + $dias * 86400, 'path' => $caminho, 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'httponly' => true, 'samesite' => 'Lax']);
}

/* Caminho da pasta do app (onde está porteiro.php), para o cookie valer só ali. */
function caminho_app(): string {
  $s = dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/'));
  if (basename($s) === 'licenca') $s = dirname($s);
  return rtrim(str_replace('\\', '/', $s), '/') . '/';
}

/* Aparelho liberado e compra ativa? Devolve a linha da compra ou null. */
function acesso_valido(?string $id): ?array {
  if (!$id) return null;
  $q = db()->prepare('SELECT a.id, a.visto, c.transacao, c.email, c.status FROM aparelhos a JOIN compras c ON c.transacao = a.transacao WHERE a.id = ? AND a.ativo = 1');
  $q->execute([$id]); $r = $q->fetch();
  if (!$r || !in_array($r['status'], LIBERA, true)) return null;
  if (time() - (int)$r['visto'] > 86400) db()->prepare('UPDATE aparelhos SET visto = ? WHERE id = ?')->execute([time(), $id]);
  return $r;
}

function mascarar(string $email): string {
  [$u, $d] = array_pad(explode('@', $email, 2), 2, '');
  return mb_substr($u, 0, 2) . str_repeat('•', max(1, mb_strlen($u) - 2)) . '@' . $d;
}
