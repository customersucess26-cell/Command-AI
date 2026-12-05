# Recorta as fotos do Pexels (licença gratuita, uso comercial permitido) em quadrados centrados no prato.
# Uso: python3 ferramentas/ebano/fotos.py <pasta com os originais pexels-ID.jpg>
import sys, os
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SAI = os.path.join(R, 'sites/restaurante-ebano/img/pratos')
# nome: (id do Pexels, centro x %, centro y %, raio em fração da largura)
CORTES = {
  'vieiras':        (8112907, .44, .51, .21),
  'file-vinho':     (7627422, .52, .53, .31),
  'burrata':        (29935434, .47, .50, .33),
  'salmao':         (12318013, .44, .40, .36),
  'risoto':         (6406460, .50, .50, .36),
  'risoto-topo':    (6406460, .505, .505, .485),
  'polvo':          (14885388, .50, .50, .25),
  'ravioli':        (6605652, .56, .54, .33),
  'agnolotti':      (15814322, .505, .48, .19),
  'fondant':        (30128890, .46, .43, .38),
  'esfera':         (12622394, .54, .44, .24),
}
ORIG = sys.argv[1]
os.makedirs(SAI, exist_ok=True)
for nome, (pid, cx, cy, r) in CORTES.items():
    im = Image.open(os.path.join(ORIG, f'{pid}.jpg')).convert('RGB'); w, h = im.size
    x, y, rr = cx * w, cy * h, r * w
    box = [int(x - rr), int(y - rr), int(x + rr), int(y + rr)]
    q = im.crop(box).resize((900, 900), Image.LANCZOS)
    q.save(os.path.join(SAI, nome + '.jpg'), quality=84, optimize=True, progressive=True)
    print(nome, box)
with open(os.path.join(SAI, 'CREDITOS.txt'), 'w') as f:
    f.write('Fotos de pratos do Pexels (pexels.com), licença gratuita com uso comercial permitido. IDs:\n')
    f.write('\n'.join(f'{n}: https://www.pexels.com/photo/{p}/' for n, (p, *_) in CORTES.items()) + '\n')
