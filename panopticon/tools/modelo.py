# VØID_LOOM · FALLING APART 02 · PANOPTICON · el edificio, escrito a mano pieza a pieza (modelo propio, sin fuentes de terceros)
# python3 modelo.py ../edificios/02   -> v.bin, i.bin, ficha.json
# Coordenadas: y arriba; el angulo f mira hacia (sin f, 0, cos f). Cada pieza sabe a que bloque pertenece; un bloque es lo que se mueve junto.
import sys, json, collections, numpy as np
NA, NF = 36, 7                    # celdas por anillo, anillos  -> 252 celdas
FH, R0, R1 = 3.5, 20.0, 28.6      # altura de planta, frente y fondo de celda
HA = np.pi / NA; TG = np.tan(HA)
HORM, HIERRO, PIEDRA, LUZ, SUELO = 0, 2, 3, 4, 5
B, P = [], []                     # bloques (tipo, anillo, angulo, centro) y piezas (nombre, bloque, triangulos, normales, material, junta)
def bloque(tipo, anillo, f, c): B.append(dict(t=tipo, k=anillo, f=float(f), c=np.array(c, float))); return len(B) - 1
rot = lambda f: np.array([[np.cos(f), 0, np.sin(f)], [0, 1, 0], [-np.sin(f), 0, np.cos(f)]])
CARAS = dict(ab=(0, 1, 2, 3), ar=(4, 5, 6, 7), fr=(0, 1, 5, 4), de=(1, 2, 6, 5), at=(2, 3, 7, 6), iz=(3, 0, 4, 7))
def hexa(b, t, juntas=(), sin=()):    # b y t: cuatro esquinas de abajo y de arriba. juntas: caras de contacto, que solo se ven al romperse
    v = np.array(list(b) + list(t), float); T, N, J = [], [], []; cen = v.mean(0)
    for n, q in CARAS.items():
        if n in sin: continue
        a, c, d, e = v[list(q)]; m = np.cross(c - a, d - a); m = m / (np.linalg.norm(m) or 1); m *= np.sign(np.dot(m, (a + d) / 2 - cen)) or 1
        T += [[a, c, d], [a, d, e]]; N += [m, m]; J += [n in juntas] * 2
    return np.array(T), np.array(N), np.array(J)
def caja(x0, y0, z0, x1, y1, z1, **k): return hexa([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], **k)
def trapecio(z0, z1, y0, y1, m=0., tg=TG, **k):      # gajo recto entre dos radios, con holgura m
    a, b = z0 * tg - m, z1 * tg - m; return hexa([(-a, y0, z0), (a, y0, z0), (b, y0, z1), (-b, y0, z1)], [(-a, y1, z0), (a, y1, z0), (b, y1, z1), (-b, y1, z1)], **k)
def pieza(nombre, bl, partes, mat, f=0.):
    R = rot(f); T = np.concatenate([p[0] for p in partes]) @ R.T; N = np.concatenate([p[1] for p in partes]) @ R.T; J = np.concatenate([p[2] for p in partes]); P.append((nombre, bl, T, N, mat, J))
barra = lambda x, y0, y1, z, g=.055: caja(x - g, y0, z - g, x + g, y1, z + g, sin=('ab', 'ar'))
def pared_lateral(y0, y1, g=.17):      # muro entre celdas, sobre la linea radial de un lado
    s, c = np.sin(HA), np.cos(HA); d = lambda z, o: (z * s / c - o * 1., z)
    q = lambda y: [(d(R0 + .25, g)[0], y, R0 + .25), (d(R0 + .25, -g)[0], y, R0 + .25), (d(R1 - .5, -g)[0], y, R1 - .5), (d(R1 - .5, g)[0], y, R1 - .5)]
    return hexa(q(y0), q(y1), juntas=('ab', 'ar', 'at'))
