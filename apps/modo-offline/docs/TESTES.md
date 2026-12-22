# Relatório de testes

Data: 20/12/2026. Navegador: Chromium (Playwright), telas de 390×844 e 375×667 e vitrine de 1600×1000.

## Como rodar

```bash
cd apps/modo-offline && node tests/regressao.mjs                          # fontes (index.html)
```

```bash
cd apps/modo-offline && node tests/regressao.mjs ../modo-offline.html   # arquivo único
```

```bash
cd apps/modo-offline/server && npm install && npm test                    # servidor, sem chave de API
```

## Resultado

- App (fontes): **22 de 22** verificações passaram.
- App (arquivo único `modo-offline.html`): **22 de 22**.
- Servidor: **13 de 13**.
- Nenhum erro de JavaScript na página durante os testes.

Saída da última execução (arquivo único e servidor):

```
ok      Capa aparece e o botão Começar abre o consentimento 
ok      Consentimento obrigatório libera o próximo passo 
ok      Cadastro de filhos, dificuldades e Mapa da Família 
ok      Mapa leva à situação prioritária com etapas 1 a 8 
ok      Ação diária do plano e diário de reflexões 
ok      Escape fecha a sobreposição e as telas não rolam para o lado 
ok      Espaço dos pais: 4 áreas e Central com filtros e busca 
ok      Busca com palavras de risco mostra o protocolo de segurança 
ok      Orientadora sem IA conectada: estado pendente honesto, sem resposta simulada 
ok      Mensagem de risco no chat mostra contatos sem depender da IA 
ok      Almanaque com 8 partes, nível de evidência e referências com selo de conferência 
ok      Modo filho: 3 missões da idade, "Como foi?" sem pontos 
ok      Evolução da família: termômetro semanal salvo, sem nota para as crianças 
ok      Plano de mídia v2 salva regras por filho e compromissos dos adultos 
ok      Privacidade: PIN trava o Espaço dos pais e exportação gera arquivo 
ok      Revogar consentimento apaga tudo e volta para a capa 
ok      Família de exemplo: banner de dados fictícios e plano de exemplo 
ok      Funções anteriores continuam: tarefa, check-in, timer, metas, almanaque e plano de 4 semanas 
ok      Jornada do exemplo mostra acompanhamento do dia 3 pendente e salva respostas 
ok      Migração: dados v3 antigos são aceitos e convertidos para v4 
ok      Vitrine em tela larga mostra todas as telas, inclusive Modo filho 

22 de 22 verificações passaram (modo-offline.html).

ok      saúde informa IA pendente
ok      sem chave responde 503 integração pendente
ok      triagem de risco no servidor
ok      JSON inválido
ok      precisa começar pelo responsável
ok      mensagem longa recusada
ok      origem fora da lista recusada
ok      origem autorizada recebe CORS
ok      limite de pedidos por IP
ok      no máximo 16 mensagens
ok      sem falso alarme em frase comum
ok      contexto saneado, sem quebra de linha injetada
ok      idade inválida não entra no prompt
Todos os testes do servidor passaram.
```

## Idiomas

Dois casos novos em `tests/regressao.mjs`: navegador em espanhol (México) abre em espanhol com os contatos do México e troca para inglês e de volta ao português; navegador em francês cai no inglês com o número geral 112, e o Brasil mantém CVV, SAMU, 190 e Disque 100. Os outros casos rodam com o navegador em português. Resultado: 27 de 27 em `index.html` e em `modo-offline.html`; venda 30 de 30.

## Regressões encontradas e corrigidas durante os testes

1. **Ouvintes acumulados** nas folhas e sobreposições: no onboarding, o passo 0 continuava escutando os passos seguintes e quebrava (`Cannot read properties of null`). Era um problema antigo, também presente nas folhas da v3. Corrigido recriando o corpo da folha a cada abertura.
2. **Migração não gravada:** os dados v3 eram convertidos só em memória. Agora a conversão é salva ao abrir.
3. **Teste de filtro por idade** estava mal escrito (comparava contagens); reescrito para verificar situações específicas de cada faixa.

## O que não foi testado

- Chamada real à IA (não há chave de API neste ambiente). O caminho do servidor foi testado até o ponto de chamar a API.
- Dispositivos reais (iPhone, Android), leitores de tela e modo escuro do sistema: verificar antes das lojas.
- Funcionamento off-line do service worker (o teste usa servidor local sem HTTPS).

Atualização: incluído o teste "Minha IA" (chave própria do ChatGPT com resposta simulada da API: confere que a resposta aparece, que o nome do filho não é enviado e que a chave não vai para os dados exportados) e o teste do assistente grátis.

Atualização: 25 verificações. Incluídos os testes das 7 situações novas (busca por "meu avô morreu", bullying, sono, esgotamento, separação, irmão e medo), do Respira (abre, respira, sugere técnica, registra a pausa e some no Modo filho) e de Nossos 30 dias (mostra só dados reais e guarda o próximo passo). A imagem foi gerada e conferida a olho, fora do teste automático.

## Sistema de venda

```bash
cd apps/modo-offline && python3 build_site.py && node tests/venda.mjs
```

Sobe o pacote do site num servidor PHP local (`tests/roteador-hostinger.php` imita as regras do `.htaccess`) e faz 30 verificações: arquivos protegidos sem acesso, webhook com hottok certo e errado, produto de outra conta, compra aprovada e repetida, entrada com e-mail e código, limite de 3 aparelhos, desconectar, reembolso bloqueando, cookie falsificado, senha errada no admin, limite de tentativas e o fluxo completo num navegador. Resultado atual: 30 de 30. Não substitui o teste numa conta Hostinger e numa compra Hotmart reais.
