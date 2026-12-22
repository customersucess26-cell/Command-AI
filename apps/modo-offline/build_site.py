#!/usr/bin/env python3
"""Gera a versão para vender: ../modo-offline-site.zip, pronta para enviar à Hostinger.
Uso: python3 build_site.py
- junta o app (index.html, .js, imagens, fontes, ícone, manifest e service worker);
- liga o sistema de acesso (meta tempo-bom-licenca = "licenca/");
- inclui o porteiro, a página de entrada, termos, privacidade e a pasta licenca/ (sem config.php).
Depois de enviar, copie licenca/config.exemplo.php para licenca/config.php no servidor e preencha (ver docs/VENDER.md)."""
import pathlib, shutil, sys, zipfile

AQUI = pathlib.Path(__file__).resolve().parent
DEST = AQUI.parent / 'modo-offline-site'
ZIP = AQUI.parent / 'modo-offline-site.zip'
APP = ['manifest.json', 'icone.svg', 'icone-192.png', 'icone-512.png', 'apple-touch-icon.png', 'logo.png', 'sw.js', 'i18n-pad.js', 'i18n-es.js', 'i18n-en.js', 'i18n.js', 'almanaque.js', 'ciencia.js', 'situacoes.js', 'missoes.js',
       'capa2.jpg', 'arvore.jpg'] + sorted(p.name for p in AQUI.glob('ilu-*.jpg'))
FONTES = ['inter.css', 'inter-latin.woff2', 'inter-latin-ext.woff2']

if DEST.exists(): shutil.rmtree(DEST)
DEST.mkdir()
h = (AQUI / 'index.html').read_text(encoding='utf-8')
velho = '<meta name="tempo-bom-licenca" content="">'
if h.count(velho) != 1: sys.exit('Não achei a meta tempo-bom-licenca no index.html')
(DEST / 'index.html').write_text(h.replace(velho, '<meta name="tempo-bom-licenca" content="licenca/">'), encoding='utf-8')
for f in APP: shutil.copy2(AQUI / f, DEST / f)
(DEST / 'fontes').mkdir()
for f in FONTES: shutil.copy2(AQUI / 'fontes' / f, DEST / 'fontes' / f)
V = AQUI / 'venda'
for p in V.rglob('*'):
    rel = p.relative_to(V)
    if p.is_dir() or rel.name == 'config.php' or rel.suffix == '.sqlite': continue
    (DEST / rel).parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(p, DEST / rel)
if ZIP.exists(): ZIP.unlink()
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted(DEST.rglob('*')):
        if p.is_file(): z.write(p, p.relative_to(DEST).as_posix())
n = sum(1 for p in DEST.rglob('*') if p.is_file())
print(f'{ZIP.name}: {n} arquivos, {ZIP.stat().st_size // 1024} KB')
