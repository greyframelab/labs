// VØID_LOOM · OVERHEAD — el cielo real sobre la sala.
// Órbitas reales (TLE de CelesTrak) propagadas con SGP4 (satellite.js) y estrellas hasta magnitud 6.
// Nada se inventa: cada satélite está donde está ahora mismo, iluminado o en la sombra de la Tierra.
(function () {
  const S = () => window.satellite;
  const RAD = Math.PI / 180, RE = 6378.137, UA = 149597870.7;

  // lee un texto TLE (3 líneas por objeto)
  function leeTLE(txt) {
    const L = txt.split(/\r?\n/), out = [];
    // se busca cada trío nombre/1/2 sin suponer que están alineados (los grupos del espejo llegan con líneas en blanco entre medias)
    for (let i = 0; i + 2 < L.length; i++) {
      const n = L[i].trim(), a = L[i + 1], b = L[i + 2];
      if (!n || !a || !b || a[0] !== '1' || b[0] !== '2' || n[0] === '1' && n[1] === ' ') continue;
      i += 2;
      let r; try { r = S().twoline2satrec(a, b); } catch (e) { continue; }
      if (!r || r.error) continue;
      // designador internacional: año y número de lanzamiento
      const anyo = +a.slice(9, 11), lanz = +a.slice(11, 14);
      out.push({ nombre: n, id: +a.slice(2, 7), r, anyo: anyo < 57 ? 2000 + anyo : 1900 + anyo, lanz,
        familia: /STARLINK/.test(n) ? 'STARLINK' : /ONEWEB/.test(n) ? 'ONEWEB' : /^ISS|CSS|TIANHE/.test(n) ? 'ESTACION' : 'OTRO' });
      // magnitud estándar (a 1.000 km, mitad iluminado): de ella sale cuánto brilla de verdad
      const f = out[out.length - 1].familia; out[out.length - 1].mag0 = f === 'ESTACION' ? -1.3 : f === 'STARLINK' ? 4.6 : f === 'ONEWEB' ? 7.5 : 5.2;
    }
    // los recién llegados: los últimos lanzamientos del año más reciente
    const max = Math.max(...out.map(s => s.anyo));
    const ult = Math.max(...out.filter(s => s.anyo === max).map(s => s.lanz));
    for (const s of out) s.nuevo = s.anyo === max && s.lanz > ult - 12;
    return out;
  }

  class Cielo {
    constructor(lat = 41.39, lon = 2.17, alt = 0.05) {
      this.obs = { latitude: lat * RAD, longitude: lon * RAD, height: alt };
      this.lat = lat; this.lon = lon; this.sats = []; this.arriba = []; this.tCull = -1e15; this.estrellas = [];
    }
    carga(txt, duenos) {
      this.sats = leeTLE(txt); this.tCull = -1e15;
      // de quién es cada uno y cuándo se lanzó (SATCAT); recién lanzados: últimos 45 días
      if (duenos) { const ref = Math.max(...this.sats.map(s => s.r.jdsatepoch || 0));
        for (const s of this.sats) { const d = duenos[s.id]; s.grupo = d ? d[0] : 'RESTO';
          if (d && d[1]) { const jd = Date.parse(d[1]) / 864e5 + 2440587.5; s.nuevo = ref - jd < 45; } } }
      return this.sats.length; }
    cargaEstrellas(arr) { this.estrellas = arr; }

    // sol: dirección ECI (unitaria) y su altura sobre el horizonte de la sala
    sol(d) {
      const sp = S().sunPos(S().jday(d)).rsun, n = Math.hypot(sp.x, sp.y, sp.z);
      const u = { x: sp.x / n, y: sp.y / n, z: sp.z / n };
      const g = S().gstime(d);
      const la = S().ecfToLookAngles(this.obs, S().eciToEcf({ x: sp.x * UA, y: sp.y * UA, z: sp.z * UA }, g));
      return { u, el: la.elevation / RAD };
    }

    // un satélite en un instante: acimut, elevación, si le da el sol y distancia
    mira(s, d, g, sol, obsEci) {
      const p = S().propagate(s.r, d); if (!p || !p.position || typeof p.position === 'boolean') return null;
      const la = S().ecfToLookAngles(this.obs, S().eciToEcf(p.position, g));
      const P = p.position, pr = P.x * sol.u.x + P.y * sol.u.y + P.z * sol.u.z;
      const perp = Math.hypot(P.x - pr * sol.u.x, P.y - pr * sol.u.y, P.z - pr * sol.u.z);
      // luz 0–1: penumbra suave en el borde de la sombra de la Tierra
      const luz = pr >= 0 ? 1 : Math.min(1, Math.max(0, (perp - RE + 60) / 260));
      // brillo aparente: magnitud estándar + distancia + fase (esfera difusa)
      let mag = 99; if (!obsEci) return { az: la.azimuth / RAD, el: la.elevation / RAD, km: la.rangeSat, luz, mag };
      if (obsEci && luz > 0) { const ox = obsEci.x - P.x, oy = obsEci.y - P.y, oz = obsEci.z - P.z, on = Math.hypot(ox, oy, oz);
        const cb = (ox * sol.u.x + oy * sol.u.y + oz * sol.u.z) / on, b = Math.acos(Math.max(-1, Math.min(1, cb)));
        const F = ((Math.PI - b) * Math.cos(b) + Math.sin(b)) / Math.PI;
        mag = s.mag0 + 5 * Math.log10(on / 1000) - 2.5 * Math.log10(Math.max(1e-3, F / .3183)); }
      return { az: la.azimuth / RAD, el: la.elevation / RAD, km: la.rangeSat, luz, mag };
    }

    // todo lo que hay sobre la sala en el instante d (re-selecciona la lista cada 10 s)
    ahora(d) {
      const t = d.getTime(), g = S().gstime(d), sol = this.sol(d);
      const oE = S().ecfToEci(S().geodeticToEcf(this.obs), g);
      if (Math.abs(t - this.tCull) > 10000) {
        this.tCull = t; this.arriba = [];
        for (const s of this.sats) { const m = this.mira(s, d, g, sol, null); if (m && m.el > -4) this.arriba.push(s); }
      }
      const vis = [];
      for (const s of this.arriba) { const m = this.mira(s, d, g, sol, oE); if (m && m.el > 0) { m.s = s; vis.push(m); } }
      return { t, sol, vis };
    }

    // ASCENSIÓN: todas las máquinas en 3D (ECI, km) en el instante d, con su luz y su brillo propio
    // en directo: propaga todo cada 'cada' ms y entre medias extrapola con la velocidad (error < metros)
    // en vivo: SGP4 para todo el cielo en un solo frame cuesta decenas de ms (un tirón 4 veces por segundo). Se reparte:
    // cada frame repropaga la tanda que le toca (todo el cielo cada ~cada ms) y el resto se extrapola con su velocidad
    // desde su propia hora (en 250 ms la curvatura de la órbita mueve menos de un metro)
    todasRapido(d, cada = 250) {
      const t = d.getTime(), n = this.sats.length;
      if (!this._tbi || Math.abs(t - this._tf) > 5000) { const e = this.todas(d); this._tbi = new Float64Array(n).fill(t); this._Px = new Float32Array(n * 3); this._ci = 0; this._sol = e.sol; this._tSol = t; this._tf = t; this._Px.set(e.P); return { P: this._Px, V: e.V, L: e.L, sol: e.sol, sala: e.sala, g: e.g }; }
      const dtf = Math.max(1, t - this._tf); this._tf = t;
      if (t - this._tSol > 1000) { this._sol = this.sol(d); this._tSol = t; }
      const sol = this._sol; let k = Math.min(n, Math.ceil(n * dtf / cada));
      // orden barajado: las órbitas lejanas (SDP4, mucho más caras) vienen juntas en el TLE; mezcladas, cada tanda cuesta lo mismo
      if (!this._ord) { const o = this._ord = new Uint32Array(n); for (let i = 0; i < n; i++) o[i] = i; let h = 2166136261; for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ i, 16777619) >>> 0; const j = h % (i + 1), x = o[i]; o[i] = o[j]; o[j] = x; } }
      for (; k > 0; k--) { const i = this._ord[this._ci]; this._ci = (this._ci + 1) % n; this._uno(i, d, sol); this._tbi[i] = t; }
      const P = this._P, V = this._V, X = this._Px, tb = this._tbi;
      for (let i = 0; i < n; i++) { const dt = (t - tb[i]) / 1000, j = i * 3; X[j] = P[j] + V[j] * dt; X[j + 1] = P[j + 1] + V[j + 1] * dt; X[j + 2] = P[j + 2] + V[j + 2] * dt; }
      const g = S().gstime(d), sala = S().ecfToEci(S().geodeticToEcf(this.obs), g);
      return { P: X, V, L: this._L, sol, sala, g };
    }
    _uno(i, d, sol) {
      const p = S().propagate(this.sats[i].r, d);
      if (!p || !p.position || typeof p.position === 'boolean') { this._L[i] = -1; return; }
      const P = p.position, V = p.velocity, j = i * 3; this._P[j] = P.x; this._P[j + 1] = P.y; this._P[j + 2] = P.z; this._V[j] = V.x; this._V[j + 1] = V.y; this._V[j + 2] = V.z;
      const pr = P.x * sol.u.x + P.y * sol.u.y + P.z * sol.u.z, perp = Math.hypot(P.x - pr * sol.u.x, P.y - pr * sol.u.y, P.z - pr * sol.u.z);
      this._L[i] = pr >= 0 ? 1 : Math.min(1, Math.max(0, (perp - RE + 60) / 260));
    }
    todas(d) {
      const n = this.sats.length; if (!this._P) { this._P = new Float32Array(n * 3); this._V = new Float32Array(n * 3); this._L = new Float32Array(n); }
      const g = S().gstime(d), sol = this.sol(d);
      for (let i = 0; i < n; i++) this._uno(i, d, sol);
      const sala = S().ecfToEci(S().geodeticToEcf(this.obs), g);
      return { P: this._P, V: this._V, L: this._L, sol, sala, g };
    }
    // estrellas en coordenadas horizontales (tiempo sidéreo local)
    estrellasAhora(d) {
      const gm = S().gstime(d) / RAD, lst = (gm + this.lon) * RAD, f = this.lat * RAD, out = [];
      const sf = Math.sin(f), cf = Math.cos(f);
      for (const [ra, de, mag, bv] of this.estrellas) {
        const H = lst - ra * RAD, dd = de * RAD;
        const se = sf * Math.sin(dd) + cf * Math.cos(dd) * Math.cos(H); const el = Math.asin(se);
        if (el <= 0) continue;
        const az = Math.atan2(-Math.cos(dd) * Math.sin(H), Math.sin(dd) * cf - Math.cos(dd) * Math.cos(H) * sf);
        out.push({ az: (az / RAD + 360) % 360, el: el / RAD, mag, bv });
      }
      return out;
    }
  }
  window.OverheadCielo = { Cielo, leeTLE };
})();
