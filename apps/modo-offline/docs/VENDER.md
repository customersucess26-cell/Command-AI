# Como vender o Modo Offline (Hostinger + Hotmart)

Guia passo a passo para colocar o app no ar num site seu e vender pela Hotmart, com acesso liberado só para quem comprou.

## Como funciona, em uma frase

A pessoa compra na Hotmart → a Hotmart avisa o seu site (webhook) → a pessoa entra no site com o **e-mail da compra** e o **código da compra** (começa com HP) → o site libera o app naquele aparelho (até 3 aparelhos por compra). Reembolso, cancelamento ou chargeback bloqueiam o acesso sozinhos.

O bloqueio é feito **no servidor**: sem acesso, os arquivos do app (HTML, scripts, conteúdo) nem são entregues. Não é um "esconder na tela" que alguém burla abrindo o código.

Os dados da família (rotina, metas, anotações) continuam **só no aparelho** da pessoa. O servidor guarda apenas: e-mail da compra, código da compra, situação da compra e quais aparelhos estão conectados.

## O que você precisa

| Item | Observação |
|---|---|
| Hospedagem com PHP 8.1 ou mais novo | Qualquer plano de hospedagem de sites da Hostinger serve (Premium, Business…). Não precisa de VPS. |
| Domínio com HTTPS | A Hostinger instala o certificado SSL grátis. **Sem HTTPS o acesso não funciona** (o cookie de acesso exige conexão segura). |
| Conta de produtor na Hotmart | Produto cadastrado como "aplicativo / software / acesso a área externa". |
| O arquivo `modo-offline-site.zip` | Gerado por `python3 build_site.py` (dentro de `apps/modo-offline/`). |

## Passo 1 — Gerar o pacote

```bash
cd apps/modo-offline && python3 build_site.py
```

Sai `apps/modo-offline-site.zip`. Ele já vem com o app, as páginas de entrada, termos, privacidade e o sistema de acesso. **Não** vem com senhas (o `config.php` você cria no servidor).

## Passo 2 — Subir na Hostinger

1. hPanel → **Sites** → seu domínio → **Gerenciador de arquivos**.
2. Entre em `public_html` (ou na subpasta onde o app vai morar, por exemplo `public_html/app`).
3. Envie o `modo-offline-site.zip` e use **Extrair**. Os arquivos devem ficar direto na pasta (você deve ver `index.html`, `entrar.html`, `porteiro.php`, `.htaccess`, `licenca/`, `dados/`).
4. hPanel → **Segurança → SSL**: confirme que o certificado está ativo e ligue **Forçar HTTPS**.
5. hPanel → **Avançado → Configuração do PHP**: escolha PHP 8.1 ou mais novo e confirme que as extensões `pdo_sqlite` (ou `pdo_mysql`) estão marcadas.

> O arquivo `.htaccess` começa com ponto e pode ficar oculto no gerenciador. Ele precisa estar lá: é ele que manda tudo passar pelo porteiro.

## Passo 3 — Criar o `config.php`

1. Dentro de `licenca/`, duplique `config.exemplo.php` e renomeie a cópia para `config.php`.
2. Edite `config.php` e preencha:

| Campo | O que colocar |
|---|---|
| `hottok` | Hotmart → Ferramentas → Webhook → o "Hottok" da sua conta. |
| `produtos` | O ID do produto na Hotmart, ex.: `['1234567']`. Deixe `[]` só se esta conta Hotmart vende apenas o Modo Offline. |
| `max_aparelhos` | Padrão 3. |
| `segredo` | Um texto aleatório com **mais de 32 caracteres**. Se ficar curto ou igual ao exemplo, o sistema se recusa a funcionar (de propósito). |
| `admin_senha` | Senha forte para a página de administração. |
| `banco` | Deixe o padrão (SQLite). Se preferir MySQL da Hostinger: crie o banco em **Bancos de dados → MySQL**, use `'mysql:host=localhost;dbname=NOME_DO_BANCO;charset=utf8mb4'` e preencha `banco_usuario` e `banco_senha`. As tabelas são criadas sozinhas. |
| `link_compra` | O link de checkout da Hotmart (aparece na página de entrada para quem ainda não comprou). |
| `email_suporte` | Seu e-mail de atendimento. |

3. Teste: abra `https://seudominio.com.br/licenca/config.php` no navegador. Tem que dar **403 (proibido)**. Faça o mesmo com `https://seudominio.com.br/dados/`. Se algum abrir, **pare** e fale com o suporte da Hostinger (o `.htaccess` não está sendo aplicado).

## Passo 4 — Ligar o webhook da Hotmart

1. Hotmart → **Ferramentas → Webhook (API e notificações)** → **Cadastrar webhook**.
2. URL: `https://seudominio.com.br/licenca/hotmart.php` (ajuste se o app estiver numa subpasta).
3. Versão: **2.0.0** (o sistema também entende a 1.0, mas prefira a 2).
4. Produto: o Modo Offline.
5. Eventos: marque pelo menos **Compra aprovada**, **Compra completa**, **Compra reembolsada**, **Chargeback**, **Compra cancelada** e **Compra em protesto**.
6. Use o botão de **enviar teste** da Hotmart. A resposta do seu site deve ser `{"ok":true,...}`.

