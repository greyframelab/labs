// VØID_LOOM · OVERHEAD — el dato en directo.
// Órbitas: CelesTrak (todas las activas, TLE) · si no responde, su espejo público en GitHub · si tampoco, MEMORIA (instantánea local).
// Dueños: el catálogo SATCAT de CelesTrak (dueño y fecha de lanzamiento de cada objeto), con las mismas tres capas.
// Se relee cada 6 horas (las órbitas no cambian más deprisa). Nada se inventa: si no hay red, la consola dice MEMORIA.
(function () {
  const enApp = location.protocol === 'overhead:';
  const CT = enApp ? 'overhead://celestrak' : 'https://celestrak.org';
  const ESPEJO = 'https://raw.githubusercontent.com/astrion-tech/celestrak-mirror/main';
  const GRUPOS_ESPEJO = ['starlink', 'oneweb', 'geo', 'stations', 'weather', 'resource', 'science', 'military'];

  function grupo(nombre, owner) {             // mismo criterio que tools/prepara.mjs
    if (/STARLINK/.test(nombre)) return 'SPACEX';
    if (/ONEWEB/.test(nombre)) return 'ONEWEB';
    if (/KUIPER/.test(nombre)) return 'AMAZON';
    if (owner === 'PRC' || /QIANFAN|GUOWANG|TIANMU|YAOGAN|GAOFEN|BEIDOU|FENGYUN|TIANLIAN|CHINASAT|CSS/.test(nombre)) return 'CHINA';
    if (owner === 'CIS' || /COSMOS|KOSMOS|YAMAL|EXPRESS|ELEKTRO|GLONASS/.test(nombre)) return 'RUSIA';
    if (owner === 'US' && /^USA|WGS|SBIRS|NROL|PRAETORIAN|MUOS|AEHF|SDA|UFO|DSP|GPS/.test(nombre)) return 'MILITAR';
    if (['ESA', 'FR', 'GER', 'IT', 'EUTE', 'SES', 'UK', 'SPN', 'EUME', 'NETH', 'BEL', 'SWED', 'LUXE', 'POL', 'FIN', 'NOR', 'DEN', 'POR', 'CZE', 'AUS', 'GREC', 'EU'].includes(owner)) return 'EUROPA';
    return 'RESTO';
  }
  const texto = async (u, ms = 25000) => { const c = new AbortController(), k = setTimeout(() => c.abort(), ms);
    try { const r = await fetch(u, { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.text(); } finally { clearTimeout(k); } };
  const valido = (tle) => tle && tle.split('\n').filter(l => l.startsWith('1 ')).length > 3000;

  async function orbitas(paso = () => {}) {
    paso(0, 'ÓRBITAS', 'CELESTRAK'); try { const t = await texto(CT + '/NORAD/elements/gp.php?GROUP=active&FORMAT=tle'); if (valido(t)) return { tle: t, fuente: 'CELESTRAK' }; } catch (e) {}
    paso(0, 'ÓRBITAS', 'ESPEJO DE CELESTRAK'); try { const ts = await Promise.all(GRUPOS_ESPEJO.map(g => texto(ESPEJO + '/tle/' + g + '.tle').catch(() => ''))); const t = ts.join('\n');
      if (valido(t)) {
        // el espejo a veces trae solo algunos grupos (casi todo Starlink): lo que falte se completa con la MEMORIA,
        // para que la proporción de dueños que se escribe en sala sea verdad
        const ids = new Set(), L = t.split(/\r?\n/); let otros = 0;
        for (let i = 1; i < L.length; i++) if (L[i].startsWith('1 ')) { ids.add(+L[i].slice(2, 7)); if (!/STARLINK/.test(L[i - 1])) otros++; }
        if (otros > 1000) return { tle: t, fuente: 'CELESTRAK (ESPEJO)' };
        const m = (await texto('memoria/cielo.tle')).split(/\r?\n/), extra = [];
        for (let i = 0; i + 2 < m.length; i++) if (m[i + 1] && m[i + 1].startsWith('1 ') && m[i + 2] && m[i + 2].startsWith('2 ')) { if (!ids.has(+m[i + 1].slice(2, 7))) extra.push(m[i], m[i + 1], m[i + 2]); i += 2; }
        return { tle: t + '\n' + extra.join('\n'), fuente: 'ESPEJO + MEMORIA' }; } } catch (e) {}
    paso(0, 'ÓRBITAS', 'MEMORIA'); return { tle: await texto('memoria/cielo.tle'), fuente: 'MEMORIA' };
  }
  function leeSatcat(csv, ids) {
    const L = csv.split(/\r?\n/), cab = L[0].split(','), ix = (k) => cab.indexOf(k), d = {};
    const iN = ix('NORAD_CAT_ID'), iO = ix('OBJECT_NAME'), iW = ix('OWNER'), iL = ix('LAUNCH_DATE');
    for (let i = 1; i < L.length; i++) { const c = L[i].split(','); const id = +c[iN]; if (!ids.has(id)) continue; d[id] = [grupo(c[iO], c[iW]), c[iL]]; }
    return d;
  }
  async function duenos(tle, paso = () => {}) {
    const ids = new Set(); for (const l of tle.split('\n')) if (l.startsWith('1 ')) ids.add(+l.slice(2, 7));
    for (const u of [CT + '/pub/satcat.csv', ESPEJO + '/satcat/satcat.csv']) { paso(1, 'DUEÑOS', u.includes('raw.') ? 'ESPEJO DEL CATÁLOGO' : 'CATÁLOGO DE CELESTRAK');
      try { const c = await texto(u, 40000); if (c.length > 1e6) return { duenos: leeSatcat(c, ids), fuente: u.includes('raw.') ? 'ESPEJO' : 'CELESTRAK' }; } catch (e) {} }
    paso(1, 'DUEÑOS', 'MEMORIA'); return { duenos: await (await fetch('memoria/duenos.json')).json(), fuente: 'MEMORIA' };
  }
  // lee todo; devuelve {tle, duenos, fuente, cuando}
  async function lee(paso) {
    const o = await orbitas(paso); const d = await duenos(o.tle, paso);
    // si las órbitas son en vivo pero falta algún dueño, se completa con el criterio por nombre
    const LS = o.tle.split(/\r?\n/);
    for (let i = 1; i < LS.length; i++) if (LS[i].startsWith('1 ')) { const id = +LS[i].slice(2, 7); if (!d.duenos[id]) d.duenos[id] = [grupo(LS[i - 1].trim(), ''), '']; }
    return { tle: o.tle, duenos: d.duenos, fuente: o.fuente, fuenteDuenos: d.fuente, cuando: Date.now() };
  }
  window.OverheadDatos = { lee, grupo, CADA: 6 * 3600 * 1000 };
})();
