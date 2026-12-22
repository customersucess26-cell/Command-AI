// Teste de regressão do Modo Offline (Playwright, sem dependências do projeto).
// Uso: node tests/regressao.mjs [caminho-do-html]   (padrão: index.html; serve a pasta do app num servidor local)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const alvo = resolve(process.argv[2] || join(here, '..', 'index.html'));
const raiz = dirname(alvo), pagina = basename(alvo);
const tipos = { '.css': 'text/css', '.woff2': 'font/woff2', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const srv = createServer(async (q, r) => {
  try { const p = join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || pagina); const b = await readFile(p); r.writeHead(200, { 'content-type': tipos[extname(p)] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const url = `http://localhost:${srv.address().port}/${pagina}`;

const res = []; let falhas = 0;
async function caso(nome, fn) { try { await fn(); res.push(['ok', nome]); } catch (e) { falhas++; res.push(['FALHOU', nome, String(e.message || e).split('\n')[0]]); } const r = res[res.length - 1]; console.log(r[0].padEnd(7), r[1], r[2] ? '→ ' + r[2] : ''); }
const ok = (c, m) => { if (!c) throw new Error(m); };

const browser = await chromium.launch();
const erros = [];
async function nova(vp = { width: 390, height: 844 }, locale = 'pt-BR') {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale });
  ctx.setDefaultTimeout(4000);
  const pg = await ctx.newPage();
  pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(url); await pg.waitForTimeout(300);
  return pg;
}
const estado = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('tempobom.v3') || 'null'));
const semRolagemLateral = async pg => ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'rolagem lateral');

