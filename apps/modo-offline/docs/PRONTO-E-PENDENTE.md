# O que está pronto e o que depende de infraestrutura externa

## Pronto e funcionando (testado)

**Acolher**
- Onboarding com consentimento obrigatório dos responsáveis (LGPD art. 14), aviso de que o app não substitui profissionais e opção separada para a IA.
- Escolha entre família real e família de exemplo (com aviso de dados fictícios em Início e Evolução).
- Cadastro de filhos com apelido, idade e interesses; dificuldades com uma prioridade; momentos de conflito, comunicação, rotina e objetivos.
- Mapa da Família, com primeiro passo sugerido.

**Entender e orientar**
- Espaço dos pais em 4 áreas: Preciso de ajuda agora, Orientadora com IA, Almanaque e Minha jornada.
- Central de situações: 23 situações, filtros por 5 faixas etárias e 7 temas, busca com sinônimos.
- Cada situação com 8 blocos e plano prático (objetivo, frequência, passos com o que o adulto faz, o que o filho faz e a atividade, progresso e ajuste).
- Almanaque em 8 partes por técnica, nível de evidência revisado, referências com selo de conferência, busca com sinônimos e botão Salvar.
- Protocolo de segurança sem IA: 7 categorias de risco, roteiro do que fazer e contatos brasileiros com botão de ligar.

**Desenvolver**
- Planos de 14 dias por filho, marcação diária, acompanhamentos dos dias 3, 7 e 14, concluir ou encerrar.
- Minha jornada: próximos passos, planos ativos, salvos, conversa para retomar, diário de reflexões, aprendizados, histórico.
- Modo filho: 3 missões por dia pela idade e pelos interesses, tom neutro para adolescentes, "Como foi?", biblioteca de 50 missões com 8 filtros, sem pontos nem competição.
- Plano de mídia v2: minutos, horários, desligar antes de dormir, zonas sem tela, jogos, redes (13+), transições, exceções, compromissos dos adultos, diferença entre tela criativa e passiva.

**Avaliar e celebrar**
- Termômetro semanal da família (5 indicadores) com trajetória comparada só com a própria família, mais missões, conexões e adesão aos planos.
- Revisão do ciclo de 4 semanas com celebração e decisão do próximo foco.
- Check-in emocional, placar de conexão, tempo especial, metas, tarefas, agenda, árvore e paletas: preservados.

**Privacidade e segurança**
- Download dos dados em .json, copiar e importar, apagar conversas, revogar e apagar tudo.
- Apagamento automático das conversas (7, 30 ou 90 dias).
- PIN do Espaço dos pais (SHA-256 com sal).
- Nomes trocados por "[filho]" antes de enviar à IA; contexto extra só com permissão.
- Rótulo em toda resposta de IA; estado "integração pendente" sem respostas simuladas.

**Engenharia**
- Migração automática dos dados v3 → v4.
- `build.py` gera o arquivo único.
- Servidor da orientadora pronto (`server/`), testado sem chave.
- Teste de regressão automatizado.

## Depende de infraestrutura externa

| Recurso | O que falta | Estado no app hoje |
|---|---|---|
| Orientadora com IA fora do Claude | Publicar `server/` com HTTPS, `ANTHROPIC_API_KEY` e `ALLOWED_ORIGINS`; preencher `<meta name="tempo-bom-api">` | "Integração pendente", com Central de situações como alternativa |
| Sincronizar entre aparelhos e entre os dois responsáveis | Backend de dados (proposta Supabase em `supabase-schema.sql`) | Exportar e importar manualmente |
| Notificações push | Capacitor ou Web Push com servidor | Lembretes dentro do app |
| Publicação nas lojas | Contas Apple e Google, empacotamento Capacitor, formulários de privacidade, classificação etária | — |
| Assinaturas | StoreKit e Play Billing | — |
| Revisão clínica e jurídica | Psicólogo, pediatra e advogado (lista em `REVISAO-PROFISSIONAL.md`) | Conteúdo marcado como rascunho editorial |
| Política de privacidade publicada e encarregado (DPO) | Responsável legal da empresa | Resumo dentro do app |
| Criptografia dos dados locais | Implementar AES-GCM com chave do PIN | PIN só como trava |
| Monitoramento de aparelhos dos filhos | Não será feito sem integração técnica real e consentida | O app declara que não monitora |

