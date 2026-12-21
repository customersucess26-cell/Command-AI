<?php
/* Administração (só para você, vendedor): procurar comprador, liberar vagas de aparelho,
   bloquear ou reativar uma compra e dar acesso de cortesia. Protegida pela senha do config.php. */
declare(strict_types=1);
require __DIR__ . '/lib.php';
$c = cfg();
session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off']);
session_start();
header('Cache-Control: no-store'); header('X-Frame-Options: DENY');
$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$msg = '';
if (($_POST['acao'] ?? '') === 'entrar') {
  limite('admin', 8, 900);
  if (!str_starts_with((string)$c['admin_senha'], 'TROQUE') && hash_equals((string)$c['admin_senha'], (string)($_POST['senha'] ?? ''))) { session_regenerate_id(true); $_SESSION['adm'] = 1; $_SESSION['csrf'] = bin2hex(random_bytes(16)); }
  else $msg = 'Senha incorreta (ou ainda não trocada no config.php).';
}
if (($_GET['sair'] ?? '') === '1') { $_SESSION = []; session_destroy(); header('Location: admin.php'); exit; }
$ok = !empty($_SESSION['adm']);
if ($ok && $_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['acao'] ?? '') !== 'entrar') {
  if (!hash_equals($_SESSION['csrf'] ?? '', (string)($_POST['csrf'] ?? ''))) exit('Sessão expirada. Recarregue a página.');
  $p = db(); $a = $_POST['acao'] ?? '';
  if ($a === 'liberar') { $p->prepare('UPDATE aparelhos SET ativo = 0 WHERE id = ?')->execute([$_POST['id'] ?? '']); $msg = 'Vaga de aparelho liberada.'; }
  if ($a === 'situacao') { $s = ($_POST['s'] ?? '') === 'ativo' ? 'ativo' : 'bloqueado'; $p->prepare('UPDATE compras SET status = ?, evento = ?, atualizado = ? WHERE transacao = ?')->execute([$s, 'manual', time(), $_POST['t'] ?? '']); $msg = 'Compra ' . ($s === 'ativo' ? 'reativada' : 'bloqueada') . '.'; }
  if ($a === 'cortesia') {
    $e = strtolower(trim((string)($_POST['email'] ?? '')));
    if (filter_var($e, FILTER_VALIDATE_EMAIL)) { $t = 'CORTESIA-' . strtoupper(bin2hex(random_bytes(4))); $p->prepare('INSERT INTO compras (transacao, email, status, evento, produto, origem, atualizado) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$t, $e, 'ativo', 'cortesia', '', 'manual', time()]); $msg = "Acesso de cortesia criado. Envie para a pessoa: e-mail $e e código $t."; }
    else $msg = 'E-mail inválido.';
  }
}
?><!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Modo Offline · Administração</title>
<style>body{font:15px system-ui,sans-serif;max-width:860px;margin:0 auto;padding:20px;color:#1d2445;background:#f5f6fb}h1{font-size:22px}.c{background:#fff;border-radius:14px;padding:16px;margin:12px 0;box-shadow:0 2px 10px #0001}input,button{font:inherit;padding:9px 12px;border-radius:10px;border:1px solid #ccd}button{background:#5b5bf0;color:#fff;border:0;cursor:pointer}button.g{background:#eef;color:#33a}table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:6px;border-bottom:1px solid #eee;text-align:left}.m{background:#e7f8ef;padding:10px;border-radius:10px}.b{color:#b42}.ok{color:#178}</style></head><body>
<h1>Modo Offline · Administração</h1>
<?php if ($msg): ?><p class="m"><?= $h($msg) ?></p><?php endif; ?>
<?php if (!$ok): ?>
<form method="post" class="c"><input type="hidden" name="acao" value="entrar"><label>Senha <input type="password" name="senha" autocomplete="current-password"></label> <button>Entrar</button></form>
<?php else: $p = db(); $busca = strtolower(trim((string)($_GET['q'] ?? ''))); ?>
<p><a href="?sair=1">Sair</a></p>
<form class="c" method="get"><label>Procurar por e-mail ou código <input name="q" value="<?= $h($busca) ?>"></label> <button>Procurar</button></form>
<?php
$tot = $p->query("SELECT status, COUNT(*) n FROM compras GROUP BY status")->fetchAll();
echo '<div class="c">Compras: ' . ($tot ? implode(' · ', array_map(fn($r) => $h($r['status']) . ' ' . (int)$r['n'], $tot)) : 'nenhuma ainda') . '</div>';
if ($busca !== '') {
  $q = $p->prepare('SELECT * FROM compras WHERE LOWER(email) LIKE ? OR transacao LIKE ? ORDER BY atualizado DESC LIMIT 50'); $q->execute(["%$busca%", '%' . strtoupper($busca) . '%']);
  foreach ($q->fetchAll() as $r) {
    echo '<div class="c"><b>' . $h($r['email']) . '</b> · ' . $h($r['transacao']) . ' · <span class="' . ($r['status'] === 'ativo' ? 'ok' : 'b') . '">' . $h($r['status']) . '</span> (' . $h($r['evento']) . ', ' . date('d/m/Y H:i', (int)$r['atualizado']) . ')';
    echo '<form method="post" style="display:inline;margin-left:8px"><input type="hidden" name="csrf" value="' . $h($_SESSION['csrf']) . '"><input type="hidden" name="acao" value="situacao"><input type="hidden" name="t" value="' . $h($r['transacao']) . '"><input type="hidden" name="s" value="' . ($r['status'] === 'ativo' ? 'bloqueado' : 'ativo') . '"><button class="g">' . ($r['status'] === 'ativo' ? 'Bloquear' : 'Reativar') . '</button></form>';
    $a = $p->prepare('SELECT * FROM aparelhos WHERE transacao = ? AND ativo = 1 ORDER BY criado'); $a->execute([$r['transacao']]); $ap = $a->fetchAll();
    echo '<table><tr><th>Aparelho</th><th>Liberado em</th><th>Último uso</th><th></th></tr>';
    foreach ($ap as $x) echo '<tr><td>…' . $h(substr($x['id'], -6)) . '</td><td>' . date('d/m/Y', (int)$x['criado']) . '</td><td>' . date('d/m/Y', (int)$x['visto']) . '</td><td><form method="post"><input type="hidden" name="csrf" value="' . $h($_SESSION['csrf']) . '"><input type="hidden" name="acao" value="liberar"><input type="hidden" name="id" value="' . $h($x['id']) . '"><button class="g">Liberar vaga</button></form></td></tr>';
    if (!$ap) echo '<tr><td colspan="4">Nenhum aparelho em uso.</td></tr>';
    echo '</table></div>';
  }
}
?>
<form class="c" method="post"><input type="hidden" name="csrf" value="<?= $h($_SESSION['csrf']) ?>"><input type="hidden" name="acao" value="cortesia"><b>Acesso de cortesia</b> (parceiros, imprensa, revisores)<br><label>E-mail <input name="email" type="email"></label> <button>Criar</button></form>
<?php endif; ?></body></html>
