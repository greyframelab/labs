// VØID_LOOM · EVENT HORIZON — MUESTRA REAL guardada (18 dic 2026), para la MEMORIA de sala, ?simulado y las fotos.
// Todo es dato real leído ese día: transacciones del mempool de Bitcoin (mempool.space), los tres últimos bloques
// y los terremotos M ≥ 4,5 de las 24 horas anteriores (USGS). No hay nada inventado: cuando la sala cae en MEMORIA lo dice.
const mil = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const TXS = [
  ['a0a1773003b0ba92883b0c029c207ebb10faae165f0792a3bd28032957de6687', 220620], ['a3a43e072e8cad7421234a7543df9e0eff39ba06ffd7c5bbe3dcb2a24e5281c1', 124535],
  ['ce1650892da1dbf9fd09ab78412da7041c580d835a3d74202fa580250c4f586a', 306080], ['3a082bafdaa458442c79a22dbce49551e787b89ef53b005f7c16d56fa2c67e91', 274377],
  ['6d247b63c2125b3af704fb88f9299f014be238c05c09f6cef231efb0e6ed4661', 1117997], ['dc6f0a6aec01f8e1ad8dc10260db9cd273efeb64952f144f39d338461369c240', 78390518],
  ['88972bd978e623b44206b0bf1f7e775cf6a2b7632d95c8296504cd12add7befd', 2319454], ['30f0354c76e230398d19a1c482f47ee9b3be04bdad07ead87f078215418be1ea', 42886],
  ['06772c5e549280dcc93e35b3feef21d77caeab99db79696d8906e256133067ab', 125239], ['1e18004ebb5885af15321d707cdd8dce5c240a142e3cabf8ff950df359a91164', 119110],
];
const BLOQUES = [[980610, '0000000000000000000002fb84391a3ed56cae39ab89ff0030e40854ab4c9816', 3014, 1797557284],
  [980609, '0000000000000000000153e6c222d5522f693c0088ff8ef9a89347cd804e4e51', 3409, 1797556428], [980608, '00000000000000000001c4915c3ba90828f2ae3576341b75f06468d886b47d2c', 3322, 1797555962]];
const SISMOS = [['us7000u71l', 4.9, '180 km S of Lata, Solomon Islands'], ['us7000u6yx', 5.9, '76 km SSW of Ende, Indonesia'], ['us7000u6yw', 4.6, 'south of the Fiji Islands'],
  ['us7000u6ye', 4.8, '98 km WNW of Kirakira, Solomon Islands'], ['us7000u6ya', 5.2, '52 km ENE of Ossora, Russia'], ['us7000u6y7', 5.2, '59 km ENE of Ossora, Russia'],
  ['us7000u6xp', 4.5, '277 km SSW of Ambon, Indonesia'], ['usd001616m', 4.8, 'South Sandwich Islands region'], ['us7000u6uf', 4.5, 'Bonin Islands, Japan region'],
  ['us7000u6td', 4.8, '94 km N of Ruteng, Indonesia'], ['us7000u6t1', 5.1, '80 km N of Ruteng, Indonesia'], ['us7000u6s0', 4.8, '167 km SSE of King Cove, Alaska']];
const ev = [];
const tx = TXS.map(([id, v]) => ({ fuente: 2, texto: `TX ${id} · ${(v / 1e8).toFixed(8)} BTC`, hex: id, peso: Math.min(1, Math.log10(1 + v) / 10) }));
const bl = BLOQUES.map(([h, id, n]) => ({ fuente: 2, texto: `BLOCK ${mil(h)} · ${mil(n)} TX · ${id}`, hex: id, peso: 1 }));
const si = SISMOS.map(([id, m, p]) => ({ fuente: 6, texto: `USGS ${id} · M${m.toFixed(1)} · ${p.toUpperCase()}`, peso: Math.min(1, (m - 2) / 5) }));
for (let i = 0; i < 12; i++) { ev.push(tx[i % 10], si[i % 12]); if (i % 4 === 0) ev.push(bl[(i / 4) % 3]); }
export const MUESTRA = {
  fecha: '18.12.2026',
  eventos: ev,
  bloque: { altura: 980610, tx: 3014, hash: BLOQUES[0][1], hora: BLOQUES[0][3] },
};
