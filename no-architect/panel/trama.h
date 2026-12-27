// Lee los fotogramas que manda la obra por USB. Sin nada de Arduino, para poder probarlo en un ordenador.
// 'N' 'A' 'F' secuencia · paleta 16xRGB · 128x32 puntos de 4 bits · crc16 (desde la secuencia)
#pragma once
#include <stdint.h>
#include <string.h>

struct Trama {
  static const int ANCHO = 128, ALTO = 32, CUERPO = 1 + 48 + ANCHO * ALTO / 2;
  uint8_t d[CUERPO + 2];
  int n = -3;            // -3..-1 buscando la cabecera; despues, bytes leidos
  uint32_t malas = 0;

  static uint16_t crc(const uint8_t *p, int l) {
    uint16_t c = 0xffff;
    while (l--) { c ^= (uint16_t)*p++ << 8; for (int k = 0; k < 8; k++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; }
    return c;
  }
  // devuelve true cuando hay un fotograma entero y correcto
  bool mete(uint8_t b) {
    if (n < 0) {
      if (b == "NAF"[n + 3]) n++; else n = b == 'N' ? -2 : -3;
      return false;
    }
    d[n++] = b;
    if (n < CUERPO + 2) return false;
    n = -3;
    if (crc(d, CUERPO) == ((uint16_t)d[CUERPO] << 8 | d[CUERPO + 1])) return true;
    malas++;
    return false;
  }
  const uint8_t *color(int x, int y) const {
    const uint8_t v = d[49 + (y * ANCHO + x) / 2];
    return d + 1 + 3 * (x & 1 ? v & 15 : v >> 4);
  }
  // cuanto pide el fotograma: 0 apagado, 1 todo blanco a tope
  float carga() const {
    uint32_t s = 0;
    for (int y = 0; y < ALTO; y++) for (int x = 0; x < ANCHO; x++) { const uint8_t *c = color(x, y); s += c[0] + c[1] + c[2]; }
    return s / (765.0f * ANCHO * ALTO);
  }
};
