// VØID_LOOM · ALL CLEAR — las 27 regiones de Ucrania (24 óblast, la República Autónoma de Crimea, Kyiv y Sevastopol), de oeste a este.
// sinFecha: las fuentes no coinciden en cuándo empezó su alerta (4 abr 2022 / 1 nov 2026), así que la sala dice que está en alerta, no desde cuándo
// uk = cómo la llaman las fuentes · n = cómo se lee en la sala · id = regionId de la API oficial · d = rango de regionId de sus distritos
export const REG = [
  { id: 11, uk: 'Закарпатська область', n: 'ZAKARPATTIA', d: [61, 66] },
  { id: 27, uk: 'Львівська область', n: 'LVIV', d: [88, 94] },
  { id: 13, uk: 'Івано-Франківська область', n: 'IVANO-FRANKIVSK', d: [67, 72] },
  { id: 8, uk: 'Волинська область', n: 'VOLYN', d: [38, 41] },
  { id: 21, uk: 'Тернопільська область', n: 'TERNOPIL', d: [119, 121] },
  { id: 26, uk: 'Чернівецька область', n: 'CHERNIVTSI', d: [137, 139] },
  { id: 5, uk: 'Рівненська область', n: 'RIVNE', d: [110, 113] },
  { id: 3, uk: 'Хмельницька область', n: 'KHMELNYTSKYI', d: [134, 136] },
  { id: 4, uk: 'Вінницька область', n: 'VINNYTSIA', d: [32, 37] },
  { id: 10, uk: 'Житомирська область', n: 'ZHYTOMYR', d: [57, 60] },
  { id: 14, uk: 'Київська область', n: 'KYIV REGION', d: [73, 79] },
  { id: 31, uk: 'м. Київ', n: 'KYIV' },
  { id: 18, uk: 'Одеська область', n: 'ODESA', d: [99, 105] },
  { id: 25, uk: 'Чернігівська область', n: 'CHERNIHIV', d: [140, 144] },
  { id: 17, uk: 'Миколаївська область', n: 'MYKOLAIV', d: [95, 98] },
  { id: 24, uk: 'Черкаська область', n: 'CHERKASY', d: [150, 153] },
  { id: 15, uk: 'Кіровоградська область', n: 'KIROVOHRAD', d: [80, 83] },
  { id: 23, uk: 'Херсонська область', n: 'KHERSON', d: [129, 133] },
  { id: 30, uk: 'Севастополь', n: 'SEVASTOPOL' },
  { id: 9999, uk: 'АР Крим', uk2: 'Автономна Республіка Крим', n: 'CRIMEA' },
  { id: 19, uk: 'Полтавська область', n: 'POLTAVA', d: [106, 109] },
  { id: 20, uk: 'Сумська область', n: 'SUMY', d: [114, 118] },
  { id: 9, uk: 'Дніпропетровська область', n: 'DNIPRO', d: [42, 48] },
  { id: 12, uk: 'Запорізька область', n: 'ZAPORIZHZHIA', d: [145, 149] },
  { id: 22, uk: 'Харківська область', n: 'KHARKIV', d: [122, 128] },
  { id: 28, uk: 'Донецька область', n: 'DONETSK', d: [49, 56] },
  { id: 16, uk: 'Луганська область', n: 'LUHANSK', d: [84, 87], sinFecha: true },
];
export const N = REG.length;
