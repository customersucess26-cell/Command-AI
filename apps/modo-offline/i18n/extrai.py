"""Extrai os textos em português que aparecem na tela (HTML e textos dentro do JavaScript).
Uso: python3 i18n/extrai.py index.html ciencia.js saida.json"""
import re, html, json, sys
import os
ARQS = sys.argv[1:-1]
out = sys.argv[-1]
def norm(t): return re.sub(r'\s+', ' ', html.unescape(t)).strip()
TEXTO = re.compile(r'[A-Za-zÀ-ú]')
def textual(t):
    if not TEXTO.search(t): return False
    if re.search(r'^[\w.-]+$', t) and not re.search(r'[À-ú]', t) and not t[:1].isupper(): return False
    if re.search(r'=>|\bfunction\b|\$\(|querySelector|\bvar\(|px\b|#[0-9a-f]{3,6}\b|^\.|^#|https?://|\.js$|\.jpg$|\.png$|^data-', t): return False
    if re.fullmatch(r'[a-z]+(\.[a-z0-9]+)+', t): return False
    return True
frags = {}
def add(t, ctx):
    t = norm(t)
    if len(t) < 2 or not textual(t): return
    frags.setdefault(t, ctx[:240])
def from_markup(m, ctx):
    # remove svg, split on tags
    m = re.sub(r'<svg.*?</svg>', '<x>', m, flags=re.S)
    for attr in re.findall(r'(?:placeholder|title|aria-label|alt|content)="([^"$]*)"', m): add(attr, ctx)
    for part in re.split(r'<[^>]*>', m):
        # split template placeholders: keep full pattern and static pieces
        if '${' in part:
            pat = re.sub(r'\$\{(?:[^{}]|\{[^{}]*\})*\}', '{}', part)
            add(pat, ctx)
            for piece in pat.split('{}'): add(piece, ctx)
        else:
            add(part, ctx)
def scripts(src, nome):
    if nome.endswith('.js'):
        yield src; return
    body = src[src.find('<body'):]
    from_markup(re.sub(r'<script.*?</script>', '', body, flags=re.S), 'html')
    t = re.search(r'<title>(.*?)</title>', src)
    if t: add(t.group(1), 'title')
    for m in re.finditer(r'<script>(.*?)</script>', body, re.S): yield m.group(1)
for nome in ARQS:
  src = open(nome, encoding='utf-8').read()
  if nome.endswith('ciencia.js'): src = src[src.find('/* Governança'):]
  for js in scripts(src, nome):
      for lit in re.finditer(r"'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|\"((?:[^\"\\\n]|\\.)*)\"", js):
          s = lit.group(1) or lit.group(2) or lit.group(3) or ''
          s = s.replace("\\'", "'").replace('\\n', '\n')
          ctx = js[max(0, lit.start()-80):lit.start()].replace('\n', ' ')
          if lit.group(1) is not None or lit.group(3) is not None:
              if '<' in s: from_markup(s, ctx)
              else:
                  add(s, ctx)
                  if s.endswith(' ') and textual(s): add(norm(s) + ' {}', ctx)
                  if s.startswith(' ') and textual(s): add('{} ' + norm(s), ctx)
          else:
              from_markup(s, ctx)
      for lit in re.finditer(r"'((?:[^'\\\n]|\\.)*)'", js):
          s = lit.group(1).replace("\\'", "'")
          if '<' not in s and '${' not in s: add(s, js[max(0, lit.start()-80):lit.start()].replace('\n', ' '))
RUIDO = re.compile(r"\)\.join|\$\{|:''|\?'|'\)|\|\||&&|\bconst\b|=>|;\s*$|^[,.:;)\]}]|\{\}\{\}")
lista = [k for k, v in frags.items() if not RUIDO.search(k) and 'SINON' not in v and k != '{}']
json.dump(lista, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(lista), sum(len(k) for k in lista))
