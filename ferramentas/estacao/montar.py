"""Demonstração personalizada do modelo Ébano para a Estação Grill (Ponta Grossa).
Uso: python3 ferramentas/estacao/montar.py <dados.json> <pasta-fotos>
Lê o cardápio extraído da página de pedidos deles e gera sites/demo-estacao-grill."""
import json, os, re, shutil, sys, html
from PIL import Image, ImageFilter, ImageDraw, ImageEnhance

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = os.path.join(RAIZ, 'sites/restaurante-ebano')
DEST = os.path.join(RAIZ, 'sites/demo-estacao-grill')
dados = json.load(open(sys.argv[1]))
FOTOS = sys.argv[2]

if os.path.exists(DEST):
    shutil.rmtree(DEST)
shutil.copytree(BASE, DEST, ignore=shutil.ignore_patterns('*.png', '*.jpg', 'COMO-PERSONALIZAR.txt', 'CREDITOS.txt', 'admin'))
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

def inteira(im, lado):
    """Foto inteira (sem perder nada) dentro do círculo visível; o resto do círculo é a própria foto desfocada."""
    w, h = im.size
    k = max(lado / w, lado / h)
    fundo = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    fundo = fundo.crop(((fundo.width - lado) // 2, (fundo.height - lado) // 2, (fundo.width - lado) // 2 + lado, (fundo.height - lado) // 2 + lado))
    fundo = ImageEnhance.Brightness(fundo.filter(ImageFilter.GaussianBlur(lado * .035))).enhance(.72)
    diag = lado * .90                      # diagonal da foto cabe no círculo visível
    e = diag / (w * w + h * h) ** .5
    fw, fh = round(w * e), round(h * e)
    frente = im.resize((fw, fh), Image.LANCZOS)
    m = Image.new('L', (fw, fh), 0); r = round(min(fw, fh) * .07)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, fw - 1, fh - 1), r, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(lado * .006))
    fundo.paste(frente, ((lado - fw) // 2, (lado - fh) // 2), m)
    return fundo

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
        w, h = im.size; q = min(w, h)
        im = im.crop(((w - q) // 2, (h - q) // 2, (w - q) // 2 + q, (h - q) // 2 + q)).resize((720, 720), Image.LANCZOS)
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
  <div class="titulo"><h2 class="divide"><span>{t}</span></h2><p>{s}</p></div>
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
  <div class="titulo"><h2 class="divide"><span><em>Bebidas</em></span></h2><p>Geladas, para acompanhar</p></div>
  <ul class="bebidas rv">{beb}</ul>
  <div class="pedir-online rv"><p>Peça pelo cardápio digital: escolha os pratos, monte o seu poke e acompanhe o pedido até chegar.</p><a class="btn btn-ouro magnetico" data-cardapio href="https://bistroconnect.com.br/l/estacao-grill" target="_blank" rel="noopener">Pedir pelo cardápio digital</a></div>
</div></section>

'''

# ---------- fotos fixas ----------
shutil.copy(os.path.join(FOTOS, 'logo.png'), f'{DEST}/img/logo.png')
def recorta(nome_item, destino, lado=900):
    u = FOTO_DE[nome_item]; im = Image.open(os.path.join(FOTOS, arq_por_url[u])).convert('RGB')
    w, h = im.size; q = min(w, h)
    im.crop(((w - q) // 2, (h - q) // 2, (w - q) // 2 + q, (h - q) // 2 + q)).resize((lado, lado), Image.LANCZOS).save(destino, quality=86, optimize=True, progressive=True)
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
# demonstração: fora do Google até o cliente aprovar
s = s.replace('<meta name="viewport"', '<meta name="robots" content="noindex, nofollow">\n<meta name="viewport"', 1)
s = re.sub(r'(<[^>]*data-cfg="nome"[^>]*>)Ébano<', r'\1Estação Grill<', s)
# logo no lugar do monograma e ao lado do nome no topo
s, n = re.subn(r'<svg class="mono".*?</svg>', '<img class="mono logo-cliente" src="img/logo.png" alt="Logo da Estação Grill" width="200" height="200">', s, count=1, flags=re.S)
assert n == 1
s = s.replace('<a class="marca" href="#inicio"><span', '<a class="marca" href="#inicio"><img class="marca-logo" src="img/logo.png" alt="" width="40" height="40"><span')
troca('aria-label="Risoto de cogumelos em prato de cerâmica"><img src="img/pratos/risoto-topo.jpg"', 'aria-label="Poke clássico com salmão, manga e crispy de couve"><img src="img/pratos/hero.jpg"')
troca('<a class="btn btn-linha magnetico" href="#reserva">Reservar mesa</a>', '<a class="btn btn-linha magnetico" data-cardapio href="https://bistroconnect.com.br/l/estacao-grill" target="_blank" rel="noopener">Pedir agora</a>', 1)
troca('<a href="#vinhos">Vinhos</a>', '<a href="#bebidas">Bebidas</a>')
troca('<a href="#entradas">Cardápio</a>', '<a href="#combinados">Cardápio</a>')
s = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">Sushi, pokes e cozinha oriental no Centro de Ponta Grossa. Salmão cortado na hora, especiais maçaricados e combinados do individual ao de 49 peças, para comer aqui ou pedir em casa.</p>', s, flags=re.S)
troca('<a class="btn btn-ouro magnetico" href="#menu">Ver o menu da noite</a>', '<a class="btn btn-ouro magnetico" data-cardapio href="https://bistroconnect.com.br/l/estacao-grill" target="_blank" rel="noopener">Pedir agora</a>')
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

# ---------- paleta da marca: preto, branco e cinza, como a logo ----------
PALETA = {
 '#f3e6c4':'#f6f3ee','#c9b07a':'#bdbdbd','#e6d3a3':'#ffffff','#9b8657':'#8a8a8a','#ffe2aa':'#ffffff','#7d6c45':'#5c5c5c',
 '#8a8a62':'#8a8a8a','#7f8f5e':'#9a9a9a','#5a5f45':'#4a4a4a','#3f4c33':'#383838','#83925f':'#8c8c8c','#6f7d52':'#6f6f6f',
 '#9aa77a':'#a8a8a8','#8d9c68':'#9a9a9a','#5d6a43':'#4d4d4d',
 '#3c3f3b':'#3c3c3c','#1a1c1a':'#1a1a1a','#161816':'#161616','#121412':'#121212','#0d0e0d':'#0c0c0c','#0c0d0c':'#0c0c0c',
 '#0b0c0b':'#0b0b0b','#3b3e3a':'#3b3b3b','#2b2d2a':'#2b2b2b','#1f221f':'#1f1f1f','#1b1d1b':'#1b1b1b','#191b19':'#191919',
 '#171917':'#171717','#141614':'#141414','#121312':'#121212','#101210':'#101010','#b3a693':'#b9b4ac','#f1e8da':'#f3efe8'}
for a, b in PALETA.items():
    s = re.sub(a, b, s, flags=re.I)
for a, b in {'rgba(230,211,163':'rgba(255,255,255','rgba(201,176,122':'rgba(190,190,190','rgba(255,226,170':'rgba(255,255,255','rgba(255,240,210':'rgba(255,255,255','rgba(240,226,190':'rgba(255,255,255','rgba(214,190,140':'rgba(255,255,255','rgba(240,220,170':'rgba(255,255,255','rgba(111,125,82':'rgba(120,120,120','rgba(70,84,60':'rgba(60,60,60','rgba(52,62,46':'rgba(45,45,45','rgba(245,210,150':'rgba(255,255,255','rgba(200,170,110':'rgba(190,190,190','rgba(156,90,43':'rgba(110,110,110','rgba(255,225,170':'rgba(255,255,255','rgba(255,235,205':'rgba(255,255,255'}.items():
    s = s.replace(a, b)
s = s.replace("raiz.setProperty('--ambar-2','color-mix(in srgb,'+L.cor+' 62%,#fff)')", "raiz.setProperty('--ambar-2',cor.test(L.corClara||'')?L.corClara:'color-mix(in srgb,'+L.cor+' 62%,#fff)')")
assert 'L.corClara' in s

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
/* botões nas cores da marca */
.btn-ouro{background:linear-gradient(180deg,#ffffff,#d9d9d9);color:#0c0c0c;border-color:#ffffff}
.btn-cobre{background:linear-gradient(180deg,#2c2c2c,#141414);color:#f6f3ee;border-color:rgba(246,243,238,.35)}
.btn-linha{color:#f6f3ee;border-color:rgba(255,255,255,.55)}
.btn-linha:hover{color:#0c0c0c}
.marca{color:#f6f3ee}
/* foto do "Sobre": prato escuro igual aos do cardápio */
.janela{width:min(420px,100%);padding:0;border:0}
.janela div{padding:13%;border-radius:50%;background:radial-gradient(circle at 35% 28%,#2b2d2a,#121312 62%,#0a0b0a);box-shadow:0 0 0 1px var(--fio),0 40px 70px -30px #000,inset 0 2px 0 rgba(255,255,255,.05)}
.janela img{transform:none;border-radius:50%;-webkit-mask-image:radial-gradient(circle,#000 66%,transparent 70.5%);mask-image:radial-gradient(circle,#000 66%,transparent 70.5%)}
/* ===== celular ===== */
.marca{flex-wrap:nowrap;white-space:nowrap}
@media (max-width:620px){
  .topo .wrap{gap:12px;padding-block:12px}
  .marca{font-size:1.45rem;gap:9px}
  .marca-logo{width:32px!important;height:32px!important}
  .topo .btn{padding:9px 14px;font-size:.78rem;white-space:nowrap;letter-spacing:.04em}
  .prato{grid-template-columns:minmax(0,1fr)!important;justify-items:center;text-align:center;gap:10px!important}
  .prato .foto{width:min(250px,72vw)}
  .prato .txt p{max-width:34ch;margin-inline:auto}
  .prato .txt .preco::after{margin-inline:auto;background:linear-gradient(90deg,transparent,var(--ambar),transparent)}
  .grade{gap:44px!important}
  .quadro{padding-left:18px!important;padding-right:18px!important}
  .quadro::before{inset:8px}
  .rodape{grid-template-columns:1fr!important;gap:26px}
  .janela{width:min(330px,88vw)}
}
@media (max-width:360px){.marca{font-size:1.25rem}.topo .btn{padding:8px 11px}}
/* ===== celular compacto ===== */
.cf-card:not(.ativo) h3,.cf-card:not(.ativo) .preco{opacity:0;transition:opacity .4s}
@media (max-width:620px){
  .hero h1{font-size:clamp(2.3rem,11.5vw,3.2rem)!important;line-height:1.02}
  .grade,.quadro-grade{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:34px 14px!important}
  .prato{gap:8px!important}
  .prato .foto{width:100%!important}
  .prato .txt h4{font-size:.78rem!important;letter-spacing:.08em!important;line-height:1.3}
  .prato .txt p{font-size:.76rem!important;line-height:1.45;-webkit-line-clamp:2!important;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;margin-top:5px}
  .prato .txt .preco{font-size:1.02rem!important;margin-top:6px!important}
  .prato .txt .preco::after{margin-top:8px!important;width:60%}
  .quadro{padding-left:12px!important;padding-right:12px!important}
  .quadro .ramo{display:none}
  .quadro-cab .quadro-tit{font-size:1.75rem}
  .titulo h2{gap:12px;font-size:2.1rem}
  .titulo h2::before,.titulo h2::after{width:34px}
  .categoria{padding-top:56px}
}
@media (max-width:620px){.prato .txt h4{overflow-wrap:anywhere;hyphens:auto}.numeros{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px!important}.numeros b{font-size:2rem!important}.numeros span{font-size:.72rem;line-height:1.3;display:block}}
@media (max-width:360px){.grade,.quadro-grade{gap:30px 10px!important}.prato .txt h4{font-size:.72rem!important}}
@media (max-width:620px){.logo-cliente{width:92px;height:92px}.marca-logo{width:34px;height:34px}}
'''
s = s.replace("  const ig=document.getElementById('insta')", "  if(/^https:\\/\\/[^\\s\"'<>]+$/.test(L.cardapioDigital||''))document.querySelectorAll('[data-cardapio]').forEach(a=>{a.href=L.cardapioDigital});\n  const ig=document.getElementById('insta')", 1)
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
cfg = cfg.replace('\n  whatsapp:', '\n  cardapioDigital: "https://bistroconnect.com.br/l/estacao-grill",  // botões "Pedir agora" e "Pedir pelo cardápio digital"\n  whatsapp:', 1)
assert 'cardapioDigital' in cfg
c('cor', '#BDBDBD'); c('corSecundaria', '#6F6F6F')
cfg = cfg.replace('\n  corSecundaria:', '\n  corClara: "#FFFFFF",              // tom claro da cor principal (títulos em itálico, preços)\n  corSecundaria:', 1)
open(f'{DEST}/assets/config.js', 'w').write(cfg)
print('ok', len(usadas), 'fotos,', sum(len(v) for v in PRATOS.values()), 'itens nas grades,', len(BEBIDAS), 'bebidas, total', TOTAL)
