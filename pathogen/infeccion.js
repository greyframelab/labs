// VØID_LOOM · PATHOGEN — la INFECCIÓN: cada URL de malware abre una herida en el cuerpo y desde ella crecen pistas de circuito.
// Todo es determinista a partir del id de la URL (misma URL → misma herida, mismas pistas, mismo sitio).
// Se pinta en dos lienzos que la escena lee como textura de emisión:
//   GLOBAL  todo el cuerpo (128 × 160 unidades) a baja resolución
//   HÉROE   20 × 20 unidades alrededor de la herida más reciente, a alta resolución, con la placa donde se graba la URL
// Canal R = infección viva · canal G = cicatriz (la URL ya cayó: alguien la tumbó) · canal B = la URL grabada en la placa.
export const GLOBAL = { x0: -64, z1: 160, sx: 128, sz: 160, W: 3072, H: 3840 };
export const HEROE = { s: 20, W: 2048, dx: 11, dz: 9 };           // región: x ∈ [hx − 11, hx + 9], z ∈ [hz − 11, hz + 9]
export const PLACA = { dx: -4.55, dz: -3.75, hw: 3.85, hd: 1.0 }; // la placa implantada, relativa a la herida
export const VEL = 1.35;                                            // unidades por segundo que avanza el frente de la infección

export function lcg(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function hashStr(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
const DIRS = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);

// las torres del fondo (servidores que salen del cuerpo): la infección no nace dentro de ellas
export const TORRES = [[-26, 78, 3.2, 34], [-9, 104, 2.4, 46], [14, 88, 4.0, 28], [31, 66, 2.6, 22], [46, 120, 5.0, 52], [-44, 128, 3.6, 40], [-52, 92, 2.2, 30], [24, 140, 3.0, 44]];

// posición de la herida a partir del id
// cerca: las URLs que llegan en directo nacen en la franja delantera, así detrás queda el bosque de haces
export function lugar(id, cerca = false) {
  const R = lcg(hashStr('pos' + id));
  for (let k = 0; k < 40; k++) {
    const x = cerca ? -38 + R() * 76 : -54 + R() * 108, z = cerca ? 12 + R() * 30 : (R() < 0.12 ? 12 + R() * 34 : 46 + R() * 104);
    if (TORRES.every(([tx, tz, r]) => Math.hypot(x - tx, z - tz) > r + 4)) return [x, z];
  }
  return [0, 30];
}

// genera las pistas: árbol con giros a 45°, buses de pistas paralelas, vías en los codos y pads al final
export function trazas(id, escala = 1) {
  const R = lcg(hashStr('tr' + id)), S = [], V = [];
  function rama(x, z, d, w, prof, largo, inten, d0, bus) {
    const pts = [[x, z]]; let L = 0, dist = [0];
    while (L < largo) {
      const seg = (0.7 + R() * 2.0) * escala * (0.55 + 0.45 * prof / 3);
      x += DIRS[d][0] * seg; z += DIRS[d][1] * seg; L += seg; pts.push([x, z]); dist.push(L);
      const r = R(); if (r < 0.2) d = (d + 1) % 8; else if (r < 0.4) d = (d + 7) % 8;
      if (prof > 0 && R() < 0.38) rama(x, z, (d + [6, 7, 1, 2][Math.floor(R() * 4)]) % 8, w * (0.5 + R() * 0.25), prof - 1, largo * (0.35 + R() * 0.35), inten * (0.65 + R() * 0.25), d0 + L, prof > 1 ? Math.floor(R() * 3) : 0);
      if (pts.length > 2 && R() < 0.3) V.push({ x, z, r: w * 1.7, d: d0 + L, i: inten });
    }
    // bus: pistas paralelas finas (desplazamiento perpendicular con inglete)
    const off = (o) => pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      return [p[0] + nx * o, p[1] + nz * o];
    });
    S.push({ pts, dist, w, i: inten, d0 });
    for (let k = 1; k <= bus; k++) for (const sg of [1, -1]) S.push({ pts: off(sg * k * w * 2.6), dist, w: w * 0.5, i: inten * 0.8, d0 });
    const e = pts[pts.length - 1]; V.push({ x: e[0], z: e[1], r: w * 1.8, d: d0 + L, i: inten, pad: true });
  }
  const n = 4 + Math.floor(R() * 2), base = Math.floor(R() * 8);
  for (let k = 0; k < n; k++) rama(0, 0, (base + k * 3 + (R() < 0.3 ? 1 : 0)) % 8, 0.075 * escala, 3, (5 + R() * 6) * escala, 1, 0, 1 + Math.floor(R() * 3));
  let max = 0; for (const s of S) max = Math.max(max, s.d0 + s.dist[s.dist.length - 1]);
  return { S, V, max };
}