// 1. Capa, consentimento e onboarding com família real
const pg = await nova();
await caso('Capa aparece e o botão Começar abre o consentimento', async () => {
  ok(await pg.isVisible('#wStart'), 'sem botão Começar');
  await pg.click('#wStart'); await pg.waitForTimeout(250);
  ok(await pg.isVisible('#fX'), 'onboarding não abriu');
  ok(await pg.isDisabled('#oN'), 'continuar deveria estar bloqueado sem consentimento');
});
await caso('Consentimento obrigatório libera o próximo passo', async () => {
  await pg.check('#o1'); ok(await pg.isDisabled('#oN'), 'só uma caixa não deveria liberar');
  await pg.check('#o2'); ok(!(await pg.isDisabled('#oN')), 'não liberou');
  await pg.click('#oN'); await pg.waitForTimeout(150);
  const s = await estado(pg); ok(s.familia.consent && s.familia.consent.lgpd, 'consentimento não salvo'); ok(s.iaCtx === false, 'IA deveria ser opcional e desligada');
});
await caso('Cadastro de filhos, dificuldades e Mapa da Família', async () => {
  await pg.click('[data-ob="real"]');
  await pg.fill('#okN', 'Bia'); await pg.selectOption('#okA', '4'); await pg.click('[data-oi="arte"]'); await pg.click('#okAdd');
  await pg.fill('#okN', 'Duda'); await pg.selectOption('#okA', '15'); await pg.click('#okAdd');
  await pg.click('#oN');
  await pg.click('[data-od="celular"]'); await pg.click('[data-od="tvbirra"]');
  await pg.selectOption('#oP', 'tvbirra'); await pg.click('#oN');
  await pg.click('[data-om="Hora de dormir"]'); await pg.selectOption('#oC', 'as vezes'); await pg.click('[data-oo="Menos brigas"]'); await pg.click('#oN');
  await pg.waitForTimeout(150);
  ok((await pg.textContent('#xT')) === 'Mapa da Família', 'mapa não apareceu');
  const s = await estado(pg);
  ok(s.v === 4 && !s.example && s.kids.length === 2, 'família real não gravada');
  ok(s.familia.feito && s.familia.prioridade === 'tvbirra', 'prioridade não gravada');
  ok(s.kids[0].interesses.includes('arte'), 'interesses não gravados');
  ok(s.tasks[s.kids[0].id].length > 0, 'rotina modelo não criada');
});
await caso('Mapa leva à situação prioritária com etapas 1 a 8', async () => {
  await pg.click('#xB [data-sit="tvbirra"]'); await pg.waitForTimeout(100);
  const n = await pg.$$eval('#xB .stp', e => e.length); ok(n === 8, 'etapas: ' + n);
  await pg.click('[data-start="tvbirra"]'); await pg.waitForTimeout(100);
  ok((await pg.textContent('#xT')) === 'Minha jornada', 'jornada não abriu');
  const s = await estado(pg); ok(s.planos.length === 1 && s.planos[0].st === 'ativo', 'plano não criado');
});
await caso('Ação diária do plano e diário de reflexões', async () => {
  await pg.check('[data-dia]'); await pg.waitForTimeout(80);
  await pg.fill('#jDi', 'Hoje ele desligou a TV sem chorar.'); await pg.click('#jDs'); await pg.waitForTimeout(80);
  const s = await estado(pg); ok(Object.keys(s.planos[0].dias).length === 1, 'ação não marcada'); ok(s.diario.length === 1, 'reflexão não salva');
});
await caso('Escape fecha a sobreposição e as telas não rolam para o lado', async () => {
  await pg.keyboard.press('Escape'); ok(await pg.isHidden('#fX'), 'não fechou'); await semRolagemLateral(pg);
});
await caso('Espaço dos pais: 4 áreas e Central com filtros e busca', async () => {
  await pg.goto(url + '#pais'); await pg.waitForTimeout(200);
  ok((await pg.$$('#pTiles [data-tile]')).length === 4, 'faltam áreas');
  await pg.click('[data-tile="ajuda"]'); await pg.waitForTimeout(100);
  const ids = () => pg.$$eval('#cL [data-sit]', e => e.map(x => x.dataset.sit));
  await pg.click('[data-cf="a"]'); const peq = await ids();
  await pg.click('[data-cf="d"]'); const ado = await ids();
  ok(peq.includes('tvbirra') && !ado.includes('tvbirra') && ado.includes('adofechado') && !peq.includes('adofechado'), 'filtro de idade');
  await pg.click('[data-cf="todas"]'); ok((await ids()).length === 23, 'deveriam ser 23 situações');
  await pg.click('[data-cc="telas"]');
  const tel = await pg.$$eval('#cL [data-sit]', e => e.map(x => x.dataset.sit)); ok(tel.includes('celular') && !tel.includes('mente'), 'filtro de tema');
  await pg.click('[data-cc="todas"]'); await pg.fill('#cq', 'meu filho vive no tiktok');
  const b = await pg.$$eval('#cL [data-sit]', e => e.map(x => x.dataset.sit)); ok(b[0] === 'celular' || b[0] === 'redes', 'busca por sinônimo: ' + b[0]);
});
await caso('Busca com palavras de risco mostra o protocolo de segurança', async () => {
  await pg.fill('#cq', 'acho que ela está se cortando'); await pg.waitForTimeout(50);
  ok(await pg.isVisible('#cR .riskc'), 'alerta não apareceu');
  await pg.click('#cR [data-risk]'); await pg.waitForTimeout(80);
  const t = await pg.textContent('#shB'); ok(t.includes('188') && t.includes('192'), 'contatos ausentes');
  await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape');
});
await caso('Sem IA conectada: assistente grátis responde com o conteúdo do app, sem simular IA', async () => {
  const nota = await pg.textContent('#cNote'); ok(nota.includes('conteúdo do próprio app'), 'nota não explica o assistente do app');
  await pg.fill('#cTxt', 'Meu filho não larga o celular'); await pg.click('#cBtn'); await pg.waitForTimeout(100);
  ok(await pg.isVisible('#cMsgs .bub.app'), 'resposta do app ausente');
  const t = await pg.textContent('#cMsgs .bub.app'); ok(t.includes('Isso parece com') && t.includes('não é IA'), 'resposta sem situação ou sem rótulo');
  ok(!(await pg.$('#cMsgs .aitag:text("Gerado por IA")')), 'não pode haver resposta de IA');
});
await caso('Mensagem de risco no chat mostra contatos sem depender da IA', async () => {
  await pg.fill('#cTxt', 'ele disse que quer morrer'); await pg.click('#cBtn'); await pg.waitForTimeout(100);
  const t = await pg.textContent('#cMsgs .bub.seg'); ok(t.includes('Ligar 188'), 'sem contato 188');
});
await caso('Minha IA: chave própria (ChatGPT) responde no chat e a chave não vai para os dados exportados', async () => {
  let corpo = null;
  await pg.route('https://api.openai.com/**', async r => { corpo = r.request().postDataJSON(); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ choices: [{ message: { content: 'Resposta de teste da IA.' } }] }) }); });
  await pg.goto(url + '#perfil'); await pg.waitForTimeout(100);
  await pg.click('#pfMenu button:has-text("Minha IA")'); await pg.check('input[name=iaP][value=openai]');
  await pg.fill('#iaK', 'sk-teste-123'); await pg.click('#iaT'); await pg.waitForTimeout(300);
  ok(await pg.isHidden('#shade'), 'não conectou');
  await pg.goto(url + '#pais'); await pg.waitForTimeout(100);
  await pg.fill('#cTxt', 'A Bia faz birra quando desligo a TV'); await pg.click('#cBtn'); await pg.waitForTimeout(400);
  ok((await pg.textContent('#cMsgs')).includes('Resposta de teste da IA.'), 'resposta da IA não apareceu');
  ok(corpo && corpo.messages[0].role === 'system' && !JSON.stringify(corpo).includes('Bia'), 'nome do filho foi enviado à IA');
  ok(!JSON.stringify(await estado(pg)).includes('sk-teste-123'), 'chave vazou para os dados do app');
  await pg.goto(url + '#perfil'); await pg.click('#pfMenu button:has-text("Minha IA")'); await pg.click('#iaR');
  ok(await pg.evaluate(() => !localStorage.getItem('tempobom.ia')), 'chave não foi apagada');
  await pg.unroute('https://api.openai.com/**'); await pg.keyboard.press('Escape'); await pg.goto(url + '#pais'); await pg.waitForTimeout(100);
});
await caso('Almanaque com 8 partes, nível de evidência e referências com selo de conferência', async () => {
  await pg.click('[data-tile="alm"]'); await pg.waitForTimeout(100);
  await pg.click('#alm-space summary');
  const h4 = await pg.$$eval('#alm-space h4', e => e.map(x => x.textContent)); ok(h4.length === 8, 'partes: ' + h4.length);
  ok(await pg.isVisible('#alm-space .evd.Moderada'), 'nível ausente');
  ok((await pg.$$('#alm-space .vf')).length > 0, 'selo de conferência ausente');
  await pg.fill('#aq', 'medo'); ok((await pg.$$('#aL details')).length > 0, 'busca vazia');
  await pg.keyboard.press('Escape');
});
await caso('Modo filho: 3 missões da idade, "Como foi?" sem pontos', async () => {
  await pg.goto(url + '#filho'); await pg.waitForTimeout(150);
  const n = await pg.$$eval('#fiBody .mis', e => e.length); ok(n === 3, 'missões: ' + n);
  await pg.click('#fiBody [data-fiz]'); await pg.click('[data-como="Gostei muito"]'); await pg.waitForTimeout(80);
  const s = await estado(pg); ok(s.missoesFeitas.length === 1, 'missão não registrada');
  ok(!/pontos:|ranking/i.test(await pg.textContent('#p-filho')), 'não deve haver pontos');
  await pg.click('#fiLib'); await pg.selectOption('[data-mf="amb"]', 'fora'); await pg.waitForTimeout(80);
  ok((await pg.textContent('#shB')).includes('ideias'), 'biblioteca sem filtro'); await pg.keyboard.press('Escape');
});
await caso('Evolução da família: termômetro semanal salvo, sem nota para as crianças', async () => {
  await pg.goto(url + '#evolucao'); await pg.waitForTimeout(120);
  await pg.click('#evSeg [data-t="familia"]'); await pg.click('[data-ind="conflitos"][data-v="4"]'); await pg.waitForTimeout(60);
  const s = await estado(pg); ok(Object.values(s.semanal)[0].conflitos === 4, 'termômetro não salvo');
  ok((await pg.textContent('#evBody')).includes('própria família'), 'falta aviso de comparação consigo mesma');
});
await caso('Plano de mídia v2 salva regras por filho e compromissos dos adultos', async () => {
  await pg.goto(url + '#perfil'); await pg.waitForTimeout(100);
  await pg.click('#pfMenu button:has-text("Plano de mídia")');
  await pg.locator('#shB details summary').first().click();
  await pg.locator('#shB [data-f="dormir"]').first().selectOption('120');
  await pg.locator('#shB [data-pais]').first().check(); await pg.waitForTimeout(60);
  const s = await estado(pg); const id = s.kids[0].id; ok(s.midia[id].dormir === '120' && s.midia._pais.length === 1, 'mídia não salva');
  await pg.keyboard.press('Escape');
});
await caso('Privacidade: PIN trava o Espaço dos pais e exportação gera arquivo', async () => {
  await pg.click('#pfMenu button:has-text("Privacidade")');
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#pvE')]); ok(/modo-offline-dados/.test(dl.suggestedFilename()), 'download');
  await pg.fill('#pvP', '1234'); await pg.click('#pvS'); await pg.waitForTimeout(150);
  const s = await estado(pg); ok(s.pin && s.pin.h && s.pin.h.length === 64 && !JSON.stringify(s.pin).includes('1234'), 'PIN em texto puro ou ausente');
  await pg.reload(); await pg.goto(url + '#pais'); await pg.waitForTimeout(200);
  ok(await pg.isVisible('#pLock') && await pg.isHidden('#pTiles'), 'não travou');
  await pg.fill('#pPin', '0000'); await pg.click('#pUn'); ok(await pg.isVisible('#pLock'), 'PIN errado abriu');
  await pg.fill('#pPin', '1234'); await pg.click('#pUn'); await pg.waitForTimeout(60); ok(await pg.isVisible('#pTiles'), 'PIN certo não abriu');
});
await caso('Revogar consentimento apaga tudo e volta para a capa', async () => {
  await pg.goto(url + '#perfil'); await pg.waitForTimeout(80);
  await pg.click('#pfMenu button:has-text("Privacidade")'); await pg.click('#pvX'); await pg.click('#pvX'); await pg.waitForTimeout(150);
  const s = await estado(pg); ok(s.example && !s.familia.feito && !s.pin, 'não apagou');
});

