"""Demonstração personalizada do modelo Ébano para a Estação Grill (Ponta Grossa).
Uso: python3 ferramentas/estacao/montar.py <dados.json> <pasta-fotos>
Lê o cardápio extraído da página de pedidos deles e gera sites/demo-estacao-grill."""
import json, os, re, shutil, sys, html
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = os.path.join(RAIZ, 'sites/restaurante-ebano')
DEST = os.path.join(RAIZ, 'sites/demo-estacao-grill')
dados = json.load(open(sys.argv[1]))
FOTOS = sys.argv[2]

if os.path.exists(DEST):
    shutil.rmtree(DEST)
shutil.copytree(BASE, DEST, ignore=shutil.ignore_patterns('*.png', '*.jpg', 'COMO-PERSONALIZAR.txt', 'admin'))
os.makedirs(f'{DEST}/img/pratos', exist_ok=True)

# ---------- cardápio ----------
cats = {c['nome'].strip(): c for c in dados['catalogo']['categorias'].values()}
def itens(nome):
    c = cats[nome]
    return sorted(c['itens'].values(), key=lambda x: int(x.get('ordem') or 0))

def limpa_nome(n):
    n = re.sub(r'\s+', ' ', n).strip()
    m = re.match(r'^(.*?)\s*-\s*(\d+\s*(?:unid\.?|peças|g|un)\.?)$', n, re.I)
    return (m.group(1).strip(), m.group(2).strip()) if m else (n, '')

def limpa_desc(d, extra):
    d = (d or '').replace('\r', '')
    partes = [p.strip(' -•\t') for p in d.split('\n') if p.strip(' -•\t')]
    d = ', '.join(partes) if len(partes) > 1 else (partes[0] if partes else '')
    d = re.sub(r'\s+', ' ', d).strip()
    if len(d) > 118:
        d = d[:118].rsplit(' ', 1)[0].rstrip(',.;') + '…'
    if extra:
        d = (extra + (' · ' + d if d else '')).strip()
    return d or 'Feito na hora.'

def preco(v):
    v = float(v)
    return str(int(v)) if v == int(v) else f'{v:.2f}'.replace('.', ',')

FOTO_DE = {}
for c in dados['catalogo']['categorias'].values():
    for it in c['itens'].values():
        u = it.get('foto_principal')
        if u: FOTO_DE[it['nome'].strip()] = str(it['id']) if False else u
arq_por_url = {}
for c in dados['catalogo']['categorias'].values():
    for it in c['itens'].values():
        u = it.get('foto_principal')
        if u and u not in arq_por_url:
            ext = os.path.splitext(u)[1]
            arq_por_url[u] = f"{it['id']}{ext}"
SUBST = {'Nigiri Salmão Especial - 4 unid.': 'Nigiri Flambado - 4 unid.', 'Sashimi Atum': 'Sashimi Salmão - 5 unid.'}

usadas = {}
def foto(nome):
    n = SUBST.get(nome.strip(), nome.strip())
    u = FOTO_DE[n]
    chave = 'f' + os.path.splitext(arq_por_url[u])[0]
    if chave not in usadas:
        im = Image.open(os.path.join(FOTOS, arq_por_url[u])).convert('RGB')
        w, h = im.size
        if w > 900: im = im.resize((900, round(h * 900 / w)), Image.LANCZOS)
        im.save(f'{DEST}/img/pratos/{chave}.jpg', quality=84, optimize=True, progressive=True)
        usadas[chave] = f'img/pratos/{chave}.jpg'
    return chave

def linha(it):
    n, extra = limpa_nome(it['nome'])
    return [foto(it['nome']), n, limpa_desc(it.get('descricao'), extra), preco(it['preco'])]

def lista(*nomes):
    return [linha(i) for nm in nomes for i in itens(nm)]

mais = lista('Mais Pedidos')
extra = [linha(i) for i in itens('Pokes') if i['nome'].startswith('Poke Cl')] + \
        [linha(i) for i in itens('Quentes') if 'Camarão' in i['nome']] + \
        [linha(i) for i in itens('Especiais Estação') if i['nome'].startswith('Uramaki Camarão')]
# o "Monte Seu Poke" dos mais pedidos é o mesmo poke da categoria; troca para não repetir foto
PRATOS = {
    'noite': (mais + extra)[:10],
    'combinados': lista('Combinados'),
    'especiais': lista('Especiais Estação'),
    'pokes': lista('Pokes', 'Temaki'),
    'rolls': lista('Uramaki - 10 unidades.', 'Hot Roll - 10 unid.'),
    'sashimi': lista('Sashimi', 'Nigiri'),
    'entradas': lista('Entradas'),
    'quentes': lista('Quentes'),
    'novidades': lista('Novidades Do Mês'),
}
BEBIDAS = [(re.sub(r'^Refrigerante ', '', re.sub(r'\s+', ' ', i['nome']).strip().rstrip('.')), preco(i['preco'])) for i in itens('Bebidas')]
TOTAL = len({i['nome'].strip() for c in dados['catalogo']['categorias'].values() for i in c['itens'].values()})