## Atualização

- **Pronto:** Minha IA (chave do cliente para Claude, ChatGPT ou Gemini, com teste de conexão e botão para apagar a chave) e assistente grátis que responde com o conteúdo do app. Testados (o teste da chave usa resposta simulada da API, sem chave real).
- **Depende do cliente:** ter uma chave de API com faturamento ativo. Os nomes de modelo sugeridos (gpt-4o-mini, gemini-2.5-flash) podem mudar; o campo Modelo é editável.

## Atualização: Respira, Nossos 30 dias e 7 situações novas

- **Pronto:** botão **Respira** fixo em todas as telas dos adultos (fica escondido no Modo filho e na capa): pausa, 1 minuto de respiração guiada, a pergunta "o que ele pode estar tentando me dizer?" com sugestão de técnica, e atalhos para reparar ("Já gritei") e para "Estou esgotado". Cada pausa fica registrada só no aparelho.
- **Pronto:** **Nossos 30 dias** (Perfil, Minha jornada e Revisão do ciclo): mostra só o que a família registrou no mês. Com menos de 3 registros, a tela diz isso em vez de mostrar números. A imagem para compartilhar leva só os números do mês, sem nomes, fotos ou textos.
- **Pronto:** 7 situações novas (agora são 23): hora de dormir, medo e ansiedade, separação dos pais, chegada de irmão, luto, pais esgotados e bullying (quem sofre e quem pratica).
- **Pendente:** revisão profissional das 7 situações e das frases do Respira. A situação de luto não tem referência verificada e diz isso na tela. As leis 13.185/2015 e 14.811/2024 entraram marcadas "a conferir".

## Atualização: ilustrações no estilo da árvore

- **Pronto:** 7 ilustrações geradas por IA (Higgsfield), no mesmo estilo da árvore, em 800×600 e com 30 a 85 KB cada: Respira e Modo calma (balão de luz no lago), Minha jornada (caminho até a árvore), Central e situações (lanterna no caminho), Modo filho (casa na árvore), Nossos 30 dias (mãos com a muda), Almanaque (livro com árvore), Mapa da Família e Revisão do ciclo (mesa sob a árvore).
- **Pendente:** conferir nos termos do plano do Higgsfield se as imagens podem ser usadas num produto vendido. Planos gratuitos de geradores de imagem costumam ter limites de uso comercial.
- O arquivo único passou de 661 KB para cerca de 1,25 MB por causa das imagens embutidas.

## Atualização: preparado para vender (Hostinger + Hotmart)

- **Pronto:** sistema de acesso em PHP (`venda/`): webhook da Hotmart, página Entrar (e-mail + código da compra), até 3 aparelhos por compra, botão "Desconectar este aparelho" no app, bloqueio automático em reembolso/chargeback/cancelamento e página de administração para atendimento. O porteiro bloqueia no servidor: sem acesso, os arquivos do app não são entregues.
- **Pronto:** `build_site.py` gera `modo-offline-site.zip` para subir na Hostinger. `tests/venda.mjs` faz 30 verificações num servidor PHP local que imita as regras do `.htaccess`, incluindo o fluxo completo num navegador.
- **Pronto:** a fonte Inter agora vem do próprio site (`fontes/`), sem carregar nada do Google. A política de privacidade pode dizer que o app não chama terceiros.
- **Pendente (seu):** revisão por advogado de `termos.html` e `privacidade.html` (rascunhos com campos entre colchetes), conferir os nomes dos campos do webhook na documentação oficial da Hotmart, e fazer o teste real numa conta Hostinger e numa compra de teste. Nada disso foi testado em conta real. Guia completo: `VENDER.md`.
- **Limite:** o arquivo único (`modo-offline.html`) não tem proteção de acesso. Serve para demonstração, não para entregar a clientes.

