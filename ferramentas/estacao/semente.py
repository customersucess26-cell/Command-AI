"""Gera a loja da Estação Grill no cardápio digital da plataforma (bistroconnect.com.br/l/estacao-grill).
Uso: python3 ferramentas/estacao/semente.py <dados.json> <pasta-fotos>
Saídas: plataforma/supabase/sementes/estacao-grill.json, plataforma/assets/img/exemplo/estacao/*.jpg
Depois: python3 ferramentas/semente-loja-sql.py plataforma/supabase/sementes/estacao-grill.json plataforma/supabase/19-estacao-grill.sql"""
import json, os, re, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
dados = json.load(open(sys.argv[1])); FOTOS = sys.argv[2]
PASTA = os.path.join(RAIZ, 'plataforma/assets/img/exemplo/estacao')
os.makedirs(PASTA, exist_ok=True)
WEB = '/assets/img/exemplo/estacao/'

def nome_unid(n):
    n = re.sub(r'\s+', ' ', n).strip().rstrip('.')
    m = re.match(r'^(.*?)\s*-\s*(\d+\s*(?:unid\.?|peças|g|un)\.?)$', n, re.I)
    return (m.group(1).strip(), m.group(2).strip()) if m else (n, '')

def desc(d):
    partes = [p.strip(' -•\t') for p in (d or '').replace('\r', '').split('\n') if p.strip(' -•\t')]
    return re.sub(r'\s+', ' ', ', '.join(partes)).strip()

def num(v):
    v = float(v); return int(v) if v == int(v) else round(v, 2)

arq = {}
def foto(it):
    u = it.get('foto_principal')
    if not u: return ''
    if u not in arq:
        ext = os.path.splitext(u)[1]
        im = Image.open(os.path.join(FOTOS, f"{arq_id[u]}{ext}")).convert('RGB')
        if im.width > 1000: im = im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS)
        n = f"p{arq_id[u]}.jpg"; im.save(os.path.join(PASTA, n), quality=84, optimize=True, progressive=True)
        arq[u] = WEB + n
    return arq[u]

arq_id = {}
for c in dados['catalogo']['categorias'].values():
    for it in c['itens'].values():
        u = it.get('foto_principal')
        if u and u not in arq_id: arq_id[u] = it['id']
POR_NOME = {it['nome'].strip(): it for c in dados['catalogo']['categorias'].values() for it in c['itens'].values()}
SUBST = {'Nigiri Salmão Especial - 4 unid.': 'Nigiri Flambado - 4 unid.', 'Sashimi Atum': 'Sashimi Salmão - 5 unid.'}

def opcoes(it):
    out = []
    grupos = sorted((it.get('categorias_complementos') or {}).values(), key=lambda g: int(g.get('ordem') or 0))
    for g in grupos:
        cs = g.get('complementos') or {}
        cs = sorted(cs.values() if isinstance(cs, dict) else cs, key=lambda x: int(x.get('ordem') or 0))
        itens = [{'id': f"c{x['id']}", 'nome': re.sub(r'\s+', ' ', x['nome']).strip(), 'preco': num(x.get('preco') or 0)}
                 for x in cs if x.get('status', 'disponivel') == 'disponivel']
        if not itens: continue
        mx = int(g.get('qtd_maxima') or 0) or len(itens)
        out.append({'id': f"g{g['id']}", 'nome': re.sub(r'\s*\(cópia\)\s*$', '', g['nome'].strip()), 'min': int(g.get('qtd_minima') or 0), 'max': min(mx, len(itens)), 'itens': itens})
    return out

