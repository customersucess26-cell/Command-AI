"""Loja de demonstração do Luï Gastronomia (Ponta Grossa) na plataforma Bistrô Connect.
Uso: python3 ferramentas/lui/montar.py <pasta-fotos-pratos> <pasta-fotos-extras>
 - pasta-fotos-pratos: fotos 600x600 do cardápio de delivery deles (nomes como hackepeter.webp)
 - pasta-fotos-extras: logo.jpg, hero2.webp (topo), ig_*.webp (Instagram)
Grava as fotos em plataforma/assets/img/exemplo/lui/ (inteiras, sem recorte) e a semente
plataforma/supabase/sementes/lui.json. Depois: python3 ferramentas/semente-loja-sql.py ... 19-lui.sql
Preços e textos: cardápio de delivery do Luï (Anota AI) e Instagram @luigastronomia, dez/2026."""
import json, os, sys
from PIL import Image
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P, X = sys.argv[1], sys.argv[2]
DEST = os.path.join(RAIZ, 'plataforma/assets/img/exemplo/lui')
os.makedirs(DEST, exist_ok=True)
URL = '/assets/img/exemplo/lui/'

def salva(src, nome, larg=None):
    im = Image.open(src)
    im = im.convert('RGB')
    if larg and im.width > larg:
        im = im.resize((larg, round(im.height * larg / im.width)), Image.LANCZOS)
    im.save(os.path.join(DEST, nome), quality=86)
    return URL + nome

def f(n): return salva(os.path.join(P, n + '.webp'), n + '.jpg')
def g(id_, nome, itens): return {'id': id_, 'nome': nome, 'min': 1, 'max': 1, 'itens': [{'id': f'{id_}{k+1}', 'nome': n, 'preco': 0} for k, n in enumerate(itens)]}
def it(foto, nome, desc, preco, destaque=False, selo='', opcoes=None, unid=''):
    return {'nome': nome, 'desc': desc, 'preco': preco, 'unid': unid, 'foto': f(foto) if foto and not foto.startswith('/') else (foto or ''),
            'destaque': destaque, 'selo': selo, 'opcoes': opcoes or []}
B = '/assets/img/exemplo/bebidas/'

def gp(id_, nome, itens, mn=1, mx=1):
    return {'id': id_, 'nome': nome, 'min': mn, 'max': mx, 'itens': [{'id': f'{id_}{k+1}', 'nome': n, 'preco': pr} for k, (n, pr) in enumerate(itens)]}

