<?php
/* Liberação do aparelho.
   GET  ?info   → link de compra e e-mail de suporte (para a página de entrada).
   GET  ?status → se este aparelho está liberado, com o e-mail mascarado.
   POST email + codigo (código da compra na Hotmart, começa com HP) → libera este aparelho. */
declare(strict_types=1);
require __DIR__ . '/lib.php';
$c = cfg();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  if (isset($_GET['info'])) json_out(['link_compra' => $c['link_compra'], 'email_suporte' => $c['email_suporte']]);
  $r = acesso_valido(aparelho_do_cookie());
  json_out($r ? ['ok' => true, 'email' => mascarar($r['email'])] : ['ok' => false]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(['ok' => false], 405);
limite('entrar', 10, 900);
$in = json_decode(file_get_contents('php://input') ?: '', true); if (!is_array($in)) $in = $_POST;
$email = strtolower(trim((string)($in['email'] ?? '')));
$cod = strtoupper(preg_replace('/\s+/', '', (string)($in['codigo'] ?? '')));
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^[A-Z0-9-]{6,64}$/', $cod)) json_out(['ok' => false, 'erro' => 'Confira o e-mail e o código da compra.'], 422);
$p = db();
$q = $p->prepare('SELECT * FROM compras WHERE transacao = ? AND LOWER(email) = ?'); $q->execute([$cod, $email]); $compra = $q->fetch();
if (!$compra) json_out(['ok' => false, 'erro' => 'Não encontramos uma compra com esse e-mail e esse código. Use o e-mail da compra e o código que a Hotmart enviou (começa com HP). Se acabou de comprar, espere alguns minutos.'], 404);
if (!in_array($compra['status'], LIBERA, true)) json_out(['ok' => false, 'erro' => 'Esta compra não está ativa (reembolso, cancelamento ou pagamento pendente). Fale com o suporte: ' . $c['email_suporte']], 403);
$atual = aparelho_do_cookie();
if ($atual) { $q = $p->prepare('SELECT id FROM aparelhos WHERE id = ? AND transacao = ? AND ativo = 1'); $q->execute([$atual, $cod]); if ($q->fetch()) json_out(['ok' => true]); }
$q = $p->prepare('SELECT COUNT(*) FROM aparelhos WHERE transacao = ? AND ativo = 1'); $q->execute([$cod]);
if ((int)$q->fetchColumn() >= (int)$c['max_aparelhos']) json_out(['ok' => false, 'erro' => 'Esta compra já está em ' . $c['max_aparelhos'] . ' aparelhos. Desconecte um deles em Perfil → Privacidade e dados → Acesso deste aparelho, ou fale com o suporte: ' . $c['email_suporte']], 409);
$id = bin2hex(random_bytes(16));
$p->prepare('INSERT INTO aparelhos (id, transacao, criado, visto, ativo) VALUES (?, ?, ?, ?, 1)')->execute([$id, $cod, time(), time()]);
por_cookie(caminho_app(), assinar($id), 400);
json_out(['ok' => true]);
