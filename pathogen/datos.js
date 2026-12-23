// VØID_LOOM · PATHOGEN — los DATOS: URLs que distribuyen malware, registradas en URLhaus (abuse.ch) por investigadores de todo el mundo.
// API: https://urlhaus-api.abuse.ch/v1/urls/recent/limit/100/ con la cabecera Auth-Key (clave gratuita y personal de abuse.ch).
//   En la app la petición la hace el propio programa por el puente pathogen://api/recent, con la clave guardada solo en ese ordenador.
//   En la web no hay clave (una clave dentro de una página pública quedaría expuesta): lee la copia que publica cada 5 min
//   .github/workflows/pathogen-datos.yml en la rama pathogen-datos (con el secreto del repo) y enseña la hora de lectura.
//   Si esa copia no existe o tiene más de 30 min, la pieza va en SIMULADO y lo dice.
// Cada minuto se lee la lista de las URLs más recientes:
//   · la primera lectura siembra el cuerpo: las heridas que ya estaban (crecidas, sin mordida)
//   · cada URL que no estaba es una MORDIDA nueva; se sueltan de una en una, repartidas hasta la lectura siguiente, en el orden en que llegaron
//   · cada URL que estaba en línea y ahora sale offline es una CAÍDA: alguien la ha tumbado (cicatriz)
// Sin señal: la pieza sigue con lo último que leyó y lo dice (consola en rojo y línea de dato OFFLINE).
import { lugar, trazas, hashStr } from './infeccion.js';
import { muestra } from './muestra.js';
import { tapa } from './tapa.js';

const hora = (d) => { const m = /(\d\d:\d\d:\d\d)/.exec(d || ''); return m ? m[1] + ' UTC' : ''; };
export function aSitio(u, nueva = false) {
  const id = String(u.id), [x, z] = lugar(id, nueva), h = hashStr('e' + id);
  const esc = nueva ? 0.72 : 0.42 + (h % 1000) / 1000 * 0.45;
  return { id, nueva: !!nueva, url: tapa(u.url), online: u.url_status !== 'offline', threat: (u.threat || 'malware_download'), tags: (u.tags || []).filter(Boolean).slice(0, 3),
    hora: hora(u.date_added), fecha: u.date_added || '', x, z, esc, int: 0.35 + ((h >>> 10) % 1000) / 1000 * 0.5, T: trazas(id, esc) };
}

const WEB = 'https://raw.githubusercontent.com/greyframelab/labs/pathogen-datos/recent.json';
const CADUCA = 30 * 60 * 1000;   // una copia más vieja que esto ya no cuenta como directo

