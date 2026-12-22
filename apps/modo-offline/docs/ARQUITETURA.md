# Arquitetura, decisões e limites

## Hoje (v4)

```
apps/modo-offline/
  index.html        telas, estilos e lógica principal (sem framework, sem build)
  almanaque.js      33 técnicas + plano de 4 semanas
  ciencia.js        níveis de evidência, bibliografia, metadados editoriais, contatos e palavras de risco
  situacoes.js      23 situações (8 blocos + plano) e faixas etárias
  missoes.js        50 missões do Modo filho
  sw.js, manifest.json, icone.svg, capa2.jpg, arvore.jpg   PWA
  build.py          gera ../modo-offline.html (arquivo único)
  server/           servidor da orientadora com IA (Node 20+, @anthropic-ai/sdk)
  tests/            teste de regressão (Playwright)
  docs/             estes relatórios
  backup/           cópias da v3
```

- **Dados:** `localStorage`, chave `tempobom.v3` (mantida para não perder dados), formato `v:4`. A migração v3 → v4 é automática e não apaga nada.
- **IA:** o app escolhe o provedor nesta ordem: (1) o Claude, quando o app roda dentro dele; (2) o servidor configurado em `<meta name="tempo-bom-api" content="https://...">`; (3) "integração pendente". A chave da API **nunca** fica no HTML ou no JavaScript do app.
- **Segurança infantil:** a detecção de risco roda no aparelho, sem IA, antes de qualquer envio; o servidor repete a triagem.

### Decisões tomadas (sem esperar aprovação, como pedido)

| Decisão | Motivo |
|---|---|
| Manter HTML/JS puro em vez de migrar para React ou Next | O briefing pede para não trocar a arquitetura sem necessidade; o app continua leve e funciona como arquivo único. |
| Conteúdo em arquivos `.js` separados | Facilita a revisão profissional e permite que o servidor reaproveite a lista de risco sem duplicar. |
| Manter a chave `tempobom.v3` no armazenamento | Trocar a chave faria usuários atuais perderem os dados. |
| Estado "integração pendente" em vez de resposta automática | O briefing proíbe simular IA. |
| Nomes trocados por "[filho]" antes de enviar à IA | Minimização de dados (LGPD). |
| Servidor sem banco de dados e sem log de conteúdo | Não inventar infraestrutura; não guardar conversas de famílias. |
| Modelo `claude-opus-5-5`, esforço baixo, *fallback* de servidor ativado | Conversa rápida; se o modelo recusar, a API tenta outro automaticamente. Pode ser trocado por `TEMPO_BOM_MODEL`. |

## Servidor da orientadora (`server/`)

- `POST /api/orientadora` com `{ mensagens: [{role, content}], contexto: {idade, foco?, dificuldades?} }` → `{ texto, risco }`.
- `GET /api/saude` → `{ ok, ia }`.
- Variáveis: `ANTHROPIC_API_KEY` (obrigatória para a IA funcionar), `ALLOWED_ORIGINS` (domínios do app, separados por vírgula), `PORT`, `RATE_MAX` (padrão 20 pedidos a cada 10 minutos por IP), `TEMPO_BOM_MODEL`.
- Proteções: lista de origens (CORS), limite por IP, até 16 mensagens de até 1.500 caracteres, corpo até 40 KB, contexto saneado (sem quebras de linha injetadas), triagem de risco, nenhum conteúdo em log, recusa do modelo tratada com mensagem de segurança.
- Sem chave: responde 503 "integração pendente".

## Caminho para as lojas (proposta, não implementado)

1. **Empacotar** com Capacitor (iOS e Android) a partir desta mesma pasta.
2. **Servidor** publicado (ex.: Cloud Run, Render ou Fly) com HTTPS, `ALLOWED_ORIGINS` e a chave em cofre de segredos.
3. **Conta e sincronização opcionais** (para dois responsáveis ou troca de aparelho): Supabase com Row Level Security. Esquema proposto em `supabase-schema.sql`. Exige nova versão do consentimento, política de privacidade publicada e encarregado (DPO).
4. **Cifrar dados locais** com chave derivada do PIN (Web Crypto, AES-GCM) se houver sincronização.
5. **Notificações** via push das lojas (Capacitor Push), com opção de desligar.
6. **Assinatura** pelas lojas (StoreKit e Play Billing), sem anúncios comportamentais.
7. **Conformidade:** classificação etária das lojas, formulários de segurança de dados (Google) e rótulos de privacidade (Apple), avaliação de impacto (RIPD) e adequação ao ECA Digital e às normas da ANPD.