## Atualização: novo nome

- **Pronto:** o app passou a se chamar **Modo Offline — O guia para pais na era digital** (capa, título, ícone instalado, página Entrar, termos, privacidade, administração, imagem de Nossos 30 dias e textos da orientadora). A chave de armazenamento (`tempobom.v3`) ficou igual para ninguém perder dados.
- **Pendente:** busca de marca no INPI para "Modo Offline" e checar domínio e perfis em redes sociais. "Modo offline" é expressão comum em tecnologia, o que pode dificultar o registro como marca e a busca no Google: vale registrar com o subtítulo ou com um logotipo próprio.

## Atualização: logotipo

- **Pronto:** logotipo do Modo Offline (rosa dos ventos com avião) na capa e na página Entrar; ícone do app (tela inicial do celular, aba do navegador, iPhone) feito só com a rosa dos ventos sobre fundo azul-escuro. Arquivos: `logo.png` (capa), `icone-192.png`, `icone-512.png`, `apple-touch-icon.png`, `icone.svg` e o original enviado em `logo-original.webp`.
- O logotipo tem letras brancas e fundo transparente: funciona em fundo escuro. Para fundo claro (impressos, e-mail), peça ao designer uma versão com letras escuras.
- **Arquivos renomeados:** a pasta agora é `apps/modo-offline/`, o arquivo único é `apps/modo-offline.html` e o pacote da Hostinger é `apps/modo-offline-site.zip`.

## Atualização: nova copy da capa

- **Pronto:** capa com o gancho de tirar os filhos das telas: "Desligar a tela é fácil. Difícil é a birra que vem depois.", subtítulo sobre o que dizer na hora e o que colocar no lugar da tela, selos "O que dizer na birra", "Combinados de tela" e "50 missões longe da tela" (número real da biblioteca de missões) e botão "Ativar o modo offline". A copy promete orientação, não bloqueio de aparelhos.

## Atualização: idiomas PT, ES e EN (etapa 1)

Pronto:

- Seletor PT · ES · EN na capa e o item "Idioma e país" em Perfil. O app abre no idioma do navegador (português, espanhol; qualquer outro vira inglês) e guarda a escolha neste aparelho.
- Telas, botões, avisos, mensagens de erro, Respira, Ferramentas, Minha jornada, Plano de mídia, Privacidade, Minha IA e o protocolo de segurança traduzidos (cerca de 1.360 textos).
- Emergência por país: Brasil, Portugal, Espanha, México, Argentina, Colômbia, Chile, Estados Unidos e Reino Unido. Para outros países, número geral (112, ou 911 nas Américas) e o aviso para conferir. O Brasil continua com CVV 188, SAMU 192, 190, Disque 100, Conselho Tutelar, SaferNet e CAPS/UBS.
- A detecção de risco reconhece também frases em espanhol e inglês.
- Com IA conectada, a orientadora responde no idioma escolhido e cita os contatos do país.

Pendente (próximas etapas):

- **Conferir todos os números de emergência fora do Brasil** com as fontes oficiais de cada país antes de vender lá. Foram escritos de memória.
- Traduzir o conteúdo: as 23 situações, as técnicas do Almanaque, as 50 missões, a bibliografia e os níveis de evidência. Hoje esses textos aparecem em português nas versões ES e EN.
- Busca (situações e Almanaque) com palavras em espanhol e inglês.
- Páginas de venda (entrar, termos e privacidade) em ES e EN. Nos termos, a versão em português prevalece.
- Revisão das traduções por um nativo de cada idioma.
