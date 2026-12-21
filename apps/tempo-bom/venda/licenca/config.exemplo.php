<?php
/* Copie este arquivo para config.php (na mesma pasta) e preencha.
   config.php NUNCA vai para o GitHub nem para ninguém: ele tem as senhas do sistema de acesso. */
return [
  // Hotmart → Ferramentas → Webhook (API e notificações): o "Hottok" da sua conta.
  'hottok' => 'COLE_AQUI_O_HOTTOK',
  // IDs dos produtos na Hotmart que liberam o app. Vazio = qualquer produto da sua conta libera.
  'produtos' => [],
  // Quantos aparelhos cada compra pode usar ao mesmo tempo (celular, tablet, computador).
  'max_aparelhos' => 3,
  // Texto aleatório longo, só seu. Gere um em https://www.random.org/strings/ ou deixe o sistema avisar.
  'segredo' => 'TROQUE_POR_UM_TEXTO_ALEATORIO_COM_MAIS_DE_32_CARACTERES',
  // Senha da página de administração (licenca/admin.php). Use uma senha forte.
  'admin_senha' => 'TROQUE_ESTA_SENHA',
  // Banco de dados. Padrão: um arquivo SQLite na pasta "dados" (protegida).
  // Para usar o MySQL da Hostinger: 'mysql:host=localhost;dbname=NOME;charset=utf8mb4' e preencha usuário e senha.
  'banco' => 'sqlite:' . __DIR__ . '/../dados/acesso.sqlite',
  'banco_usuario' => null,
  'banco_senha' => null,
  // Mostrados na página de entrada.
  'link_compra' => 'https://pay.hotmart.com/SEU_PRODUTO',
  'email_suporte' => 'suporte@seudominio.com.br',
];