// 2. Família de exemplo, regressão das funções antigas
const p2 = await nova({ width: 375, height: 667 });
await caso('Família de exemplo: banner de dados fictícios e plano de exemplo', async () => {
  await p2.click('#wStart'); await p2.check('#o1'); await p2.check('#o2'); await p2.click('#oN'); await p2.click('[data-ob="ex"]'); await p2.waitForTimeout(100);
  await p2.click('#xB [data-home]'); await p2.waitForTimeout(150);
  ok(await p2.isVisible('#p-inicio .exbar'), 'banner de exemplo ausente');
  await semRolagemLateral(p2);
});
await caso('Funções anteriores continuam: tarefa, check-in, timer, metas, almanaque e plano de 4 semanas', async () => {
  await p2.click('#today .tli'); await p2.waitForTimeout(80);
  await p2.click('#moods [data-m="sol"]'); await p2.waitForTimeout(80);
  await p2.goto(url + '#metas'); await p2.waitForTimeout(80); ok((await p2.$$('#goals > *')).length > 0, 'metas sumiram');
  await p2.goto(url + '#pais'); await p2.waitForTimeout(80);
  await p2.click('[data-tile="alm"]'); await p2.click('#aT2'); ok(await p2.isVisible('#aPl'), 'plano de 4 semanas');
  await p2.keyboard.press('Escape');
  await p2.goto(url + '#agenda'); await p2.waitForTimeout(80); ok((await p2.$$('#agList .slot')).length > 0, 'agenda vazia');
});
await caso('Jornada do exemplo mostra acompanhamento do dia 3 pendente e salva respostas', async () => {
  await p2.goto(url + '#pais'); await p2.click('[data-tile="jornada"]'); await p2.waitForTimeout(80);
  await p2.click('[data-ac][data-d="3"]'); await p2.check('input[name=aS][value=pouco]'); await p2.fill('#aF', 'Aviso de 10 minutos'); await p2.click('#aOk'); await p2.waitForTimeout(80);
  const s = await estado(p2); ok(s.planos[0].acomp['3'].s === 'pouco', 'acompanhamento não salvo');
  await p2.click('[data-rev]'); await p2.fill('#rvO', 'Menos brigas no jantar'); await p2.click('#rvOk'); await p2.waitForTimeout(80);
  ok((await estado(p2)).revisoes.length === 1, 'revisão não salva');
});
await caso('Situações novas: busca encontra luto, bullying, sono e esgotamento', async () => {
  await p2.goto('about:blank'); await p2.goto(url + '#pais'); await p2.waitForTimeout(80); await p2.click('[data-tile="ajuda"]'); await p2.waitForTimeout(80);
  await p2.click('[data-cf="todas"]');
  for (const [q, id] of [['meu avô morreu', 'luto'], ['estão zoando meu filho na escola', 'bullying'], ['não quer dormir na cama', 'dormir'], ['estou exausta', 'esgotado'], ['vamos nos divorciar', 'separacao'], ['vai nascer um bebê', 'irmaonovo'], ['tem medo de tudo', 'medo']]) {
    await p2.fill('#cq', q); await p2.waitForTimeout(40);
    const b = await p2.$$eval('#cL [data-sit]', e => e.map(x => x.dataset.sit)); ok(b.slice(0, 2).includes(id), `"${q}" deu ${b.slice(0, 3)}`);
  }
  await p2.fill('#cq', 'luto'); await p2.waitForTimeout(40); await p2.click('#cL [data-sit="luto"]'); await p2.waitForTimeout(80);
  const t = await p2.textContent('#xB'); ok(t.includes('O que a pesquisa diz') && t.includes('aguarda revisão profissional'), 'situação luto incompleta');
  await p2.keyboard.press('Escape');
});
await caso('Respira: botão visível fora do Modo filho, 3 etapas e registro da pausa', async () => {
  await p2.goto('about:blank'); await p2.goto(url + '#inicio'); await p2.waitForTimeout(80); ok(await p2.isVisible('#respBtn'), 'botão Respira não aparece');
  const antes = (await estado(p2)).respira.length;
  await p2.click('#respBtn'); ok(await p2.isVisible('#fResp'), 'Respira não abriu');
  await p2.click('[data-rs="1"]'); ok(await p2.isVisible('#rsBall'), 'sem respiração');
  await p2.click('[data-rs="2"]'); await p2.click('[data-rso="sentir"]');
  ok((await p2.textContent('#rsA')).includes('Técnica'), 'sem técnica sugerida');
  const s = await estado(p2); ok(s.respira.length === antes + 1 && s.respira[0].m === 'sentir', 'pausa não registrada');
  await p2.click('[data-rs="3"]'); await p2.click('[data-rs-x]'); ok(await p2.isHidden('#fResp'), 'não fechou');
  await p2.goto(url + '#filho'); await p2.waitForTimeout(80); ok(await p2.isHidden('#respBtn'), 'Respira aparece no Modo filho');
});
await caso('Nossos 30 dias: mostra só dados reais e guarda o próximo passo', async () => {
  await p2.goto('about:blank'); await p2.goto(url + '#pais'); await p2.waitForTimeout(80); await p2.click('[data-tile="jornada"]'); await p2.waitForTimeout(80);
  await p2.click('[data-retro]'); await p2.waitForTimeout(80);
  const t = await p2.textContent('#xB'); ok(t.includes('Nossos 30 dias'), 'retrospectiva não abriu');
  if (t.includes('poucos registros')) return;
  ok(t.includes('Pausas com o Respira'), 'pausa do Respira não contada');
  await p2.fill('#rtT', 'Mais tempo especial'); await p2.click('#rtOk'); await p2.waitForTimeout(80);
  ok((await estado(p2)).retros[0].t === 'Mais tempo especial', 'próximo mês não guardado');
  await p2.keyboard.press('Escape');
});
await caso('Migração: dados v3 antigos são aceitos e convertidos para v4', async () => {
  await p2.evaluate(() => { const s = JSON.parse(localStorage.getItem('tempobom.v3')); s.v = 3; delete s.familia; delete s.planos; s.chat = [{ role: 'user', content: 'oi' }]; localStorage.setItem('tempobom.v3', JSON.stringify(s)); });
  await p2.reload(); await p2.waitForTimeout(200);
  const s = await estado(p2); ok(s.v === 4 && Array.isArray(s.planos) && s.chat[0].ts, 'não migrou');
});

