"""Loja (cardápio digital, pedido e rastreio) do Estrela Gastrobar em /l/estrela-gastrobar.
Uso: python3 ferramentas/estrela/montar.py && python3 ferramentas/estrela/loja.py
Usa as fotos do site (/estrelagastrobar/img), gera a semente JSON e o SQL 20-estrela-gastrobar.sql.
Preços de referência (o dono ajusta no painel). Item com preço 0 aparece como "Consulte" e não entra no pedido."""
import json, os, re, shutil, subprocess, sys
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
SITE = os.path.join(RAIZ, 'sites/demo-estrela-gastrobar/img')
# as fotos já estão no site do cliente (public_html/estrelagastrobar/img): a loja usa as mesmas
URL = '/estrelagastrobar/img'

# os mesmos pratos do site (dicionário P do montar.py)
fonte = open(os.path.join(AQUI, 'montar.py'), encoding='utf-8').read()
P = {}; exec(re.search(r'^P = \{.*?^\}', fonte, re.S | re.M).group(0), {}, ns := {}); P = ns['P']

EX = '/assets/img/exemplo'   # fotos de exemplo que já estão no servidor da plataforma
def g(gid, nome, mn, mx, itens):   # grupo de opções: itens = [(nome, preço a mais)]
    return {'id': gid, 'nome': nome, 'min': mn, 'max': mx,
            'itens': [{'id': f'{gid}{i}', 'nome': n, 'preco': v} for i, (n, v) in enumerate(itens, 1)]}
PONTO = lambda gid: g(gid, 'Ponto da carne', 1, 1, [('Mal passado', 0), ('Ao ponto', 0), ('Bem passado', 0)])
ACOMP = lambda gid: g(gid, 'Acompanhamento', 1, 1, [('Arroz e batata frita', 0), ('Risoto de parmesão', 12), ('Legumes salteados', 0)])
ADIC = lambda gid: g(gid, 'Adicionais', 0, 3, [('Bacon', 6), ('Cheddar', 5), ('Ovo', 4)])
FRITAS = lambda gid: g(gid, 'Quer batata frita?', 0, 1, [('Com batata frita', 12)])
TAM = lambda gid: g(gid, 'Tamanho', 1, 1, [('Meia porção', 0), ('Inteira', 14)])

EBANO = os.path.join(RAIZ, 'sites/restaurante-ebano/img/pratos')
CARD = os.path.join(SITE, 'cardapio')
W, H = 1200, 900   # toda foto do cardápio sai em 4:3 (o quadro do cartão), então nada é cortado nem fica com tarja

