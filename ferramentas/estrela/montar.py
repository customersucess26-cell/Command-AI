"""Demonstração do modelo Ébano para o Estrela Gastrobar (Ponta Grossa).
Uso: python3 ferramentas/estrela/montar.py
Gera sites/demo-estrela-gastrobar (publicado em bistroconnect.com.br/estrelagastrobar/).

Dados públicos (Instagram @estrelagastrobar e reportagem do aRede, dez/2025):
Rua Osório de Almeida Taques, 400 · Estrela · Ponta Grossa; (42) 2702-0484;
todos os dias das 11h às 23h30; buffet por quilo no almoço; à noite à la carte
com camarões, mignon, porções, frituras, massas e risotos; happy hour de terça a
sexta, das 17h às 19h30, e música ao vivo.
Sem preços: o cardápio deles com valores ainda não foi enviado. Fotos ilustrativas."""
import json, os, re, shutil
from PIL import Image, ImageFilter, ImageEnhance

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = os.path.join(RAIZ, 'sites/restaurante-ebano')
DEST = os.path.join(RAIZ, 'sites/demo-estrela-gastrobar')
AQUI = os.path.dirname(os.path.abspath(__file__))
EB = os.path.join(BASE, 'img')
BR = os.path.join(RAIZ, 'plataforma/assets/img/exemplo/bruto')

if os.path.exists(DEST):
    shutil.rmtree(DEST)
shutil.copytree(BASE, DEST, ignore=shutil.ignore_patterns('*.png', '*.jpg', 'COMO-PERSONALIZAR.txt', 'CREDITOS.txt', 'admin'))
os.makedirs(f'{DEST}/img/pratos', exist_ok=True)

