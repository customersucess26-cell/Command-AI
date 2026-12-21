# Auditoria do Modo Offline (versão 3 → versão 4)

Data: 20/12/2026. Arquivo de trabalho: `tempo-bom-completo.html`, gerado a partir da pasta `apps/tempo-bom/` (fonte da verdade). Cópias de segurança feitas antes de qualquer alteração em `apps/tempo-bom/backup/`:

- `tempo-bom-completo-v3-2026-12-20.html` (o arquivo único original)
- `index-v3.html` e `almanaque-v3.js` (as fontes originais)

## 1. O que existia e foi preservado

| Área | Situação na v3 | Decisão |
|---|---|---|
| Arquitetura | PWA em HTML, CSS e JS puros, sem etapa de build, dados no `localStorage` (`tempobom.v3`) | Mantida. Nada de framework novo. |
| Telas | Capa, Início, Evolução, Tarefas, Agenda, Metas, Perfil, Pais | Todas mantidas. Nova tela: Modo filho. |
| Rotina | Tarefas por faixa etária, agenda semanal, timer visual com aviso de transição | Mantida sem mudança. |
| Check-in emocional | "Tempo por dentro" diário | Mantido (pedido explícito do briefing). |
| Conexão | Placar 5:1, tempo especial com habilidades PRIDE | Mantido. O 5:1 agora aparece como adaptação de pesquisa com casais. |
| Metas WOOP, combinados, conversa colaborativa, reparação | Funcionando | Mantidos. |
| Almanaque | 33 técnicas e plano de 4 semanas | Mantido e reestruturado em 8 partes, com novo nível de evidência e referências. |
| Árvore da família | Coletiva, sem competição | Mantida. |
| Paletas | 4 paletas | Mantidas. |
| Vitrine em tela larga | Telas lado a lado | Mantida, com a tela nova. |

## 2. Problemas encontrados

### Segurança e privacidade
1. **Sem consentimento dos responsáveis.** A LGPD (art. 14) exige consentimento específico de um dos pais para dados de crianças. **Corrigido:** onboarding com consentimento obrigatório antes de qualquer uso.
2. **Sem como baixar ou apagar dados de forma clara**, nem prazo de guarda das conversas. **Corrigido:** tela Privacidade e dados com download em .json, apagar conversas, revogar e apagar tudo, e apagamento automático das conversas (7, 30 ou 90 dias; padrão 30).
3. **Nomes das crianças iam para a IA.** **Corrigido:** nomes cadastrados são trocados por "[filho]" antes do envio, e o contexto extra (foco e dificuldades) só vai com opção marcada.
4. **Detecção de risco dependia da IA.** A única proteção era o texto do prompt. **Corrigido:** detecção local por palavras (sem IA) no chat e na busca, com cartão de segurança e contatos brasileiros; o servidor faz a mesma triagem.
5. **Espaço dos pais aberto para as crianças.** **Corrigido:** PIN opcional (SHA-256 com sal, guardado só o resumo). Limite declarado: é trava de conveniência, não criptografia dos dados.
6. **Mensagem da IA sem rótulo.** **Corrigido:** "Gerado por IA · não revisado por profissional" em toda resposta da IA; mensagens fixas do app têm rótulo próprio.

### IA
7. **Só funcionava dentro do Claude** e, fora dele, dizia apenas "funciona com o app aberto no Claude". **Corrigido:** camada de provedor com três estados honestos: Claude (quando o app roda no Claude), servidor próprio (meta `tempo-bom-api`) ou "integração pendente". No estado pendente, nada é simulado: o app mostra as situações relacionadas da Central, que são conteúdo fixo.

### Ciência
8. **Níveis de evidência genéricos** ("Forte", "Boa", "Consenso") sem dizer para qual indicação, nem onde foi estudado. **Corrigido:** escala Robusta, Moderada, Emergente e Insuficiente, com indicação avaliada, população estudada, limites e referências para cada uma das 33 técnicas. Veja `CIENCIA.md`.
9. **Técnicas superestimadas.** Ex.: o "tempo especial" estava como PCIT; agora é "inspirado em PCIT" (o protocolo completo com terapeuta é que tem evidência robusta). ABFT ficou como Moderada (o ensaio de 2019 não superou o grupo de comparação ativo). "Narrativa" ficou como Insuficiente.
10. **Referência desatualizada de telas** (SBP 2019). **Corrigido:** SBP 2024 e política da AAP de 2026, conferidas.
11. **Proporção 5:1** apresentada como regra para pais e filhos. **Corrigido:** apresentada como adaptação de pesquisas com casais.

### Código
12. **Ouvintes de eventos se acumulavam** nas folhas inferiores: cada abertura de uma folha somava um novo ouvinte ao mesmo elemento (ex.: abrir o Plano de mídia 5 vezes fazia cada mudança rodar 5 vezes). **Corrigido:** o corpo da folha é recriado a cada abertura (`fresh()`).
13. **Atributo `data-p` reservado** pela navegação (já tinha causado sumiço de botões). Mantida a regra: nenhum elemento novo usa `data-p`.
14. **Geração do arquivo único era manual.** **Corrigido:** `build.py` gera `tempo-bom-completo.html` a partir das fontes.
15. **Dados v3 sem migração.** **Corrigido:** `fixState` aceita v3 e converte para v4, preenchendo os campos novos, sem apagar nada.

## 3. Problemas que continuam (não escondidos)

- **Conteúdo clínico ainda é rascunho editorial.** Situações, técnicas, roteiros de risco e textos do onboarding precisam de revisão por psicólogo e pediatra antes de publicar (lista em `REVISAO-PROFISSIONAL.md`).
- **31 das 45 referências foram citadas de memória** e estão marcadas "a conferir" no próprio app.
- **Detecção de risco por palavras** perde frases indiretas e pode dar falso alarme. Ela complementa, não substitui, o julgamento do adulto.
- **Dados só no aparelho:** trocar de celular exige exportar e importar. Sem sincronização entre os responsáveis.
- **Sem notificações push reais**: os lembretes aparecem quando o app é aberto.
- **O PIN não cifra o `localStorage`.** Quem tem acesso ao aparelho e às ferramentas do navegador consegue ler os dados.
- **Servidor da IA não está publicado** (não há chave nem hospedagem neste projeto). O código existe e foi testado sem chave.
