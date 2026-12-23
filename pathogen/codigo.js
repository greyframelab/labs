// VØID_LOOM · PATHOGEN — el VISUALIZADOR DE CÓDIGO y la LÍNEA DE SALA (capa 2D sobre la escena).
//   CÓDIGO  columna lateral con el dato en bruto de URLhaus que se va escribiendo: cada lectura de la API, el JSON de cada
//           mordida (verde), cada caída (url_status: online → offline) y, en los ratos libres, entradas reales del cuerpo.
//   LÍNEA   la frase que explica lo que acaba de pasar, abajo, sobre una franja oscura degradada (legible sobre cualquier plano).
// Se dibuja en un canvas 2D: encima de la escena en la consola y la salida, y compuesto en la película.
const MONO = '"JetBrains Mono","DejaVu Sans Mono",ui-monospace,Menlo,Consolas,monospace';

export function crearCodigo(canvas, { codigo = true, linea = true } = {}) {
  let modo = 'LIVE';
  const x = canvas.getContext('2d');
  let W = canvas.width, H = canvas.height;
  const log = [];            // { txt, col, glow, big, t0 }
  let frase = null;          // { a, b, col, t0 }
  const ahora = () => performance.now() / 1000;
  return {
    resize(w, h) { canvas.width = W = w; canvas.height = H = h; },
    // una entrada nueva en la columna (se escribe a máquina)
    linea(txt, col = '#8f8c86', glow = false, big = 1, t0 = ahora()) { log.push({ txt: String(txt), col, glow, big, t0 }); while (log.length > 60) log.shift(); },
    frase(a, b, col = '#39ff6a', t0 = ahora()) { if (!frase || frase.a !== a) frase = { a, b, col, t0 }; },
    modo(m) { modo = m; },
    vacio() { return !log.length; },
    pinta(t = ahora()) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
      // apaisado: columna a la derecha · vertical (móvil): banda arriba a lo ancho, para no estrujar nada
      const vert = H > W * 1.1, s = vert ? W / 760 : Math.min(H / 1080, W / 1920);
      const ancho = codigo && !vert ? Math.min(W * 0.26, 560 * s) : 0;
      const Z = vert ? { x0: 0, w: W, top: H * 0.07, bot: H * 0.36 } : { x0: W - ancho, w: ancho, top: H * 0.075, bot: H - 150 * s };
      if (codigo) {
        const { x0, w: zw } = Z;
        if (vert) { const g = x.createLinearGradient(0, 0, 0, Z.bot + 50 * s); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.8, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, Z.bot + 50 * s); }
        else { const g = x.createLinearGradient(x0 - 60 * s, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.18, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,.82)'); x.fillStyle = g; x.fillRect(x0 - 60 * s, 0, zw + 60 * s, H);
          x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(x0 + 10 * s, H * 0.05, 1, H * 0.8); }
        const fs = Math.max(11, (vert ? 19 : 15) * s), lh = fs * 1.5, px = x0 + (vert ? 22 : 28) * s, maxw = zw - (vert ? 44 : 44) * s;
        x.font = `400 ${fs}px ${MONO}`; const cw = x.measureText('M').width;
        let y = Z.bot, alto = Z.bot - Z.top;
        x.save(); x.beginPath(); x.rect(x0 - 60 * s, Z.top, zw + 60 * s, Z.bot - Z.top + 20 * s); x.clip();
        for (let i = log.length - 1; i >= 0 && y > Z.top; i--) {
          const e = log[i], vis = Math.min(e.txt.length, Math.max(0, Math.floor((t - e.t0) * 260)));
          const f = fs * e.big, ccw = cw * e.big, porLinea = Math.max(8, Math.floor(maxw / ccw));
          const filas = []; for (const l of e.txt.slice(0, vis).split('\n')) { if (!l.length) { filas.push(''); continue; } for (let k = 0; k < l.length; k += porLinea) filas.push(l.slice(k, k + porLinea)); }
          const total = []; for (const l of e.txt.split('\n')) total.push(Math.max(1, Math.ceil(l.length / porLinea)));
          y -= total.reduce((a, b) => a + b, 0) * lh * e.big + lh * 0.45;
          x.font = `${e.big > 1 ? 500 : 400} ${f}px ${MONO}`; x.fillStyle = e.col;
          x.shadowColor = e.glow ? e.col : 'transparent'; x.shadowBlur = e.glow ? 10 * s : 0;
          x.globalAlpha = Math.min(1, 0.35 + 0.65 * Math.exp(-(log.length - 1 - i) / 9)) * Math.min(1, Math.max(0, (y - Z.top) / (alto * 0.22)));
          filas.forEach((fl, j) => x.fillText(fl, px, y + (j + 1) * lh * e.big));
          if (vis < e.txt.length && Math.floor(t * 4) % 2 === 0) { const ult = filas[filas.length - 1] || ''; x.fillRect(px + ult.length * ccw + 2, y + filas.length * lh * e.big - f * 0.8, ccw * 0.6, f * 0.95); }
          x.globalAlpha = 1; x.shadowBlur = 0;
        }
        x.restore();
        // cabecera: se recorta al ancho disponible, nunca se sale de la pantalla
        const fc = Math.max(10, 11 * s); x.font = `500 ${fc}px ${MONO}`; x.fillStyle = '#6f6c67';
        let cab = 'URLHAUS-API.ABUSE.CH  ·  RAW DATA  ·  ' + modo; if (x.measureText(cab).width > maxw) cab = 'URLHAUS · ' + modo;
        x.fillText(cab, px, vert ? Z.top - 10 * s : H * 0.05);
      }
      // ---- línea de sala: abajo; si no cabe, salta de línea (nunca se estrecha la letra)
      if (linea && frase) {
        const libre = W - ancho, mar = (vert ? 40 : 120) * s, maxw = libre - mar;
        const ed = t - frase.t0, abre = Math.min(1, ed / 0.6);
        const corta = (txt, size, peso, esp) => { x.font = `${peso} ${size}px ${MONO}`; const mide = (q) => [...q].reduce((a, c) => a + x.measureText(c).width + esp, 0);
          const parte = (lim) => { const out = []; let cur = ''; for (const pal of txt.split(' ')) { const prueba = cur ? cur + ' ' + pal : pal; if (cur && mide(prueba) > lim) { out.push(cur); cur = pal; } else cur = prueba; } if (cur) out.push(cur); return out; };
          let out = parte(maxw);
          // líneas equilibradas: nunca una palabra sola colgando en la segunda línea
          if (out.length > 1) { const n = out.length, tot = mide(txt); for (let lim = tot / n; lim <= maxw; lim += 8 * s) { const o = parte(lim); if (o.length === n) { out = o; break; } } }
          return out.map((l) => [l, mide(l)]); };
        const fa = Math.max(14, 25 * s), fb = Math.max(11, 17 * s), ea = 5.5 * s * (vert ? 0.6 : 1), eb = 4.2 * s * (vert ? 0.5 : 1);
        const LA = corta(frase.a, fa, 500, ea), LB = frase.b ? corta(frase.b, fb, 400, eb) : [];
        const alto = LA.length * fa * 1.3 + LB.length * fb * 1.45 + (LB.length ? 14 * s : 0), pie = H - (vert ? 46 : 34) * s, techo = pie - alto;
        const g = x.createLinearGradient(0, H, 0, techo - 110 * s);
        g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, techo - 110 * s, libre, H - techo + 110 * s);
        const total = frase.a.length, n = Math.floor(total * Math.min(1, ed / 1.2)); let base = 0;
        const pinta = (L, size, peso, col, esp, y0, lhh, descifra) => L.forEach(([l, w], j) => {
          x.save(); x.font = `${peso} ${size}px ${MONO}`; x.shadowColor = '#000'; x.shadowBlur = 10 * s; x.fillStyle = col; x.globalAlpha = abre;
          let cx = (libre - w) / 2; const y = y0 + (j + 1) * lhh;
          [...l].forEach((c, i) => { const gi = base + i; const ch = !descifra || gi < n ? c : (gi < n + 6 ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/'[(gi * 7 + Math.floor(t * 30)) % 38] : ''); x.fillText(ch, cx, y); cx += x.measureText(c).width + esp; });
          if (descifra) base += l.length + 1; x.restore(); });
        pinta(LA, fa, 500, frase.col, ea, techo - fa * 0.3, fa * 1.3, true);
        if (LB.length) pinta(LB, fb, 400, '#b9bcc4', eb, techo + LA.length * fa * 1.3 + 14 * s - fb * 0.4, fb * 1.45, false);
      }
    },
  };
}

// cómo se escribe una entrada de URLhaus en la columna (la dirección siempre desactivada)
export const jsonDe = (u, desactiva) => {
  const tg = (u.tags || []).filter(Boolean).slice(0, 4);
  return `{\n  "id": "${u.id}",\n  "url": "${desactiva(u.url)}",\n  "url_status": "${u.down != null || u.online === false ? 'offline' : 'online'}",\n  "threat": "${u.threat || 'malware_download'}",${tg.length ? `\n  "tags": ${JSON.stringify(tg)},` : ''}\n  "date_added": "${u.fecha || ''}"\n}`;
};
