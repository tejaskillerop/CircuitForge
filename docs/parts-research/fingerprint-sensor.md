# Optical Fingerprint Sensor (`fingerprint-sensor`)

- **Part ID:** `fingerprint-sensor`
- **Status:** `new-added`
- **Datasheet / Reference:** GROW R307 / Synochip AS608 Optical Fingerprint Reader Module
- **Sources:**
  - R307 / AS608 UART Fingerprint Pinout: https://components101.com/sensors/r307-fingerprint-scanner-module

## Physical Body & Dimensions
- **Body Shape:** Matte dark-charcoal housing (`56 × 20 mm`) containing bevel-framed green/blue **illuminated optical prism scanning window** (glows cyan/green with fingerprint ridges when powered & scanning!) and bottom `6-pin JST` 1.25mm UART header (`VCC, GND, TX, RX, TCH, VA`).

## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `vcc, tx, rx, gnd, tch, va`
- **Notes:** `TCH` outputs HIGH when a finger rests on the glass prism. Accepts `3.3V–5V` depending on module (`AS608 = 3.3V` strictly, `R307 = 4.2–6V` — set default `maxV: 5.5` with `3.3V` recommendation note). Simplified fingerprint match simulation controlled via inspector toggle (`fingerDetected`).
