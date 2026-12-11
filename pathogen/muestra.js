// VØID_LOOM · PATHOGEN — MUESTRA para pruebas y para la web sin clave (?simulado).
// Tiene la FORMA real de las entradas de URLhaus (abuse.ch) pero los VALORES SON INVENTADOS:
// direcciones de los rangos reservados para documentación (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24) y dominios .invalid,
// para no señalar a nadie. La consola lo marca en rojo y la línea de dato dice SIMULATED. Nunca se presenta como directo.
const R = (() => { let s = 90210; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
const pick = (a) => a[Math.floor(R() * a.length)];
const RED = ['192.0.2.', '198.51.100.', '203.0.113.'];
const RUTA = ['/i', '/bins/sora.x86', '/bins/sora.arm7', '/Mozi.m', '/Mozi.a', '/mips', '/bot.sh', '/x86_64', '/arm', '/update.exe', '/setup.msi', '/a/b.ps1', '/wp-content/upd.zip', '/invoice.js', '/.x/kworker'];
const DOM = ['cdn-update', 'secure-files', 'static-assets', 'invoice-share', 'drive-sync', 'mx-relay'];
const FAM = [['elf', 'mirai'], ['elf', 'mozi'], ['32-bit', 'arm', 'elf'], ['mips', 'elf'], ['exe', 'AsyncRAT'], ['exe', 'RemcosRAT'], ['ps1', 'loader'], ['js', 'ClearFake'], ['zip', 'Lumma']];
export function muestra(n = 90, desde = Date.UTC(2026, 11, 11, 10, 0, 0)) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const ip = R() < 0.72, port = R() < 0.6 ? ':' + (1024 + Math.floor(R() * 60000)) : '';
    const host = ip ? pick(RED) + (1 + Math.floor(R() * 253)) : pick(DOM) + '-' + Math.floor(R() * 900 + 100) + '.invalid';
    const url = (R() < 0.82 ? 'http://' : 'https://') + host + port + pick(RUTA);
    const ts = new Date(desde + i * (40 + R() * 160) * 1000);
    const p = (x) => String(x).padStart(2, '0');
    out.push({ id: 'sim' + (3480000 + i), url, url_status: R() < 0.7 ? 'online' : 'offline', threat: 'malware_download', tags: pick(FAM),
      date_added: `${ts.getUTCFullYear()}-${p(ts.getUTCMonth() + 1)}-${p(ts.getUTCDate())} ${p(ts.getUTCHours())}:${p(ts.getUTCMinutes())}:${p(ts.getUTCSeconds())} UTC` });
  }
  return out;
}