def compor(origem, nome, corte=.08):
    """Coloca a foto inteira num quadro 4:3: a foto fica no centro, sem corte, e as laterais
    são a própria foto desfocada e escurecida, com a emenda esfumada."""
    from PIL import ImageFilter, ImageEnhance
    im = Image.open(origem).convert('RGB'); w, h = im.size
    esc = max(W / w, H / h); fundo = im.resize((round(w * esc), round(h * esc)), Image.LANCZOS)
    fundo = fundo.crop(((fundo.width - W) // 2, (fundo.height - H) // 2, (fundo.width - W) // 2 + W, (fundo.height - H) // 2 + H))
    fundo = ImageEnhance.Brightness(fundo.filter(ImageFilter.GaussianBlur(42))).enhance(.62)
    # pratos: aproxima até 8% por borda (só aparo de prato/fundo; a comida fica inteira); bebidas: nenhum corte para quase fechar o quadro
    esc = min(min(W / w, H / h) / (1 - 2 * corte), max(W / w, H / h)); fw, fh = round(w * esc), round(h * esc)
    frente = im.resize((fw, fh), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    cx, cy = max(0, (fw - W) // 2), max(0, (fh - H) // 2)
    frente = frente.crop((cx, cy, cx + min(fw, W), cy + min(fh, H))); fw, fh = frente.size
    m = Image.new('L', (fw, fh), 255); d = 46   # borda esfumada só nos lados que encostam no fundo
    from PIL import ImageDraw
    dr = ImageDraw.Draw(m)
    for i in range(d):
        v = round(255 * (i / d) ** 1.4)
        if fw < W: dr.line([(i, 0), (i, fh)], v); dr.line([(fw - 1 - i, 0), (fw - 1 - i, fh)], v)
        if fh < H: dr.line([(0, i), (fw, i)], v); dr.line([(0, fh - 1 - i), (fw, fh - 1 - i)], v)
    fundo.paste(frente, ((W - fw) // 2, (H - fh) // 2), m)
    os.makedirs(CARD, exist_ok=True); fundo.save(f'{CARD}/{nome}.jpg', quality=86, optimize=True, progressive=True)
    return f'{URL}/cardapio/{nome}.jpg'

def item(k, preco, destaque=False, selo='', opcoes=(), unid='', nome=None, desc=None, src=None):
    """k: prato do site (dicionário P) ou nome novo. src: foto de origem (melhor resolução quando existe)."""
    n0, d0 = (P[k][1], P[k][2]) if k in P else ('', '')
    if src is None: src = f'{EBANO}/{k}.jpg' if os.path.exists(f'{EBANO}/{k}.jpg') else f'{SITE}/pratos/{P[k][0]}.jpg'
    assert os.path.exists(src), src
    return {'nome': nome or n0, 'desc': desc or d0, 'preco': preco, 'unid': unid, 'foto': compor(src, k),
            'destaque': destaque, 'selo': selo, 'opcoes': list(opcoes)}

def bebida(arq, preco, nome, desc, opcoes=(), compoe=False):
    """Bebidas: fotos de produto 960x720 (4:3) que já estão no servidor da plataforma."""
    src = os.path.join(RAIZ, 'plataforma' + EX, arq); assert os.path.exists(src), arq
    foto = compor(src, os.path.splitext(os.path.basename(arq))[0], 0) if compoe else f'{EX}/{arq}'
    return {'nome': nome, 'desc': desc, 'preco': preco, 'unid': '', 'foto': foto, 'destaque': False, 'selo': '', 'opcoes': list(opcoes)}

if os.path.isdir(CARD): shutil.rmtree(CARD)
# só fotos boas (720 px ou mais); cada categoria com 4, 6 ou 8 itens para as linhas fecharem certinho
categorias = [
 {'nome': 'Carnes e peixes', 'itens': [   # fotos do modelo aprovado pelo cliente (ferramentas/estrela/carnes)
   item('mignon', 89.9, True, 'Mais pedido', [PONTO('m1'), ACOMP('m2')], src=f'{EBANO}/file-vinho.jpg'),
   item('chateaubriand', 99.9, opcoes=[PONTO('h1'), ACOMP('h2')], nome='Chateaubriand', desc='Miolo do filé alto e suculento, com batatas e molho especial.', src=f'{AQUI}/carnes/chateaubriand.jpg'),
   item('corte', 129.9, opcoes=[PONTO('t1')], unid='serve 2', src=f'{AQUI}/carnes/corte.jpg'),
   item('frango-vinho', 64.9, nome='Frango ao vinho', desc='Sobrecoxa cozida lentamente no vinho tinto, com cebolinhas e cogumelos.', src=f'{AQUI}/carnes/frango-vinho.jpg'),
   item('camarao', 84.9, True, opcoes=[ACOMP('c1')], src=f'{AQUI}/carnes/camarao.jpg'),
   item('salmao', 74.9, opcoes=[ACOMP('s1')], src=f'{AQUI}/carnes/salmao.jpg'),
   item('papillote', 79.9, nome='Salmão em papillote', desc='Salmão assado no papel com ervas, limão e legumes.', src=f'{AQUI}/carnes/papillote.jpg'),
   item('tartare', 54.9, nome='Steak tartare', desc='Carne picada na ponta da faca, temperada, com gema e torradas.', src=f'{AQUI}/carnes/tartare.jpg')]},
 {'nome': 'Massas e risotos', 'itens': [
   item('risoto', 64.9), item('trufado', 72.9, True, 'Especial'), item('ravioli', 59.9), item('agnolotti', 56.9)]},
 {'nome': 'Entradas e porções', 'itens': [
   item('bruschetta', 32.9), item('carpaccio', 46.9),
   item('burrata', 54.9, nome='Burrata com tomates', desc='Burrata cremosa sobre tomates confitados, azeite e manjericão.'),
   item('salada', 49.9, nome='Salada com burrata', desc='Folhas, legumes grelhados, pesto e burrata.', src=f'{SITE}/pratos/buf-salada.jpg'),
   item('tabua', 89.9, unid='serve 2 a 3'),
   item('fritas', 29.9, opcoes=[TAM('p1')]), item('batata', 39.9, opcoes=[TAM('p2')]), item('onion', 34.9)]},
 {'nome': 'Sobremesas', 'itens': [
   item('fondant', 32.9), item('tiramisu', 29.9), item('cheesecake', 27.9), item('torta', 24.9)]},
 {'nome': 'Bebidas', 'itens': [
   bebida('fornalha/beb-cerveja.jpg', 13.9, 'Cerveja long neck', 'Bem gelada.', [g('b1', 'Escolha', 1, 1, [('Heineken', 0), ('Stella Artois', 0), ('Corona', 2)])], compoe=True),
   bebida('fornalha/beb-agua.jpg', 6.0, 'Água mineral', '500 ml.', [g('b2', 'Escolha', 1, 1, [('Sem gás', 0), ('Com gás', 0)])], compoe=True),
   bebida('bebidas/coca-cola-lata.jpg', 7.0, 'Coca-Cola', 'Lata 350 ml.'),
   bebida('bebidas/coca-zero-lata.jpg', 7.0, 'Coca-Cola Zero', 'Lata 350 ml.'),
   bebida('bebidas/fanta-guarana-lata.jpg', 7.0, 'Fanta Guaraná', 'Lata 350 ml.'),
   bebida('bebidas/fanta-laranja-lata.jpg', 7.0, 'Fanta Laranja', 'Lata 350 ml.'),
   bebida('bebidas/sprite-lata.jpg', 7.0, 'Sprite', 'Lata 350 ml.'),
   bebida('bebidas/schweppes-lata.jpg', 7.0, 'Schweppes Citrus', 'Lata 350 ml.')]},
 {'nome': 'Vinhos e espumantes', 'itens': [
   bebida('bebidas/espumante-chandon.jpg', 189.0, 'Chandon Brut', 'Espumante · garrafa 750 ml.'),
   bebida('bebidas/espumante-salton.jpg', 99.0, 'Salton Brut', 'Espumante · garrafa 750 ml.'),
   bebida('bebidas/vinho-casillero.jpg', 119.0, 'Casillero del Diablo', 'Cabernet Sauvignon · Chile · 750 ml.'),
   bebida('bebidas/vinho-malbec.jpg', 129.0, 'Malbec', 'Tinto argentino · 750 ml.'),
   bebida('bebidas/vinho-cabernet.jpg', 119.0, 'Cabernet Sauvignon', 'Tinto · 750 ml.'),
   bebida('bebidas/vinho-carmenere.jpg', 109.0, 'Carménère', 'Tinto chileno · 750 ml.'),
   bebida('bebidas/vinho-chianti.jpg', 159.0, 'Chianti Classico', 'Tinto italiano · 750 ml.'),
   bebida('bebidas/vinho-pinot-noir.jpg', 139.0, 'Pinot Noir', 'Tinto · 750 ml.')]},
]
semente = {'loja': {
  'slug': 'estrela-gastrobar', 'store_name': 'Estrela Gastrobar', 'modelo': 'restaurante',
  'descricao': 'Carnes, camarões, massas, risotos e porções. Peça aqui e acompanhe o seu pedido.',
  'whatsapp': '5542999006578', 'address': 'Rua Osório de Almeida Taques, 400 · Estrela · Ponta Grossa',
  'hours': 'Todos os dias · 11h às 23h30', 'instagram': '@estrelagastrobar',
  'cor': '#8E1C22', 'logo_url': f'{URL}/logo.png', 'capa_url': f'{URL}/capa-loja.jpg',
  'delivery_fee': 0, 'min_order': 0, 'accept_orders': True, 'faz_entrega': False, 'faz_retirada': True, 'pagamentos': ['Pix', 'Cartão', 'Dinheiro'],
  'extra': {'paleta': 'premium', 'vitrine': 'gastro', 'categorias': {
    'Carnes e peixes': {'sub': 'Grelhados, assados e clássicos do Estrela', 'nota': 'Servidos com acompanhamento'},
    'Massas e risotos': {'sub': 'Massas frescas e risotos cremosos', 'nota': 'Preparados na hora'},
    'Entradas e porções': {'sub': 'Para começar e para dividir', 'nota': 'Ideais para a mesa'},
    'Sobremesas': {'sub': 'O final perfeito', 'nota': 'Para adoçar a noite'},
    'Bebidas': {'sub': 'Cervejas, refrigerantes e água', 'nota': 'Sempre bem geladas'},
    'Vinhos e espumantes': {'sub': 'Rótulos para acompanhar o seu prato', 'nota': 'Garrafa de 750 ml'}},
  'etiqueta': 'Gastrobar · Ponta Grossa', 'secoes': {
    'sobre': {'titulo': 'Sabores inesquecíveis em um só lugar',
              'texto': 'À noite, cardápio à la carte com carnes, camarões, massas, risotos e porções.\nPeça aqui e acompanhe o seu pedido até a sua porta.',
              'foto': f'{URL}/cardapio/tabua.jpg'},
    'galeria': {'fotos': [f'{URL}/cardapio/{k}.jpg' for k in ('mignon', 'camarao', 'trufado', 'tabua', 'salmao', 'fondant')]}}}},
 'categorias': categorias}
sj = os.path.join(RAIZ, 'plataforma/supabase/sementes/estrela-gastrobar.json')
json.dump(semente, open(sj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
subprocess.run([sys.executable, os.path.join(RAIZ, 'ferramentas/semente-loja-sql.py'), sj,
                os.path.join(RAIZ, 'plataforma/supabase/20-estrela-gastrobar.sql')], check=True)
print('ok', sum(len(c['itens']) for c in categorias), 'itens')
