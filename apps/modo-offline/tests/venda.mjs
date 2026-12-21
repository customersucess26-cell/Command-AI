// Teste do sistema de venda (Hotmart + porteiro + página de entrada) num servidor PHP local.
// Uso: python3 build_site.py && node tests/venda.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, cpSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '..', '..', 'modo-offline-site');
const dir = mkdtempSync(join(tmpdir(), 'tb-venda-'));
cpSync(site, dir, { recursive: true });
const HOT = 'hottok-de-teste-123', SENHA = 'senha-admin-de-teste';
writeFileSync(join(dir, 'licenca', 'config.php'), `<?php return ['hottok'=>'${HOT}','produtos'=>['999'],'max_aparelhos'=>3,'segredo'=>str_repeat('x9',20),'admin_senha'=>'${SENHA}','banco'=>'sqlite:'.__DIR__.'/../dados/acesso.sqlite','banco_usuario'=>null,'banco_senha'=>null,'link_compra'=>'https://pay.hotmart.com/TESTE','email_suporte'=>'suporte@exemplo.com.br'];`);
const port = 8700 + Math.floor(Math.random() * 200), B = `http://127.0.0.1:${port}/`;
const php = spawn('php', ['-S', `127.0.0.1:${port}`, join(here, 'roteador-hostinger.php')], { cwd: dir, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 700));

let falhas = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { falhas++; console.log('FALHOU ', m); } else console.log('ok     ', m); };
// Lê sempre o corpo inteiro (evita conexões penduradas entre um teste e outro).
const req = async (p, o = {}) => { const r = await fetch(B + p, { redirect: 'manual', ...o }); const t = await r.text(); return { status: r.status, headers: r.headers, text: async () => t, json: async () => JSON.parse(t) }; };
const jar = () => { let c = ''; return { h: () => (c ? { cookie: c } : {}), set: r => { const s = r.headers.get('set-cookie'); if (s) c = s.split(';')[0]; } }; };
const hook = (ev, email, tr, prod = '999', tok = HOT) => req('licenca/hotmart.php', { method: 'POST', headers: { 'content-type': 'application/json', 'x-hotmart-hottok': tok }, body: JSON.stringify({ event: ev, version: '2.0.0', data: { buyer: { email }, purchase: { transaction: tr, status: ev === 'PURCHASE_APPROVED' ? 'APPROVED' : 'REFUNDED' }, product: { id: Number(prod) } } }) });
const entrar = (j, email, codigo) => req('licenca/entrar.php', { method: 'POST', headers: { 'content-type': 'application/json', ...j.h() }, body: JSON.stringify({ email, codigo }) }).then(async r => { j.set(r); return { s: r.status, j: await r.json() }; });

