<?php
/* Só para testes: imita no servidor embutido do PHP as regras do .htaccess de venda/. */
$f = ltrim(urldecode((string)parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)), '/');
if (preg_match('#(^|/)licenca/(config|config\.exemplo|lib)\.php$#', $f) || preg_match('#(^|/)dados(/|$)#', $f) || preg_match('#(^|/)\.#', $f)) { http_response_code(403); exit('403'); }
if (preg_match('#^(entrar\.html|termos\.html|privacidade\.html|icone\.svg|ilu-maos\.jpg)$#', $f)) return false;
if (preg_match('#^(porteiro\.php|licenca/(hotmart|entrar|sair|admin)\.php)$#', $f)) { $_SERVER['SCRIPT_NAME'] = '/' . $f; require getcwd() . '/' . $f; return true; }
$_GET['f'] = $f; $_SERVER['SCRIPT_NAME'] = '/porteiro.php'; require getcwd() . '/porteiro.php';
