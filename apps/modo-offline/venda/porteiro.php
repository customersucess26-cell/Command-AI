<?php
/* Porteiro: entrega os arquivos do app só para aparelhos liberados.
   O .htaccess manda para cá todo pedido que não seja da página de entrada, dos termos ou do sistema de acesso. */
declare(strict_types=1);
require __DIR__ . '/licenca/lib.php';
$TIPOS = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'json' => 'application/json', 'webmanifest' => 'application/manifest+json', 'svg' => 'image/svg+xml', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'ico' => 'image/x-icon'];
$f = ltrim((string)($_GET['f'] ?? ''), '/');
if ($f === '' || str_ends_with($f, '/')) $f .= 'index.html';
$ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
$base = realpath(__DIR__);
$alvo = realpath(__DIR__ . '/' . $f);
$proibido = !$alvo || !str_starts_with($alvo, $base . DIRECTORY_SEPARATOR) || !isset($TIPOS[$ext]) || preg_match('#(^|/)(\.|licenca/|dados/)#', $f);
if ($proibido || !is_file($alvo)) { http_response_code(404); exit('Não encontrado'); }
if (!acesso_valido(aparelho_do_cookie())) {
  if ($ext === 'html') { header('Location: ' . caminho_app() . 'entrar.html', true, 302); header('Cache-Control: no-store'); exit; }
  http_response_code(401); header('Cache-Control: no-store'); exit('Acesso não liberado');
}
header('Content-Type: ' . $TIPOS[$ext]);
header('Cache-Control: private, no-cache');
header('X-Content-Type-Options: nosniff');
if ($f === 'sw.js') header('Service-Worker-Allowed: ' . caminho_app());
header('Content-Length: ' . filesize($alvo));
readfile($alvo);
