"""Gera i18n-es.js, i18n-en.js e i18n-pad.js a partir de i18n/textos.tsv (colunas: pt, es, en).
Para corrigir uma tradução, edite o TSV e rode: python3 i18n/gera.py"""
import json, re, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
M = 0xFFFFFFFF
def imul(a, b): return ((a & M) * (b & M)) & M
def cyrb53(s):
    h1, h2 = 0xdeadbeef, 0x41c6ce57
    for ch in s.encode('utf-16-le').decode('utf-16-le'):
        for cu in ([ord(ch)] if ord(ch) < 0x10000 else [0xD800 + ((ord(ch) - 0x10000) >> 10), 0xDC00 + ((ord(ch) - 0x10000) & 0x3FF)]):
            h1 = imul(h1 ^ cu, 2654435761); h2 = imul(h2 ^ cu, 1597334677)
    h1 = imul(h1 ^ (h1 >> 16), 2246822507); h1 ^= imul(h2 ^ (h2 >> 13), 3266489909); h1 &= M
    h2 = imul(h2 ^ (h2 >> 16), 2246822507); h2 ^= imul(h1 ^ (h1 >> 13), 3266489909); h2 &= M
    n = 4294967296 * (2097151 & h2) + h1
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; r = ''
    while True:
        n, x = divmod(n, 36); r = d[x] + r
        if not n: return r
limpa = lambda s: re.sub(r'\s+', ' ', s).strip()
linhas = [l.rstrip('\n').split('\t') for l in open(AQUI / 'textos.tsv', encoding='utf-8')][1:]
es, en, pad, falta = {}, {}, [], 0
for row in linhas:
    pt, t_es, t_en = (row + ['', '', ''])[:3]
    pt = limpa(pt)
    if not pt: continue
    if '{}' in pt and (t_es.strip() or t_en.strip()): pad.append(pt)
    k = cyrb53(pt)
    if t_es.strip(): es[k] = limpa(t_es)
    if t_en.strip(): en[k] = limpa(t_en)
    if not t_es.strip() or not t_en.strip(): falta += 1
pad.sort(key=lambda p: -len(p.replace('{}', '')))
saida = AQUI.parent
cab = '/* Gerado por i18n/gera.py a partir de i18n/textos.tsv. Não edite à mão. */\n'
(saida / 'i18n-es.js').write_text(cab + 'window.I18N_ES=' + json.dumps(es, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
(saida / 'i18n-en.js').write_text(cab + 'window.I18N_EN=' + json.dumps(en, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
(saida / 'i18n-pad.js').write_text(cab + 'window.I18N_PAD=' + json.dumps(pad, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print(f'{len(linhas)} textos, {len(es)} em ES, {len(en)} em EN, {len(pad)} modelos, {falta} sem tradução completa')
if '--teste' in sys.argv: print(cyrb53('Olá, mundo'), cyrb53('Início'))
