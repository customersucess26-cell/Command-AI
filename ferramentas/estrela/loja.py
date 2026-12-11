"""Loja (cardápio digital, pedido e rastreio) do Estrela Gastrobar em /l/estrela-gastrobar.
Uso: python3 ferramentas/estrela/montar.py && python3 ferramentas/estrela/loja.py
Usa as fotos do site (/estrelagastrobar/img), gera a semente JSON e o SQL 20-estrela-gastrobar.sql.
Sem preço (0) o item aparece como "Consulte" e não entra no pedido; os pedidos ficam pausados
até o dono preencher os preços no painel e ligar "receber pedidos"."""
import json, os, re, shutil, subprocess, sys
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
SITE = os.path.join(RAIZ, 'sites/demo-estrela-gastrobar/img')
# as fotos já estão no site do cliente (public_html/estrelagastrobar/img): a loja usa as mesmas
URL = '/estrelagastrobar/img'

# os mesmos pratos do site (dicionário P do montar.py)
fonte = open(os.path.join(AQUI, 'montar.py'), encoding='utf-8').read()
P = {}; exec(re.search(r'^P = \{.*?^\}', fonte, re.S | re.M).group(0), {}, ns := {}); P = ns['P']

def item(k, destaque=False, selo=''):
    arq, nome, desc = P[k]
    assert os.path.exists(f'{SITE}/pratos/{arq}.jpg'), arq
    return {'nome': nome, 'desc': desc, 'preco': 0, 'unid': '', 'foto': f'{URL}/pratos/{arq}.jpg',
            'destaque': destaque, 'selo': selo, 'opcoes': []}

categorias = [
 {'nome': 'Carnes e camarões', 'itens': [item('mignon', True, 'Mais pedido'), item('corte'), item('camarao', True), item('salmao')]},
 {'nome': 'Massas e risotos', 'itens': [item('risoto'), item('trufado'), item('ravioli'), item('agnolotti')]},
 {'nome': 'Porções e petiscos', 'itens': [item(k) for k in ('fritas', 'batata', 'onion', 'tabua', 'bruschetta', 'carpaccio')]},
 {'nome': 'Sobremesas', 'itens': [item(k) for k in ('fondant', 'tiramisu', 'cheesecake', 'torta')]},
]


semente = {'loja': {
  'slug': 'estrela-gastrobar', 'store_name': 'Estrela Gastrobar', 'modelo': 'restaurante',
  'descricao': 'Carnes, camarões, massas, risotos e porções. Peça aqui e acompanhe o seu pedido.',
  'whatsapp': '5542999006578', 'address': 'Rua Osório de Almeida Taques, 400 · Estrela · Ponta Grossa',
  'hours': 'Todos os dias · 11h às 23h30', 'instagram': '@estrelagastrobar',
  'cor': '#8E1C22', 'logo_url': f'{URL}/logo.png', 'capa_url': f'{URL}/topo.jpg',
  'delivery_fee': 0, 'min_order': 0, 'accept_orders': False, 'faz_entrega': False, 'faz_retirada': True, 'pagamentos': ['Pix', 'Cartão', 'Dinheiro'],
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
