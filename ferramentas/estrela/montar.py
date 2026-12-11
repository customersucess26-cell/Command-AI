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
from PIL import Image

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
    'mignon': f'{EB}/pratos/file-vinho.jpg', 'corte': f'{EB}/chateaubriand.jpg', 'camarao': f'{EB}/frutos-mar.jpg',
    'salmao': f'{EB}/pratos/salmao.jpg', 'risoto': f'{EB}/pratos/risoto.jpg', 'trufado': f'{EB}/risoto-trufas.jpg',
    'ravioli': f'{EB}/pratos/ravioli.jpg', 'agnolotti': f'{EB}/pratos/agnolotti.jpg', 'tabua': f'{EB}/tabua.jpg',
    'bruschetta': f'{EB}/bruschetta.jpg', 'carpaccio': f'{EB}/carpaccio.jpg', 'fritas': f'{BR}/fritas.jpg',
    'batata': f'{BR}/batata.jpg', 'onion': f'{BR}/acomp-onion-rings.jpg', 'fondant': f'{EB}/pratos/fondant.jpg',
    'tiramisu': f'{EB}/tiramisu.jpg', 'cheesecake': f'{EB}/cheesecake.jpg', 'torta': f'{EB}/torta-limao.jpg',
    'buf-massa': f'{EB}/pratos/agnolotti.jpg', 'buf-risoto': f'{EB}/pratos/risoto-topo.jpg',
    'buf-carne': f'{EB}/bourguignon.jpg', 'buf-salada': f'{EB}/salada-burrata.jpg',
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
 'carnes': L('mignon', 'corte', 'camarao', 'salmao'),
 'massas': L('risoto', 'trufado', 'ravioli', 'agnolotti'),
 'porcoes': L('fritas', 'batata', 'onion', 'tabua', 'bruschetta', 'carpaccio'),
 'sobremesas': L('fondant', 'tiramisu', 'cheesecake', 'torta'),
}
SECOES = [
 ('almoco', 'Buffet do <em>almoço</em>', 'Buffet por quilo, todos os dias'),
 ('carnes', 'Carnes e <em>camarões</em>', 'À la carte, à noite'),
 ('massas', 'Massas e <em>risotos</em>', 'Preparados na hora'),
 ('porcoes', 'Porções e <em>petiscos</em>', 'Para dividir na mesa'),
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
  <div class="pedir-online rv"><p><b>Happy hour</b> de terça a sexta, das 17h às 19h30, e música ao vivo. Garanta a sua mesa pelo WhatsApp.</p><a class="btn btn-ouro magnetico" href="#reserva">Reservar mesa</a></div>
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
troca('<a class="btn btn-ouro magnetico" href="#menu">Ver o menu da noite</a>', '<a class="btn btn-ouro magnetico" href="#menu">Ver o cardápio</a>')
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
s = s.replace("  const ig=document.getElementById('insta')", "  if(/^https:\\/\\/[^\\s\"'<>]+$/.test(L.cardapioDigital||''))document.querySelectorAll('[data-cardapio]').forEach(a=>{a.href=L.cardapioDigital});\n  const ig=document.getElementById('insta')", 1)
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