# ---------- fotos (quadradas, centralizadas) ----------
FONTES = {
    'mignon': f'{EB}/pratos/file-vinho.jpg', 'corte': f'{AQUI}/carnes/corte.jpg', 'camarao': f'{EB}/frutos-mar.jpg',
    'salmao': f'{EB}/pratos/salmao.jpg', 'risoto': f'{EB}/pratos/risoto.jpg', 'trufado': f'{EB}/risoto-trufas.jpg',
    'ravioli': f'{EB}/pratos/ravioli.jpg', 'agnolotti': f'{EB}/pratos/agnolotti.jpg', 'tabua': f'{EB}/tabua.jpg',
    'bruschetta': f'{EB}/bruschetta.jpg', 'carpaccio': f'{EB}/carpaccio.jpg', 'fritas': f'{BR}/fritas.jpg',
    'batata': f'{BR}/batata.jpg', 'onion': f'{BR}/acomp-onion-rings.jpg', 'fondant': f'{EB}/pratos/fondant.jpg',
    'tiramisu': f'{EB}/tiramisu.jpg', 'cheesecake': f'{EB}/cheesecake.jpg', 'torta': f'{EB}/torta-limao.jpg',
    'buf-massa': f'{EB}/pratos/agnolotti.jpg', 'buf-risoto': f'{EB}/pratos/risoto-topo.jpg',
    'buf-carne': f'{EB}/bourguignon.jpg', 'buf-salada': f'{EB}/legumes.jpg',
    'burrata': f'{EB}/pratos/burrata.jpg', 'tartare': f'{AQUI}/carnes/tartare.jpg', 'salada': f'{EB}/salada-burrata.jpg',
    'chateaubriand': f'{AQUI}/carnes/chateaubriand.jpg', 'frango-vinho': f'{AQUI}/carnes/frango-vinho.jpg', 'papillote': f'{AQUI}/carnes/papillote.jpg',
}
IMG = {}
for k, f in FONTES.items():
    im = Image.open(f).convert('RGB'); w, h = im.size; q = min(w, h)
    im = im.crop(((w - q) // 2, (h - q) // 2, (w - q) // 2 + q, (h - q) // 2 + q)).resize((720, 720), Image.LANCZOS)
    im.save(f'{DEST}/img/pratos/{k}.jpg', quality=84, optimize=True, progressive=True)
    IMG[k] = f'img/pratos/{k}.jpg'
im = Image.open(f'{EB}/pratos/file-vinho.jpg').convert('RGB'); w, h = im.size; q = min(w, h)
im.crop(((w - q) // 2, (h - q) // 2, (w - q) // 2 + q, (h - q) // 2 + q)).resize((900, 900), Image.LANCZOS).save(f'{DEST}/img/pratos/hero.jpg', quality=86, optimize=True, progressive=True)
shutil.copy(f'{EB}/ambiente.jpg', f'{DEST}/img/ambiente.jpg')
Image.open(f'{AQUI}/logo.png').convert('RGB').resize((320, 320), Image.LANCZOS).save(f'{DEST}/img/logo.png', optimize=True)
# foto do topo: risoto com camarões (lado esquerdo escuro, onde fica o título)
Image.open(f'{AQUI}/topo-camarao.webp').convert('RGB').crop((600, 0, 2000, 844)).save(f'{DEST}/img/topo.jpg', quality=86, optimize=True, progressive=True)  # corta o vazio da esquerda: prato maior
# capa da loja (/l/estrela-gastrobar): recorte simétrico em volta do prato, que fica no centro exato
Image.open(f'{AQUI}/topo-camarao.webp').convert('RGB').crop((400, 44, 2000, 844)).save(f'{DEST}/img/capa-loja.jpg', quality=86, optimize=True, progressive=True)

# ---------- cardápio (sem preço até o cliente mandar o dele) ----------
P = {
 'mignon': ['mignon', 'Filé mignon ao molho de vinho', 'Medalhão grelhado no ponto, com molho de vinho tinto.'],
 'corte': ['corte', 'Corte grelhado na tábua', 'Carne nobre fatiada, servida na tábua com acompanhamentos.'],
 'camarao': ['camarao', 'Camarões', 'Camarões salteados, servidos com limão e ervas.'],
 'salmao': ['salmao', 'Salmão grelhado', 'Posta de salmão com legumes salteados.'],
 'risoto': ['risoto', 'Risoto de cogumelos', 'Arroz arbóreo cremoso com mix de cogumelos.'],
 'trufado': ['trufado', 'Risoto trufado', 'Risoto cremoso finalizado com azeite trufado e parmesão.'],
 'ravioli': ['ravioli', 'Ravióli artesanal', 'Massa fresca recheada, com molho da estação.'],
 'agnolotti': ['agnolotti', 'Massa recheada na manteiga', 'Massa fresca na manteiga com ervas.'],
 'tabua': ['tabua', 'Tábua de frios', 'Frios, queijos, castanhas e torradas para dividir.'],
 'bruschetta': ['bruschetta', 'Bruschetta', 'Pão tostado com tomate, manjericão e azeite.'],
 'carpaccio': ['carpaccio', 'Carpaccio', 'Lâminas finas de carne com rúcula, alcaparras e parmesão.'],
 'chateaubriand': ['chateaubriand', 'Chateaubriand', 'Miolo do filé alto e suculento, com batatas e molho especial.'],
 'frango-vinho': ['frango-vinho', 'Frango ao vinho', 'Sobrecoxa cozida lentamente no vinho tinto, com cebolinhas e cogumelos.'],
 'papillote': ['papillote', 'Salmão em papillote', 'Salmão assado no papel com ervas, limão e legumes.'],
 'salada': ['salada', 'Salada com burrata', 'Folhas, legumes grelhados, pesto e burrata.'],
 'burrata': ['burrata', 'Burrata com tomates', 'Burrata cremosa sobre tomates confitados, azeite e manjericão.'],
 'tartare': ['tartare', 'Steak tartare', 'Carne picada na ponta da faca, temperada, com gema e torradas.'],
 'fritas': ['fritas', 'Batata frita', 'Porção crocante, ideal para acompanhar a cerveja.'],
 'batata': ['batata', 'Batata especial', 'Batata frita coberta com cheddar e bacon.'],
 'onion': ['onion', 'Onion rings', 'Anéis de cebola empanados com molho barbecue.'],
 'fondant': ['fondant', 'Petit gâteau', 'Bolo de chocolate com o centro cremoso.'],
 'tiramisu': ['tiramisu', 'Tiramisù', 'Camadas de café, mascarpone e cacau.'],
 'cheesecake': ['cheesecake', 'Cheesecake', 'Torta cremosa de queijo com calda.'],
 'torta': ['torta', 'Torta de limão', 'Creme de limão com merengue tostado.'],
}
def L(*ks): return [P[k] + [''] for k in ks]
PRATOS = {
 'noite': L('mignon', 'camarao', 'trufado', 'tabua', 'corte', 'salmao', 'risoto', 'onion', 'ravioli', 'fondant'),
 'almoco': [['buf-massa', 'Massas', 'Massas do dia no buffet por quilo.', ''], ['buf-risoto', 'Risotos', 'Risotos cremosos, preparados para o almoço.', ''],
            ['buf-carne', 'Carnes', 'Carnes assadas e ao molho, todos os dias.', ''], ['buf-salada', 'Saladas', 'Folhas, legumes e saladas variadas.', '']],
 'carnes': L('mignon', 'chateaubriand', 'corte', 'frango-vinho', 'camarao', 'salmao', 'papillote', 'tartare'),
 'massas': L('risoto', 'trufado', 'ravioli', 'agnolotti'),
 'porcoes': L('bruschetta', 'carpaccio', 'burrata', 'salada', 'tabua', 'fritas', 'batata', 'onion'),
 'sobremesas': L('fondant', 'tiramisu', 'cheesecake', 'torta'),
}
# quadro "Destaques da noite": 6 pratos em grade 3 x 2 (modelo aprovado pelo cliente)
PRATOS['destaques'] = L('mignon', 'camarao', 'trufado', 'tabua', 'corte', 'salmao')
SECOES = [
 ('almoco', 'Buffet do <em>almoço</em>', 'Buffet por quilo, todos os dias'),
 ('carnes', 'Carnes e <em>camarões</em>', 'À la carte, à noite'),
 ('massas', 'Massas e <em>risotos</em>', 'Preparados na hora'),
 ('porcoes', 'Entradas e <em>porções</em>', 'Para começar e para dividir'),
 ('sobremesas', '<em>Sobremesas</em>', 'Para fechar a noite'),
]
BEBIDAS = ['Cervejas geladas', 'Drinks e caipirinhas', 'Vinhos', 'Sucos naturais', 'Limonada suíça', 'Refrigerantes', 'Água com e sem gás']
NAV = ''.join(f'\n    <a href="#{i}">{re.sub("<.*?>", "", t)}</a>' for i, t, _ in SECOES) + '\n    <a href="#bebidas">Bebidas</a>'
blocos = ''.join(f'''
<section class="categoria" id="{i}"><div class="wrap">
  <div class="titulo"><h2 class="divide"><span>{t}</span></h2><p>{s}</p></div>
  <div class="grade" data-cat="{i}"></div>
</div></section>
''' for i, t, s in SECOES)
beb = ''.join(f'<li><span>{n}</span></li>' for n in BEBIDAS)
CARDAPIO = f'''<nav class="nav-cardapio" aria-label="Cardápio">
  <div class="wrap">{NAV}
  </div>
</nav>
{blocos}
<section class="categoria" id="bebidas" style="padding-bottom:110px"><div class="wrap">
  <div class="titulo"><h2 class="divide"><span><em>Bebidas</em></span></h2><p>Geladas, para acompanhar</p></div>
  <ul class="bebidas rv">{beb}</ul>
  <div class="pedir-online rv"><p><b>Happy hour</b> de terça a sexta, das 17h às 19h30, e música ao vivo. Peça online para retirar ou garanta a sua mesa.</p><a class="btn btn-ouro magnetico" href="/l/estrela-gastrobar">Peça online</a><a class="btn btn-linha magnetico" href="#reserva">Reservar mesa</a></div>
</div></section>

'''

# ---------- HTML ----------
p = f'{DEST}/index.html'
s = open(p).read()
def troca(a, b):
    global s
    assert a in s, a[:80]
    s = s.replace(a, b, 1)
def sub(pad, novo):
    global s
    s, n = re.subn(pad, lambda m: novo, s, count=1, flags=re.S)
    assert n == 1, pad[:60]

troca('<title>Ébano | Alta Gastronomia</title>', '<title>Estrela Gastrobar | Ponta Grossa</title>')
sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Estrela Gastrobar, em Ponta Grossa: buffet por quilo no almoço, à la carte à noite com carnes, camarões, massas, risotos e porções, happy hour e música ao vivo.">')
sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="Estrela Gastrobar · Ponta Grossa">')
sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Cardápio, happy hour e reserva de mesa pelo WhatsApp.">')
s = re.sub(r'<meta property="og:image" content="[^"]*">\n', '', s)
s = s.replace('<meta name="viewport"', '<meta name="robots" content="noindex, nofollow">\n<meta name="viewport"', 1)
s = re.sub(r'(<[^>]*data-cfg="nome"[^>]*>)Ébano<', r'\1Estrela Gastrobar<', s)
sub(r'<svg class="mono".*?</svg>', '<img class="mono logo-cliente" src="img/logo.png" alt="Logo do Estrela Gastrobar" width="200" height="200">')
s = s.replace('<a class="marca" href="#inicio"><span', '<a class="marca" href="#inicio"><img class="marca-logo" src="img/logo.png" alt="" width="40" height="40"><span')
troca('aria-label="Risoto de cogumelos em prato de cerâmica"><img src="img/pratos/risoto-topo.jpg"', 'aria-label="Filé mignon ao molho de vinho"><img src="img/pratos/hero.jpg"')
troca('<a href="#vinhos">Vinhos</a>', '<a href="#bebidas">Bebidas</a>')
troca('<a href="#entradas">Cardápio</a>', '<a href="#almoco">Cardápio</a>')
sub(r'<p class="lede">.*?</p>', '<p class="lede">Buffet por quilo no almoço e, à noite, à la carte com carnes, camarões, massas, risotos e porções. Happy hour de terça a sexta e música ao vivo, no bairro Estrela, em Ponta Grossa.</p>')
troca('<a class="btn btn-ouro magnetico" href="#menu">Ver o menu da noite</a>', '<a class="btn btn-ouro magnetico" href="/l/estrela-gastrobar">Peça online</a>')
troca('MENU DA NOITE<i></i>', 'À LA CARTE<i></i>')
troca('Dez pratos que assinam a nossa <em>cozinha</em>', 'Destaques da <em>noite</em>')
troca('UMA JORNADA GASTRONÔMICA<br>EM UM AMBIENTE REQUINTADO', 'HAPPY HOUR DE TERÇA A SEXTA<br>E MÚSICA AO VIVO')
# seção do manifesto e do letreiro: retiradas a pedido
sub(r'<section class="manifesto".*?</section>\s*<section class="letreiro".*?</section>\s*', '')
troca('<span>Sabores da noite</span>', '<span>Os destaques</span>')
sub(r'<nav class="nav-cardapio".*?(?=<svg class="arco")', CARDAPIO)
sub(r'<h2 class="divide rv-t">Conheça a nossa <em>história</em></h2>.*?<a class="btn btn-linha magnetico rv" href="#reserva">Reservar uma noite</a>',
  '''<h2 class="divide rv-t">Sobre o <em>Estrela</em></h2>
    <div class="linha-sub rv">Rua Osório de Almeida Taques, 400 · Estrela</div>
    <p class="rv">O Estrela Gastrobar abre todos os dias, das 11h às 23h30. No almoço, buffet por quilo com massas, risotos, carnes e saladas. À noite, cardápio à la carte com carnes, camarões, massas, risotos e porções, além de happy hour de terça a sexta e música ao vivo.</p>
    <div class="numeros rv"><div><b data-conta="7">7</b><span>dias por semana</span></div><div><b data-conta="2">2</b><span>cardápios: buffet e à la carte</span></div><div><b data-conta="4">4</b><span>dias de happy hour</span></div></div>
    <a class="btn btn-linha magnetico rv" href="#reserva">Reservar uma mesa</a>''')
troca('alt="Mesa posta com taças de vinho e velas acesas"', 'alt="Mesa posta com taças e velas acesas (foto ilustrativa)"')
troca('<option>19:00</option><option>19:30</option><option>20:00</option><option>20:30</option><option>21:00</option><option>21:30</option><option>22:00</option><option>22:30</option>',
      ''.join(f'<option{" selected" if h == "19:00" else ""}>{h}</option>' for h in [f'{a:02d}:{b:02d}' for a in range(11, 23) for b in (0, 30)] + ['23:00']))
troca('<option>Jantar</option>', '<option>Almoço</option><option>Happy hour</option><option>Jantar</option>')
troca('<li><a href="#menu">Menu da noite</a></li><li><a href="#entradas">Entradas</a></li><li><a href="#principais">Pratos principais</a></li><li><a href="#sobremesas">Sobremesas</a></li><li><a href="#vinhos">Carta de vinhos</a></li>',
      '<li><a href="#menu">Destaques</a></li><li><a href="#almoco">Buffet do almoço</a></li><li><a href="#carnes">Carnes e camarões</a></li><li><a href="#porcoes">Porções</a></li><li><a href="#bebidas">Bebidas</a></li>')
troca('<li>contato@seurestaurante.com.br</li>', '<li>@estrelagastrobar</li>')
sub(r'<div class="wrap aviso">.*?·', '<div class="wrap aviso">Demonstração criada por Adilson Rutes (Criação de Sites e Marketing Digital) para o Estrela Gastrobar. Fotos e descrições dos pratos são ilustrativas, até a chegada do cardápio oficial; o botão de reserva ainda aponta para o WhatsApp da demonstração. ·')
s = s.replace(" rel=\"nofollow\" style=\"color:inherit;opacity:.7\">Área do restaurante</a>", ' rel="nofollow" style="display:none"></a>')
troca("Olá! Quero reservar uma mesa no Ébano.", "Olá! Quero reservar uma mesa no Estrela Gastrobar.")
# sem preço: não mostra "R$"
troca('<span class="preco">R$ ${p}</span>', '${p?`<span class="preco">R$ ${p}</span>`:""}')
s = s.replace('<div class="preco">R$ ${p}</div>', '${p?`<div class="preco">R$ ${p}</div>`:""}')

# ---------- paleta da logo: vinho e dourado ----------
PALETA = {
 '#c9b07a': '#d2a85b', '#e6d3a3': '#f0d49a', '#f3e6c4': '#f6ead0', '#ffe2aa': '#ffe0a6',
 '#8a8a62': '#8e1c22', '#7f8f5e': '#9b2a30', '#5a5f45': '#5c1217', '#3f4c33': '#3e0b0f', '#83925f': '#a3343a',
 '#6f7d52': '#7f1a20', '#9aa77a': '#b8474c', '#8d9c68': '#a3343a', '#5d6a43': '#62171b',
 '#3c3f3b': '#3d2a2a', '#1a1c1a': '#1c1313', '#161816': '#181010', '#121412': '#140d0d', '#0d0e0d': '#0e0909',
 '#0c0d0c': '#0d0808', '#0b0c0b': '#0b0707', '#3b3e3a': '#3c2929', '#2b2d2a': '#2d1e1e', '#1f221f': '#211616',
 '#1b1d1b': '#1d1313', '#191b19': '#1a1111', '#171917': '#181010', '#141614': '#150e0e', '#121312': '#130c0c', '#101210': '#110b0b'}
for a, b in PALETA.items():
    s = re.sub(a, b, s, flags=re.I)
for a, b in {'rgba(111,125,82': 'rgba(142,28,34', 'rgba(70,84,60': 'rgba(92,18,23', 'rgba(52,62,46': 'rgba(62,11,15', 'rgba(201,176,122': 'rgba(210,168,91', 'rgba(230,211,163': 'rgba(240,212,154'}.items():
    s = s.replace(a, b)
s = s.replace("raiz.setProperty('--ambar-2','color-mix(in srgb,'+L.cor+' 62%,#fff)')", "raiz.setProperty('--ambar-2',cor.test(L.corClara||'')?L.corClara:'color-mix(in srgb,'+L.cor+' 62%,#fff)')")

# ---------- dados dos pratos ----------
def js(v): return json.dumps(v, ensure_ascii=False)
pr = 'const PRATOS={\n' + ',\n'.join(f'  {k}:{js(v)}' for k, v in PRATOS.items()) + '\n};\n'
sub(r'const IMG=\{.*?\};const IMGV=\{.*?\};', 'const IMG=' + js(IMG) + ';const IMGV={};')
sub(r'const PRATOS=\{.*?\n\};\nconst VINHOS=\[.*?\n\];\n', pr + 'const VINHOS=[];\n')
sub(r"document\.getElementById\('adega'\)\.innerHTML=VINHOS.*?\n", '')
sub(r'const CF=\[.*?\];', 'const CF=' + js([[k, n, p] for k, n, d, p in PRATOS['noite']]) + ';')
corpo = s.split('</style>', 1)[1]
for pal in ['Ébano', 'ébano', 'Estação', 'sushi']:
    assert pal not in corpo, pal

css = '''
/* ===== Estrela Gastrobar ===== */
.logo-cliente{width:120px;height:120px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 1px color-mix(in srgb,var(--ambar) 55%,transparent),0 0 0 7px rgba(0,0,0,.35),0 18px 40px rgba(0,0,0,.5)}
.marca{display:flex;align-items:center;gap:12px;flex-wrap:nowrap;white-space:nowrap}
.marca-logo{width:40px;height:40px;border-radius:50%;flex:none}
.marca small{flex-basis:100%;display:none}
.bebidas{list-style:none;margin:0 auto;padding:0;max-width:640px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 28px}
.bebidas li{display:flex;align-items:center;gap:12px;font-size:1.02rem;padding-bottom:10px;border-bottom:1px dotted color-mix(in srgb,var(--ambar) 40%,transparent)}
.bebidas li::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--ambar);flex:none}
.bebidas li:last-child:nth-child(odd){grid-column:1/-1;justify-content:center}
.pedir-online{margin:64px auto 0;text-align:center;max-width:560px}
.pedir-online p{margin:0 0 18px;opacity:.9}
.pedir-online b{color:var(--ambar-2);font-weight:500}
.prato{grid-template-columns:minmax(150px,250px) minmax(0,1fr)}
.btn-ouro{background:linear-gradient(180deg,#f0d49a,#c9973f);color:#1a0b0b;border-color:#f0d49a}
.btn-cobre{background:linear-gradient(180deg,#8e1c22,#5c1217);color:#f6ead0;border-color:rgba(240,212,154,.45)}
.btn-linha{color:#f6ead0;border-color:rgba(240,212,154,.6)}
.btn-linha:hover{color:#1a0b0b}
.marca{color:#f6ead0}
@media (max-width:620px){
  .topo .wrap{gap:12px;padding-block:12px}
  .marca{font-size:1.35rem;gap:9px}
  .marca-logo{width:32px!important;height:32px!important}
  .topo .btn{padding:9px 14px;font-size:.78rem;white-space:nowrap;letter-spacing:.04em}
  .hero h1{font-size:clamp(2.2rem,11vw,3.1rem)!important;line-height:1.02}
  .grade,.quadro-grade{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:34px 14px!important}
  .prato{grid-template-columns:minmax(0,1fr)!important;justify-items:center;text-align:center;gap:8px!important}
  .prato .foto{width:100%!important}
  .prato .txt h4{font-size:.78rem!important;letter-spacing:.08em!important;line-height:1.3;overflow-wrap:anywhere;hyphens:auto}
  .prato .txt p{font-size:.76rem!important;line-height:1.45;-webkit-line-clamp:3!important;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;margin-top:5px}
  .quadro{padding-left:12px!important;padding-right:12px!important}
  .quadro::before{inset:8px}
  .quadro .ramo{display:none}
  .quadro-cab .quadro-tit{font-size:1.75rem}
  .titulo h2{gap:12px;font-size:2.1rem}
  .titulo h2::before,.titulo h2::after{width:34px}
  .categoria{padding-top:56px}
  .rodape{grid-template-columns:1fr!important;gap:26px}
  .numeros{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px!important}
  .numeros b{font-size:2rem!important}.numeros span{font-size:.72rem;line-height:1.3;display:block}
  .logo-cliente{width:96px;height:96px}
  .bebidas{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
  .bebidas li{font-size:.9rem}
}
@media (max-width:360px){.marca{font-size:1.15rem}.topo .btn{padding:8px 11px}.grade,.quadro-grade{gap:30px 10px!important}.prato .txt h4{font-size:.72rem!important}}
'''

# ---------- topo no padrão da referência (aprovado pelo cliente) ----------
IC = {
 'casa': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" fill="currentColor"/></svg>',
 'talher': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v7a2 2 0 0 0 2 2v9M10 3v7a2 2 0 0 1-2 2M8 3v6M17 21V3c-2.2 1.4-3 3.6-3 6.5V13h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 'agenda': '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 'seta': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 'cloche': '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 36h36M9 36a15 15 0 0 1 30 0M24 21v-3M21 18h6M4 40h40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 'diamante': '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 8h20l8 10-18 22L6 18zM6 18h36M19 8l-4 10 9 22 9-22-4-10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 'taca': '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 5h16l-1 13a7 7 0 0 1-14 0zM17 14h14M24 25v15M17 42h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 'estrela': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z" fill="url(#gEst)"/><defs><linearGradient id="gEst" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dca0"/><stop offset="1" stop-color="#b9893a"/></linearGradient></defs></svg>',
 'mouse': '<svg viewBox="0 0 24 40" aria-hidden="true"><rect x="2" y="2" width="20" height="30" rx="10" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 9v6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="m7 35 5 4 5-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
}
HERO = f'''<section class="hero he" id="inicio">
  <div class="he-foto" id="hero-bg" role="img" aria-label="Prato servido em cumbuca escura, com taça de vinho ao fundo"><img src="img/topo.jpg?v=20261212b" alt=""></div>
  <div class="wrap he-wrap">
    <div class="he-txt">
      <div class="he-div"><i></i>{IC['estrela']}<i></i></div>
      <p class="he-bv">Bem-vindo ao</p>
      <h1 class="he-nome"><span>ESTRELA</span><b>GASTROBAR</b></h1>
      <p class="he-sub"><i></i><span>SABORES INESQUECÍVEIS<br>EM UM SÓ LUGAR</span><i></i></p>
      <p class="he-lede">Uma experiência gastronômica única, <br>com pratos que encantam e momentos que permanecem.</p>
      <div class="he-acoes">
        <a class="he-btn he-ouro" href="/l/estrela-gastrobar">{IC['talher']}<span>Peça online</span>{IC['seta']}</a>
        <a class="he-btn he-linha" href="#reserva">{IC['agenda']}<span>Reservar Mesa</span></a>
      </div>
    </div>
  </div>
  <div class="wrap he-faixa">
    <div>{IC['cloche']}<span>Buffet no almoço</span></div>
    <div>{IC['diamante']}<span>À la carte à noite</span></div>
    <div>{IC['taca']}<span>Happy hour e música ao vivo</span></div>
  </div>
  <a class="he-rolar" href="#menu" aria-label="Rolar para baixo"><i></i>{IC['mouse']}<i></i></a>
</section>'''
sub(r'<section class="hero" id="inicio">.*?</section>', HERO)
sub(r'<a class="marca" href="#inicio">.*?</a>',
    '<a class="marca he-marca" href="#inicio"><img class="marca-logo" src="img/logo.png" alt="Estrela Gastrobar" width="64" height="64"><span><b>ESTRELA</b><i>GASTROBAR</i></span></a>')
sub(r'<nav class="menu-topo" aria-label="Principal">.*?</nav>\s*<a class="btn btn-linha magnetico" href="#reserva">Reservar mesa</a>',
    f'''<nav class="menu-topo" aria-label="Principal">
      <a class="ativo" href="#inicio">{IC['casa']}Início</a>
      <a href="#menu">Cardápio</a>
      <a href="#historia">Sobre</a>
      <a href="#bebidas">Bebidas</a>
      <a href="#contato">Contato</a>
    </nav>
    <a class="he-btn he-linha he-topo-btn" href="/l/estrela-gastrobar">{IC['talher']}<span>Peça online</span></a>''')
css += '''
/* ===== topo no padrão da referência ===== */
.topo{background:linear-gradient(180deg,rgba(10,6,6,.92),rgba(10,6,6,.55));border-bottom:1px solid rgba(210,168,91,.22);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.topo .wrap{max-width:1320px}
.he-marca{display:flex;align-items:center;gap:16px;text-decoration:none;font:inherit!important}
.he-marca .marca-logo{width:64px!important;height:64px!important;box-shadow:0 0 0 2px rgba(210,168,91,.55),0 6px 18px rgba(0,0,0,.5)}
.he-marca span{display:flex;flex-direction:column;line-height:1}
.he-marca b{font:400 1.7rem/1 var(--sans);letter-spacing:.32em;color:#f6ead0}
.he-marca i{font:400 .82rem/1 var(--sans);font-style:normal;letter-spacing:.62em;color:#e3c27a;margin-top:8px}
.menu-topo{gap:clamp(18px,3vw,46px)}
.menu-topo a{display:inline-flex;align-items:center;gap:8px;font-size:1.02rem;color:#f6ead0;padding-block:10px;border-bottom:2px solid transparent}
.menu-topo a svg{width:18px;height:18px;color:#e3c27a}
.menu-topo a.ativo{color:#e3c27a;border-bottom-color:#d2a85b}
.he-btn{display:inline-flex;align-items:center;gap:12px;border-radius:999px;padding:15px 28px;font:500 1.06rem var(--sans);text-decoration:none;transition:transform .3s var(--ease),box-shadow .3s,background .3s}
.he-btn svg{width:22px;height:22px;flex:none}
.he-btn:hover{transform:translateY(-2px)}
.he-ouro{background:linear-gradient(180deg,#f3d9a0,#c99a45);color:#1a0f08;box-shadow:0 10px 30px -10px rgba(210,168,91,.7),inset 0 1px 0 rgba(255,255,255,.5)}
.he-ouro svg:last-child{width:18px;height:18px;margin-left:6px}
.he-linha{border:1.5px solid #d2a85b;color:#f6ead0;background:rgba(10,6,6,.35)}
.he-linha svg{color:#e3c27a}
.he-linha:hover{background:rgba(210,168,91,.12)}
.he-topo-btn{padding:12px 24px;font-size:.98rem}
.hero.he{min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:120px 0 0;align-items:stretch;background:radial-gradient(ellipse 55% 50% at 28% 42%,rgba(210,168,91,.07),transparent 70%),linear-gradient(180deg,#0e0909 0%,#0e0909 72%,rgba(14,9,9,0) 100%)}
.hero.he::before{display:none}
.he-foto{position:absolute;z-index:0;top:47%;left:calc(50% - 260px);right:auto;bottom:auto;width:min(calc(min(640px,66vh) * 1.659),calc(50vw + 260px));aspect-ratio:1400/844;transform:translateY(-50%);-webkit-mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.4) 9%,#000 20%,#000 95%,transparent),linear-gradient(180deg,transparent,#000 10%,#000 88%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.4) 9%,#000 20%,#000 95%,transparent),linear-gradient(180deg,transparent,#000 10%,#000 88%,transparent);mask-composite:intersect}
@media (min-width:861px) and (max-width:1200px){.he-foto{left:auto;right:0;width:calc(100vw - 500px)}}
.he-foto img{width:100%;height:100%;object-fit:cover;display:block}
.he-bv{margin:6px 0 14px;font:italic 400 clamp(1.5rem,2.4vw,2.2rem)/1 var(--serif);color:var(--ambar-2,#f0d49a);letter-spacing:.04em;text-align:center}
.he-wrap{position:relative;z-index:2;max-width:1320px;padding-block:20px 40px!important}
.he-txt{max-width:720px;text-align:center;display:flex;flex-direction:column;align-items:center}
.he-div{display:flex;align-items:center;gap:18px;width:min(470px,100%)}
.he-div i{flex:1;height:1px;background:linear-gradient(90deg,transparent,#d2a85b)}
.he-div i:last-child{background:linear-gradient(90deg,#d2a85b,transparent)}
.he-div svg{width:46px;height:46px;filter:drop-shadow(0 2px 8px rgba(210,168,91,.45))}
.he-nome{margin:18px 0 0;display:flex;flex-direction:column;align-items:center;line-height:1;background:none!important;-webkit-text-fill-color:initial!important;animation:none!important}
.he-nome span{font:400 clamp(2.4rem,4.6vw,4.6rem)/1 var(--sans);letter-spacing:.4em;margin-right:-.4em;color:#fbf5ea}
.he-nome b{font:500 clamp(2.6rem,5vw,5rem)/1.05 var(--serif);letter-spacing:.16em;margin-right:-.16em;margin-top:.12em;background:linear-gradient(180deg,#f6dca0,#c99a45 60%,#a97a2f);-webkit-background-clip:text;background-clip:text;color:transparent}
.he-sub{display:flex;align-items:center;gap:30px;margin:26px 0 0;width:min(820px,100%)}
.he-sub i{flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(210,168,91,.8))}
.he-sub i:last-child{background:linear-gradient(90deg,rgba(210,168,91,.8),transparent)}
.he-sub span{font:400 1.02rem/1.9 var(--sans);letter-spacing:.5em;margin-right:-.5em;color:#f6ead0}
.he-lede{margin:20px 0 0;font:300 1.2rem/1.55 var(--sans);color:#efe4d2}
.he-acoes{display:flex;flex-wrap:wrap;justify-content:center;gap:26px;margin-top:34px}
.he-faixa{position:relative;z-index:2;max-width:1180px;display:grid;grid-template-columns:repeat(3,1fr);margin-top:auto;border-top:1px solid rgba(210,168,91,.35);border-bottom:1px solid rgba(210,168,91,.35);padding:22px 0!important}
.he-faixa div{display:flex;align-items:center;justify-content:center;gap:18px;font:400 1.08rem var(--sans);color:#f6ead0}
.he-faixa div+div{border-left:1px solid rgba(210,168,91,.45)}
.he-faixa svg{width:48px;height:48px;color:#e3c27a;flex:none}
.he-rolar{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:28px;margin:16px auto 22px;width:min(560px,80%);color:#d2a85b}
.he-rolar i{flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(210,168,91,.7))}
.he-rolar i:last-child{background:linear-gradient(90deg,rgba(210,168,91,.7),transparent)}
.he-rolar svg{width:26px;height:42px;animation:he-desce 2.4s ease-in-out infinite}
@keyframes he-desce{50%{transform:translateY(5px)}}
@media (prefers-reduced-motion:reduce){.he-rolar svg{animation:none}}
.hero .he-wrap>div{max-width:min(640px,46vw)}
.hero .he-faixa{display:grid!important;width:calc(100% - 48px)}.hero .he-faixa>div{max-width:none}
.he-faixa div+div{padding-left:10px}
@media (max-width:1100px){.menu-topo{display:none}}
@media (max-width:860px){
  .hero.he{padding-top:96px;justify-content:flex-start}
  .he-foto{position:relative;transform:none;top:auto;bottom:auto;right:auto;left:auto;width:calc(100% + 32px);max-width:560px;margin:0 -16px;align-self:center;height:auto;aspect-ratio:4/3;order:2}
  .he-foto img{object-position:14% 50%}
  .he-wrap{order:1}.he-faixa{order:3;margin-top:0}.he-rolar{order:4}
  .hero .he-wrap>div{max-width:none}
  .he-wrap{padding-inline:18px!important}
  .he-nome span{font-size:min(2.7rem,11vw);letter-spacing:.3em;margin-right:-.3em}
  .he-nome b{font-size:min(3rem,11.5vw);letter-spacing:.08em;margin-right:-.08em}
  .hero .he-faixa{width:calc(100% - 36px)}
  .he-faixa div+div{padding-left:8px}
  .he-sub{gap:14px}.he-sub span{font-size:.72rem;letter-spacing:.32em;margin-right:-.32em}
  .he-lede{font-size:1rem}.he-lede br{display:none}
  .he-acoes{gap:12px;margin-top:26px;width:100%}
  .he-btn{padding:13px 20px;font-size:.95rem;gap:9px}
  .he-acoes .he-btn{flex:1 1 0;justify-content:center;min-width:0}
  .he-ouro svg:last-child{display:none}
  .he-faixa{grid-template-columns:1fr;padding:6px 0!important}
  .he-faixa div{justify-content:flex-start;padding:12px 8px;font-size:.98rem}
  .he-faixa div+div{border-left:0;border-top:1px solid rgba(210,168,91,.25)}
  .he-faixa svg{width:36px;height:36px}
  .he-marca .marca-logo{width:46px!important;height:46px!important}
  .he-marca b{font-size:1.15rem;letter-spacing:.26em}.he-marca i{font-size:.6rem;letter-spacing:.5em;margin-top:6px}
  .he-topo-btn{padding:9px 14px;font-size:.8rem;gap:7px}.he-topo-btn svg{width:17px;height:17px}
}
@media (max-width:400px){.he-topo-btn span{display:none}.he-topo-btn{padding:10px}.he-acoes .he-btn{padding:12px 12px;font-size:.88rem}}
'''

# ---------- galeria com as fotos do Instagram (img/galeria/1.jpg ... 12.jpg) ----------
os.makedirs(f'{DEST}/img/galeria', exist_ok=True)
GAL = os.path.join(AQUI, 'galeria')
if os.path.isdir(GAL):
    fs = sorted(f for f in os.listdir(GAL) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')))
    for n, f in enumerate(fs[:12], 1):
        g = Image.open(os.path.join(GAL, f)).convert('RGB')
        # foto inteira num quadro 4:5 (formato do Instagram); a sobra é a própria foto desfocada, nada é cortado
        W4, H4 = 1080, 1350; k = max(W4 / g.width, H4 / g.height)
        fundo = g.resize((round(g.width * k), round(g.height * k)), Image.LANCZOS)
        fundo = fundo.crop(((fundo.width - W4) // 2, (fundo.height - H4) // 2, (fundo.width - W4) // 2 + W4, (fundo.height - H4) // 2 + H4))
        fundo = ImageEnhance.Brightness(fundo.filter(ImageFilter.GaussianBlur(40))).enhance(.55)
        k = min(W4 / g.width, H4 / g.height); frente = g.resize((round(g.width * k), round(g.height * k)), Image.LANCZOS)
        fundo.paste(frente, ((W4 - frente.width) // 2, (H4 - frente.height) // 2)); g = fundo
        g.save(f'{DEST}/img/galeria/{n}.jpg', quality=84, optimize=True, progressive=True)
fotos = ''.join(f'<figure class="gal-item" hidden><img src="img/galeria/{n}.jpg" alt="Foto do Estrela Gastrobar no Instagram" loading="lazy"></figure>' for n in range(1, 13))
GALERIA = f'''<section class="secao galeria-sec" id="galeria" hidden><div class="wrap">
  <div class="titulo"><h2 class="divide"><span><em>Galeria</em></span></h2><p>Do nosso Instagram</p></div>
  <div class="gal-grade" id="galGrade">{fotos}</div>
  <p class="gal-pe"><a class="he-btn he-linha" id="galInsta" href="https://instagram.com/estrelagastrobar" target="_blank" rel="noopener"><span>Ver mais no Instagram @estrelagastrobar</span></a></p>
</div></section>

'''
troca('<section class="secao" id="reserva"', GALERIA + '<section class="secao" id="reserva"')
troca('      <a href="#bebidas">Bebidas</a>\n      <a href="#contato">Contato</a>', '      <a href="#bebidas">Bebidas</a>\n      <a href="#galeria">Galeria</a>\n      <a href="#contato">Contato</a>')
# só mostra as fotos que existem, sempre em número par; sem fotos, a seção não aparece
# foto do topo não desce sobre a faixa ao rolar
s = s.replace('${-my*14 + s*.25}px', '${-my*14 - s*.06}px')
s = s.replace('/* voltar ao topo com anel */', '''/* galeria: só as fotos que carregaram, sempre em par */
(function(){const sec=document.getElementById('galeria');if(!sec)return;const its=[...sec.querySelectorAll('.gal-item')];let fim=0;
  const pronto=()=>{if(++fim<its.length)return;const ok=its.filter(f=>f.dataset.ok);const passo=ok.length>=4?4:2;while(ok.length%passo)ok.pop().dataset.ok='';
    its.forEach(f=>{f.hidden=!f.dataset.ok});sec.hidden=its.filter(f=>!f.hidden).length<2;
    const l=document.querySelector('.menu-topo a[href="#galeria"]');if(l)l.hidden=sec.hidden};
  its.forEach(f=>{const i=f.querySelector('img');i.loading='eager';
    const ok=()=>{f.dataset.ok='1';pronto()},erro=()=>{pronto()};
    if(i.complete&&i.naturalWidth)ok();else if(i.complete)erro();else{i.addEventListener('load',ok);i.addEventListener('error',erro)}})})();
/* voltar ao topo com anel */''', 1)
css += """
/* ===== destaques: fundo na paleta da foto do topo (ardósia escura, quase preta) ===== */
.quadro{background:radial-gradient(800px 500px at 50% 0%,rgba(210,168,91,.06),transparent 60%),
  radial-gradient(600px 600px at 100% 100%,rgba(142,28,34,.10),transparent 60%),
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300' viewBox='0 0 300 300' preserveAspectRatio='none'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='4' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .07 0 0 0 0 .085 0 0 0 0 .065 0 0 0 .6 0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23p)'/%3E%3C/svg%3E") center/100% 100% no-repeat,
  linear-gradient(160deg,#0f120e,#070806 55%,#0b0d09)}
.prato .foto,.cf-card .foto{background:radial-gradient(circle at 34% 28%,#2c3027,#11140e 56%,#050604)}
"""
css += '''
/* ===== galeria (fotos inteiras, sem corte) ===== */
.galeria-sec{padding-top:40px}
.gal-grade{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-top:36px}
.gal-item{margin:0;aspect-ratio:4/5;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgba(210,168,91,.25),0 18px 40px -20px #000;background:#140d0d}
.gal-item img{display:block;width:100%;height:100%;object-fit:contain;transition:transform .6s var(--ease)}
.gal-item:hover img{transform:scale(1.03)}
.gal-pe{text-align:center;margin:30px 0 0}
@media (max-width:860px){.gal-grade{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.gal-item{border-radius:10px}.gal-pe .he-btn{font-size:.9rem;padding:12px 18px}}
'''
s = s.replace("  const ig=document.getElementById('insta')", "  if(/^https:\\/\\/[^\\s\"'<>]+$/.test(L.cardapioDigital||''))document.querySelectorAll('[data-cardapio]').forEach(a=>{a.href=L.cardapioDigital});\n  const ig=document.getElementById('insta')", 1)
# foto da fachada no fim do site (inteira, sem corte), logo antes do rodapé
Image.open(f'{AQUI}/fachada.webp').convert('RGB').save(f'{DEST}/img/fachada.jpg', quality=84, optimize=True, progressive=True)
FACHADA = """<section class="fachada" aria-label="Fachada do Estrela Gastrobar">
  <figure class="fach-foto"><img src="img/fachada.jpg" alt="Fachada do Estrela Gastrobar à noite, com o letreiro iluminado e a guitarra gigante" width="2000" height="857" loading="lazy"></figure>
  <div class="fach-txt"><p class="fach-tit">Esperamos por você</p><p data-cfg="endereco">Rua Osório de Almeida Taques, 400 · Estrela · Ponta Grossa</p></div>
</section>
"""
troca('</div></section>\n</main>', '</div></section>\n' + FACHADA + '</main>')
css += """
/* ===== fachada no fim do site: foto inteira que nasce e some no fundo escuro ===== */
.fachada{position:relative;margin:30px auto 0;padding:0 max(24px,env(safe-area-inset-left));max-width:1040px}
.fach-foto{margin:0;--fv:linear-gradient(transparent,#000 12%,#000 82%,transparent);--fh:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);-webkit-mask-image:var(--fv),var(--fh);-webkit-mask-composite:source-in;mask-image:var(--fv),var(--fh);mask-composite:intersect}
.fach-foto img{display:block;width:100%;height:auto}
.fach-txt{position:relative;text-align:center;margin:-34px auto 0;padding:0 16px 54px;color:var(--suave,#b9ab95)}
.fach-txt p{margin:0}
.fach-tit{font:italic 400 clamp(1.6rem,3vw,2.4rem)/1.1 var(--serif);color:var(--ambar-2,#f0d49a);margin-bottom:8px!important}
@media (max-width:860px){.fachada{padding:0 16px}.fach-txt{margin-top:-6px;padding-bottom:40px}}
"""
# ===== quadro "Destaques da noite" no modelo aprovado: marca, estrela, 3 x 2 pratos redondos e faixa de 3 ícones =====
QUADRO_NOVO = '''<div class="quadro-cab">
        <div class="q-marca"><img src="img/logo.png" alt="" width="84" height="84"><span><b>ESTRELA</b><small>GASTROBAR</small></span></div>
        <div class="q-estrela" aria-hidden="true"><i></i><svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="m12 2.6 2.8 6.1 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.8 3.3 1.4-6.6-5-4.5 6.6-.7z"/></svg><i></i></div>
        <div class="sub">À LA CARTE</div><h2 class="quadro-tit">Destaques da <em>noite</em></h2><p class="data-noite" data-cfg="horarioCurto">Todos os dias · 11h às 23h30</p></div>
      <div class="grade quadro-grade" data-cat="destaques"></div>
      <div class="q-faixa">
        <div><svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M4 24h24M6.5 24a9.5 9.5 0 0 1 19 0M16 14.5v-2.2M14 12.3h4M3 27h26"/></svg><span>Buffet no almoço</span></div>
        <div><svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M9 6h14l5 7-12 14L4 13zM4 13h24M12.5 6 10 13l6 14 6-14-2.5-7"/></svg><span>À la carte à noite</span></div>
        <div><svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M10 4h12l-.6 8a5.4 5.4 0 0 1-10.8 0zM10.3 9h11.4M16 17.4V27M11 28h10"/></svg><span>Happy hour e música ao vivo</span></div>
      </div>'''
s, n_ = re.subn(r'<div class="quadro-cab"><div class="sub"><i></i>À LA CARTE<i></i></div><h2 class="quadro-tit">Destaques da <em>noite</em></h2><p class="data-noite" data-cfg="horarioCurto">[^<]*</p></div>\s*<div class="grade quadro-grade" data-cat="noite"></div>\s*<p class="quadro-pe">.*?</p>', lambda m: QUADRO_NOVO, s, count=1, flags=re.S)
assert n_ == 1, 'quadro não encontrado'
css += """
/* ===== quadro "Destaques da noite" (modelo aprovado) ===== */
.quadro{max-width:1180px}
.quadro .ramo{display:none}
.q-marca{display:flex;align-items:center;justify-content:center;gap:18px}
.q-marca img{width:84px;height:84px;border-radius:50%;box-shadow:0 0 0 1px rgba(217,181,106,.55),0 10px 30px -10px #000}
.q-marca span{display:flex;flex-direction:column;align-items:flex-start;gap:8px;line-height:1}
.q-marca b{font:400 2rem/1 var(--sans);letter-spacing:.34em;color:var(--creme)}
.q-marca small{font:500 .8rem/1 var(--sans);letter-spacing:.62em;color:var(--ambar-2,#f0d49a)}
.q-estrela{display:flex;align-items:center;justify-content:center;gap:22px;margin:30px 0 22px;color:var(--ambar-2,#f0d49a)}
.q-estrela i{width:min(220px,26vw);height:1px;background:linear-gradient(90deg,transparent,rgba(217,181,106,.75))}
.q-estrela i:last-child{background:linear-gradient(90deg,rgba(217,181,106,.75),transparent)}
.quadro-cab .sub{display:block;margin:0;font:400 .9rem/1 var(--sans);letter-spacing:.5em;margin-right:-.5em;color:var(--creme-2)}
.quadro-cab h2.quadro-tit{margin:14px 0 0;font:italic 400 clamp(2.6rem,6.2vw,4.8rem)/1.05 var(--serif);letter-spacing:0;margin-right:0;color:var(--creme)}
.quadro-cab h2.quadro-tit em{color:var(--ambar-2,#f0d49a)}
.quadro-cab .data-noite{display:flex;align-items:center;gap:18px;margin:16px 0 0;font:italic 400 1.35rem/1.2 var(--serif);color:var(--creme-2);letter-spacing:.02em;text-transform:none}
.quadro-cab .data-noite::before,.quadro-cab .data-noite::after{content:"";width:64px;height:1px;background:rgba(217,181,106,.55)}
.quadro .quadro-grade.grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:48px 34px!important;margin-top:56px}
.quadro-grade .prato{display:flex;flex-direction:column;align-items:center;text-align:center;gap:0}
.quadro-grade .prato .foto{width:min(270px,100%);padding:3.2%;background:#0b0a09;box-shadow:0 0 0 1.5px rgba(217,181,106,.7),0 26px 44px -22px #000}
.quadro-grade .prato .txt{margin-top:22px}
.quadro-grade .prato h4{margin:0 auto;font:500 1.15rem/1.4 var(--serif);letter-spacing:.26em;text-transform:uppercase;color:#EBD7AE;max-width:15em}
.quadro-grade .prato h4::after{content:"";display:block;width:26px;height:1px;margin:14px auto 0;background:var(--ambar-2,#f0d49a)}
.quadro-grade .prato:hover h4{color:var(--ambar-2,#f0d49a)}
.quadro-grade .prato p{margin:12px auto 0;max-width:26ch;font-size:.98rem;line-height:1.55;color:var(--creme-2)}
.quadro-grade .prato .preco{display:none}
.q-faixa{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:60px;border-top:1px solid rgba(217,181,106,.28);border-bottom:1px solid rgba(217,181,106,.28)}
.q-faixa>div{display:flex;align-items:center;justify-content:center;gap:16px;padding:22px 12px;color:var(--ambar-2,#f0d49a)}
.q-faixa>div+div{border-left:1px solid rgba(217,181,106,.28)}
.q-faixa span{font:400 1.05rem/1.3 var(--sans);color:var(--creme)}
@media (max-width:860px){
  .q-marca img{width:64px;height:64px}.q-marca b{font-size:1.5rem}.q-marca small{font-size:.66rem}
  .q-estrela{margin:22px 0 16px}
  .quadro-cab .data-noite{font-size:1.1rem;gap:12px}.quadro-cab .data-noite::before,.quadro-cab .data-noite::after{width:30px}
  .quadro .quadro-grade.grade{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:34px 16px!important;margin-top:40px}
  .quadro-grade .prato .txt{margin-top:16px}
  .quadro-grade .prato h4{font-size:.92rem;letter-spacing:.16em}
  .quadro-grade .prato p{font-size:.84rem}
  .q-faixa{grid-template-columns:1fr;margin-top:44px}
  .q-faixa>div{justify-content:flex-start;padding:14px 8px}
  .q-faixa>div+div{border-left:0;border-top:1px solid rgba(217,181,106,.18)}
}
"""

# ---------- todas as categorias no mesmo desenho dos Destaques (pratos redondos centralizados) ----------
css += """
/* ===== categorias: prato redondo com aro dourado, nome em caixa alta e traço ===== */
.categoria .grade{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:48px 30px!important;margin-top:56px}
.categoria .grade:has(>.prato:nth-child(5)):not(:has(>.prato:nth-child(7))){grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:48px 34px!important}
.categoria .grade .prato{display:flex;flex-direction:column;align-items:center;text-align:center;gap:0}
.categoria .grade .prato .foto{width:min(250px,100%);padding:3.2%;background:#0b0a09;box-shadow:0 0 0 1.5px rgba(217,181,106,.7),0 26px 44px -22px #000}
.categoria .grade .prato .txt{margin-top:22px}
.categoria .grade .prato h4{margin:0 auto;font:500 1.08rem/1.4 var(--serif);letter-spacing:.22em;text-transform:uppercase;color:#EBD7AE;max-width:15em}
.categoria .grade .prato h4::after{content:"";display:block;width:26px;height:1px;margin:14px auto 0;background:var(--ambar-2,#f0d49a)}
.categoria .grade .prato:hover h4{color:var(--ambar-2,#f0d49a)}
.categoria .grade .prato p{margin:12px auto 0;max-width:26ch;font-size:.95rem;line-height:1.55;color:var(--creme-2)}
.categoria .grade .prato .preco{display:none}
@media (max-width:1040px){.categoria .grade{grid-template-columns:repeat(2,minmax(0,1fr))!important}.categoria .grade:has(>.prato:nth-child(5)):not(:has(>.prato:nth-child(7))){grid-template-columns:repeat(3,minmax(0,1fr))!important}}
@media (max-width:860px){
  .categoria .grade,.categoria .grade:has(>.prato:nth-child(5)):not(:has(>.prato:nth-child(7))){grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:34px 16px!important;margin-top:40px}
  .categoria .grade .prato .txt{margin-top:16px}
  .categoria .grade .prato h4{font-size:.9rem!important;letter-spacing:.14em!important}
  .categoria .grade .prato p{font-size:.82rem!important}
}
/* ===== ajustes de celular: nomes sem hífen quebrado, botões com respiro ===== */
.categoria .grade .prato h4,.quadro-grade .prato h4{overflow-wrap:normal!important;hyphens:none!important;-webkit-hyphens:none!important;word-break:normal!important}
.pedir-online{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 14px}
.pedir-online p{flex-basis:100%}
@media (max-width:420px){.categoria .grade .prato h4,.quadro-grade .prato h4{font-size:.8rem!important;letter-spacing:.1em!important}}
/* ===== Sobre o Estrela: a logo no lugar da foto ===== */
#janela-img{display:block;width:100%;height:auto;aspect-ratio:1;transform:none!important}
.janela{align-self:center}
"""
LOGO_SVG = """<svg id="janela-img" viewBox="0 0 600 600" role="img" aria-label="Logo do Estrela Gastrobar" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="lg-fundo" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#9a1424"/><stop offset=".55" stop-color="#6a0814"/><stop offset="1" stop-color="#3c0309"/></radialGradient>
<linearGradient id="lg-ouro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dca0"/><stop offset=".5" stop-color="#c8923f"/><stop offset="1" stop-color="#f0cf8a"/></linearGradient>
<linearGradient id="lg-escudo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c0242c"/><stop offset=".45" stop-color="#5a0c12"/><stop offset="1" stop-color="#140406"/></linearGradient>
</defs>
<circle cx="300" cy="300" r="300" fill="url(#lg-fundo)"/>
<circle cx="300" cy="300" r="282" fill="none" stroke="url(#lg-ouro)" stroke-width="3"/>
<g fill="none" stroke="url(#lg-ouro)" stroke-width="5" stroke-linecap="round">
<path d="M236 300c-30-8-44-30-36-52 6-16 24-18 30-6 5 10-4 18-11 14"/><path d="M226 270c-18-10-20-34-6-44 10-7 22 0 19 10"/>
<path d="M364 300c30-8 44-30 36-52-6-16-24-18-30-6-5 10 4 18 11 14"/><path d="M374 270c18-10 20-34 6-44-10-7-22 0-19 10"/>
</g>
<path d="M238 166q31-4 62-20q31 16 62 20v84q0 50-62 72q-62-22-62-72z" fill="url(#lg-escudo)" stroke="url(#lg-ouro)" stroke-width="6" stroke-linejoin="round"/>
<polygon points="300.0,196.0 309.4,223.1 338.0,223.6 315.2,240.9 323.5,268.4 300.0,252.0 276.5,268.4 284.8,240.9 262.0,223.6 290.6,223.1" fill="url(#lg-ouro)"/>
<text x="300" y="418" text-anchor="middle" font-family="Cormorant,Georgia,serif" font-weight="700" font-size="124" fill="#f8ecd4">Estrela</text>
<text x="303" y="478" text-anchor="middle" font-family="Jost,system-ui,sans-serif" font-weight="500" font-size="36" letter-spacing="9" fill="#f0e2c8">GASTROBAR</text>
</svg>"""
troca('<img id="janela-img" src="img/ambiente.jpg" alt="Mesa posta com taças e velas acesas (foto ilustrativa)">', LOGO_SVG)
# link da área do restaurante (painel com a marca do Estrela) no rodapé
troca('· <a href="admin/" rel="nofollow" style="display:none"></a></div>',
      '· <a class="area-rest" href="/painel/?loja=estrela-gastrobar" rel="nofollow">Área do restaurante</a></div>')
css += """
.aviso .area-rest{color:var(--ambar-2,#f0d49a);text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
"""
# foto da entrada do painel (extra.painelFoto)
shutil.copy(f'{AQUI}/entrada-painel.jpg', f'{DEST}/img/entrada-painel.jpg')
shutil.copy(f'{AQUI}/entrada-painel-larga.jpg', f'{DEST}/img/entrada-painel-larga.jpg')
s = s.replace('\n</style>\n</head>', css + '\n</style>\n</head>', 1)
open(p, 'w').write(s)

cfg = open(f'{DEST}/assets/config.js').read()
def c(k, v):
    global cfg
    cfg, n = re.subn(rf'(\n  {k}: )("[^"]*"|\[[^\]]*\])', lambda m: m.group(1) + js(v), cfg, count=1)
    assert n, k
c('nome', 'Estrela Gastrobar'); c('letra', 'E'); c('slogan', 'GASTROBAR · PONTA GROSSA'); c('tipo', 'GASTROBAR')
c('selo', 'BUFFET NO ALMOÇO · À LA CARTE À NOITE · HAPPY HOUR E MÚSICA AO VIVO · ')
c('frase', 'Buffet no almoço, à la carte à noite, happy hour e música ao vivo.')
c('horarioCurto', 'Todos os dias · 11h às 23h30')
c('horarios', ['Todos os dias: 11h às 23h30', 'Almoço: buffet por quilo', 'Happy hour: terça a sexta, 17h às 19h30'])
c('endereco', 'Rua Osório de Almeida Taques, 400 · Estrela'); c('cidade', 'Ponta Grossa · PR')
c('telefone', '(42) 2702-0484'); c('instagram', '@estrelagastrobar')
c('cor', '#D2A85B'); c('corSecundaria', '#8E1C22')
cfg = cfg.replace('\n  corSecundaria:', '\n  corClara: "#F0D49A",              // tom claro da cor principal (títulos em itálico, preços)\n  corSecundaria:', 1)
open(f'{DEST}/assets/config.js', 'w').write(cfg)
print('ok', len(IMG), 'fotos,', sum(len(v) for v in PRATOS.values()), 'itens')

import subprocess, sys
subprocess.run([sys.executable, os.path.join(RAIZ, "ferramentas/csp.py"), p], check=True)
