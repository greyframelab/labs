// VØID_LOOM · UNVISITED — el COMISARIO.
// Llegan cientos de certificados por segundo. El comisario los lee, los clasifica y, cada 1,2–2,4 s,
// elige uno que merezca ser mirado. No se repite: penaliza el tipo que acaba de elegir.
//   impostor  · el nombre imita a una marca conocida (sustituciones 0/o, 1/l, rn/m…, punycode) y no es su dominio
//   comodin   · *.dominio: un lugar que se multiplica sin fin
//   maquina   · nombre con aspecto aleatorio, generado por una máquina
//   normal    · todo lo demás
// La puntuación premia lo raro: muchos dominios en un solo certificado, emisores de pago, comodines, máquinas, impostores.

const MARCAS = ['paypal', 'microsoft', 'office365', 'outlook', 'apple', 'icloud', 'amazon', 'netflix', 'google', 'gmail', 'facebook', 'instagram',
  'whatsapp', 'binance', 'coinbase', 'metamask', 'kraken', 'santander', 'bbva', 'caixabank', 'sabadell', 'revolut', 'wellsfargo', 'chase',
  'citibank', 'hsbc', 'barclays', 'dhl', 'fedex', 'correos', 'usps', 'steam', 'roblox', 'spotify', 'linkedin', 'docusign', 'dropbox', 'adobe'];
const CEBO = /(login|log-in|signin|verify|verif|secure|account|update|billing|support|wallet|unlock|recover|confirm|auth|alert|refund|invoice)/;
const LEGITIMOS = new Set(['paypal.com', 'microsoft.com', 'office365.com', 'outlook.com', 'apple.com', 'icloud.com', 'amazon.com', 'amazon.es', 'netflix.com',
  'google.com', 'gmail.com', 'facebook.com', 'instagram.com', 'whatsapp.com', 'binance.com', 'coinbase.com', 'metamask.io', 'kraken.com', 'santander.com',
  'bbva.com', 'bbva.es', 'caixabank.es', 'caixabank.com', 'bancsabadell.com', 'revolut.com', 'wellsfargo.com', 'chase.com', 'citibank.com', 'hsbc.com',
  'barclays.com', 'dhl.com', 'fedex.com', 'correos.es', 'usps.com', 'steampowered.com', 'roblox.com', 'spotify.com', 'linkedin.com', 'docusign.com',
  'dropbox.com', 'adobe.com']);
const esqueleto = (s) => s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/\$/g, 's').replace(/[-_.]/g, '');
const registrable = (d) => { const p = d.replace(/^\*\./, '').split('.'); return p.slice(-2).join('.'); };

function entropia(s) { const m = {}; for (const c of s) m[c] = (m[c] || 0) + 1; let h = 0; for (const k in m) { const p = m[k] / s.length; h -= p * Math.log2(p); } return h; }

const VISTA = { dhl: 'DHL', bbva: 'BBVA', hsbc: 'HSBC', usps: 'USPS', fedex: 'FedEx', paypal: 'PayPal', office365: 'Office 365', icloud: 'iCloud', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', caixabank: 'CaixaBank', wellsfargo: 'Wells Fargo', metamask: 'MetaMask', docusign: 'DocuSign', coinbase: 'Coinbase' };
// una marca aparece en el nombre si un trozo (separado por - _ .) es la marca, o empieza/termina por ella (marcas de 5 letras o más)
function marcaEn(cuerpo) {
  for (const tok of cuerpo.split(/[-_.]+/)) {
    const sk = esqueleto(tok);
    for (const m of MARCAS) if (sk === m || (m.length >= 5 && (sk.startsWith(m) || sk.endsWith(m)))) return { m, literal: tok.includes(m) };
  }
  return null;
}
export function marcaDe(domain) {
  const d = (domain || '').toLowerCase().replace(/^\*\./, ''), r = marcaEn(d.split('.').slice(0, -1).join('.'));
  return r ? (VISTA[r.m] || r.m.charAt(0).toUpperCase() + r.m.slice(1)) : '';
}

export function clasifica(c) {
  const d = (c.domain || '').toLowerCase();
  const reg = registrable(d);
  const sin = d.replace(/^\*\./, '');
  const labels = sin.split('.'); const cuerpo = labels.slice(0, -1).join('.');
  if (!LEGITIMOS.has(reg)) {
    const mm = marcaEn(cuerpo), puny = /(^|\.)xn--/.test(sin);
    if (mm && (!mm.literal || puny || CEBO.test(cuerpo))) return 'impostor';   // imita la marca, o la usa como cebo
  }
  if (d.startsWith('*.')) return 'comodin';
  const l0 = labels.length > 1 ? labels[labels.length - 2] : labels[0];
  const vocales = (l0.match(/[aeiou]/g) || []).length / Math.max(1, l0.length), digitos = (l0.match(/[0-9]/g) || []).length;
  if (l0.length >= 9 && entropia(l0) > 3.1 && (vocales < 0.28 || digitos >= 2)) return 'maquina';
  return 'normal';
}

const DE_PAGO = (e) => !/let.?s encrypt|google trust|zerossl|amazon|cloudflare/i.test(e || '');
export function puntua(c) {
  return (c.kind === 'impostor' ? 6 : 0) + (c.kind === 'comodin' ? 1.6 : 0) + (c.kind === 'maquina' ? 1.2 : 0)
    + Math.min(3, (c.san || 1) / 15) + (DE_PAGO(c.issuer) ? 0.8 : 0);
}

// el comisario en vivo: recibe certificados y, en su ritmo, elige
export function crearComisario({ alElegir, seed = 1 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let ventana = [], recientes = [], proximo = 0, id = 0, llegados = 0, porSegundo = [], cuenta = 0, impostoresHoy = 0;
  const tipos = { normal: 0, comodin: 0, maquina: 0, impostor: 0 };
  setInterval(() => { porSegundo.push(cuenta); cuenta = 0; if (porSegundo.length > 600) porSegundo.shift(); }, 1000);
  function llega(c) {
    c.kind = clasifica(c); c.score = puntua(c) + R(); tipos[c.kind]++; cuenta++; llegados++;
    ventana.push(c); if (ventana.length > 1500) ventana.splice(0, ventana.length - 1500);
  }
  function tick(ahora) {               // ahora: segundos de la pieza
    if (ahora < proximo || !ventana.length) return null;
    let best = null, bs = -1e9;
    for (const c of ventana) { const v = c.score - 1.4 * recientes.filter(k => k === c.kind).length; if (v > bs) { bs = v; best = c; } }
    const n = ventana.length; ventana = []; recientes.push(best.kind); if (recientes.length > 4) recientes.shift();
    proximo = ahora + 1.2 + 1.2 * R();
    if (best.kind === 'impostor') impostoresHoy++;
    const pick = { id: id++, tb: ahora + 0.6, domain: best.domain, kind: best.kind, san: best.san || 1, issuer: best.issuer || '', score: best.score, huella: best.huella || '', arrived: n,
      caduca: best.caduca || 0, reloj: best.reloj || Date.now() / 1000, marca: best.kind === 'impostor' ? marcaDe(best.domain) : '' };
    alElegir && alElegir(pick);
    return pick;
  }
  const ritmo = (seg = 5) => { const v = porSegundo.slice(-seg); return v.reduce((a, b) => a + b, 0) / Math.max(1, v.length); };
  return { llega, tick, ritmo, get llegados() { return llegados; }, get impostores() { return impostoresHoy; }, tipos };
}