mais = {i['nome'].strip().lower().rstrip('!') for i in dados['catalogo']['categorias'][next(k for k, c in dados['catalogo']['categorias'].items() if c['nome'].strip() == 'Mais Pedidos')]['itens'].values()}
cats = []
for c in sorted(dados['catalogo']['categorias'].values(), key=lambda c: int(c.get('ordem') or 0)):
    if c['nome'].strip() == 'Mais Pedidos' or c.get('status') != 'disponivel': continue
    itens = []
    for it in sorted(c['itens'].values(), key=lambda x: int(x.get('ordem') or 0)):
        if it.get('status') != 'disponivel': continue
        n, u = nome_unid(it['nome'])
        f = foto(it) or foto(POR_NOME[SUBST.get(it['nome'].strip(), it['nome'].strip())])
        dest = it['nome'].strip().lower().rstrip('!') in mais
        itens.append({'nome': n, 'desc': desc(it.get('descricao')), 'preco': num(it['preco']), 'unid': u, 'foto': f,
                      'destaque': dest, 'selo': 'Mais pedido' if dest else '', 'opcoes': opcoes(it)})
    nome = re.sub(r'\s*-\s*10 unid(ades)?\.?$', '', c['nome'].strip(), flags=re.I)
    nome = {'Novidades Do Mês': 'Novidades do mês', 'Uramaki': 'Uramakis', 'Hot Roll': 'Hot rolls', 'Temaki': 'Temakis', 'Pokes': 'Pokes'}.get(nome, nome)
    if itens: cats.append({'nome': nome, 'itens': itens})

for n, dst in [('logo.png', 'logo.png')]:
    Image.open(os.path.join(FOTOS, n)).save(os.path.join(PASTA, dst))
def larga(nome_item, dst):
    it = POR_NOME[nome_item]; u = it['foto_principal']
    im = Image.open(os.path.join(FOTOS, f"{arq_id[u]}{os.path.splitext(u)[1]}")).convert('RGB')
    if im.width > 1400: im = im.resize((1400, round(im.height * 1400 / im.width)), Image.LANCZOS)
    im.save(os.path.join(PASTA, dst), quality=84, optimize=True, progressive=True); return WEB + dst
capa = larga('Uramaki Filadélfia Especial - 10 unid.', 'capa.jpg')
sobre = larga('Combinado Premium Individual - 24 peças', 'sobre.jpg')
galeria = [foto(POR_NOME[n]) for n in ['Poke Clássico', 'Sashimi Salmão - 5 unid.', 'Joy salmão Especial  - 4 unid.', 'Temaki Filadélfia', 'Yakissoba Camarão', 'Nigiri Flambado - 4 unid.']]

semente = {
  'loja': {
    'slug': 'estacao-grill', 'store_name': 'Estação Grill', 'modelo': 'restaurante',
    'descricao': 'Sushi, pokes e cozinha oriental no Centro de Ponta Grossa. Montado na hora do pedido.',
    'whatsapp': '5542999006578',
    'address': 'Rua Doutor Paula Xavier, 854 · Centro · Ponta Grossa',
    'hours': 'Todos os dias · 11h às 14h e 18h30 às 22h',
    'instagram': '@estacaogrillpg', 'cor': '#1A1A1A',
    'logo_url': WEB + 'logo.png', 'capa_url': capa,
    'delivery_fee': 8, 'min_order': 0, 'pagamentos': ['Pix', 'Cartão', 'Dinheiro'],
    'extra': {'paleta': 'premium', 'etiqueta': 'Sushi · poke · cozinha oriental', 'secoes': {
      'sobre': {'titulo': 'Montado na hora do pedido', 'texto': 'Salmão cortado na hora, especiais maçaricados e combinados do individual ao de 49 peças.\nPeça aqui e acompanhe o seu pedido até a sua porta.', 'foto': sobre},
      'galeria': {'fotos': galeria}}}},
  'categorias': cats}
dst = os.path.join(RAIZ, 'plataforma/supabase/sementes/estacao-grill.json')
json.dump(semente, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', len(cats), 'categorias,', sum(len(c['itens']) for c in cats), 'produtos,', len(arq), 'fotos,', sum(1 for c in cats for i in c['itens'] if i['opcoes']), 'com opcionais')
