// VØID_LOOM · VEIL — MUESTRAS para pruebas (?simulado), la película y la MEMORIA de tormentas.
// hoy: lectura real de SOLAR-1 (NOAA SWPC, rtsw_wind_1m / rtsw_mag_1m), 6 dic 2026 09:10–09:19 UTC, un minuto por fila.
// tormenta: tormenta geomagnética de mayo de 2024 (G5, "Gannon"), valores aproximados del pico del 10–11 de mayo.
//   En sala se usa como MEMORIA: cuando el viento lleva mucho tiempo en calma, la pieza recuerda una tormenta real
//   durante un rato, y la línea de dato lo dice (HISTORICAL). Nunca se presenta como directo.
export const MUESTRA = {
  hoy: { fuente: 'SOLAR-1 · L1', ts: '06.12.2026  09:19 UTC', v: 373.9, n: 0.33, bz: -0.25, bt: 8.52 },
  serie: [
    ['09:10', 386.3, 0.29, 0.50], ['09:11', 387.7, 0.28, 0.40], ['09:12', 400.6, 0.36, 0.18], ['09:13', 393.7, 0.33, -0.49], ['09:14', 379.4, 0.28, -0.93],
    ['09:15', 377.4, 0.33, 0.08], ['09:16', 390.5, 0.24, -0.31], ['09:17', 379.5, 0.33, 0.12], ['09:18', 376.9, 0.31, 0.03], ['09:19', 373.9, 0.33, -0.25],
  ],
  tormenta: { fuente: 'MEMORY · G5 STORM', ts: '10.05.2024  HISTORICAL', v: 750, n: 30, bz: -40, bt: 70 },
};
