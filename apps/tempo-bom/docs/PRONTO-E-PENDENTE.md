# O que está pronto e o que depende de infraestrutura externa

## Pronto e funcionando (testado)

**Acolher**
- Onboarding com consentimento obrigatório dos responsáveis (LGPD art. 14), aviso de que o app não substitui profissionais e opção separada para a IA.
- Escolha entre família real e família de exemplo (com aviso de dados fictícios em Início e Evolução).
- Cadastro de filhos com apelido, idade e interesses; dificuldades com uma prioridade; momentos de conflito, comunicação, rotina e objetivos.
- Mapa da Família, com primeiro passo sugerido.

**Entender e orientar**
- Espaço dos pais em 4 áreas: Preciso de ajuda agora, Orientadora com IA, Almanaque e Minha jornada.
- Central de situações: 16 situações, filtros por 5 faixas etárias e 7 temas, busca com sinônimos.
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
