// VØID_LOOM · WAS — los DATOS. Wikipedia, en directo, pública y sin claves.
//   FUE     una biografía entra en la categoría «<año> deaths» (Wikipedia en inglés): alguien acaba de cambiar «is» por «was»
//   LLEGA   una página nueva entra en «Living people»: alguien vivo tiene página por primera vez
//   EDITA   alguien está escribiendo ahora mismo en la biografía de una persona viva
// Dos caminos que se apoyan: el flujo EventStreams (al instante) y la API de MediaWiki (cada 60 s, ordenada por fecha: no se pierde ninguna).
// Nunca sale un nombre: de cada persona solo se enseña qué era, sacado de la primera frase de su página.
// MEMORIA: sin red, la sala sigue con oficios reales de personas fallecidas en diciembre de 2026 (lista de Wikipedia) y lo dice.
export const APP = typeof location !== 'undefined' && location.protocol === 'was:';
const API = APP ? 'was://api/w' : 'https://en.wikipedia.org/w/api.php', FLUJO = 'https://stream.wikimedia.org/v2/stream/recentchange';
export const MUESTRA = ['an Italian Olympic boxer', 'an Indian politician', 'an Argentine musician', 'an Iranian freestyle wrestler', 'an Indian poet', 'a Brazilian footballer', 'a Chilean politician', 'a Russian aviation navigator', 'an English actress', 'a Hungarian-American philosopher', 'a Maltese operatic soprano', 'a Bangladeshi painter and puppeteer', 'an Australian rugby league player', 'a British brewer'];
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
// «Fulano (1938 – 2026) was an Italian boxer who…» → «an Italian boxer»; null si la frase no lo dice claro
export function queEra(intro) {
  if (!intro) return null; const s = intro.replace(/\s+/g, ' ').slice(0, 900); const m = s.match(/\b(is|was)\s+(?:(?:formerly|also|best known as)\s+)?((?:an?|the|one of the)\s.+)/); if (!m) return null;
  let d = m[2].split(/[.;:(]| who | whose | which | that | known | best | born | based | from | of the United States| and (?:the|a|an|was|is|served|one) | for (?:the|his|her) | in the \d|, (?:who|and|known|best|as|he|she|the|a|an|most|born) /)[0].replace(/,\s*$/, '').trim();
  if (/^(?:one of|the )/.test(d) && d.length > 60) return { verbo: m[1], era: null };
  // demasiado largo para leerse de un vistazo: se corta solo donde la frase sigue entera («… physician and medical researcher» → «… physician»)
  while (d.length > 60) { const c = Math.max(...[', ', ' and ', ' of ', ' in ', ' for ', ' at ', ' with '].map((x) => d.lastIndexOf(x))); if (c < 8) return { verbo: m[1], era: null }; d = d.slice(0, c).replace(/[\s,]+$/, ''); }
  return d.split(' ').length > 1 ? { verbo: m[1], era: d } : null;
}
export function crearDatos({ alFue, alLlega, alEdita, alEstado, simulado = false } = {}) {
  const st = { vivo: false, simulado, memoria: false, flujo: false, api: false, ultimo: 0, eventos: 0, fue: 0, llega: 0, edita: 0, hoyFue: 0, hoyLlega: 0, previas: [], dehoy: [] };
  const anios = () => { const y = new Date().getUTCFullYear(); return new Date().getUTCMonth() === 0 ? [y, y - 1] : [y]; };
  const pide = async (q) => { const u = new URLSearchParams({ format: 'json', formatversion: 2, action: 'query', ...q }); if (!APP) u.set('origin', '*'); const r = await fetch(API + '?' + u, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); st.api = true; st.ultimo = Date.now(); return r.json(); };
  const vistosF = new Set(), vistosL = new Set(), hoy = { f: [], l: [] };
  const cuenta = () => { const h = Date.now() - 864e5; for (const k of ['f', 'l']) hoy[k] = hoy[k].filter((t) => t > h); st.hoyFue = hoy.f.length; st.hoyLlega = hoy.l.length; };
  const ficha = async (titulo) => { const p = (await pide({ titles: titulo, prop: 'extracts|info', exintro: 1, explaintext: 1, exchars: 900, redirects: 1 })).query?.pages?.[0]; return p && !p.missing ? { ...(queEra(p.extract) || {}), largo: p.length } : null; };
  async function fue(titulo, hora) {
    if (vistosF.has(titulo)) return; vistosF.add(titulo); hoy.f.push(hora); if (Date.now() - hora > 6 * 60e3) return;
    // la categoría suele llegar en la misma edición que el verbo; si la frase aún dice «is», se mira otra vez
    let f = null; for (let k = 0; k < 4; k++) { try { f = await ficha(titulo); } catch (e) {} if (f && f.verbo === 'was') break; await pausa(20000); }
    st.fue++; const d = { txt: f && f.verbo === 'was' ? f.era : null, hora }; if (d.txt) st.dehoy.push(d); alFue({ ...d, vivo: true });
  }
  async function llega(titulo, hora) {
    if (vistosL.has(titulo) || Date.now() - hora > 6 * 60e3) { vistosL.add(titulo); return; } vistosL.add(titulo);
    // solo páginas recién creadas: en «Living people» también entran páginas antiguas al corregirse
    try { const p = (await pide({ titles: titulo, prop: 'revisions', rvdir: 'newer', rvlimit: 1, rvprop: 'timestamp' })).query?.pages?.[0], c = p?.revisions?.[0]?.timestamp; if (!c || Date.now() - new Date(c) > 2 * 864e5) return; } catch (e) { return; }
    hoy.l.push(hora); st.llega++; alLlega({ hora });
  }
  const lista = (cat, n = 50) => pide({ list: 'categorymembers', cmtitle: 'Category:' + cat, cmsort: 'timestamp', cmdir: 'desc', cmprop: 'title|timestamp', cmnamespace: 0, cmlimit: n }).then((r) => r.query.categorymembers.map((c) => ({ t: c.title, h: +new Date(c.timestamp) })));
  async function repasa(primera) {
    for (const y of anios()) { const L = await lista(`${y} deaths`, primera ? 200 : 40); if (primera) { for (const c of L) { vistosF.add(c.t); if (Date.now() - c.h < 864e5) { hoy.f.push(c.h); st.previas.push({ t: c.t, h: c.h }); } } } else for (const c of L.reverse()) await fueSuelto(c.t, c.h); }
    const V = await lista('Living people', primera ? 200 : 60); if (primera) for (const c of V) vistosL.add(c.t); else for (const c of V.reverse()) llega(c.t, c.h);
    cuenta();
  }
  const fueSuelto = async (t, h) => { fue(t, h); };
  // quienes se han ido en las últimas 24 h, de uno en uno y sin nombre: la sala vuelve sobre ellos entre un cambio y el siguiente
  let kH = 0; const lee = async () => { const c = st.previas.shift(); if (!c || Date.now() - c.h > 864e5) return; try { const f = await ficha(c.t); if (f && f.verbo === 'was' && f.era) st.dehoy.push({ txt: f.era, hora: c.h }); } catch (e) { st.previas.push(c); } };
  setInterval(() => { st.dehoy = st.dehoy.filter((d) => Date.now() - d.hora < 864e5); if (st.previas.length && st.dehoy.length < 60) lee(); }, 4000);
  st.deHoy = () => (st.memoria || simulado ? { txt: MUESTRA[kH++ % MUESTRA.length], hora: null } : st.dehoy.length ? { ...st.dehoy[kH++ % st.dehoy.length] } : null);
  // ediciones de artículos: cada 8 s se pregunta cuáles son de personas vivas
  const cola = new Map();
  async function vivos() { if (!cola.size) return; const T = [...cola.keys()].slice(-50); cola.clear(); try { const P = (await pide({ titles: T.join('|'), prop: 'categories', clcategories: 'Category:Living people', cllimit: 'max' })).query?.pages || []; const v = P.filter((p) => p.categories); v.forEach((p, i) => setTimeout(() => { st.edita++; alEdita({}); }, (i / v.length) * 7600)); } catch (e) {} }
  function flujo() {
    let es; try { es = new EventSource(FLUJO); } catch (e) { return setTimeout(flujo, 9000); }
    es.onmessage = (m) => { let d; try { d = JSON.parse(m.data); } catch (e) { return; } st.flujo = true; st.ultimo = Date.now(); st.eventos++; if (d.wiki !== 'enwiki') return;
      if (d.type === 'categorize') { const t = (String(d.comment).match(/\[\[:?([^\]|]+)/) || [])[1]; if (!t || !/added to category/.test(d.comment)) return; const h = (d.timestamp || Date.now() / 1000) * 1000; if (anios().some((y) => d.title === `Category:${y} deaths`)) fue(t, h); else if (d.title === 'Category:Living people') llega(t, h); }
      else if ((d.type === 'edit' || d.type === 'new') && d.namespace === 0 && !d.bot) cola.set(d.title, 1); };
    es.onerror = () => { st.flujo = false; try { es.close(); } catch (e) {} setTimeout(flujo, 9000); };
  }
  // MEMORIA o ?simulado: ritmo inventado, oficios reales; la consola y la sala lo dicen
  let tS = Date.now(); const sim = () => { if (!st.memoria && !simulado) return; const n = Date.now(); if (Math.random() < 0.35) alEdita({}); if (n - tS > 170000) { tS = n; alLlega({ memoria: true }); } };
  setInterval(sim, 1000);
  const t0 = Date.now(); setInterval(() => { st.vivo = !simulado && Date.now() - st.ultimo < 90e3 && st.ultimo > 0; st.memoria = !simulado && !st.vivo && Date.now() - t0 > 20e3; cuenta(); alEstado && alEstado(st); }, 1000);
  if (simulado) { return Object.assign(st, { listo: pausa(300) }); }
  st.listo = Promise.race([repasa(true).then(() => Promise.all([lee(), lee(), lee()])).catch(() => {}), pausa(9000)]);
  flujo(); setInterval(vivos, 8000); setInterval(() => repasa(false).catch(() => {}), 60000);
  return st;
}