SECOES = [
    ('combinados', '<em>Combinados</em>', 'Do individual ao de 49 peças para dividir'),
    ('especiais', 'Especiais <em>Estação</em>', 'Maçaricados, flambados e finalizados na hora'),
    ('pokes', 'Pokes e <em>temakis</em>', 'Monte o seu ou escolha um clássico'),
    ('rolls', '<em>Rolls</em>', 'Uramakis e hot rolls, porções de 10 unidades'),
    ('sashimi', 'Sashimis e <em>nigiris</em>', 'Fatias de salmão e atum selecionados'),
    ('entradas', '<em>Entradas</em>', 'Para abrir o pedido'),
    ('quentes', 'Pratos <em>quentes</em>', 'Yakissobas no wok'),
    ('novidades', 'Novidades do <em>mês</em>', 'O que acabou de entrar no cardápio'),
]
NAV = ''.join(f'\n    <a href="#{i}">{re.sub("<.*?>", "", t)}</a>' for i, t, _ in SECOES) + '\n    <a href="#bebidas">Bebidas</a>'
blocos = ''.join(f'''
<section class="categoria" id="{i}"><div class="wrap">
  <div class="titulo"><h2 class="divide">{t}</h2><p>{s}</p></div>
  <div class="grade" data-cat="{i}"></div>
</div></section>
''' for i, t, s in SECOES)
beb = ''.join(f'<li><span>{html.escape(n)}</span><i></i><b>R$ {p}</b></li>' for n, p in BEBIDAS)
CARDAPIO = f'''<nav class="nav-cardapio" aria-label="Cardápio">
  <div class="wrap">{NAV}
  </div>
</nav>
{blocos}
<section class="categoria" id="bebidas" style="padding-bottom:110px"><div class="wrap">
  <div class="titulo"><h2 class="divide"><em>Bebidas</em></h2><p>Geladas, para acompanhar</p></div>
  <ul class="bebidas rv">{beb}</ul>
  <div class="pedir-online rv"><p>Prefere receber em casa? O delivery continua no mesmo lugar.</p><a class="btn btn-ouro magnetico" href="https://estacaogrillpg.uptecnologias.app.br/estacaogrillpg/pedidos" target="_blank" rel="noopener">Pedir pelo delivery</a></div>
</div></section>

'''

# ---------- fotos fixas ----------
shutil.copy(os.path.join(FOTOS, 'logo.png'), f'{DEST}/img/logo.png')
def recorta(nome_item, destino, lado=900):
    u = FOTO_DE[nome_item]; im = Image.open(os.path.join(FOTOS, arq_por_url[u])).convert('RGB')
    w, h = im.size
    (im.resize((lado, round(h * lado / w)), Image.LANCZOS) if w > lado else im).save(destino, quality=86, optimize=True, progressive=True)
recorta('Poke Clássico', f'{DEST}/img/pratos/hero.jpg')
recorta('Uramaki Filadélfia Especial - 10 unid.', f'{DEST}/img/ambiente.jpg')

# ---------- HTML ----------
p = f'{DEST}/index.html'
s = open(p).read()
def troca(a, b, n=1):
    global s
    assert s.count(a) >= 1, a[:80]
    s = s.replace(a, b) if n == 0 else s.replace(a, b, n)