// 3. Vitrine em tela larga
const p3 = await nova({ width: 1600, height: 1000 });
await caso('Vitrine em tela larga mostra todas as telas, inclusive Modo filho', async () => {
  const vis = await p3.$$eval('[data-p]', e => e.filter(x => !x.hidden).length); ok(vis >= 9, 'telas visíveis: ' + vis);
});

// 4. Idiomas e emergência por país
await caso('Idioma: navegador em espanhol abre em espanhol, com emergência do país e troca para inglês', async () => {
  const p4 = await nova({ width: 390, height: 844 }, 'es-MX');
  ok((await p4.textContent('#wStart')).includes('Activar el modo offline'), 'capa não ficou em espanhol');
  ok(await p4.evaluate(() => document.documentElement.lang === 'es' && IDIOMA.pais === 'MX'), 'idioma ou país errado');
  const cs = await p4.evaluate(() => contatosPais(null).map(c => c[0]));
  ok(cs.includes('911') && !cs.includes('188'), 'contatos do México errados: ' + cs.join(','));
  await p4.click('.lgq [data-lgq="en"]'); await p4.waitForLoadState(); await p4.waitForTimeout(400);
  ok((await p4.textContent('#wStart')).includes('Turn on offline mode'), 'não trocou para inglês');
  const sv = await p4.evaluate(() => JSON.parse(localStorage.getItem('modooffline.idioma')));
  ok(sv.l === 'en', 'idioma não salvo');
  await p4.click('.lgq [data-lgq="pt"]'); await p4.waitForLoadState(); await p4.waitForTimeout(400);
  ok((await p4.textContent('#wStart')).includes('Ativar o modo offline'), 'não voltou ao português');
  await p4.context().close();
});
await caso('Idioma: país fora da lista usa número geral e o Brasil mantém CVV, SAMU e Disque 100', async () => {
  const p5 = await nova({ width: 390, height: 844 }, 'fr-FR');
  ok(await p5.evaluate(() => IDIOMA.lang === 'en' && IDIOMA.pais === 'XX'), 'padrão para outro idioma errado');
  ok(await p5.evaluate(() => contatosPais(null)[0][0] === '112'), 'sem número geral');
  await p5.evaluate(() => IDIOMA.trocar('pt', 'BR')); await p5.waitForLoadState(); await p5.waitForTimeout(400);
  const cs = await p5.evaluate(() => contatosPais(null).map(c => c[0]));
  ok(['188', '192', '190', '100'].every(n => cs.includes(n)), 'Brasil sem os números de sempre');
  await p5.context().close();
});

ok(true);
await browser.close(); srv.close();
if (erros.length) { falhas++; res.push(['FALHOU', 'Erros de JavaScript na página', erros.slice(0, 3).join(' | ')]); }
if (erros.length) console.log('FALHOU  Erros de JavaScript na página →', erros.slice(0, 3).join(' | '));
console.log(`\n${res.length - falhas} de ${res.length} verificações passaram (${basename(alvo)}).`);
process.exit(falhas ? 1 : 0);