# ---- celdas: siete piezas por celda, 252 celdas
for k in range(NF):
    y = k * FH
    for a in range(NA):
        f = 2 * np.pi * (a + .5) / NA; b = bloque('cell', k, f, rot(f) @ [0, y + FH / 2, (R0 + R1) / 2]); w = R1 * TG; wf = R0 * TG
        pieza('floor', b, [trapecio(R0 - .1, R1, y, y + .34, .015, juntas=('de', 'iz'))], HORM, f)
        pieza('wall', b, [pared_lateral(y + .34, y + FH)], HORM, f)
        v, y0, y1 = .62, y + 1.35, y + 3.0; z0, z1 = R1 - .5, R1      # muro exterior con su ventana
        pieza('back', b, [caja(-w + .02, y + .34, z0, w - .02, y0, z1, juntas=('de', 'iz')), caja(-w + .02, y1, z0, w - .02, y + FH, z1, juntas=('ar', 'de', 'iz')), caja(-w + .02, y0, z0, -v, y1, z1, sin=('ab', 'ar'), juntas=('iz',)), caja(v, y0, z0, w - .02, y1, z1, sin=('ab', 'ar'), juntas=('de',))], HORM, f)
        pieza('bar', b, [barra(x, y0, y1, R1 - .25, .045) for x in (-.21, .21)], HIERRO, f)
        n = 9; xs = np.linspace(-wf + .22, wf - .22, n)                 # reja; la puerta, tres barras y un marco
        pieza('grille', b, [barra(x, y + .34, y + 3.05, R0 + .12) for x in xs[3:]] + [caja(-wf + .05, y + 2.0, R0 + .05, wf - .05, y + 2.1, R0 + .19, sin=('de', 'iz'))], HIERRO, f)
        pieza('door', b, [barra(x, y + .4, y + 3.0, R0 - .02, .06) for x in xs[:3]] + [caja(xs[0] - .08, y + 1.45, R0 - .1, xs[2] + .08, y + 1.75, R0 + .06)], HIERRO, f)
        pieza('lintel', b, [caja(-wf + .02, y + 3.05, R0, wf - .02, y + FH, R0 + .3, juntas=('de', 'iz', 'ar'))], HORM, f)
        s = 1 if (a * 7 + k * 3) % 5 < 3 else -1; x = s * (R0 + 5) * TG - s * .75
        pieza('bed', b, [caja(x - .42, y + .75, R0 + 4.2, x + .42, y + .87, R0 + 6.6)], PIEDRA, f)
# ---- galerias: arcos de seis celdas, con su barandilla
for k in range(1, NF):
    y = k * FH
    for a in range(0, NA, 6):
        fm = 2 * np.pi * (a + 3) / NA; b = bloque('gallery', k, fm, rot(fm) @ [0, y, 18.7])
        for i in range(6):
            f = 2 * np.pi * (a + i + .5) / NA; h = 17.6 * TG
            pieza('walk', b, [trapecio(17.5, R0 - .12, y + .08, y + .30, 0, juntas=('at',))], HORM, f)
            pieza('rail', b, [barra(x, y + .3, y + 1.4, 17.62, .035) for x in np.linspace(-h, h, 5)[:-1]] + [caja(-h, y + q, 17.57, h, y + q + .07, 17.67, sin=('de', 'iz')) for q in (.8, 1.38)], HIERRO, f)
            if i % 2 == 0: pieza('corbel', b, [hexa([(-.12, y - .1, 19.7), (.12, y - .1, 19.7), (.12, y - .9, R0 - .05), (-.12, y - .9, R0 - .05)], [(-.12, y + .08, 17.7), (.12, y + .08, 17.7), (.12, y + .08, R0 - .05), (-.12, y + .08, R0 - .05)])], HORM, f)
# ---- fachada: contrafuertes que cosen los siete anillos, cornisa y armadura del techo
H = NF * FH
for a in range(0, NA, 3):
    f = 2 * np.pi * a / NA; b = bloque('buttress', -1, f, rot(f) @ [0, H / 2, R1 + 1]); g = .42
    for j in range(4):
        y0, y1 = H * j / 4, H * (j + 1) / 4; e0, e1 = 2.4 - .5 * j, 2.4 - .5 * (j + 1) + .12
        pieza('buttress', b, [hexa([(-g, y0, R1 + .1), (g, y0, R1 + .1), (g, y0, R1 + e0), (-g, y0, R1 + e0)], [(-g, y1 - .06, R1 + .1), (g, y1 - .06, R1 + .1), (g, y1 - .06, R1 + e1), (-g, y1 - .06, R1 + e1)], juntas=('ab', 'ar', 'fr'))], HORM, f)
