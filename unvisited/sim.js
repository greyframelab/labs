// VØID_LOOM · UNVISITED — flujo SIMULADO, solo para validación (pelicula.html) y pruebas (?simulado).
// Imita la forma de un certificado real (dominio, número de dominios, emisor, huella). En sala nunca se usa:
// sin conexión la pieza no inventa nada.
const WORDS = ['atlas', 'nova', 'pixel', 'verde', 'casa', 'studio', 'norte', 'lumen', 'kairo', 'vela', 'orbit', 'fabrica', 'mercado', 'nube', 'delta', 'faro', 'umbra', 'sello', 'hueco', 'silo', 'quanta', 'brisa', 'marea', 'raiz'];
const SUBS = ['api', 'mail', 'cdn', 'staging', 'dev', 'app', 'portal', 'auth', 'shop', 'test', 'vpn', 'admin'];
const TLDS = ['.com', '.net', '.io', '.org', '.es', '.de', '.app', '.xyz', '.shop', '.online', '.site', '.cloud'];
const LOOK = ['paypa1-verify.com', 'rnicrosoft-login.net', 'app1e-id-secure.com', 'amaz0n-billing.online', 'netf1ix-account.site', 'g00gle-docs-share.xyz'];
const ISSUERS = [["Let's Encrypt", 0.58], ['Google Trust Services', 0.16], ['Sectigo Limited', 0.1], ['DigiCert Inc', 0.06], ['ZeroSSL', 0.06], ['GlobalSign nv-sa', 0.03], ['Certum', 0.01]];

export function crearSim(seed = 13, pImpostor = 0.00005, reloj0 = Date.now() / 1000) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(R() * 16)]).join('');
  function cert(t) {
    const k = R(); let domain;
    if (k < pImpostor) domain = pick(LOOK);
    else if (k < 0.06) domain = Array.from({ length: 9 + Math.floor(R() * 5) }, () => 'bcdfghjklmnpqrstvwxz0123456789'[Math.floor(R() * 30)]).join('') + pick(['.top', '.xyz', '.click', '.biz']);
    else if (k < 0.19) domain = '*.' + pick(WORDS) + pick(TLDS);
    else domain = (R() < 0.4 ? pick(SUBS) + '.' : '') + pick(WORDS) + (R() < 0.5 ? '-' + pick(WORDS) : '') + pick(TLDS);
    const san = R() < 0.04 ? 30 + Math.floor(R() * 90) : 1 + Math.floor(-Math.log(R() + 1e-9) * 2);
    let u = R(), a = 0, issuer = 'Certum'; for (const [n, p] of ISSUERS) { a += p; if (u < a) { issuer = n; break; } }
    return { domain, san, issuer, huella: hex(64), t, caduca: (reloj0 + t) + 90 * 86400, reloj: reloj0 + t };
  }
  // ritmo: ~250 por segundo, con oleadas
  const porSegundo = (t) => 220 + 80 * Math.sin(t * 0.05) + (Math.sin(t * 0.21) > 0.75 ? 120 : 0);
  return { cert, porSegundo };
}
