// Tempo Bom: servidor da Orientadora com IA.
// - A chave da API fica só aqui, na variável de ambiente ANTHROPIC_API_KEY (nunca no HTML ou JS do app).
// - Sem chave configurada, responde 503 "integração pendente": o app mostra esse estado e não simula respostas.
// - Não grava o conteúdo das conversas em log nem em disco.
// - Faz triagem de risco no servidor (mesma lista do app, em ../ciencia.js) e devolve as categorias encontradas.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, '..');
// Reaproveita os dados do app (scripts clássicos) sem duplicar a lista de risco nem os nomes das técnicas.
const dados = runInNewContext(
  readFileSync(join(app, 'ciencia.js'), 'utf8') + '\n' + readFileSync(join(app, 'almanaque.js'), 'utf8') + '\n;({RISCO, CONTATOS, ALM})'
);
const RISCO = dados.RISCO, TECNICAS = dados.ALM.map(a => a.t);

const PORTA = +process.env.PORT || 8787;
const ORIGENS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const LIMITE = { janelaMs: 10 * 60 * 1000, max: +process.env.RATE_MAX || 20 };
const MAX_MSGS = 16, MAX_CHARS = 1500, MAX_CORPO = 40_000;
const MODELO = process.env.TEMPO_BOM_MODEL || 'claude-opus-5-5';

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const riscos = txt => { const n = ' ' + norm(txt) + ' '; return RISCO.filter(r => r.p.some(p => n.includes(p))).map(r => r.k); };

export function sistema(c = {}) {
  const idade = Number.isInteger(c.idade) && c.idade >= 2 && c.idade <= 18 ? c.idade : null;
  const limpa = s => String(s || '').replace(/[\r\n]+/g, ' ').slice(0, 120);
  const foco = c.foco ? `; foco atual da família: ${limpa(c.foco)}` : '';
  const dif = Array.isArray(c.dificuldades) && c.dificuldades.length ? `; dificuldades relatadas: ${c.dificuldades.slice(0, 8).map(limpa).join(', ')}` : '';
  return `Você é a orientadora parental do app Tempo Bom, numa conversa com um pai, mãe ou cuidador no Brasil. Baseie-se em abordagens de parentalidade estudadas (programas de treinamento de pais como PCIT, Incredible Years e Triple P, Soluções Colaborativas e Proativas, coaching emocional, SPACE para ansiedade, entrevista motivacional), sem exagerar a força da evidência e sem dizer "cientificamente comprovado".
Como conduzir: acolha primeiro, sem julgar. Faça no máximo uma pergunta por mensagem, só quando faltar informação importante. Com contexto suficiente, ofereça: o que pode estar por trás (como hipótese, nunca diagnóstico), 2 ou 3 frases prontas entre aspas e um passo concreto para esta semana. Quando fizer sentido, cite pelo nome uma técnica do Almanaque do app: ${TECNICAS.join('; ')}. Até 170 palavras, português do Brasil, texto simples sem markdown nem asteriscos.
Limites: não diagnostique, não indique nem ajuste medicamentos, não faça psicoterapia, não prometa resultados e não substitua avaliação profissional. Nada de punição física, humilhação, ameaças, castigos com telas ou competição entre irmãos. Se houver sinais de risco (suicídio, automutilação, abuso, violência, exploração on-line, bullying grave, transtorno alimentar), diga com cuidado para buscar ajuda agora: CVV 188, SAMU 192, 190, Disque 100 ou Conselho Tutelar; o app também mostra esses contatos. Se o problema for intenso ou durar semanas, sugira psicólogo ou pediatra. Se não souber, diga que não sabe.
Contexto (sem nomes): ${idade ? `criança ou adolescente de ${idade} anos` : 'idade não informada'}${foco}${dif}.`;
}