for a in range(0, NA, 3):
    fm = 2 * np.pi * (a + 1.5) / NA; b = bloque('roof', NF, fm, rot(fm) @ [0, H + .8, 24.4])
    for i in range(3):
        f = 2 * np.pi * (a + i + .5) / NA; pieza('cornice', b, [trapecio(R1 - 1.1, R1 + .7, H, H + .75, .01, juntas=('de', 'iz')), trapecio(R0 - .1, R1 - 1.1, H, H + .3, .01, juntas=('de', 'iz'))], HORM, f)
    f = 2 * np.pi * (a + 1.5) / NA
    cer = lambda z: H + .75 + (R1 - z) * .24
    def viga(z0, z1, d, g): return hexa([(-g, cer(z0) - d, z0), (g, cer(z0) - d, z0), (g, cer(z1) - d, z1), (-g, cer(z1) - d, z1)], [(-g, cer(z0), z0), (g, cer(z0), z0), (g, cer(z1), z1), (-g, cer(z1), z1)])
    pieza('rib', b, [viga(8.6, R1 - .3, .62, .15)], HIERRO, f)
    for z in (24, 19.4, 14.8, 10.2):
        t = np.tan(np.pi / (NA / 3)) * z; pieza('purlin', b, [caja(-t, cer(z) - .2, z - .06, t, cer(z) - .06, z + .06, sin=('de', 'iz'))], HIERRO, f)
# ---- torre: tambores, linterna, escalera y cuatro puentes
NT = 16; tt = np.tan(np.pi / NT); YL = 13.2
def tambor(b, y0, y1, r, nombre='drum', g=.45, rendija=0):
    for i in range(NT):
        f = 2 * np.pi * (i + .5) / NT; h = r * tt
        if rendija and i % 2: p = [caja(-h, y0, r - g, -.16, y1, r), caja(.16, y0, r - g, h, y1, r)]
        else: p = [trapecio(r - g, r, y0, y1, 0, tt, juntas=('ab', 'ar'))]
        pieza(nombre, b, p, HORM, f)
def losa(b, y0, y1, r, nombre='deck'):
    for i in range(NT): pieza(nombre, b, [trapecio(.05, r, y0, y1, 0, tt, sin=('fr', 'de', 'iz'))], HORM, 2 * np.pi * (i + .5) / NT)
cortes = [(0, 3.3), (3.4, 6.6), (6.7, 10.4)]
for j, (y0, y1) in enumerate(cortes):
    b = bloque('tower', j, 0, [0, (y0 + y1) / 2, 0]); tambor(b, y0, y1, 3.3 - .12 * j, rendija=1); losa(b, y1 - .25, y1, 2.8)
b = bloque('lantern', 3, 0, [0, YL, 0])
losa(b, 10.5, 10.95, 4.4); losa(b, 15.5, 15.95, 4.2, 'hood')
for i in range(NT): f = 2 * np.pi * i / NT; pieza('mullion', b, [caja(-.07, 10.95, 3.55, .07, 15.5, 3.85, sin=('ab', 'ar'))], HIERRO, f)
for i in range(NT): f = 2 * np.pi * (i + .5) / NT; pieza('lens', b, [trapecio(1.5, 1.9, 11.6, 14.9, 0, tt, sin=('fr', 'de', 'iz'))], LUZ, f)
b = bloque('tower', 4, 0, [0, 18, 0]); tambor(b, 16.05, 18.6, 2.9); losa(b, 18.6, 18.9, 3.3)
b = bloque('tower', 5, 0, [0, 21, 0]); tambor(b, 19, 21.4, 2.1); losa(b, 21.4, 21.65, 2.4); pieza('mast', b, [caja(-.09, 21.6, -.09, .09, 29, .09)], HIERRO)
for j, (y0, y1) in enumerate(cortes):      # escalera que sube por fuera del fuste
    b = bloque('stair', j, 0, [0, (y0 + y1) / 2, 0]); n = int((y1 - y0) / .2)
    for i in range(n):
        y = y0 + (i + 1) * (y1 - y0) / n; f = y * .95; pieza('step', b, [trapecio(3.35, 4.5, y - .12, y, 0, .055)], HIERRO, f)
        if i % 2 == 0: pieza('rail', b, [barra(0, y, y + 1.0, 4.45, .025)], HIERRO, f)
for q in range(4):
    f = 2 * np.pi * (q * 9 + 4.5) / NA; y = 3 * FH; b = bloque('bridge', 3, f, rot(f) @ [0, y, 11])
    for i in range(5):
        z0, z1 = 4.5 + i * 2.6, 4.5 + (i + 1) * 2.6 - .06; pieza('bridge', b, [caja(-.6, y + .1, z0, .6, y + .28, z1, juntas=('fr', 'at'))], HORM, f)
        pieza('truss', b, [caja(s * .6 - .03, y + 1.3, z0, s * .6 + .03, y + 1.38, z1) for s in (-1, 1)] + [barra(s * .6, y + .28, y + 1.3, z0 + .1, .03) for s in (-1, 1)] + [hexa([(s * .57, y + .28, z0), (s * .63, y + .28, z0), (s * .63, y + .28, z0 + .1), (s * .57, y + .28, z0 + .1)], [(s * .57, y + 1.3, z1 - .1), (s * .63, y + 1.3, z1 - .1), (s * .63, y + 1.3, z1), (s * .57, y + 1.3, z1)]) for s in (-1, 1)], HIERRO, f)
