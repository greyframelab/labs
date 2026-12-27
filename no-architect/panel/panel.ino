// VØID_LOOM · FALLING APART 01 · NO ARCHITECT · panel LED de la obra fisica
// Dos modulos HUB75 de 64x32 (P2.5) en fila, con una placa ESP32-S3. Enseña lo que manda la obra por USB.
//
// Libreria: "ESP32 HUB75 LED MATRIX PANEL DMA Display" (Arduino IDE la instala con Adafruit GFX).
// Placa: ESP32S3 Dev Module, con "USB CDC On Boot: Enabled" si el USB va directo al chip.
#include <ESP32-HUB75-MatrixPanel-I2S-DMA.h>
#include "trama.h"

// ---- lo unico que hay que mirar -------------------------------------------------
// Pines de la Waveshare ESP32-S3-RGB-Matrix. Con otra placa, copia los de su manual.
#define R1 4
#define G1 5
#define B1 6
#define R2 7
#define G2 15
#define B2 16
#define PA 18
#define PB 8
#define PC 3
#define PD 42
#define PE -1          // solo lo usan los modulos de 64 filas
#define LAT 40
#define OE 2
#define CLK 41
const int BRILLO = 90;           // de 0 a 255. Para una sala oscura, entre 40 y 90
const float A_LLENO = 7.0f;      // amperios de los dos modulos en blanco a tope
const float A_MAX = 3.0f;        // tope que se permite aqui: el fusible es de 5 A
// ---------------------------------------------------------------------------------

MatrixPanel_I2S_DMA *panel = nullptr;
Trama trama;
uint32_t ultimo = 0, saludo = 0;
bool negro = true;
uint8_t buf[1024];

void pinta() {
  for (int y = 0; y < Trama::ALTO; y++)
    for (int x = 0; x < Trama::ANCHO; x++) { const uint8_t *c = trama.color(x, y); panel->drawPixelRGB888(x, y, c[0], c[1], c[2]); }
  // si un fotograma pidiera demasiada corriente, baja el brillo de todo el panel
  const float a = trama.carga() * A_LLENO * BRILLO / 255.0f;
  panel->setBrightness8(a > A_MAX ? (int)(BRILLO * A_MAX / a) : BRILLO);
  panel->flipDMABuffer();
}

void setup() {
  Serial.setRxBufferSize(8192);
  Serial.begin(921600);
  HUB75_I2S_CFG::i2s_pins pines = {R1, G1, B1, R2, G2, B2, PA, PB, PC, PD, PE, LAT, OE, CLK};
  HUB75_I2S_CFG cfg(64, 32, 2, pines);
  cfg.double_buff = true;        // cada fotograma entra entero, sin cortes
  cfg.min_refresh_rate = 120;    // para que las camaras no vean barrer las filas
  // cfg.driver = HUB75_I2S_CFG::FM6126A;   // si el panel se queda negro o con basura, prueba esto
  // cfg.clkphase = false;                  // si sale una columna desplazada, prueba esto
  panel = new MatrixPanel_I2S_DMA(cfg);
  if (!panel->begin()) for (;;) { Serial.println("NOARCH sin memoria para el panel"); delay(2000); }
  panel->setBrightness8(BRILLO);
  panel->clearScreen(); panel->flipDMABuffer(); panel->clearScreen();
  // al encender, una linea fina de punta a punta: si se ve entera, los dos modulos estan bien puestos
  for (int x = 0; x < 128; x++) panel->drawPixelRGB888(x, 31, 0, 60, 70);
  panel->flipDMABuffer();
  negro = false;
  ultimo = millis();
}

void loop() {
  int n = Serial.available();
  if (n > 0) {
    n = Serial.read(buf, n > (int)sizeof(buf) ? sizeof(buf) : n);
    for (int i = 0; i < n; i++) if (trama.mete(buf[i])) { pinta(); ultimo = millis(); negro = false; }
  } else delay(1);
  const uint32_t t = millis();
  if (t - saludo > 1000) { saludo = t; if (Serial.availableForWrite() > 32) Serial.println("NOARCH 128x32"); }
  // si la obra se para o se suelta el cable, el panel se apaga
  if (!negro && t - ultimo > 3000) { panel->clearScreen(); panel->flipDMABuffer(); panel->clearScreen(); negro = true; }
}
