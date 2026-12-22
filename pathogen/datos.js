// VØID_LOOM · PATHOGEN — los DATOS: URLs que distribuyen malware, registradas en URLhaus (abuse.ch) por investigadores de todo el mundo.
// API: https://urlhaus-api.abuse.ch/v1/urls/recent/limit/100/ con la cabecera Auth-Key (clave gratuita y personal de abuse.ch).
//   En la app la petición la hace el propio programa por el puente pathogen://api/recent, con la clave guardada solo en ese ordenador.
//   En la web no hay clave (una clave dentro de una página pública quedaría expuesta): la pieza va en SIMULADO y lo dice.
// Cada minuto se lee la lista de las URLs más recientes:
//   · la primera lectura siembra el cuerpo: las heridas que ya estaban (crecidas, sin mordida)
//   · cada URL que no estaba es una MORDIDA nueva; se sueltan de una en una, repartidas en el minuto, en el orden en que llegaron
//   · cada URL que estaba en línea y ahora sale offline es una CAÍDA: alguien la ha tumbado (cicatriz)
// Sin señal: la pieza sigue con lo último que leyó y lo dice (consola en rojo y línea de dato OFFLINE).
import { lugar, trazas, hashStr } from './infeccion.js';
import { muestra } from './muestra.js';

const hora = (d) => { const m = /(\d\d:\d\d:\d\d)/.exec(d || ''); return m ? m[1] + ' UTC' : ''; };
export function aSitio(u, nueva = false) {
  const id = String(u.id), [x, z] = lugar(id, nueva), h = hashStr('e' + id);
  const esc = nueva ? 0.72 : 0.42 + (h % 1000) / 1000 * 0.45;
  return { id, nueva: !!nueva, url: u.url, online: u.url_status !== 'offline', threat: (u.threat || 'malware_download'), tags: (u.tags || []).filter(Boolean).slice(0, 3),
    hora: hora(u.date_added), fecha: u.date_added || '', x, z, esc, int: 0.35 + ((h >>> 10) % 1000) / 1000 * 0.5, T: trazas(id, esc) };
}

export function crearDatos({ alSiembra, alNueva, alCae, alEstado, alLectura, simulado = false, cada = 60 } = {}) {
  const APP = location.protocol === 'pathogen:';
  const SIM = simulado || !APP;
  const st = { vivo: false, simulado: SIM, fuente: SIM ? 'URLHAUS · SIMULATED' : 'URLHAUS · ABUSE.CH', lecturas: 0, conocidas: 0, online: 0, caidas: 0, nuevas: 0, error: '', sinClave: false, ultima: null };
  const conocidas = new Map();   // id → online
  const cola = []; let sembrado = false;
  const estado = () => alEstado && alEstado({ ...st });
  function aplica(urls) {
    urls = urls.filter((u) => u && u.id != null && u.url).sort((a, b) => String(a.date_added).localeCompare(String(b.date_added)));
    if (!sembrado) {
      sembrado = true;
      const s = urls.map((u) => { conocidas.set(String(u.id), u.url_status !== 'offline'); return aSitio(u); });
      alSiembra && alSiembra(s);
    } else {
      for (const u of urls) {
        const id = String(u.id), on = u.url_status !== 'offline';
        if (!conocidas.has(id)) { conocidas.set(id, on); cola.push(u); }
        else if (conocidas.get(id) && !on) { conocidas.set(id, false); st.caidas++; alCae && alCae(id); }
      }
    }
    st.conocidas = conocidas.size; st.online = [...conocidas.values()].filter(Boolean).length; st.ultima = urls.length ? urls[urls.length - 1].date_added : st.ultima;
  }
  // suelta la cola de mordidas repartida en el minuto (nunca más de una cada 4 s)
  let proxima = 0;
  setInterval(() => {
    if (!cola.length || performance.now() < proxima) return;
    const u = cola.shift(); st.nuevas++; alNueva && alNueva(aSitio(u, true));
    proxima = performance.now() + Math.max(4000, (cada * 1000) / Math.max(1, cola.length + 1)); estado();
  }, 500);

  async function lee() {
    try {
      const r = await fetch('pathogen://api/recent', { cache: 'no-store' });
      if (r.status === 401) { st.sinClave = true; throw new Error('SIN CLAVE'); }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (j.query_status !== 'ok') throw new Error(String(j.query_status || 'ERROR').toUpperCase());
      st.sinClave = false; st.vivo = true; st.error = ''; st.lecturas++; st.fuente = 'URLHAUS · ABUSE.CH';
      const antes = st.conocidas; aplica(j.urls || []);
      alLectura && alLectura({ n: (j.urls || []).length, nuevas: st.conocidas - antes, status: r.status });
    } catch (e) { st.vivo = false; st.error = String(e.message || e); st.fuente = 'OFFLINE · URLHAUS'; }
    estado();
  }
  if (SIM) {
    const M = muestra(110); let k = 70; st.vivo = true;
    aplica(M.slice(0, 70)); st.lecturas = 1; setTimeout(() => alLectura && alLectura({ n: 100, nuevas: 70, status: 200, sim: true }), 0);
    setInterval(() => {   // una URL nueva cada ~20–35 s y, de vez en cuando, una caída
      const u = { ...M[k % M.length], id: M[k % M.length].id + (k >= M.length ? '-' + k : ''), url_status: 'online' }; k++;
      const todas = [...conocidas.entries()].filter(([, on]) => on);
      const urls = [u];
      if (Math.random() < 0.35 && todas.length) { const [id] = todas[Math.floor(Math.random() * todas.length)]; urls.push({ id, url: 'x', url_status: 'offline', date_added: '' }); }
      const antes = st.conocidas; aplica(urls); st.lecturas++; alLectura && alLectura({ n: 100, nuevas: st.conocidas - antes, status: 200, sim: true }); estado();
    }, 20000 + Math.random() * 15000);
    estado();
  } else { lee(); setInterval(lee, cada * 1000); }
  return {
    get st() { return st; },
    async clave(k) {                        // solo en la app: guarda la Auth-Key en este ordenador y vuelve a leer
      const r = await fetch('pathogen://api/clave', { method: 'POST', body: k }); if (r.ok) { st.sinClave = false; lee(); } return r.ok;
    },
  };
}