# ---- barras: en cada anillo, un poligono estrellado inscrito en la carcel. Geometria pura, sin funcion
for k, (n, s) in enumerate(((7, 3), (5, 2), (9, 4), (7, 2), (8, 3), (11, 5), (9, 2))):
    y = (k + .5) * FH; r = 25.5 + (k % 3) * 2.2
    for i in range(n):
        a0, a1 = 2 * np.pi * i / n, 2 * np.pi * (i + s) / n; p0, p1 = np.array([np.sin(a0) * r, y, np.cos(a0) * r]), np.array([np.sin(a1) * r, y, np.cos(a1) * r]); m = (p0 + p1) / 2; b = bloque('viga', k, np.arctan2(m[0], m[2]), m)
        d = p1 - p0; L = np.linalg.norm(d); d /= L; q = np.array([-d[2], 0, d[0]]); g, h = (.13, .34) if i % 3 else (.42, .10); N = 14
        for j in range(N):
            A, Z = p0 + d * L * j / N, p0 + d * L * (j + 1) / N; c = lambda P, u, v: P + q * u * g + np.array([0, v * h, 0])
            pieza('axis', b, [hexa([c(A, -1, -1), c(A, 1, -1), c(Z, 1, -1), c(Z, -1, -1)], [c(A, -1, 1), c(A, 1, 1), c(Z, 1, 1), c(Z, -1, 1)], sin=() if j in (0, N - 1) else ('ab', 'fr'))], PIEDRA)
# ---- suelo
b = bloque('ground', -2, 0, [0, 0, 0])
for a in range(NA): pieza('ground', b, [trapecio(.05, 78, -.3, -.02, 0, sin=('ab', 'fr', 'de', 'iz', 'at'))], SUELO, 2 * np.pi * (a + .5) / NA)
# ---- empaquetar
def empaqueta(dst):
    K = 32767 / 80; D = []; pz = [[] for _ in B]
    for i, (n, b, T, N, m, J) in enumerate(P):
        c = B[b]['c']; q = T.reshape(-1, 3); ce = (q.min(0) + q.max(0)) / 2; d = np.zeros(len(q), dtype=[('p', '<i2', 3), ('c', '<i2', 3), ('n', 'i1', 3), ('m', 'u1'), ('i', '<u2'), ('id', '<u2')])
        r = q - c; assert abs(r).max() < 80, n; d['p'] = np.round(r * K); d['c'] = np.round((ce - c) * K); d['n'] = np.round(np.repeat(N, 3, 0) * 127); d['m'] = m + 8 * np.repeat(J, 3); d['i'] = b; d['id'] = i; D.append(d); pz[b].append(n)
    D = np.concatenate(D); u, ix = np.unique(D, return_inverse=True); ix = ix.reshape(-1); sq, fi = np.unique(ix, return_index=True); od = sq[np.argsort(fi)]; rm = np.empty(len(u), int); rm[od] = np.arange(len(u))
    open(dst + '/v.bin', 'wb').write(u[od].tobytes()); open(dst + '/i.bin', 'wb').write(rm[ix].astype('<u4').tobytes())
    meta = dict(NA=NA, NF=NF, FH=FH, R0=R0, R1=R1, YL=YL, CC=[0, 12, 0], cc=[np.round(b['c'], 4).tolist() for b in B], tipo=[b['t'] for b in B], anillo=[b['k'] for b in B], ang=[round(b['f'], 6) for b in B], np=[len(p) for p in pz], pz=[dict(collections.Counter(p)) for p in pz], piezas=len(P))
    json.dump(dict(id='02', nombre='VØID_LOOM · FALLING APART 02 · PANOPTICON', credito='Modelo propio de VØID_LOOM (tools/modelo.py)', round=6752727, rand='4718e4c915615edec5b59e8aa2a04b9e68bf6faf43eb5ad89103b763e647dd5e', meta=meta), open(dst + '/ficha.json', 'w'), ensure_ascii=False)
    print(len(P), 'piezas ·', len(B), 'bloques ·', len(ix) // 3, 'triangulos ·', len(u), 'vertices ·', dict(collections.Counter(b['t'] for b in B)))
if __name__ == '__main__': empaqueta(sys.argv[1])