// pinta en ctx la parte de las pistas comprendida entre los frentes D0 y D1 (unidades recorridas desde la herida)
// m: transformación mundo → píxel {x0, z1, k}; (ox, oz): posición de la herida; col: 'R' infección o 'G' cicatriz
export function pinta(ctx, T, ox, oz, m, D0, D1, col = 'R', kk = 1) {
  const px = (x) => (ox + x - m.x0) * m.k, pz = (z) => (m.z1 - (oz + z)) * m.k;
  const c = (i) => col === 'R' ? `rgb(${Math.round(255 * i * kk)},0,0)` : `rgb(0,${Math.round(255 * i * 0.75 * kk)},0)`;
  ctx.lineCap = 'round'; ctx.lineJoin = 'miter';
  ctx.globalCompositeOperation = col === 'R' ? 'lighten' : 'source-over';
  for (const s of T.S) {
    const a = D0 - s.d0, b = D1 - s.d0, L = s.dist[s.dist.length - 1];
    if (b <= 0 || a >= L) continue;
    ctx.strokeStyle = c(s.i); ctx.lineWidth = Math.max(1, s.w * m.k * (col === 'G' ? 1.5 : 1));
    ctx.beginPath(); let on = false;
    for (let j = 1; j < s.pts.length; j++) {
      const d0 = s.dist[j - 1], d1 = s.dist[j]; if (d1 <= a || d0 >= b) continue;
      const p0 = s.pts[j - 1], p1 = s.pts[j], f0 = Math.max(0, (a - d0) / (d1 - d0)), f1 = Math.min(1, (b - d0) / (d1 - d0));
      const x0 = p0[0] + (p1[0] - p0[0]) * f0, z0 = p0[1] + (p1[1] - p0[1]) * f0, x1 = p0[0] + (p1[0] - p0[0]) * f1, z1 = p0[1] + (p1[1] - p0[1]) * f1;
      if (!on) { ctx.moveTo(px(x0), pz(z0)); on = true; }
      ctx.lineTo(px(x1), pz(z1));
    }
    ctx.stroke();
  }
  for (const v of T.V) {
    if (v.d <= D0 || v.d > D1) continue;
    ctx.strokeStyle = ctx.fillStyle = c(v.i); ctx.lineWidth = Math.max(1, v.r * 0.35 * m.k);
    if (v.pad) { const r = v.r * m.k; ctx.fillRect(px(v.x) - r, pz(v.z) - r, 2 * r, 2 * r); }
    else { ctx.beginPath(); ctx.arc(px(v.x), pz(v.z), v.r * m.k, 0, 6.2832); ctx.stroke(); }
  }
  ctx.globalCompositeOperation = 'source-over';
}

// la mancha de la herida (una por URL)
export function mancha(ctx, ox, oz, m, r, col = 'R', inten = 1) {
  const x = (ox - m.x0) * m.k, y = (m.z1 - oz) * m.k, rr = r * m.k;
  const g = ctx.createRadialGradient(x, y, 0, x, y, rr), cc = (a) => col === 'R' ? `rgba(255,0,0,${a})` : `rgba(0,190,0,${a})`;
  g.addColorStop(0, cc(inten)); g.addColorStop(0.35, cc(inten * 0.5)); g.addColorStop(1, cc(0));
  ctx.globalCompositeOperation = col === 'R' ? 'lighten' : 'source-over';
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
}

