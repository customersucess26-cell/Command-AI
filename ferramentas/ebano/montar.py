# Monta sites/restaurante-ebano a partir do site Âmbar (efeitos) + ebano.css. Uso: python3 ferramentas/ebano/montar.py && python3 ferramentas/csp.py sites/restaurante-ebano/index.html
import re, math, shutil, os, json
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/'
src=open(R+'sites/ambar/index.html').read()
dst=R+'sites/restaurante-ebano/'
if not os.path.exists(dst):
    shutil.copytree(R+'sites/ambar',dst)
s=src
def rep(a,b,count=1):
    global s
    assert a in s,('faltou',a[:80])
    s=s.replace(a,b) if count==0 else s.replace(a,b,count)

# ---------- cores ----------
for a,b in [('#c98a3e','#c9b07a'),('#e8bf7a','#e6d3a3'),('#9c5a2b','#6f7d52'),('rgba(201,138,62','rgba(201,176,122'),
            ('rgba(232,191,122','rgba(230,211,163'),('rgba(232,170,90','rgba(214,190,140'),('#f5d79c','#f3e6c4'),
            ('#a8662c','#9b8657'),('#7a4a1f','#7d6c45'),('#b86a32','#83925f'),('rgba(255,214,150','rgba(240,226,190'),
            ('rgba(255,200,110','rgba(240,220,170'),('rgba(255,150,50','rgba(200,170,110'),('#110f0d','#0d0e0d'),('#1a1713','#161816'),('#241f19','#1f221f'),('#12100e','#0d0e0d')]:
    s=s.replace(a,b)