> **Confirme na documentação oficial da Hotmart** os nomes dos campos do webhook antes de vender. O sistema lê: cabeçalho `X-HOTMART-HOTTOK`, `event`, `data.buyer.email`, `data.purchase.transaction`, `data.purchase.status` e `data.product.id` (versão 2), e `hottok`, `email`, `transaction`, `status`, `prod` (versão 1). Esses nomes vieram de documentação pública e de integrações conhecidas, mas **não foram testados numa conta Hotmart real**. Se a Hotmart mudar algo, o ajuste é em `licenca/hotmart.php`.

## Passo 5 — Compra de teste

1. Faça uma compra de teste (a Hotmart permite compra com cupom de 100% ou o modo de teste do produtor).
2. Abra `https://seudominio.com.br/` → deve cair na página **Entrar**.
3. Entre com o e-mail e o código HP da compra → o app abre.
4. Em **Perfil → Privacidade e dados** aparece "Acesso deste aparelho", com o botão para desconectar.
5. Reembolse a compra de teste → em poucos minutos o acesso some.

## Atendimento: página de administração

`https://seudominio.com.br/licenca/admin.php` (com a `admin_senha`):

- buscar uma compra por e-mail ou código;
- **liberar vaga**: desconectar um aparelho que a pessoa perdeu ou trocou;
- **bloquear** ou **reativar** uma compra;
- **criar acesso cortesia** (para parceiros, imprensa, testes), que gera um código `CORTESIA-XXXX`.

## Atualizar o app depois

1. Gere o zip de novo (`python3 build_site.py`).
2. Envie e extraia por cima. O zip **não** traz `config.php` nem o banco, então nada do que está no servidor é apagado.
3. Quem já usa recebe a versão nova na próxima abertura (o app troca o cache sozinho).

## Checklist antes de abrir as vendas

**Jurídico e negócio**
- [ ] CNPJ ou MEI compatível com venda de software/conteúdo digital.
- [ ] `termos.html` e `privacidade.html` revisados por **advogado**. Eles são rascunhos com `[CAMPOS ENTRE COLCHETES]` para preencher (razão social, CNPJ, foro, contato do encarregado de dados).
- [ ] Encarregado de dados (DPO) definido, mesmo que seja você, com e-mail de contato.
- [ ] Busca de nome e marca no INPI para "Modo Offline".

**Conteúdo**
- [ ] Revisão profissional do conteúdo (ver `REVISAO-PROFISSIONAL.md`): situações como luto e bullying pedem revisão de psicólogo antes de vender.
- [ ] Confirmar nos termos da Higgsfield que as ilustrações geradas no plano gratuito podem ser usadas comercialmente. Se não puderem, trocar por ilustrações geradas num plano pago ou feitas por ilustrador.

**Técnico**
- [ ] Passos 3, 4 e 5 deste guia feitos e funcionando.
- [ ] Confirmar os campos do webhook na documentação oficial da Hotmart.
- [ ] A Hostinger usa servidor LiteSpeed, que entende `.htaccess` do Apache. O sistema foi testado num servidor PHP local que imita essas regras (`tests/venda.mjs`), **não** numa conta Hostinger real: por isso o teste do passo 3 (config.php dando 403) é obrigatório.

## Limites que você precisa saber

- **Compartilhamento de senha**: o limite de 3 aparelhos reduz, mas não elimina, quem divide a compra com amigos. É o mesmo nível de proteção de cursos online comuns.
- **Uso sem internet**: depois de entrar, o app funciona offline no aparelho (os arquivos ficam em cache). Se a compra for reembolsada, o bloqueio vale na próxima vez que o aparelho abrir o app com internet.
- **A versão "tudo em um HTML só"** (`modo-offline.html`) **não tem proteção**: quem tiver o arquivo usa. Não entregue esse arquivo para clientes; ele serve para você demonstrar e testar.
- **IA**: continua sendo a chave do próprio cliente (Minha IA) ou o assistente gratuito com o conteúdo do app. Você não paga nada de IA.

## Próximo passo opcional: lojas de aplicativo

O mesmo app pode virar app da Play Store (Android) com Capacitor ou TWA, apontando para o seu site. Isso exige conta de desenvolvedor Google (taxa única) e seguir as regras de apps para famílias e crianças da Google Play. A App Store (iPhone) exige conta Apple paga anual e tem regras próprias para venda fora da loja. Não é necessário para começar a vender pela Hotmart.

## Testes

```bash
cd apps/modo-offline && python3 build_site.py && node tests/venda.mjs
```

30 verificações: webhook com e sem hottok certo, produto errado, compra aprovada, entrada com e-mail e código, limite de 3 aparelhos, sair, reembolso bloqueando, cookie falso recusado, arquivos protegidos, limite de tentativas e o fluxo completo num navegador de verdade.