troca('<title>Ébano | Alta Gastronomia</title>', '<title>Estação Grill | Sushi e cozinha oriental em Ponta Grossa</title>')
s = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Estação Grill, no Centro de Ponta Grossa: combinados, especiais maçaricados, pokes, temakis e yakissobas. Peça pelo delivery ou reserve a sua mesa.">', s)
s = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="Estação Grill · Ponta Grossa">', s)
s = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Os mais pedidos, o cardápio completo e reserva de mesa pelo WhatsApp.">', s)
s = re.sub(r'<meta property="og:image" content="[^"]*">\n', '', s)
s = re.sub(r'(<[^>]*data-cfg="nome"[^>]*>)Ébano<', r'\1Estação Grill<', s)
# logo no lugar do monograma e ao lado do nome no topo
s, n = re.subn(r'<svg class="mono".*?</svg>', '<img class="mono logo-cliente" src="img/logo.png" alt="Logo da Estação Grill" width="200" height="200">', s, count=1, flags=re.S)
assert n == 1
s = s.replace('<a class="marca" href="#inicio"><span', '<a class="marca" href="#inicio"><img class="marca-logo" src="img/logo.png" alt="" width="40" height="40"><span')
troca('aria-label="Risoto de cogumelos em prato de cerâmica"><img src="img/pratos/risoto-topo.jpg"', 'aria-label="Poke clássico com salmão, manga e crispy de couve"><img src="img/pratos/hero.jpg"')
troca('<a href="#vinhos">Vinhos</a>', '<a href="#bebidas">Bebidas</a>')
troca('<a href="#entradas">Cardápio</a>', '<a href="#combinados">Cardápio</a>')
s = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">Sushi, pokes e cozinha oriental no Centro de Ponta Grossa. Salmão cortado na hora, especiais maçaricados e combinados do individual ao de 49 peças, para comer aqui ou pedir em casa.</p>', s, flags=re.S)
troca('>Ver o menu da noite<', '>Ver os mais pedidos<')
troca('MENU DA NOITE<i></i>', 'OS MAIS PEDIDOS<i></i>')
troca('Dez pratos que assinam a nossa <em>cozinha</em>', 'Dez favoritos de quem pede na <em>Estação</em>')
troca('UMA JORNADA GASTRONÔMICA<br>EM UM AMBIENTE REQUINTADO', 'SALMÃO FRESCO, CORTADO NA HORA<br>NO CENTRO DE PONTA GROSSA')
s = re.sub(r'<p class="mf-texto">.*?</p>', '<p class="mf-texto">Cada peça é montada no momento do pedido. Arroz no ponto, salmão cortado na hora, maçarico e flor de sal no final, do jeito que chega à sua mesa ou à sua porta.</p>', s, flags=re.S)
troca('Vieiras · Trufas · Wagyu · Burrata · Polvo · Fondant · Vieiras · Trufas · Wagyu ·', 'Hot roll · Temaki · Sashimi · Poke · Joy · Uramaki · Yakissoba · Nigiri · Hot roll · Temaki ·')
troca('Alta gastronomia · Carta de vinhos · Menu da noite · Alta gastronomia ·', 'Estação Grill · Sushi · Poke · Cozinha oriental · Estação Grill · Sushi ·')
troca('<span>Sabores da noite</span>', '<span>Os destaques</span>')
s = re.sub(r'<nav class="nav-cardapio".*?(?=<svg class="arco")', CARDAPIO, s, flags=re.S)
# história: só o que é verdade
s = re.sub(r'<h2 class="divide rv-t">Conheça a nossa <em>história</em></h2>.*?<a class="btn btn-linha magnetico rv" href="#reserva">Reservar uma noite</a>',
  f'''<h2 class="divide rv-t">Sobre a <em>Estação</em></h2>
    <div class="linha-sub rv">Rua Doutor Paula Xavier, 854 · Centro</div>
    <p class="rv">A Estação Grill serve sushi e cozinha oriental no Centro de Ponta Grossa, no almoço e no jantar. Do combinado individual ao de 49 peças para dois, dos especiais maçaricados aos yakissobas no wok, tudo é montado na hora do pedido.</p>
    <div class="numeros rv"><div><b data-conta="{TOTAL}">{TOTAL}</b><span>itens no cardápio</span></div><div><b data-conta="49">49</b><span>peças no combinado para dois</span></div><div><b data-conta="7">7</b><span>dias por semana</span></div></div>
    <a class="btn btn-linha magnetico rv" href="#reserva">Reservar uma mesa</a>''', s, flags=re.S)
troca('alt="Mesa posta com taças de vinho e velas acesas"', 'alt="Uramaki Filadélfia Especial servido em prato escuro"')
troca('<option>19:00</option><option>19:30</option><option>20:00</option><option>20:30</option><option>21:00</option><option>21:30</option><option>22:00</option><option>22:30</option>',
      '<option>11:00</option><option>11:30</option><option>12:00</option><option>12:30</option><option>13:00</option><option>13:30</option><option selected>18:30</option><option>19:00</option><option>19:30</option><option>20:00</option><option>20:30</option><option>21:00</option><option>21:30</option>')
troca('<option>Jantar</option>', '<option>Almoço</option><option>Jantar</option>')
troca('<li><a href="#menu">Menu da noite</a></li><li><a href="#entradas">Entradas</a></li><li><a href="#principais">Pratos principais</a></li><li><a href="#sobremesas">Sobremesas</a></li><li><a href="#vinhos">Carta de vinhos</a></li>',
      '<li><a href="#menu">Mais pedidos</a></li><li><a href="#combinados">Combinados</a></li><li><a href="#especiais">Especiais Estação</a></li><li><a href="#pokes">Pokes e temakis</a></li><li><a href="#bebidas">Bebidas</a></li>')