# ---------- ramo de oliveira (svg) ----------
def ramo(n=9,flip=False):
    pts=[];out=['<path d="M6 194 C 60 150, 110 110, 196 20" fill="none" stroke="url(#gR)" stroke-width="2.2" stroke-linecap="round"/>']
    for i in range(n):
        t=(i+1)/(n+1)
        x=6+190*t; y=194-174*(t**0.95)
        ang=-45
        for side in (1,-1):
            a=ang+side*(48-14*t)
            L=34-12*t
            cx=x+math.cos(math.radians(a))*L/2; cy=y+math.sin(math.radians(a))*L/2
            out.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{L/2:.1f}" ry="{5.2-1.4*t:.1f}" transform="rotate({a:.0f} {cx:.1f} {cy:.1f})" fill="url(#gF)"/>')
    out.append('<ellipse cx="199" cy="17" rx="13" ry="4.4" transform="rotate(-45 199 17)" fill="url(#gF)"/>')
    return '<svg class="ramo-svg" viewBox="0 0 220 210" aria-hidden="true"><defs><linearGradient id="gF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7f8f5e"/><stop offset="1" stop-color="#3f4c33"/></linearGradient><linearGradient id="gR" x1="0" x2="1"><stop offset="0" stop-color="#5a5f45"/><stop offset="1" stop-color="#8a8a62"/></linearGradient></defs>'+''.join(out)+'</svg>'
RAMO=ramo()
MONO='<svg class="mono" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="none" stroke="url(#gM)" stroke-width="1"/><circle cx="60" cy="60" r="50" fill="none" stroke="url(#gM)" stroke-width=".6" stroke-dasharray="2 4"/><defs><linearGradient id="gM" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f3e6c4"/><stop offset=".5" stop-color="#c9b07a"/><stop offset="1" stop-color="#f3e6c4"/></linearGradient></defs><text x="60" y="80" text-anchor="middle" font-family="Cormorant,Georgia,serif" font-style="italic" font-weight="600" font-size="62" fill="url(#gM)">É</text></svg>'

# ---------- textos ----------
rep('<title>Âmbar | Cozinha &amp; Vinhos</title>','<title>Ébano | Alta Gastronomia</title>')
rep('<meta name="description" content="Âmbar, cozinha autoral e carta de vinhos. Entradas, pratos principais, acompanhamentos, sobremesas e vinhos selecionados.">',
    '<meta name="description" content="Ébano, alta gastronomia à luz baixa. Menu da noite, entradas, pratos principais, sobremesas e carta de vinhos.">')
rep('<div class="cortina" aria-hidden="true"><span>Âmbar</span></div>','<div class="cortina" aria-hidden="true"><span>Ébano</span></div>')
s=s.replace('<a class="marca" href="#inicio">Âmbar<small>COZINHA &amp; VINHOS</small></a>','<a class="marca" href="#inicio">Ébano<small>ALTA GASTRONOMIA</small></a>')
rep('<a href="#entradas">Cardápio</a>','<a href="#menu">Menu</a>\n      <a href="#entradas">Cardápio</a>')
rep('<a href="#historia">A casa</a>','<a href="#historia">História</a>')

# ---------- hero ----------
i=s.index('<section class="hero" id="inicio">'); j=s.index('</section>',i)+10
hero=f'''<section class="hero" id="inicio">
  <div class="tecido t1" aria-hidden="true"></div><div class="tecido t2" aria-hidden="true"></div>
  <div class="ramo ramo-a" aria-hidden="true">{RAMO}</div><div class="ramo ramo-b" aria-hidden="true">{RAMO}</div>
  <div class="hero-brilho" aria-hidden="true"></div>
  <div class="anel-giro" aria-hidden="true"></div>
  <div class="hero-prato" aria-hidden="true">
    <div class="hero-bg" id="hero-bg" role="img" aria-label="Risoto de trufas negras em prato escuro"><img src="img/risoto-trufas.jpg" alt=""></div>
    <div class="hero-fx"><i class="fumaca"></i><i class="fumaca"></i><i class="fumaca"></i><i class="faisca" style="left:30%;top:60%;--dx:-20px;animation-delay:0s"></i><i class="faisca" style="left:56%;top:52%;--dx:25px;animation-delay:.8s"></i><i class="faisca" style="left:42%;top:66%;--dx:-30px;animation-delay:1.6s"></i><i class="faisca" style="left:68%;top:62%;--dx:18px;animation-delay:2.4s"></i><i class="faisca" style="left:35%;top:48%;--dx:-12px;animation-delay:3.1s"></i></div>
    <div class="selo-giro"><svg viewBox="0 0 200 200"><defs><path id="cS" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0"/></defs><text><textPath href="#cS">UMA JORNADA GASTRONÔMICA · À LUZ BAIXA · DESDE O PRIMEIRO GARFO · </textPath></text></svg></div>
  </div>
  <div class="wrap">
    <div class="hero-txt">
      {MONO}
      <h1>ÉBANO</h1>
      <div class="sub"><i></i>RESTAURANTE<i></i></div>
      <div class="menu-tit">M E N U</div>
      <p class="lede">Alta gastronomia à luz baixa. Pratos autorais servidos como obra, uma carta de vinhos pensada para cada um deles e uma noite que não tem pressa de acabar.</p>
      <div class="acoes">
        <a class="btn btn-ouro magnetico" href="#menu">Ver o menu da noite</a>
        <a class="btn btn-cobre magnetico" href="#reserva">Reservar mesa</a>
      </div>
    </div>
  </div>
  <a class="rolar" href="#menu" aria-label="Rolar para baixo">ROLE<i></i></a>
</section>

<section class="secao quadro-sec" id="menu">
  <div class="wrap">
    <div class="quadro rv">
      <div class="ramo ramo-q1" aria-hidden="true">{RAMO}</div><div class="ramo ramo-q2" aria-hidden="true">{RAMO}</div>
      <div class="quadro-cab">{MONO}<h2>ÉBANO</h2><div class="sub"><i></i>RESTAURANTE<i></i></div><div class="menu-tit">M E N U</div><p class="data-noite">Menu da noite</p></div>
      <div class="grade quadro-grade" data-cat="noite"></div>
      <p class="quadro-pe"><i></i>UMA JORNADA GASTRONÔMICA<br>EM UM AMBIENTE REQUINTADO<i></i></p>
    </div>
  </div>
</section>

<section class="manifesto" id="manifesto" aria-label="Manifesto">
  <div class="wrap"><p class="mf-texto">Cada prato chega à mesa como uma pequena obra. Ingrediente da estação, fogo no tempo certo e um empratamento que pede um segundo de silêncio antes da primeira garfada.</p></div>
</section>

<section class="letreiro" aria-hidden="true">
  <div class="linha-l" data-dir="1">Vieiras · Trufas · Wagyu · Burrata · Polvo · Fondant · Vieiras · Trufas · Wagyu ·</div>
  <div class="linha-l contorno" data-dir="-1">Alta gastronomia · Carta de vinhos · Menu da noite · Alta gastronomia ·</div>
</section>'''
s=s[:i]+hero+s[j:]

# tira a seção de destaques antiga (o quadro substitui)
i=s.index('<section class="secao" id="destaques">'); j=s.index('</section>',i)+10
s=s[:i]+s[j:]
s=s.replace('<a class="rolar" href="#destaques"','<a class="rolar" href="#menu"')
rep('<div class="cab rv"><span>Sabores da noite</span><h2>Uma volta pelo <em>cardápio</em></h2></div>','<div class="cab rv"><span>Sabores da noite</span><h2>Gire o <em>prato</em></h2></div>')
rep('<section class="categoria doce" id="sobremesas"','<section class="categoria" id="sobremesas"')
rep('<h2 class="divide">Entradas</h2><p>Para abrir o apetite e a primeira garrafa</p>','<h2 class="divide"><em>Entradas</em></h2><p>Para abrir o apetite e a primeira garrafa</p>')

# história e reserva
rep('<div class="linha-sub rv">Cozinha autoral e ambiente à luz de velas</div>','<div class="linha-sub rv">Pedra escura, luz baixa e cozinha autoral</div>')
s=re.sub(r'<p class="rv">O Âmbar nasceu.*?</p>','<p class="rv">O Ébano nasceu para quem trata o jantar como acontecimento. Uma cozinha pequena, de poucos pratos e muito cuidado, que muda com a estação e serve cada criação no prato escuro que virou a nossa assinatura.</p>',s,flags=re.S)
s=s.replace('<p>Jantares de terça a domingo. Para grupos e datas especiais, fale com a gente com antecedência.</p>','<p>Jantares de terça a domingo, com poucas mesas por noite. Para datas especiais e grupos, reserve com antecedência.</p>')
s=s.replace("'Olá! Quero reservar uma mesa no Âmbar.'","'Olá! Quero reservar uma mesa no Ébano.'")
s=s.replace('<div><a class="marca" href="#inicio">Ébano<small>ALTA GASTRONOMIA</small></a></div>','<div><a class="marca" href="#inicio">Ébano<small>ALTA GASTRONOMIA</small></a><p style="margin:14px 0 0;max-width:30ch">Uma jornada gastronômica em um ambiente requintado.</p></div>')
s=s.replace('<li><a href="#entradas">Entradas</a></li>','<li><a href="#menu">Menu da noite</a></li><li><a href="#entradas">Entradas</a></li>')
assert 'Âmbar' not in s, [m.start() for m in re.finditer('Âmbar',s)]

# ---------- fundo: raios, varredura e grão ----------
rep('<i class="estrela" style="left:58%;top:15%;animation-delay:2s"></i>','<i class="raio r1"></i><i class="raio r2"></i><i class="raio r3"></i><i class="varre"></i><i class="varre b"></i><i class="estrela" style="left:58%;top:15%;animation-delay:2s"></i>')
rep('<div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div>','<div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div>\n<div class="grao" aria-hidden="true"></div>')

# ---------- dados ----------
noite="""  noite:[
    ['vieira','Vieiras seladas','Purê de couve-flor, presunto cru crocante e azeite de trufa.','68'],
    ['chateaubriand','Filé ao vinho','Molho de alho negro, chalotas assadas e ervas.','169'],
    ['tartare','Tartare de atum','Abacate, molho cítrico de yuzu e crocante de arroz.','62'],
    ['papillote','Robalo na manteiga','Purê de ervilha, aspargos grelhados e espuma de limão.','148'],
    ['salada-burrata','Burrata da estação','Tomates heirloom, manjericão e azeite extravirgem.','58'],
    ['risoto-trufas','Risoto de trufas','Arbóreo, parmesão 24 meses e trufa negra.','118'],
    ['confit-pato','Peito de pato','Laranja caramelizada, purê de pastinaca e jus de vinho.','138'],
    ['frutos-mar','Frutos do mar na brasa','Purê de batata, tapenade de azeitona e páprica defumada.','159'],
    ['cogumelos','Ravióli de cogumelos','Cogumelos da floresta, ricota e manteiga de sálvia.','96'],
    ['eclairs','Fondant de chocolate','Chocolate 70%, sorvete de baunilha e frutas vermelhas.','42']],
"""
rep('const PRATOS={\n','const PRATOS={\n'+noite)
# pratos renderizados como prato redondo
rep("""g.innerHTML=PRATOS[g.dataset.cat].map(([f,n,d,p])=>`<article class="prato rv tilt"><div class="foto"><img class="fundo" src="${src(f)}" alt="" loading="lazy"><img class="real" src="${src(f)}" alt="${n}" loading="lazy"></div><div class="linha"><h4>${n}</h4><span class="pt"></span><span class="preco">R$ ${p}</span></div><p>${d}</p></article>`).join('');""",
    """g.innerHTML=PRATOS[g.dataset.cat].map(([f,n,d,p])=>`<article class="prato rv tilt"><div class="foto"><img class="real" src="${src(f)}" alt="${n}" loading="lazy"></div><div class="txt"><h4>${n}</h4><p>${d}</p><span class="preco">R$ ${p}</span></div></article>`).join('');""")
rep("""g.innerHTML=it.map(p=>`<article class="prato rv tilt on"><div class="foto"><img class="fundo" src="${esc(foto(p.image_url))}" alt="" loading="lazy"><img class="real" src="${esc(foto(p.image_url))}" alt="${esc(p.name)}" loading="lazy"></div><div class="linha"><h4>${esc(p.name)}</h4><span class="pt"></span><span class="preco">${esc(preco(p.price))}</span></div><p>${esc(p.description)}</p></article>`).join('')});""",
    """g.innerHTML=it.map(p=>`<article class="prato rv tilt on"><div class="foto"><img class="real" src="${esc(foto(p.image_url))}" alt="${esc(p.name)}" loading="lazy"></div><div class="txt"><h4>${esc(p.name)}</h4><p>${esc(p.description)}</p><span class="preco">${esc(preco(p.price))}</span></div></article>`).join('')});""")
rep("""`<article class="cf-card" data-i="${i}"><div class="foto"><img class="fundo" src="${src(f)}" alt=""><img class="real" src="${src(f)}" alt="${n}"></div>""",
    """`<article class="cf-card" data-i="${i}"><div class="foto"><img class="real" src="${src(f)}" alt="${n}"></div>""")
rep('const letras=[];','const letras=[...document.querySelectorAll(".linha-l")];')
rep("document.querySelectorAll('a,button,.prato,.vinho,.moldura,.cf-card')","document.querySelectorAll('a,button,.prato,.vinho,.quadro,.cf-card')")

# manifesto: palavras acendem com a rolagem + ramos balançam com o mouse
rep('/* voltar ao topo com anel */','''/* manifesto: palavras acendem com a rolagem */
(function(){const t=document.querySelector('.mf-texto');if(!t)return;
  t.innerHTML=t.textContent.split(/\\s+/).map(w=>'<span>'+w+'</span>').join(' ');const ws=[...t.children];
  if(REDUZ){ws.forEach(w=>w.classList.add('aceso'));return}
  const f=()=>{const r=t.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight*.85-r.top)/(r.height+innerHeight*.35)));const k=Math.round(p*ws.length);ws.forEach((w,i)=>w.classList.toggle('aceso',i<k))};
  addEventListener('scroll',()=>raf(f),{passive:true});f()})();
/* garantia: o que já passou pela tela aparece mesmo se o observador falhar (visualizadores em iframe, celular antigo) */
(function(){const sel='.rv,.titulo,.rv-t,.arco';const mostra=()=>document.querySelectorAll(sel).forEach(el=>{if(!el.classList.contains('on')&&el.getBoundingClientRect().top<innerHeight*1.1)el.classList.add('on')});
  addEventListener('scroll',()=>raf(mostra),{passive:true});setTimeout(mostra,1800);setTimeout(()=>document.querySelectorAll(sel).forEach(el=>el.classList.add('on')),9000)})();
/* prato do topo gira devagar com a rolagem */
(function(){const pr=document.querySelector('.hero-bg img');if(!pr||REDUZ)return;addEventListener('scroll',()=>raf(()=>{pr.style.rotate=(scrollY*.06)+'deg'}),{passive:true})})();

/* voltar ao topo com anel */''')

# ---------- CSS novo ----------
css=open(''+os.path.dirname(os.path.abspath(__file__))+'/ebano.css').read()
rep('</style>\n</head>',css+'\n</style>\n</head>')
s=s.replace('<meta name="theme-color" content="#0d0e0d">','<meta name="theme-color" content="#0d0e0d">')
open(dst+'index.html','w').write(s)
c=open(dst+'assets/config.js').read().replace('Âmbar · Cozinha & Vinhos','Ébano · Alta Gastronomia').replace('site Âmbar','site Ébano').replace('#C98A3E','#C9B07A')
open(dst+'assets/config.js','w').write(c)
print('ok',len(s))
