# De solido a materia: puntos e hilos sacados del edificio (modelo.py) y de la cabeza ICT (ICT-FaceKit, USC ICT, MIT; la misma de ROSTRO)
# python3 materia.py ../edificios/02  -> v.bin, i.bin, n.bin (puntos y lineas), ficha.json
import sys, json, os, numpy as np
import modelo as M
AQ = os.path.dirname(os.path.abspath(__file__)); rg = np.random.default_rng(6752727); dst = sys.argv[1]
A = os.path.join(AQ, '../../rostro/assets/'); h = json.load(open(A + 'cara.json')); raw = open(A + 'cara.bin', 'rb').read()
V = np.frombuffer(raw, '<f4', h['nv'] * 3, h['pos']).reshape(-1, 3).astype(float); I = np.frombuffer(raw, '<u2', h['ntri'] * 3, h['idx']).reshape(-1, 3).astype(int)
g = {m: (s, c) for s, c, m in h['groups']}; T = np.concatenate([I[g[m][0] // 3:(g[m][0] + g[m][1]) // 3] for m in (0,)]); eye = V[np.unique(I[g[3][0] // 3:(g[3][0] + g[3][1]) // 3])].mean(0)
lo, hi = V[np.unique(T)].min(0), V[np.unique(T)].max(0); K = 37 / (hi[1] - lo[1]); cz = (lo[2] + hi[2]) / 2 - .06 * (hi[2] - lo[2]); H = (V - [0, eye[1], cz]) * K + [0, M.YL, 0]; print('cabeza', np.round(H[np.unique(T)].min(0), 1), np.round(H[np.unique(T)].max(0), 1))
FH, NF = M.FH, M.NF; OUT = []; tipo = np.dtype([('p', '<i2', 3), ('i', '<u2'), ('n', 'i1', 3), ('k', 'u1'), ('s', '<u2'), ('s2', '<u2')]); Q = 32767 / 80
def mete(p, b, n, k):
    d = np.zeros(len(p), tipo); c = np.array([x['c'] for x in M.B])[b]; d['p'] = np.round((p - c) * Q); d['i'] = b; d['n'] = np.round(n * 127); d['k'] = k; d['s'] = rg.integers(0, 65536, len(p)); d['s2'] = rg.integers(0, 65536, len(p)); return d
def siembra(t, n, N):
    a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); f = rg.choice(len(t), N, p=a / a.sum()); u, v = rg.random((2, N)); s = u + v > 1; u[s], v[s] = 1 - u[s], 1 - v[s]
    return t[f, 0] + (t[f, 1] - t[f, 0]) * u[:, None] + (t[f, 2] - t[f, 0]) * v[:, None], f
# cabeza: siete capas, una por anillo, y ocho gajos
cab = {}
def bcab(p):
    k = np.clip((p[:, 1] // FH).astype(int), 0, NF - 1); s = ((np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) * 8) % 8).astype(int); o = np.empty(len(p), int)
    for q in np.unique(k * 8 + s):
        if q not in cab: f = 2 * np.pi * (q % 8 + .5) / 8; cab[q] = M.bloque('head', int(q // 8), f, M.rot(f) @ [0, (q // 8 + .5) * FH, 5])
        o[k * 8 + s == q] = cab[q]
    return o
HT = H[T]; HN = np.cross(HT[:, 1] - HT[:, 0], HT[:, 2] - HT[:, 0]); HN /= np.linalg.norm(HN, axis=1)[:, None] + 1e-12
p, f = siembra(HT, HN, 210000); p[:, 1] = np.round(p[:, 1] / .13) * .13 + rg.normal(0, .012, len(p)); PT = [mete(p, bcab(p), HN[f], 2)]
S, SN = [], []                        # curvas de nivel, como el plano de un escaneo
for y in np.arange(HT[..., 1].min() + .1, HT[..., 1].max(), .26):
    d = HT[..., 1] - y; m = (d.min(1) < 0) & (d.max(1) > 0); t, dd, nn = HT[m], d[m], HN[m]; r = []
    for a, b in ((0, 1), (1, 2), (2, 0)): q = dd[:, a] / (dd[:, a] - dd[:, b] + 1e-12); ok = dd[:, a] * dd[:, b] < 0; r.append(np.where(ok[:, None], t[:, a] + (t[:, b] - t[:, a]) * q[:, None], np.nan))
    r = np.stack(r, 1); j = np.argsort(np.isnan(r[..., 0]), axis=1)[:, :2]; S.append(np.take_along_axis(r, j[..., None], 1)); SN.append(np.repeat(nn[:, None], 2, 1))
S, SN = np.concatenate(S), np.concatenate(SN); ok = ~np.isnan(S).any((1, 2)); S, SN = S[ok], SN[ok]; bl = bcab(S.mean(1)); LN = [mete(S.reshape(-1, 3), np.repeat(bl, 2), SN.reshape(-1, 3), 3)]
# edificio
sel = [q for q in M.P if q[4] != M.SUELO and M.B[q[1]]['t'] not in ('lantern', 'viga')]; BT = np.concatenate([q[2] for q in sel]); BN = np.concatenate([q[3] for q in sel]); BB = np.concatenate([np.full(len(q[2]), q[1]) for q in sel])
w = np.linalg.norm(np.cross(BT[:, 1] - BT[:, 0], BT[:, 2] - BT[:, 0]), axis=1); f = rg.choice(len(BT), 210000, p=w ** .72 / (w ** .72).sum()); u, v = rg.random((2, len(f))); s = u + v > 1; u[s], v[s] = 1 - u[s], 1 - v[s]; t = BT[f]; p = t[:, 0] + (t[:, 1] - t[:, 0]) * u[:, None] + (t[:, 2] - t[:, 0]) * v[:, None]; NN = BN[f]; hz = abs(NN[:, 1]) > .6; r = np.hypot(p[:, 0], p[:, 2]); r2 = np.round(r / .3) * .3; p[hz, 0] *= (r2 / r)[hz]; p[hz, 2] *= (r2 / r)[hz]; p[~hz, 1] = np.round(p[~hz, 1] / .17) * .17; PT.append(mete(p + rg.normal(0, .015, p.shape), BB[f], NN, 0))   # en renglones, como los deja un laser
L, LB = [], []                        # trazas del plano: aristas de cada celda y circulos de cada forjado
for b, q in enumerate(M.B):
    if q['t'] == 'cell':
        y = q['k'] * FH; R = M.rot(q['f']); c = [[s * z * M.TG, yy, z] for yy in (y + .02, y + FH) for z in (M.R0, M.R1) for s in (-1, 1)]
        for i, j in ((0, 1), (2, 3), (0, 2), (1, 3), (0, 4), (2, 6)): L.append([R @ c[i], R @ c[j]]); LB.append(b)
    if q['t'] == 'gallery':
        for r in (17.2, 16.4, 30.2, 32.5, 36.0):
            a = np.linspace(-np.pi / 6, np.pi / 6, 13) + q['f']; y = q['k'] * FH
            for i in range(12): L.append([[np.sin(a[i]) * r, y, np.cos(a[i]) * r], [np.sin(a[i + 1]) * r, y, np.cos(a[i + 1]) * r]]); LB.append(b)
L = np.array(L); LN.append(mete(L.reshape(-1, 3), np.repeat(LB, 2), np.tile([0., 1, 0], (len(L) * 2, 1)), 1))
# piramides de vision: de la linterna a las cuatro esquinas de cada celda (kind 4/5 esquina, 6/7 vertice)
PL, PF = [], []
for b, q in enumerate(M.B):
    if q['t'] != 'cell': continue
    y = q['k'] * FH; R = M.rot(q['f']); w = M.R0 * M.TG; c = [R @ np.array([x, yy, M.R0 - .1]) for x, yy in ((-w, y + .34), (w, y + .34), (w, y + FH - .4), (-w, y + FH - .4))]; o = q['c']
    for i in range(4): PL += [(c[i], b, 4), (o, b, 6), (c[i], b, 4), (c[(i + 1) % 4], b, 4)]; PF += [(c[i], b, 5), (c[(i + 1) % 4], b, 5), (o, b, 7)]
def pir(L): p = np.array([x[0] for x in L]); b = np.array([x[1] for x in L]); d = mete(p, b, np.zeros((len(L), 3)), 4); d['k'] = [x[2] for x in L]; d['s'] = (b * 7919) % 65536; return d
PL, PF = pir(PL), pir(PF); M.empaqueta(dst); PT, LN = np.concatenate(PT), np.concatenate(LN); PT = PT[rg.permutation(len(PT))]; open(dst + '/n.bin', 'wb').write(PT.tobytes() + LN.tobytes() + PL.tobytes() + PF.tobytes())
f = json.load(open(dst + '/ficha.json')); f['meta'].update(npuntos=len(PT), nlineas=len(LN), npl=len(PL), npf=len(PF)); f['credito'] = 'Edificio: modelo propio de VØID_LOOM. Cabeza: ICT-FaceKit (USC Institute for Creative Technologies), MIT'; json.dump(f, open(dst + '/ficha.json', 'w'), ensure_ascii=False); print(len(PT), 'puntos ·', len(LN) // 2, 'segmentos')
