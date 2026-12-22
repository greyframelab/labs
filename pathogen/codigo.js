// VØID_LOOM · PATHOGEN — el VISUALIZADOR DE CÓDIGO y la LÍNEA DE SALA (capa 2D sobre la escena).
//   CÓDIGO  columna lateral con el dato en bruto de URLhaus que se va escribiendo: cada lectura de la API, el JSON de cada
//           mordida (verde), cada caída (url_status: online → offline) y, en los ratos libres, entradas reales del cuerpo.
//   LÍNEA   la frase que explica lo que acaba de pasar, abajo, sobre una franja oscura degradada (legible sobre cualquier plano).
// Se dibuja en un canvas 2D: encima de la escena en la consola y la salida, y compuesto en la película.
const MONO = '"JetBrains Mono","DejaVu Sans Mono",ui-monospace,Menlo,Consolas,monospace';

export function crearCodigo(canvas, { codigo = true, linea = true } = {}) {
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
    vacio() { return !log.length; },
    pinta(t = ahora()) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
      const s = H / 1080, ancho = codigo ? Math.min(W * 0.26, 560 * s) : 0;
      // ---- columna de código (a la derecha)
      if (codigo) {
        const x0 = W - ancho, g = x.createLinearGradient(x0 - 60 * s, 0, W, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.18, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,.82)');
        x.fillStyle = g; x.fillRect(x0 - 60 * s, 0, ancho + 60 * s, H);
        x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(x0 + 10 * s, H * 0.05, 1, H * 0.8);
        const fs = Math.max(9, 15 * s), lh = fs * 1.5, px = x0 + 28 * s, maxw = ancho - 44 * s;
        x.font = `400 ${fs}px ${MONO}`; const cw = x.measureText('M').width;
        // de abajo arriba: la última entrada pegada al pie (deja sitio a la línea de sala)
        let y = H - 150 * s;
        x.save(); x.beginPath(); x.rect(x0 - 60 * s, H * 0.075, ancho + 60 * s, H); x.clip();
        for (let i = log.length - 1; i >= 0 && y > H * 0.04; i--) {
          const e = log[i], vis = Math.min(e.txt.length, Math.max(0, Math.floor((t - e.t0) * 260)));
          const f = fs * e.big, ccw = cw * e.big, porLinea = Math.max(8, Math.floor(maxw / ccw));
          const filas = []; for (const l of e.txt.slice(0, vis).split('\n')) { if (!l.length) { filas.push(''); continue; } for (let k = 0; k < l.length; k += porLinea) filas.push(l.slice(k, k + porLinea)); }
          const total = []; for (const l of e.txt.split('\n')) total.push(Math.max(1, Math.ceil(l.length / porLinea)));
          const altura = total.reduce((a, b) => a + b, 0) * lh * e.big;
          y -= altura + lh * 0.45;
          x.font = `${e.big > 1 ? 500 : 400} ${f}px ${MONO}`; x.fillStyle = e.col;
          x.shadowColor = e.glow ? e.col : 'transparent'; x.shadowBlur = e.glow ? 10 * s : 0;
          const edad = t - e.t0, alfa = Math.min(1, 0.35 + 0.65 * Math.exp(-(log.length - 1 - i) / 9)) * Math.min(1, Math.max(0, (y - H * 0.08) / (H * 0.12)));
          x.globalAlpha = alfa;
          filas.forEach((fl, j) => x.fillText(fl, px, y + (j + 1) * lh * e.big));
          if (vis < e.txt.length && Math.floor(t * 4) % 2 === 0) { const ult = filas[filas.length - 1] || ''; x.fillRect(px + ult.length * ccw + 2, y + filas.length * lh * e.big - f * 0.8, ccw * 0.6, f * 0.95); }
          x.globalAlpha = 1; x.shadowBlur = 0;
          if (edad < 0) continue;
        }
        x.restore();
        
        x.font = `500 ${Math.max(8, 11 * s)}px ${MONO}`; x.fillStyle = '#6f6c67'; x.fillText('URLHAUS-API.ABUSE.CH  ·  RAW DATA  ·  LIVE', px, H * 0.05);
      }
      // ---- línea de sala (abajo, centrada en lo que queda libre)
      if (linea && frase) {
        const libre = W - ancho, g = x.createLinearGradient(0, H, 0, H - 190 * s);
        g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(0.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, H - 190 * s, libre, 190 * s);
        const ed = t - frase.t0, abre = Math.min(1, ed / 0.6);
        const escribe = (txt, size, peso, col, y, esp) => {
          x.font = `${peso} ${size}px ${MONO}`; const chars = [...txt]; let w = 0; for (const c of chars) w += x.measureText(c).width + esp;
          const k = Math.min(1, (libre - 120 * s) / w); let cx = (libre - w * k) / 2;
          x.save(); x.shadowColor = '#000'; x.shadowBlur = 10 * s; x.fillStyle = col; x.globalAlpha = abre;
          const n = Math.floor(chars.length * Math.min(1, ed / 1.2));
          chars.forEach((c, i) => { const ch = i < n ? c : (i < n + 6 ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/'[(i * 7 + Math.floor(t * 30)) % 38] : ''); x.fillText(ch, cx, y); cx += (x.measureText(c).width + esp) * k; });
          x.restore(); };
        escribe(frase.a, Math.max(12, 25 * s), 500, frase.col, H - 78 * s, 5.5 * s);
        if (frase.b) escribe(frase.b, Math.max(10, 17 * s), 400, '#b9bcc4', H - 42 * s, 4.2 * s);
      }
    },
  };
}

// cómo se escribe una entrada de URLhaus en la columna (la dirección siempre desactivada)
export const jsonDe = (u, desactiva) => {
  const tg = (u.tags || []).filter(Boolean).slice(0, 4);
  return `{\n  "id": "${u.id}",\n  "url": "${desactiva(u.url)}",\n  "url_status": "${u.down != null || u.online === false ? 'offline' : 'online'}",\n  "threat": "${u.threat || 'malware_download'}",${tg.length ? `\n  "tags": ${JSON.stringify(tg)},` : ''}\n  "date_added": "${u.fecha || ''}"\n}`;
};