// la URL, desactivada (hxxp) para que nadie pueda usarla
export function desactiva(u) {
  let s = String(u || '').replace(/^http/i, 'hxxp').replace(/^ftp/i, 'fxp');
  if (s.length > 52) s = s.slice(0, 50) + '…';
  return s;
}

// la placa: la pista que llega de la herida y la URL grabada
export function placa(ctx, ox, oz, m, lineas) {
  const px = (x) => (ox + x - m.x0) * m.k, pz = (z) => (m.z1 - (oz + z)) * m.k;
  const x0 = PLACA.dx - PLACA.hw, x1 = PLACA.dx + PLACA.hw, z0 = PLACA.dz - PLACA.hd, z1 = PLACA.dz + PLACA.hd;
  ctx.fillStyle = '#000'; ctx.fillRect(px(x0 - 0.15), pz(z1 + 0.15), (x1 - x0 + 0.3) * m.k, (z1 - z0 + 0.3) * m.k);
  ctx.strokeStyle = 'rgb(0,0,255)'; ctx.lineWidth = 0.05 * m.k; ctx.lineCap = 'square';
  ctx.beginPath(); ctx.moveTo(px(0), pz(0)); ctx.lineTo(px(-0.9), pz(-1.4)); ctx.lineTo(px(-0.9), pz(PLACA.dz + 1.0)); ctx.lineTo(px(x0 + 0.2), pz(PLACA.dz + 1.0)); ctx.stroke();
  // tres líneas: qué es (cabecera) · la dirección · su estado
  const [l0, l1, l2] = lineas, ancho = (x1 - x0 - 0.7) * m.k, F = (px_) => `700 ${px_}px "DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace`;
  const espaciado = (txt, f, y, col) => { ctx.font = F(f); ctx.fillStyle = col; const w = [...txt].reduce((a, ch) => a + ctx.measureText(ch).width + 0.035 * m.k, 0), e = Math.min(1, ancho / w);
    let cx = px(x0 + 0.35); for (const ch of txt) { ctx.fillText(ch, cx, y); cx += (ctx.measureText(ch).width + 0.035 * m.k) * e; } };
  ctx.textBaseline = 'alphabetic';
  espaciado(l0, 0.21 * m.k, pz(PLACA.dz + 0.62), 'rgb(0,0,170)');
  let f = 0.44 * m.k; ctx.font = F(f); const w1 = ctx.measureText(l1).width; if (w1 > ancho) { f *= ancho / w1; ctx.font = F(f); }
  ctx.fillStyle = 'rgb(0,0,255)'; ctx.fillText(l1, px(x0 + 0.35), pz(PLACA.dz - 0.05));
  espaciado(l2, 0.2 * m.k, pz(PLACA.dz - 0.62), 'rgb(0,0,150)');
  ctx.fillStyle = 'rgb(0,0,120)'; ctx.fillRect(px(x0 + 0.35), pz(PLACA.dz + 0.42), ancho, Math.max(1, 0.02 * m.k));
}

// la dirección grabada junto a cada herida (blanco frío; las caídas dicen TAKEN DOWN)
export function etiqueta(ctx, st, m, col = 'G', k = 1, talla = 0.5) {
  const x = (st.x + 0.55 - m.x0) * m.k, y = (m.z1 - (st.z - 0.75)) * m.k, f = talla * m.k;
  if (f < 5) return;
  const u = desactiva(st.url), e = st.down != null ? 'TAKEN DOWN' : 'ONLINE' + (st.hora ? '  ·  ' + st.hora.replace(' UTC', '') + ' UTC' : '');
  const F = (p) => `700 ${p}px "DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace`;
  ctx.font = F(f); const w = Math.max(ctx.measureText(u).width, f * 0.6 * e.length * 0.62);
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(x - f * 0.25, y - f * 1.05, w + f * 0.5, f * 2.05);
  const c = (i) => col === 'R' ? `rgb(${Math.round(255 * i)},0,0)` : `rgb(0,${Math.round(255 * i)},0)`;
  ctx.fillStyle = c(k); ctx.textBaseline = 'alphabetic'; ctx.fillText(u, x, y);
  ctx.font = F(f * 0.58); ctx.fillStyle = c(k * 0.7); ctx.fillText(e, x, y + f * 0.78);
}
