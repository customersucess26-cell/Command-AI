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

def item(k, preco, destaque=False, selo='', opcoes=(), unid='', nome=None, desc=None, foto=None):
    if k in P:
        arq, n0, d0 = P[k]; assert os.path.exists(f'{SITE}/pratos/{arq}.jpg'), arq; f0 = f'{URL}/pratos/{arq}.jpg'
    else:
        n0 = d0 = ''; f0 = f'{EX}/{k}'; assert os.path.exists(os.path.join(RAIZ, 'plataforma' + f0)), k
    return {'nome': nome or n0, 'desc': desc or d0, 'preco': preco, 'unid': unid, 'foto': foto or f0,
            'destaque': destaque, 'selo': selo, 'opcoes': list(opcoes)}

categorias = [
 {'nome': 'Carnes e peixes', 'itens': [
   item('mignon', 89.9, True, 'Mais pedido', [PONTO('m1'), ACOMP('m2')]),
   item('chateaubriand.jpg', 99.9, opcoes=[PONTO('h1'), ACOMP('h2')], nome='Chateaubriand', desc='Miolo do filé alto e suculento, com batatas e molho da casa.'),
   item('corte', 129.9, opcoes=[PONTO('t1')], unid='serve 2'),
   item('coq-au-vin.jpg', 64.9, nome='Frango ao vinho', desc='Sobrecoxa cozida lentamente no vinho tinto, com cebolinhas e cogumelos.'),
   item('camarao', 84.9, True, opcoes=[ACOMP('c1')]),
   item('salmao', 74.9, opcoes=[ACOMP('s1')]),
   item('papillote.jpg', 79.9, nome='Salmão em papillote', desc='Salmão assado no papel com ervas, limão e legumes.'),
   item('tartare.jpg', 54.9, nome='Steak tartare', desc='Carne picada na ponta da faca, temperada, com gema e torradas.')]},
 {'nome': 'Massas e risotos', 'itens': [
   item('risoto', 64.9), item('trufado', 72.9, True, 'Da casa'), item('ravioli', 59.9), item('agnolotti', 56.9)]},
 {'nome': 'Lanches', 'itens': [
   item('classico.jpg', 39.9, True, opcoes=[ADIC('l1'), FRITAS('l2')], nome='Burger clássico', desc='Blend 180 g, cheddar, bacon e maionese da casa no pão brioche.'),
   item('barbecue.jpg', 42.9, opcoes=[ADIC('l3'), FRITAS('l4')], nome='Burger barbecue', desc='Blend 180 g, cheddar, onion rings e molho barbecue.'),
   item('mexicano.jpg', 42.9, opcoes=[ADIC('l5'), FRITAS('l6')], nome='Burger mexicano', desc='Blend 180 g, cheddar, jalapeño, guacamole e nachos.'),
   item('crispy.jpg', 36.9, opcoes=[ADIC('l7'), FRITAS('l8')], nome='Chicken crispy', desc='Frango empanado crocante, alface, tomate e maionese.')]},
 {'nome': 'Entradas e porções', 'itens': [

   item('bruschetta', 32.9), item('carpaccio', 46.9),
   item('salada-burrata.jpg', 52.9, nome='Salada com burrata', desc='Folhas, tomates, pesto e burrata cremosa.'),
   item('tabua', 89.9, unid='serve 2 a 3'),
   item('fritas', 29.9, opcoes=[TAM('p1')]), item('batata', 39.9, opcoes=[TAM('p2')]), item('onion', 34.9),
   item('combo.jpg', 89.9, unid='serve 2', nome='Combo de mini burgers', desc='Três mini burgers com batata frita para dividir.')]},
 {'nome': 'Sobremesas', 'itens': [
   item('fondant', 32.9), item('tiramisu', 29.9), item('cheesecake', 27.9), item('torta', 24.9),
   item('creme-brulee.jpg', 28.9, nome='Crème brûlée', desc='Creme de baunilha com casquinha de açúcar caramelizado.'),
   item('pavlova.jpg', 29.9, nome='Pavlova', desc='Suspiro crocante com chantilly e frutas vermelhas.')]},
 {'nome': 'Bebidas', 'itens': [
   item('fornalha/beb-cerveja.jpg', 13.9, nome='Cerveja long neck', desc='Bem gelada.', opcoes=[g('b1', 'Escolha', 1, 1, [('Heineken', 0), ('Stella Artois', 0), ('Corona', 2)])]),
   item('fornalha/lata-coca-cola.webp', 7.0, nome='Refrigerante lata', desc='350 ml.', opcoes=[g('b2', 'Sabor', 1, 1, [('Coca-Cola', 0), ('Coca-Cola Zero', 0), ('Guaraná', 0), ('Fanta Laranja', 0), ('Sprite', 0)])]),
   item('fornalha/beb-agua.jpg', 6.0, nome='Água mineral', desc='500 ml.', opcoes=[g('b3', 'Escolha', 1, 1, [('Sem gás', 0), ('Com gás', 0)])]),
   item('fornalha/adega-tinto.jpg', 26.9, nome='Vinho tinto (taça)', desc='Taça do vinho tinto da semana.'),
   item('fornalha/adega-branco.jpg', 26.9, nome='Vinho branco (taça)', desc='Taça do vinho branco da semana.'),
   item('bebidas/espumante-chandon.jpg', 189.0, nome='Espumante Chandon Brut', desc='Garrafa 750 ml.')]},
]
semente = {'loja': {
  'slug': 'estrela-gastrobar', 'store_name': 'Estrela Gastrobar', 'modelo': 'restaurante',
  'descricao': 'Carnes, camarões, massas, risotos, lanches e porções. Peça aqui e acompanhe o seu pedido.',
  'whatsapp': '5542999006578', 'address': 'Rua Osório de Almeida Taques, 400 · Estrela · Ponta Grossa',
  'hours': 'Todos os dias · 11h às 23h30', 'instagram': '@estrelagastrobar',
  'cor': '#8E1C22', 'logo_url': f'{URL}/logo.png', 'capa_url': f'{URL}/topo.jpg',
  'delivery_fee': 0, 'min_order': 0, 'accept_orders': True, 'faz_entrega': False, 'faz_retirada': True, 'pagamentos': ['Pix', 'Cartão', 'Dinheiro'],
  'extra': {'paleta': 'premium', 'etiqueta': 'Gastrobar · Ponta Grossa', 'secoes': {
    'sobre': {'titulo': 'Sabores inesquecíveis em um só lugar',
              'texto': 'À noite, cardápio à la carte com carnes, camarões, massas, risotos e porções.\nPeça aqui e acompanhe o seu pedido até a sua porta.',
              'foto': f'{URL}/pratos/tabua.jpg'},
    'galeria': {'fotos': [f'{URL}/pratos/{k}.jpg' for k in ('mignon', 'camarao', 'trufado', 'tabua', 'salmao', 'fondant')]}}}},
 'categorias': categorias}
sj = os.path.join(RAIZ, 'plataforma/supabase/sementes/estrela-gastrobar.json')
json.dump(semente, open(sj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
subprocess.run([sys.executable, os.path.join(RAIZ, 'ferramentas/semente-loja-sql.py'), sj,
                os.path.join(RAIZ, 'plataforma/supabase/20-estrela-gastrobar.sql')], check=True)
print('ok', sum(len(c['itens']) for c in categorias), 'itens')
