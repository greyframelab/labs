# VØID_LOOM · UNREACHABLE — prepara la MEMORIA: el espacio de direcciones IPv4 anunciado, pintado en una curva de Hilbert.
# Fuente: ipverse/as-ip-blocks (prefijos anunciados por cada red, con su país; se actualiza a diario desde BGP).
# Uso: python3 tools/prepara.py <carpeta de as-ip-blocks> <salida memoria/>
#   mapa.png    2048×2048 RGBA, un píxel = un /22 (4 bloques /24)
#               R = altura (lo específico del prefijo), G = tono de la red, B = país (índice), A = anunciado (0–255, fracción del /22)
#   paises.json índice → [código, nombre]
#   redes.json  número de red (AS) → nombre corto, solo las que anuncian algo (para escribir quién retira)
import os, sys, json, re
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
rows, nombres, paises = [], {}, {}
for a in os.listdir(src):
    try: L = open(os.path.join(src, a, 'ipv4-aggregated.txt')).read().split()
    except OSError: continue
    cc, nom = '', ''
    try:
        m = json.load(open(os.path.join(src, a, 'aggregated.json')))['metadata']; cc = m.get('countryCode') or ''; nom = m.get('description') or m.get('handle') or ''
        if cc: paises[cc] = m.get('country') or cc
    except Exception: pass
    pref = [l for l in L if re.match(r'^\d+\.\d+\.\d+\.\d+/\d+$', l)]
    if pref: nombres[a] = re.sub(r'\s+', ' ', nom).strip()[:48]
    for l in pref: rows.append((l, int(a), cc))
cods = sorted(paises); ixp = {c: i + 1 for i, c in enumerate(cods)}
N = 1 << 24; alt = np.zeros(N, np.uint8); ton = np.zeros(N, np.uint8); pai = np.zeros(N, np.uint8); viv = np.zeros(N, np.uint8)
def ip(s): a = [int(v) for v in s.split('.')]; return (a[0] << 16) | (a[1] << 8) | a[2]
rows.sort(key=lambda r: int(r[0].split('/')[1]))           # de los grandes a los específicos: lo específico pinta encima
for p, a, cc in rows:
    net, l = p.split('/'); l = int(l); i0 = ip(net); n = 1 << max(0, 24 - l)
    alt[i0:i0 + n] = 40 + int(200 * min(1, max(0, (l - 8) / 16))); ton[i0:i0 + n] = 40 + (a * 2654435761 % 215); pai[i0:i0 + n] = min(255, ixp.get(cc, 0)); viv[i0:i0 + n] = 255
# /24 → /22 (4 a 4: en Hilbert, 4 índices seguidos son un cuadrado de 2×2 en el orden 12, es decir un píxel en el orden 11)
red = lambda v, f: f(v.reshape(-1, 4), axis=1)
alt22, ton22 = red(alt, np.max), red(ton, np.max); pai22 = red(pai, np.max); viv22 = red(viv.astype(np.uint16), np.sum) // 4
O = 11; S = 1 << O; d = np.arange(S * S, dtype=np.int64); x = np.zeros_like(d); y = np.zeros_like(d); t = d.copy(); s = 1
while s < S:
    rx = 1 & (t // 2); ry = 1 & (t ^ rx); m = ry == 0; sw = m & (rx == 1)
    x = np.where(sw, s - 1 - x, x); y = np.where(sw, s - 1 - y, y); x, y = np.where(m, y, x), np.where(m, x, y)
    x += s * rx; y += s * ry; t //= 4; s *= 2
img = np.zeros((S, S, 4), np.uint8); img[y, x, 0] = alt22; img[y, x, 1] = ton22; img[y, x, 2] = pai22; img[y, x, 3] = viv22.astype(np.uint8)
Image.fromarray(img, 'RGBA').save(os.path.join(out, 'mapa.png'), optimize=True)
# centro de cada país en el lienzo (mediana de sus píxeles) y cuánto ocupa: para que la cámara sepa dónde mirar
cen = []
for i, c in enumerate(cods):
    ys, xs = np.nonzero(img[..., 2] == i + 1)
    cen.append([c, paises[c], round(float(np.median(xs)) / S, 4) if len(xs) else .5, round(float(np.median(ys)) / S, 4) if len(ys) else .5, int(len(xs))])
json.dump(cen, open(os.path.join(out, 'paises.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(nombres, open(os.path.join(out, 'redes.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('prefijos', len(rows), 'redes', len(nombres), 'países', len(cods), 'anunciado %.1f%%' % (100 * (viv > 0).mean()))