export function crearDatos({ alSiembra, alNueva, alCae, alEstado, alLectura, simulado = false, cada = 60 } = {}) {
  const APP = location.protocol === 'pathogen:';
  const SIM = simulado;
  const st = { vivo: false, simulado: SIM, web: !APP && !SIM, leida: null, fuente: SIM ? 'URLHAUS · SIMULATED' : 'URLHAUS · ABUSE.CH', lecturas: 0, conocidas: 0, online: 0, caidas: 0, nuevas: 0, error: '', sinClave: false, ultima: null };
  const conocidas = new Map();   // id → online
  const cola = []; let sembrado = false;
  const estado = () => alEstado && alEstado({ ...st });
  function aplica(urls) {
    urls = urls.filter((u) => u && u.id != null && u.url).sort((a, b) => String(a.date_added).localeCompare(String(b.date_added)));
    if (!sembrado) {
      sembrado = true;
      // las 12 más recientes que siguen en línea se guardan para entrar como mordidas, con su hora real de registro: la sala nunca empieza parada
      const vivas = urls.filter((u) => u.url_status !== 'offline'), reserva = new Set(vivas.slice(Math.max(1, vivas.length - 12)));
      for (const u of urls) conocidas.set(String(u.id), u.url_status !== 'offline');
      const s = urls.filter((u) => !reserva.has(u)).map((u) => aSitio(u)); cola.push(...reserva);
      alSiembra && alSiembra(s);
    } else {
      for (const u of urls) {
        const id = String(u.id), on = u.url_status !== 'offline';
        if (!conocidas.has(id)) { conocidas.set(id, on); cola.push(u); }
        else if (conocidas.get(id) && !on) { conocidas.set(id, false); st.caidas++; const q = cola.findIndex((c) => String(c.id) === id); if (q >= 0) cola.splice(q, 1); else alCae && alCae(id); }
      }
    }
    st.conocidas = conocidas.size; st.online = [...conocidas.values()].filter(Boolean).length; st.ultima = urls.length ? urls[urls.length - 1].date_added : st.ultima;
  }
  // suelta la cola de mordidas repartida hasta la lectura siguiente: entre 9 y 26 s, para que cada una tenga su secuencia
  let proxima = performance.now() + 3000;
  setInterval(() => {
    if (!cola.length || performance.now() < proxima) return;
    const u = cola.shift(); st.nuevas++; alNueva && alNueva(aSitio(u, true));
    proxima = performance.now() + Math.min(26000, Math.max(9000, ((st.web ? 300 : cada) * 1000) / (cola.length + 1))); estado();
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
  // web: la copia de 5 min (raw.githubusercontent.com deja leerla desde otra página)
  async function leeWeb() {
    const r = await fetch(WEB + '?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(), leida = Date.parse(j.leida);
    if (j.query_status !== 'ok' || !(Date.now() - leida < CADUCA)) throw new Error('COPIA ANTIGUA');
    if (st.leida === j.leida) return false;
    st.vivo = true; st.error = ''; st.lecturas++; st.leida = j.leida; st.fuente = 'URLHAUS · ABUSE.CH';
    const antes = st.conocidas; aplica(j.urls || []);
    alLectura && alLectura({ n: (j.urls || []).length, nuevas: st.conocidas - antes, status: r.status, web: true });
    estado(); return true;
  }
  function simula() {
    st.simulado = true; st.web = false; st.fuente = 'URLHAUS · SIMULATED';
    const M = muestra(110); let k = 70; st.vivo = true;
    aplica(M.slice(0, 70)); st.lecturas = 1; setTimeout(() => alLectura && alLectura({ n: 70, nuevas: 70, status: 200, sim: true }), 0);
    setInterval(() => {   // una URL nueva cada ~20–35 s y, de vez en cuando, una caída
      const u = { ...M[k % M.length], id: M[k % M.length].id + (k >= M.length ? '-' + k : ''), url_status: 'online' }; k++;
      const todas = [...conocidas.entries()].filter(([, on]) => on);
      const urls = [u];
      if (Math.random() < 0.35 && todas.length) { const [id] = todas[Math.floor(Math.random() * todas.length)]; urls.push({ id, url: 'x', url_status: 'offline', date_added: '' }); }
      const antes = st.conocidas; aplica(urls); st.lecturas++; alLectura && alLectura({ n: urls.length, nuevas: st.conocidas - antes, status: 200, sim: true }); estado();
    }, 20000 + Math.random() * 15000);
    estado();
  }
  if (SIM) simula();
  else if (APP) { lee(); setInterval(lee, cada * 1000); }
  else leeWeb().then(() => {   // si la primera lectura vale, se queda en directo; si luego falla, sigue con lo último y lo dice
    setInterval(() => leeWeb().catch((e) => { st.vivo = false; st.error = String(e.message || e); st.fuente = 'OFFLINE · URLHAUS'; estado(); }), cada * 1000);
  }).catch(() => simula());
  return {
    get st() { return st; },
    async clave(k) {                        // solo en la app: guarda la Auth-Key en este ordenador y vuelve a leer
      const r = await fetch('pathogen://api/clave', { method: 'POST', body: k }); if (r.ok) { st.sinClave = false; lee(); } return r.ok;
    },
  };
}