## Limites pendentes

| Limite | Por quê | O que resolve |
|---|---|---|
| IA desligada fora do Claude | Não há chave nem servidor publicado neste projeto | Publicar `server/` com a chave e preencher a meta `tempo-bom-api` |
| Sem sincronização entre aparelhos | Sem backend de dados | Supabase (proposta acima) |
| Sem notificação push | PWA sem servidor de push | Capacitor ou Web Push com servidor |
| PIN não cifra os dados | `localStorage` é texto | Cifrar com AES-GCM |
| Detecção de risco por palavras | Sem modelo de classificação revisado | Revisão clínica da lista + classificação no servidor |
| Sem monitoramento de outros aparelhos | Não existe integração técnica nem consentimento para isso | Fora do escopo, por decisão |

## Atualização: IA sem custo para quem vende o app

Decisão do responsável pelo projeto: o app não paga IA. Por isso a ordem dos provedores passou a ser:

1. **Minha IA (chave do próprio cliente):** em Perfil, Minha IA, a família escolhe Claude, ChatGPT ou Gemini e cola a chave de API dela. A chamada vai direto do aparelho para a empresa escolhida (sem servidor do Modo Offline). A chave fica no `localStorage` ou só na sessão (`tempobom.ia`), fora do estado `S`, então não entra no arquivo exportado. Os nomes continuam trocados por "[filho]" e a detecção de risco roda antes. Limite: uma chave guardada no navegador pode ser lida por quem tem acesso ao aparelho; o app avisa isso.
2. Claude, quando o app roda dentro do Claude.
3. Servidor próprio (`server/`), se um dia houver.
4. **Assistente do app, grátis:** sem IA conectada, o chat responde com o conteúdo do próprio app (a situação mais parecida, o que fazer agora, uma frase pronta, outras situações e técnicas). Fica rotulado "Resposta com o conteúdo do próprio app, não é IA".

Observações: assinaturas de consumidor (ChatGPT Plus, Gemini Advanced, Claude Pro) não incluem chave de API; a API é cobrada à parte. MCP não serve para usar a assinatura de uma IA dentro de outro app: ele liga ferramentas a um assistente de IA, no sentido contrário. Na visualização do Claude, chamadas externas são bloqueadas; a "Minha IA" funciona no app instalado ou aberto no navegador.

## Atualização: venda com acesso controlado (`venda/`)

- **Hospedagem:** site estático + PHP 8.1 (qualquer hospedagem compartilhada, ex.: Hostinger). Banco SQLite em `dados/` (protegido) ou MySQL, com 3 tabelas: `compras`, `aparelhos`, `tentativas`.
- **Fluxo:** Hotmart → `licenca/hotmart.php` (confere o hottok com comparação em tempo constante, aceita webhook v2 JSON e v1 formulário, é idempotente) → pessoa entra em `entrar.html` → `licenca/entrar.php` confere compra ativa e limite de aparelhos → cookie `tb_acesso` assinado com HMAC (HttpOnly, Secure, SameSite=Lax).
- **Porteiro:** o `.htaccess` manda todo pedido que não seja público para `porteiro.php`, que confere o cookie no banco a cada pedido, entrega só tipos de arquivo da lista, recusa caminhos para fora da pasta e responde 302 (páginas) ou 401 (demais arquivos) sem acesso. Sem `mod_rewrite`, tudo é negado (falha fechada).
- **App:** a meta `tempo-bom-licenca` (preenchida por `build_site.py`) liga no app o cartão "Acesso deste aparelho" e os links de termos e privacidade. Sem ela (arquivo único, artifact), o app funciona como antes.
- **Service worker:** não guarda em cache nada de `/licenca/`, nem respostas redirecionadas ou de outro domínio.
- **Fontes:** Inter servida localmente (`fontes/`, licença OFL); o arquivo único embute a fonte.

## Atualização: idiomas (`i18n.js`)

O app continua escrito em português. `i18n.js` traduz a tela depois de pronta: troca cada texto em português pela tradução do dicionário (`i18n-es.js`, `i18n-en.js`, chaveados por um hash do texto) e usa modelos com `{}` (`i18n-pad.js`) para frases com partes variáveis. Um MutationObserver traduz o que aparece depois; `alert`, `confirm`, datas e o texto da imagem de "Nossos 30 dias" também passam pelo tradutor. O que a família digita e as mensagens dela no chat não são traduzidos. Idioma e país ficam em `localStorage['modooffline.idioma']`; trocar recarrega a página. Os dicionários são gerados por `i18n/gera.py` a partir de `i18n/textos.tsv`.