troca('<li>contato@seurestaurante.com.br</li>', '<li>@estacaogrillpg</li>')
s = re.sub(r'<div class="wrap aviso">.*?·', '<div class="wrap aviso">Demonstração criada por Adilson Rutes (Criação de Sites e Marketing Digital) para a Estação Grill. Pratos, preços e fotos vêm do cardápio de delivery atual; o botão de reserva ainda aponta para o WhatsApp da demonstração. ·', s, count=1, flags=re.S)
s = s.replace(" rel=\"nofollow\" style=\"color:inherit;opacity:.7\">Área do restaurante</a>", ' rel="nofollow" style="display:none"></a>')
troca("Olá! Quero reservar uma mesa no Ébano.", "Olá! Quero reservar uma mesa na Estação Grill.")

# dados dos pratos
IMG = {k: v for k, v in usadas.items()}
def js(v): return json.dumps(v, ensure_ascii=False)
pr = 'const PRATOS={\n' + ',\n'.join(f'  {k}:{js(v)}' for k, v in PRATOS.items()) + '\n};\n'
s = re.sub(r'const IMG=\{.*?\};const IMGV=\{.*?\};', 'const IMG=' + js(IMG) + ';const IMGV={};', s, count=1, flags=re.S)
s = re.sub(r'const PRATOS=\{.*?\n\};\nconst VINHOS=\[.*?\n\];\n', pr + 'const VINHOS=[];\n', s, count=1, flags=re.S)
s = re.sub(r"document\.getElementById\('adega'\)\.innerHTML=VINHOS.*?\n", '', s, count=1)
cf = [[k, n, p] for k, n, d, p in PRATOS['noite']]
s = re.sub(r'const CF=\[.*?\];', 'const CF=' + js(cf) + ';', s, count=1)
for pal in ['Ébano', 'vinho', 'Vinho']:
    if pal in s.split('</style>', 1)[1].split('<script')[0]:
        print('AVISO ainda tem', pal)

