# Manual do Modo Offline

## Para as famílias

### Primeiro acesso
1. Toque em **Começar**.
2. Leia o que o app guarda e marque as duas caixas obrigatórias. A terceira (IA com contexto) é opcional.
3. Escolha **Cadastrar minha família** ou **Explorar com uma família de exemplo**.
4. Cadastre os filhos (pode ser apelido), marque o que está difícil e escolha **uma** prioridade.
5. Veja o **Mapa da Família** e toque em **Ver a orientação** para começar.

### No dia a dia
- **Início:** progresso do dia, check-in "como está seu tempo por dentro", tarefas e árvore da família.
- **Pais → Preciso de ajuda agora:** escolha a situação, leia os 8 blocos e toque em **Começar este plano**.
- **Pais → Minha jornada:** marque "Fiz a ação do plano hoje" e responda os acompanhamentos dos dias 3, 7 e 14.
- **Modo filho:** entregue o celular para a criança escolher uma missão fora da tela. Depois, ela conta "Como foi?".
- **Evolução → Família:** uma vez por semana, responda o termômetro da família.
- Depois de 4 semanas, faça a **Revisão do ciclo** em Minha jornada.

### Em uma emergência
Toque em **Alguém corre perigo agora?** (tela Pais ou Central). O app mostra o que fazer e quem chamar: CVV 188, SAMU 192, Polícia 190, Disque 100, Conselho Tutelar e SaferNet. O app **não liga sozinho** e não substitui esses serviços.

### Privacidade
**Perfil → Privacidade e dados:** baixar os dados, apagar conversas, escolher por quantos dias as conversas ficam, criar o PIN do Espaço dos pais e revogar o consentimento (apaga tudo).

## Para quem mantém o app

### Editar conteúdo
| O quê | Onde |
|---|---|
| Situações | `situacoes.js` |
| Técnicas do Almanaque e plano de 4 semanas | `almanaque.js` |
| Níveis de evidência, bibliografia, contatos e palavras de risco | `ciencia.js` |
| Missões | `missoes.js` |
| Telas e lógica | `index.html` |

Depois de editar:

```bash
cd apps/modo-offline && python3 build.py && node tests/regressao.mjs
```

Ao mudar arquivos da PWA, suba a versão do cache em `sw.js` (`tempobom-v7` → `v8`).

### Regras do código
- Nunca use o atributo `data-p` fora das seções de tela (a navegação esconde tudo que o tem).
- Use `sheet()` e `openX()` para folhas e telas sobrepostas; elas recriam o corpo a cada abertura.
- Toda mudança no formato dos dados passa por `EMPTY()` e `fixState()`.

### Ligar a orientadora com IA
1. Publique `server/` (Node 20+): `npm install` e `npm start`.
2. Configure no servidor: `ANTHROPIC_API_KEY` (crie em console.anthropic.com; nunca coloque no app), `ALLOWED_ORIGINS=https://seu-dominio`.
3. No `index.html`, preencha `<meta name="tempo-bom-api" content="https://endereco-do-servidor">`, rode `build.py` e publique.
4. Confira em `https://endereco-do-servidor/api/saude` que aparece `"ia": true`.

### Usar a sua própria IA
1. Perfil → **Minha IA**.
2. Escolha Claude, ChatGPT ou Gemini e cole a chave de API (não é a senha da assinatura: cada empresa tem uma página para criar a chave, indicada na tela).
3. Toque em **Testar e conectar**. Para tirar, toque em **Desconectar e apagar a chave**.
Sem chave, o chat continua funcionando de graça com as orientações do próprio app.

### Respira (quando você está perdendo a paciência)
1. Toque no botão escuro **Respira**, no canto de baixo de qualquer tela dos adultos.
2. Leia a frase para dizer ao seu filho e toque em **Respirar 1 minuto**.
3. Depois, escolha o que ele pode estar tentando dizer: o app mostra um caminho, uma frase e uma técnica do Almanaque.

### Nossos 30 dias
Perfil → **Nossos 30 dias** (ou Minha jornada). Mostra o que a família registrou no último mês e pergunta o que você quer levar para o próximo. **Gerar imagem** cria uma imagem só com os números, sem nomes, para guardar ou compartilhar.

### Vender o app

Passo a passo completo em `VENDER.md`: gerar o zip (`python3 build_site.py`), subir na Hostinger, criar `licenca/config.php`, ligar o webhook da Hotmart e fazer uma compra de teste. Para atender clientes (aparelho perdido, cortesia, bloqueio), use `licenca/admin.php`.

### Idiomas (PT, ES, EN)

Os textos das telas ficam em `i18n/textos.tsv`, uma linha por texto: português, espanhol e inglês, separados por TAB. `{}` marca uma parte que muda (nome, número). Para corrigir ou incluir uma tradução, edite o TSV e rode `python3 i18n/gera.py`: ele refaz `i18n-es.js`, `i18n-en.js` e `i18n-pad.js`. Para achar textos novos sem tradução, rode `python3 i18n/extrai.py index.html ciencia.js saida.json` e compare com o TSV.

Os números de emergência por país ficam em `PAISES`, em `ciencia.js`. Confira cada número na fonte oficial antes de vender no país.