# categorias com número par de itens (grade de 2 em 2), na ordem do cardápio do Anota
cats = [
 {'nome': 'Promoções', 'itens': [
  it('lasanha2', 'Lasanha para 2', 'Duas lasanhas de massa fresca com muçarela e ragu, finalizadas com grana padano, e uma bebida.', 91.80, False, 'Para dividir',
     [gp('las', 'Escolha as lasanhas', [('2 Ragu bolognese', 0), ('2 Quatro queijos à bolognese', 0), ('1 de cada', 0)]),
      gp('beb', 'Bebida', [('Água sem gás 500 ml', 5), ('Água com gás 500 ml', 5), ('Coca-Cola lata', 7), ('Coca-Cola sem açúcar lata', 7), ('Fanta Laranja lata', 7), ('Sprite lata', 7)])]),
  it('mignonfritasbeb', 'Mignon + fritas + bebida', 'Mignon grelhado (150 g), fritas e arroz branco soltinho, com uma lata à sua escolha.', 49.90, False, '', [g('bebm', 'Bebida', ['Coca-Cola', 'Coca-Cola sem açúcar', 'Sprite', 'Fanta Laranja'])]),
  it('strogonoff2', '2 strogonoffs + 2 bebidas', 'Dois strogonoffs de carne com arroz e batata palha, e duas latas.', 90.40),
  it('parmegiana', 'Parmegiana do dia', 'Sua carne preferida empanada, molho de tomate caseiro e muçarela, com arroz e fritas.', 39.90)]},
 {'nome': 'Luï do seu jeito', 'itens': [
  it('massaart', 'Massa artesanal do seu jeito', 'Escolha a massa e o molho.', 39.90, False, '', [g('mol', 'Molho', ['Pesto', 'Sugo', 'Alfredo', '4 queijos'])]),
  it('risotto', 'Risotto do seu jeito', 'Risotto cremoso com acompanhamento à sua escolha.', 39.90)]},
 {'nome': 'Entradas e porções', 'itens': [
  it('camembert', 'Camembert com mel artesanal', 'Camembert da Normandia na massa folhada, mel artesanal, castanhas caramelizadas e calda de frutas vermelhas.', 97, True, 'Favorito'),
  it('iscas', 'Iscas de mignon', 'Grelhadas com tempero da casa. Acompanham pães e farofa especial Luï.', 83.90, True, '', [g('prep', 'Como prefere?', ['Aceboladas', 'Flambadas no conhaque', 'Ao creme de gorgonzola', 'Ao molho madeira'])]),
  it('hackepeter', 'Hackepeter', 'Receita alemã da família Strasburger: carne bovina crua de primeira (250 g) temperada, com pão preto.', 57, False, 'Receita de família'),
  it('camarao', 'Camarão à milanesa', 'Porção de 400 g empanada, com molho golf.', 115),
  it('pasteis', 'Mini pastéis', 'Oito unidades, com requeijão cremoso.', 49, False, '', [gp('rech', 'Recheio', [('Linguiça Blumenau', 0), ('Camarão', 33)])]),
  it('fritas', 'Fritas Luï', 'Batatas crocantes com toque de lemon pepper.', 22)]},
 {'nome': 'Executivo', 'itens': [
  it('estrogonofe', 'Strogonoff do Tio Florian', 'Receita dos almoços de domingo da família Strasburger, com arroz e batata palha extrafina.', 39.20, False, 'Receita de família'),
  it('mignonmassa', 'Mignon com massa', 'Iscas de filé-mignon grelhado com massa na manteiga.', 48.50),
  it('massamolho', 'Massa com molho', 'Espaguete ou linguine com o molho que você escolher. Serve 1 pessoa.', 34, False, '', [g('massa', 'Massa', ['Espaguete', 'Linguine'])]),
  it('mignonfritas', 'Mignon com fritas', 'Mignon grelhado e arroz branco, com fritas crocantes ou spaghetti na manteiga.', 48, True, '', [g('acomp', 'Acompanhamento', ['Fritas crocantes', 'Spaghetti na manteiga'])])]},
 {'nome': 'Massas', 'itens': [
  it('ravioliricota', 'Ravioli de ricota e nozes', 'Inspiração siciliana: ricota, nozes e espinafre na manteiga de sálvia, com parmesão.', 69, True, 'Mais pedido'),
  it('raviolipera', 'Ravioli de pera e gorgonzola', 'Massa artesanal recheada de pera e gorgonzola ao molho Alfredo.', 80),
  it('lasanharagu', 'Lasanha ragu bolognese', 'Massa fresca, muçarela e ragu de carne, finalizada com grana padano.', 79, True),
  it('lasanha4q', 'Lasanha 4 queijos à bolognese', 'Massa fresca artesanal intercalada com molho 4 queijos à bolognese.', 83),
  it('massaart', 'Massa ao pesto', 'Massa do dia com pesto de manjericão, castanhas e tomates-cereja.', 68),
  it('gnocchi', 'Gnocchi tradicional', 'Gnocchi de batata ao molho sugo ou Alfredo.', 63, False, '', [g('mg', 'Molho', ['Sugo', 'Alfredo'])])]},
 {'nome': 'Saladas', 'itens': [
  it('saladalui', 'Salada Luï', 'Muçarela de búfala, tomate, cebola roxa, presunto de Parma e parmesão com chimichurri.', 45),
  it('saladajan', 'Salada Jan Strasburger', 'Folhas nobres, chutney de manga e bacon, cebola caramelizada, molho dijon e morangos.', 33, False, '',
     [gp('tj', 'Tamanho', [('P · serve 1', 0), ('Grande · serve 2', 23)])]),
  it('caesar', 'Salada Caesar', 'Alface, croutons, lascas de parmesão e molho cremoso, com frango grelhado ou camarão.', 33, False, '',
     [gp('tc', 'Como prefere?', [('Frango · P · serve 1', 0), ('Frango · Grande · serve 2', 23), ('Camarão · P · serve 1', 23), ('Camarão · Grande · serve 2', 46.50)])]),
  it('grill', 'Salada Grill Luï', 'Folhas, tomate-cereja, palmito e molho italiano cítrico, com o grelhado que você escolher (200 g).', 43, False, '',
     [gp('gr', 'Grelhado', [('Peito de frango', 0), ('Peixe', 14), ('Mignon', 24)])])]},
 {'nome': 'Sobremesas', 'itens': [
  it('torta', 'Torta Balduíno', 'Releitura da sobremesa pontagrossense dos anos 80: morangos, suspiro e nata.', 33.50, True, 'Clássico de PG'),
  it('cioccolato', 'Cioccolato Luï', 'Creme de chocolate belga aerado com brandy e frutas vermelhas.', 27.60),
  it('tiramissu', 'Tiramisù', 'Biscoito champagne, mascarpone, café expresso e cacau.', 27.60),
  it('pudim', 'Pudim de leite condensado', 'O clássico, com calda de caramelo.', 19)]},
 {'nome': 'Bebidas', 'itens': [
  it(B + 'coca-cola-lata.jpg', 'Coca-Cola lata 350 ml', 'Bem gelada.', 8),
  it(B + 'coca-zero-lata.jpg', 'Coca-Cola sem açúcar lata 350 ml', 'Bem gelada.', 8),
  it(B + 'sprite-lata.jpg', 'Sprite lata 350 ml', 'Original ou Zero.', 8, False, '', [g('sp', 'Versão', ['Original', 'Zero'])]),
  it(B + 'fanta-laranja-lata.jpg', 'Fanta Laranja lata 350 ml', 'Bem gelada.', 8),
  it('', 'Água mineral 500 ml', 'Crystal, com ou sem gás.', 5, False, '', [g('gas', 'Tipo', ['Sem gás', 'Com gás'])]),
  it('', 'Suco de uva Peculiare 500 ml', 'Suco de uva integral.', 17.50)]},
 {'nome': 'Vinhos e espumantes', 'itens': [
  it('chacchac', 'Chac Chac Malbec 2019', 'Mendoza, Argentina. Para o mignon e as carnes.', 104),
  it('esteban', 'Esteban Martín branco', 'Cariñena, Espanha. Para massas e saladas.', 104),
  it('augguro', 'Augguro Brut', 'Espumante da Serra Gaúcha.', 104),
  it('frugalle', 'Frugalle Moscatel', 'Espumante moscatel da Serra Gaúcha, branco ou rosé. Para as sobremesas.', 92, False, '', [g('fr', 'Versão', ['Moscatel', 'Moscatel Rosé'])])]},
]
for c in cats: assert len(c['itens']) % 2 == 0, c['nome']
logo = salva(os.path.join(X, 'logo.jpg'), 'logo.jpg')
capa = salva(os.path.join(X, 'hero2.webp'), 'capa.jpg', 1600)
chef = salva(os.path.join(X, 'ig_Deulm9qGGnH.webp'), 'chef-tuca.jpg')
gal = [salva(os.path.join(X, n + '.webp'), m) for n, m in [('ig_DgYLUfaAp8A', 'mignon-madagascar.jpg'), ('ig_DgM_UkRg_Dt', 'ravioli-ricota.jpg'), ('ig_DgOBtVMAo-k', 'torta-balduino.jpg')]]
loja = {'slug': 'lui', 'store_name': 'Luï Gastronomia', 'modelo': 'restaurante',
  'descricao': 'Alta gastronomia com requinte, cultura e tradição. Receitas de família, massas artesanais e o toque do Chef Tuca Strasburger.',
  'whatsapp': '5542999006578',  # demonstração: pedidos chegam no WhatsApp da Bistrô Connect. O do Luï é 5542991211313.
  'address': 'Rua Balduíno Taques, 123 · Centro · Ponta Grossa (anexo ao Hotel Vila Velha)',
  'hours': 'Seg a sáb · 18h às 23h', 'instagram': '@luigastronomia', 'cor': '#C98A3E',
  'logo_url': logo, 'capa_url': capa, 'delivery_fee': 8, 'min_order': 15, 'pagamentos': ['Pix', 'Cartão', 'Dinheiro'],
  'extra': {'fotosInteiras': True, 'layout': 'burger', 'tema': 'ambar', 'grade': True, 'logoNoTopo': True, 'secoes': {'sobre': {'titulo': 'Uma história de família',
    'texto': 'Nascido em Salvador, o Chef Tuca Strasburger cresceu entre as panelas do pai, Jan Strasburger, mestre cervejeiro e chef alemão, e da mãe, dona Celina, com mãos talentosas para a cozinha nordestina.\nNo Luï, ele dá continuidade a esse legado com identidade própria: receitas de família, massas artesanais e pratos que passeiam pela Itália, pela França, pela Alemanha e pelo Brasil.',
    'foto': chef}, 'galeria': {'fotos': gal}}}}
json.dump({'loja': loja, 'categorias': cats}, open(os.path.join(RAIZ, 'plataforma/supabase/sementes/lui.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(sum(len(c['itens']) for c in cats), 'produtos em', len(cats), 'categorias')