try {
  let r = await req(''); ok(r.status === 302 && r.headers.get('location').endsWith('/entrar.html'), 'sem acesso: app manda para a página de entrada');
  r = await req('situacoes.js'); ok(r.status === 401, 'sem acesso: conteúdo do app bloqueado (401)');
  r = await req('entrar.html'); ok(r.status === 200, 'página de entrada é pública');
  r = await req('licenca/config.php'); ok(r.status === 403, 'config.php protegido');
  r = await req('dados/acesso.sqlite'); ok(r.status === 403, 'banco protegido');
  r = await req('porteiro.php?f=../licenca/config.php'); ok(r.status === 404, 'porteiro recusa caminho para fora');
  r = await req('porteiro.php?f=licenca/lib.php'); ok(r.status === 404, 'porteiro não entrega PHP');
  r = await hook('PURCHASE_APPROVED', 'Ana@Exemplo.com', 'HP123456789', '999', 'errado'); ok(r.status === 401, 'webhook com hottok errado é recusado');
  r = await hook('PURCHASE_APPROVED', 'ana@exemplo.com', 'HP000000001', '555'); ok((await r.json()).ignorado === 'outro produto', 'webhook de outro produto é ignorado');
  r = await hook('PURCHASE_APPROVED', 'Ana@Exemplo.com', 'HP123456789'); ok((await r.json()).situacao === 'ativo', 'compra aprovada libera');
  r = await hook('PURCHASE_APPROVED', 'Ana@Exemplo.com', 'HP123456789'); ok(r.status === 200, 'webhook repetido não quebra');
  const a = jar();
  let e = await entrar(a, 'ana@exemplo.com', 'HP999999999'); ok(e.s === 404, 'código errado não entra');
  e = await entrar(a, ' ANA@exemplo.com ', 'hp 123456789'); ok(e.j.ok, 'e-mail e código certos entram (maiúsculas e espaços tolerados)');
  r = await req('', { headers: a.h() }); const html = await r.text(); ok(r.status === 200 && html.includes('content="licenca/"'), 'com acesso: app abre');
  r = await req('ilu-jornada.jpg', { headers: a.h() }); ok(r.status === 200 && r.headers.get('content-type') === 'image/jpeg', 'com acesso: imagens chegam');
  r = await req('licenca/entrar.php?status', { headers: a.h() }); ok((await r.json()).email === 'an•@exemplo.com', 'status mostra e-mail mascarado');
  const b = jar(), c = jar(), d = jar();
  ok((await entrar(b, 'ana@exemplo.com', 'HP123456789')).j.ok && (await entrar(c, 'ana@exemplo.com', 'HP123456789')).j.ok, '2º e 3º aparelhos entram');
  e = await entrar(d, 'ana@exemplo.com', 'HP123456789'); ok(e.s === 409, '4º aparelho é recusado');
  r = await req('licenca/sair.php', { method: 'POST', headers: c.h() }); ok((await r.json()).ok, 'sair libera a vaga');
  e = await entrar(d, 'ana@exemplo.com', 'HP123456789'); ok(e.j.ok, 'vaga liberada pode ser usada');
  r = await req('', { headers: c.h() }); ok(r.status === 302, 'aparelho desconectado perde o acesso');
  await hook('PURCHASE_REFUNDED', 'ana@exemplo.com', 'HP123456789');
  r = await req('', { headers: a.h() }); ok(r.status === 302, 'reembolso bloqueia o acesso');
  e = await entrar(jar(), 'ana@exemplo.com', 'HP123456789'); ok(e.s === 403, 'compra reembolsada não entra de novo');
  r = await req('', { headers: { cookie: 'tb_acesso=' + 'a'.repeat(32) + '.' + 'b'.repeat(64) } }); ok(r.status === 302, 'cookie falsificado não entra');
  r = await req('licenca/admin.php', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'acao=entrar&senha=errada' }); ok((await r.text()).includes('Senha incorreta'), 'admin recusa senha errada');
  // Navegador de verdade: entrar pela página e abrir o app
  const { chromium } = require('playwright');
  await hook('PURCHASE_APPROVED', 'bia@exemplo.com', 'HP555000111');
  const br = await chromium.launch(); const pg = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errs = []; pg.on('pageerror', x => errs.push(x.message));
  await pg.goto(B); ok(pg.url().endsWith('/entrar.html'), 'navegador: sem acesso cai na entrada');
  await pg.waitForTimeout(400); ok((await pg.getAttribute('#lc', 'href')) === 'https://pay.hotmart.com/TESTE', 'navegador: link de compra vem do config');
  await pg.fill('#em', 'bia@exemplo.com'); await pg.fill('#cd', 'HP555000111');
  await Promise.all([pg.waitForURL(u => !u.toString().includes('entrar')), pg.click('#bt')]).catch(() => {});
  await pg.waitForTimeout(1500); await pg.screenshot({ path: join(tmpdir(), 'tb-venda-app.png') });
  ok(await pg.$('#p-boasvindas, #p-inicio') !== null && !pg.url().includes('entrar'), 'navegador: depois de entrar, o app abre');
  ok(errs.length === 0, 'navegador: sem erros de JavaScript ' + errs.slice(0, 2).join(' | '));
  await br.close();
  let tentativas = 0; for (let i = 0; i < 10; i++) { const x = await entrar(jar(), 'x@y.com', 'HP0000000'); if (x.s === 429) tentativas++; }
  ok(tentativas > 0, 'limite de tentativas por IP funciona');
} catch (x) { falhas++; console.log('FALHOU  erro inesperado:', x.message); }
php.kill();
console.log(`\n${n - falhas} de ${n} verificações do sistema de venda passaram.`);
process.exit(falhas ? 1 : 0);
