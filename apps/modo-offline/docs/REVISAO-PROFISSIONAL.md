# Conteúdo que precisa de revisão profissional antes de publicar

Todo o conteúdo abaixo está marcado no app como "Rascunho editorial: aguarda revisão de psicólogo e pediatra" (`META_PADRAO` em `ciencia.js`). A IA não publica nem altera nada desta lista: mudanças entram por edição humana nos arquivos `.js` e passam por revisão.

## Prioridade 1: segurança (revisar antes de qualquer uso público)

| Item | Arquivo | O que revisar |
|---|---|---|
| Palavras que disparam o protocolo de risco (7 categorias) | `ciencia.js` → `RISCO` | Cobertura de gírias e frases indiretas; falsos alarmes; inclusão de categorias (ex.: uso de substâncias). |
| Roteiros "o que fazer agora" em risco | `index.html` → `RISCO_O` | Adequação clínica, ordem dos passos, linguagem para leigos. Ex.: a orientação de perguntar diretamente sobre suicídio. |
| Contatos de emergência | `ciencia.js` → `CONTATOS` | Números, horários e canais vigentes (CVV, SAMU, 190, Disque 100, SaferNet, CAPS). |
| Textos de consentimento e privacidade | `index.html` → onboarding e `privSheet` | Revisão jurídica: LGPD art. 14 e 18, ECA Digital (Lei 15.211/2025) e regulamentação da ANPD. |
| Prompt da orientadora | `index.html` → `SYS`; `server/server.mjs` → `sistema()` | Limites clínicos, condução de risco, tom. |

## Prioridade 2: orientação clínica

| Item | Quantidade | Arquivo |
|---|---|---|
| Situações do dia a dia (8 blocos + plano de 14 dias + quando procurar ajuda) | 16 | `situacoes.js` |
| Técnicas do Almanaque (passo a passo, frases, cuidados) | 33 | `almanaque.js` |
| Classificação de evidência por técnica (indicação, população, limites) | 33 | `ciencia.js` → `ALM_CIENCIA` |
| Plano de 4 semanas | 20 passos | `almanaque.js` → `PLANO` |
| Respostas rápidas (guia curto da tela Pais) | 10 | `index.html` → `GUIDE` |
| Orientações do check-in emocional (criança e adulto) | 5 | `index.html` → `MOODS` |
| Roteiros de reparação, elogio e reunião de família | — | `index.html` → `REPAIR`, `PRAISE` |

## Prioridade 2b: conteúdo novo (21/12/2026)

| Item | Arquivo | O que revisar |
|---|---|---|
| 7 situações novas: dormir, medo, separacao, irmaonovo, luto, esgotado, bullying | `situacoes.js` | Texto, faixas etárias, sinais de quando procurar ajuda. **Luto não tem referência verificada.** |
| Respira: frases e as 6 leituras de "o que ele pode estar tentando dizer" | `index.html` → `RS_OPS` | Adequação das frases e das técnicas sugeridas |
| Leis 13.185/2015 e 14.811/2024 | `ciencia.js` → `REFS` | Conferir números, datas e o texto citado |

## Prioridade 3: referências

- 31 referências marcadas "citada de memória, a conferir" e 2 "indicada pelo projeto, a conferir" (lista completa em `CIENCIA.md`). Conferir autores, título, revista, ano e identificador.
- PMID 35790649 (indicado pelo projeto) não pôde ser confirmado nesta revisão.
- O número do decreto que regulamenta o ECA Digital não foi confirmado e não aparece no app.

## Prioridade 4: missões e mídia

| Item | Arquivo | O que revisar |
|---|---|---|
| 50 missões (faixa etária, segurança, se precisam de adulto) | `missoes.js` | Ex.: "Experimento do vulcão" e "Desmontar algo velho" exigem adulto. |
| Plano de mídia v2 | `index.html` → `mediaSheet` | Alinhamento com SBP 2024 e AAP 2026. |

## Como registrar a revisão

1. O profissional revisa e anota as mudanças.
2. A equipe edita o `.js`, atualiza `REVISAO_DATA` e, para o que foi aprovado, troca o `status` em `META_PADRAO` (ou cria metadados por item: autor, revisor com registro profissional, data, versão).
3. Rodar `python3 build.py` e `node tests/regressao.mjs`.