css = '''
/* ===== Estação Grill ===== */
.logo-cliente{width:112px;height:112px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 1px color-mix(in srgb,var(--ambar) 45%,transparent),0 0 0 7px rgba(0,0,0,.35),0 18px 40px rgba(0,0,0,.5)}
.marca{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.marca-logo{width:40px;height:40px;border-radius:50%;flex:none}
.marca small{flex-basis:100%;display:none}
.bebidas{list-style:none;margin:0 auto;padding:0;max-width:640px;display:grid;gap:14px}
.bebidas li{display:flex;align-items:baseline;gap:12px;font-size:1.02rem}
.bebidas i{flex:1;border-bottom:1px dotted color-mix(in srgb,var(--ambar) 40%,transparent);transform:translateY(-4px)}
.bebidas b{color:var(--ambar);font-weight:500;white-space:nowrap}
.pedir-online{margin:64px auto 0;text-align:center;max-width:560px}
.pedir-online p{margin:0 0 18px;opacity:.85}
/* pratos: círculo maior, foto menor e inteira dentro dele */
.prato{grid-template-columns:minmax(150px,250px) minmax(0,1fr)}
.prato .foto,.cf-card .foto{padding:14%}
.prato .foto .real,.cf-card .foto .real{-webkit-mask-image:radial-gradient(circle,#000 66%,transparent 70.5%);mask-image:radial-gradient(circle,#000 66%,transparent 70.5%);transform:none}
.prato:hover .foto .real{transform:scale(1.03)}
.prato .foto::after{inset:14%}
@media (max-width:620px){.prato{grid-template-columns:150px minmax(0,1fr);gap:16px}}
@media (max-width:380px){.prato{grid-template-columns:124px minmax(0,1fr)}}
/* foto do "Sobre": prato escuro como os do cardápio */
.janela{width:min(420px,100%);padding:0;border:0}
.janela div{padding:13%;border-radius:50%;background:radial-gradient(circle at 35% 28%,#2b2d2a,#121312 62%,#0a0b0a);box-shadow:0 0 0 1px var(--fio),0 40px 70px -30px #000,inset 0 2px 0 rgba(255,255,255,.05)}
.janela img{transform:none;border-radius:50%;-webkit-mask-image:radial-gradient(circle,#000 66%,transparent 70.5%);mask-image:radial-gradient(circle,#000 66%,transparent 70.5%)}
/* ===== fotos inteiras, sem nenhum recorte ===== */
.foto,.prato .foto,.cf-card .foto{aspect-ratio:auto;padding:0;border-radius:14px;background:none;overflow:hidden;border:1px solid color-mix(in srgb,var(--ambar) 30%,transparent);box-shadow:0 28px 44px -26px #000}
.prato .foto .real,.cf-card .foto .real,.foto .real{-webkit-mask-image:none;mask-image:none;border-radius:0;width:100%;height:auto;object-fit:initial;display:block;transform:none;rotate:none!important;animation:none!important}
.prato:hover .foto .real{transform:scale(1.04)}
.prato .foto::after{display:none}
.prato .foto::before{border-radius:14px}
.js-fx .prato .foto{transform:translateY(26px);opacity:0}
.js-fx .on .prato .foto,.js-fx .prato.on .foto{transform:none;opacity:1}
.cf-card .foto{margin:0}
.hero-bg{inset:auto;left:2%;right:2%;top:50%;translate:0 -50%;padding:0;border-radius:18px;background:none;overflow:hidden;box-shadow:0 0 0 1px color-mix(in srgb,var(--ambar) 40%,transparent),0 50px 80px -30px #000}
.hero-bg img{height:auto;border-radius:0;display:block;box-shadow:none;animation:none!important;rotate:none!important}
.selo-giro,.anel-giro{display:none}
.janela{width:min(460px,100%)}
.janela div{padding:0;border-radius:18px;background:none;box-shadow:0 0 0 1px color-mix(in srgb,var(--ambar) 35%,transparent),0 40px 70px -30px #000}
.janela img{aspect-ratio:auto;height:auto;display:block;border-radius:0;-webkit-mask-image:none;mask-image:none;transform:none}
/* ===== celular ===== */
.marca{flex-wrap:nowrap;white-space:nowrap}
@media (max-width:620px){
  .topo .wrap{gap:12px;padding-block:12px}
  .marca{font-size:1.45rem;gap:9px}
  .marca-logo{width:32px!important;height:32px!important}
  .topo .btn{padding:9px 14px;font-size:.78rem;white-space:nowrap;letter-spacing:.04em}
  .prato{grid-template-columns:minmax(0,1fr)!important;gap:14px!important;text-align:left}
  .prato .foto{width:100%}
  .prato .txt p{max-width:none;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .grade{gap:38px!important}
  .quadro{padding-left:18px!important;padding-right:18px!important}
  .quadro::before{inset:8px}
  .rodape{grid-template-columns:1fr!important;gap:26px}
  .hero-prato{width:min(92vw,460px)}
}
@media (max-width:360px){.marca{font-size:1.25rem}.topo .btn{padding:8px 11px}}
@media (max-width:620px){.logo-cliente{width:92px;height:92px}.marca-logo{width:34px;height:34px}}
'''
s = s.replace('\n</style>\n</head>', css + '\n</style>\n</head>', 1)
open(p, 'w').write(s)

cfg = open(f'{DEST}/assets/config.js').read()
def c(k, v):
    global cfg
    cfg, n = re.subn(rf'(\n  {k}: )("[^"]*"|\[[^\]]*\])', lambda m: m.group(1) + js(v), cfg, count=1)
    assert n, k
c('nome', 'Estação Grill'); c('letra', 'E'); c('slogan', 'SUSHI · POKE · ORIENTAL'); c('tipo', 'RESTAURANTE')
c('selo', 'SALMÃO CORTADO NA HORA · CENTRO DE PONTA GROSSA · DESDE A PRIMEIRA PEÇA · ')
c('frase', 'Sushi, pokes e cozinha oriental no Centro de Ponta Grossa.')
c('horarioCurto', 'Todos os dias · 11h às 14h e 18h30 às 22h')
c('horarios', ['Almoço: todos os dias, 11h às 14h', 'Jantar: todos os dias, 18h30 às 22h'])
c('endereco', 'Rua Doutor Paula Xavier, 854 · Centro'); c('cidade', 'Ponta Grossa · PR')
c('mapa', 'https://www.google.com/maps/search/?api=1&query=-25.102335602721837,-50.16112198722511')
c('telefone', '(42) 9850-9460'); c('instagram', '@estacaogrillpg')
c('cor', '#D9A35B'); c('corSecundaria', '#B3332E')
open(f'{DEST}/assets/config.js', 'w').write(cfg)
print('ok', len(usadas), 'fotos,', sum(len(v) for v in PRATOS.values()), 'itens nas grades,', len(BEBIDAS), 'bebidas, total', TOTAL)
