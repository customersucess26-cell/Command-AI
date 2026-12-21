<?php
/* Desconecta este aparelho: libera a vaga e apaga o cookie de acesso. Os dados da família no aparelho não são apagados. */
declare(strict_types=1);
require __DIR__ . '/lib.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(['ok' => false], 405);
$id = aparelho_do_cookie();
if ($id) db()->prepare('UPDATE aparelhos SET ativo = 0 WHERE id = ?')->execute([$id]);
por_cookie(caminho_app(), '', 0);
json_out(['ok' => true]);
