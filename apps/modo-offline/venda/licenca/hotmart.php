<?php
/* Webhook da Hotmart: recebe compra aprovada, reembolso, cancelamento e chargeback.
   Cadastre na Hotmart a URL https://SEU-SITE/CAMINHO-DO-APP/licenca/hotmart.php
   Aceita o formato 2.0 (JSON com "event" e "data") e o formato antigo (formulário com hottok, email, transaction, status).
   Conferir os nomes dos campos na documentação atual da Hotmart antes de vender. */
declare(strict_types=1);
require __DIR__ . '/lib.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(['ok' => false], 405);
$c = cfg();
$bruto = file_get_contents('php://input') ?: '';
$j = json_decode($bruto, true);
if (!is_array($j)) $j = $_POST;
$hottok = (string)($_SERVER['HTTP_X_HOTMART_HOTTOK'] ?? ($j['hottok'] ?? ''));
if ($hottok === '' || !hash_equals((string)$c['hottok'], $hottok)) json_out(['ok' => false, 'erro' => 'hottok inválido'], 401);

$d = $j['data'] ?? [];
$evento = (string)($j['event'] ?? '');
$email = strtolower(trim((string)($d['buyer']['email'] ?? ($j['email'] ?? ''))));
$trans = strtoupper(trim((string)($d['purchase']['transaction'] ?? ($j['transaction'] ?? ''))));
$status = (string)($d['purchase']['status'] ?? ($j['status'] ?? ''));
$produto = (string)($d['product']['id'] ?? ($j['prod'] ?? ''));

if ($c['produtos'] && $produto !== '' && !in_array($produto, array_map('strval', $c['produtos']), true)) json_out(['ok' => true, 'ignorado' => 'outro produto']);
$sit = situacao_do_evento($evento, $status);
if ($sit === null) json_out(['ok' => true, 'ignorado' => 'evento sem efeito no acesso']);
if ($trans === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(['ok' => false, 'erro' => 'faltam e-mail ou transação'], 422);

$p = db();
$q = $p->prepare('SELECT transacao FROM compras WHERE transacao = ?'); $q->execute([$trans]);
if ($q->fetch()) $p->prepare('UPDATE compras SET status = ?, evento = ?, email = ?, produto = ?, atualizado = ? WHERE transacao = ?')->execute([$sit, $evento ?: $status, $email, $produto, time(), $trans]);
else $p->prepare('INSERT INTO compras (transacao, email, status, evento, produto, origem, atualizado) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$trans, $email, $sit, $evento ?: $status, $produto, 'hotmart', time()]);
json_out(['ok' => true, 'situacao' => $sit]);