export function validar(corpo) {
  if (!corpo || !Array.isArray(corpo.mensagens)) return 'Formato inválido.';
  const m = corpo.mensagens;
  if (!m.length || m.length > MAX_MSGS) return `Envie de 1 a ${MAX_MSGS} mensagens.`;
  for (let i = 0; i < m.length; i++) {
    const x = m[i];
    if (!x || (x.role !== 'user' && x.role !== 'assistant') || typeof x.content !== 'string') return 'Mensagem inválida.';
    if (!x.content.trim() || x.content.length > MAX_CHARS) return `Cada mensagem deve ter até ${MAX_CHARS} caracteres.`;
    if (x.role !== (i % 2 ? 'assistant' : 'user')) return 'As mensagens devem alternar, começando pelo responsável.';
  }
  if (m[m.length - 1].role !== 'user') return 'A última mensagem deve ser do responsável.';
  return null;
}

const visitas = new Map();
function limitar(ip) {
  const agora = Date.now(), v = (visitas.get(ip) || []).filter(t => agora - t < LIMITE.janelaMs);
  v.push(agora); visitas.set(ip, v);
  if (visitas.size > 5000) for (const [k, l] of visitas) if (!l.some(t => agora - t < LIMITE.janelaMs)) visitas.delete(k);
  return v.length > LIMITE.max;
}

const cliente = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

async function responder(corpo) {
  const msg = await cliente.beta.messages.create({
    model: MODELO,
    max_tokens: 4000,
    system: sistema(corpo.contexto),
    messages: corpo.mensagens.map(m => ({ role: m.role, content: m.content })),
    output_config: { effort: 'low' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default'
  });
  if (msg.stop_reason === 'refusal') return { texto: 'Não consigo ajudar com esse pedido por aqui. Se houver risco a alguém, ligue 188 (CVV), 192 (SAMU) ou 190.' };
  const texto = msg.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
  return { texto: texto || 'Não consegui formular uma resposta agora. Tente reformular a pergunta.' };
}

function enviar(res, status, obj, origem) {
  const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  if (origem) { h['access-control-allow-origin'] = origem; h['vary'] = 'Origin'; }
  res.writeHead(status, h); res.end(JSON.stringify(obj));
}

export const servidor = createServer(async (req, res) => {
  const origem = req.headers.origin && ORIGENS.includes(req.headers.origin) ? req.headers.origin : null;
  if (req.headers.origin && !origem) return enviar(res, 403, { erro: 'Origem não autorizada.' });
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': origem || '', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600', vary: 'Origin' });
    return res.end();
  }
  if (req.method === 'GET' && req.url === '/api/saude') return enviar(res, 200, { ok: true, ia: !!cliente }, origem);
  if (req.method !== 'POST' || req.url !== '/api/orientadora') return enviar(res, 404, { erro: 'Não encontrado.' }, origem);
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limitar(ip)) return enviar(res, 429, { erro: 'Muitos pedidos seguidos. Tente de novo em alguns minutos.' }, origem);
  let bruto = '';
  for await (const parte of req) { bruto += parte; if (bruto.length > MAX_CORPO) return enviar(res, 413, { erro: 'Mensagem grande demais.' }, origem); }
  let corpo; try { corpo = JSON.parse(bruto); } catch { return enviar(res, 400, { erro: 'JSON inválido.' }, origem); }
  const inval = validar(corpo); if (inval) return enviar(res, 400, { erro: inval }, origem);
  const risco = riscos(corpo.mensagens[corpo.mensagens.length - 1].content);
  if (!cliente) return enviar(res, 503, { erro: 'Integração pendente: o servidor ainda não tem uma chave de IA configurada.', risco }, origem);
  try {
    const r = await responder(corpo);
    return enviar(res, 200, { ...r, risco }, origem);
  } catch (e) {
    // Registra só o tipo do erro, nunca o conteúdo da conversa.
    console.error('falha na IA:', e?.status || '', e?.name || 'erro');
    const st = e?.status === 429 ? 429 : 502;
    return enviar(res, st, { erro: st === 429 ? 'Serviço de IA ocupado. Tente de novo em instantes.' : 'Não consegui responder agora.', risco }, origem);
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  servidor.listen(PORTA, () => console.log(`Orientadora em http://localhost:${PORTA} · IA ${cliente ? 'configurada' : 'pendente (sem ANTHROPIC_API_KEY)'} · origens: ${ORIGENS.join(', ') || 'nenhuma'}`));
}
