#!/usr/bin/env python3
"""Gera ../modo-offline.html (um único arquivo) a partir dos arquivos desta pasta.
Uso: python3 build.py
- embute as imagens (capa, árvore e as 7 ilustrações ilu-*.jpg) e o ícone em base64;
- coloca os dicionários de idioma (i18n-*.js), almanaque.js, ciencia.js, situacoes.js e missoes.js dentro do HTML;
- tira o manifest e o service worker, que não funcionam num arquivo solto.
A fonte da verdade continua sendo index.html e os .js desta pasta: edite lá e rode este script."""
import base64, pathlib, re, sys

AQUI = pathlib.Path(__file__).resolve().parent
SAIDA = AQUI.parent / 'modo-offline.html'

def b64(nome, mime):
    return f'data:{mime};base64,' + base64.b64encode((AQUI / nome).read_bytes()).decode()

def troca(h, velho, novo, n=1):
    if h.count(velho) != n:
        sys.exit(f'Esperava {n} ocorrência(s) de {velho[:60]!r}, achei {h.count(velho)}')
    return h.replace(velho, novo)

h = (AQUI / 'index.html').read_text(encoding='utf-8')
h = troca(h, '<link rel="manifest" href="manifest.json">\n', '')
fonte = b64('fontes/inter-latin.woff2', 'font/woff2')
h = troca(h, '<link rel="stylesheet" href="fontes/inter.css">', "<style>@font-face{font-family:'Inter';font-style:normal;font-weight:400 800;font-display:swap;src:url(" + fonte + ") format('woff2')}</style>")
h = troca(h, 'href="icone.svg"', f'href="{b64("icone.svg", "image/svg+xml")}"')
h = troca(h, '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n', '')
h = troca(h, 'src="logo.png"', f'src="{b64("logo.png", "image/png")}"')
h = troca(h, 'src="capa2.jpg"', f'src="{b64("capa2.jpg", "image/jpeg")}"')
h = troca(h, '<img src="arvore.jpg"', '<img src="${ARVORE}"')
for nome in ['respira', 'jornada', 'central', 'filho', 'maos', 'almanaque', 'mesa']:
    h = troca(h, f'url(ilu-{nome}.jpg)', f'url({b64(f"ilu-{nome}.jpg", "image/jpeg")})')
for js in ['i18n-pad.js', 'i18n-es.js', 'i18n-en.js', 'i18n.js', 'almanaque.js', 'ciencia.js', 'situacoes.js', 'missoes.js']:
    codigo = (AQUI / js).read_text(encoding='utf-8')
    if js == 'almanaque.js':
        codigo += f'\nconst ARVORE="{b64("arvore.jpg", "image/jpeg")}";\n'
    h = troca(h, f'<script src="{js}"></script>', f'<script>\n/* {js} */\n{codigo}\n</script>')
h, n = re.subn(r"try\{if\('serviceWorker' in navigator.*?\}catch\(e\)\{\}\n", '', h)
if n != 1:
    sys.exit('Não achei o registro do service worker')
SAIDA.write_text(h, encoding='utf-8')
print(f'{SAIDA.name}: {SAIDA.stat().st_size // 1024} KB')
