# ESP-NOW 2.4GHz Wireless Bridge (`esp-now-module`)

- **Part ID:** `esp-now-module`
- **Status:** `new-added`
- **Datasheet / Reference:** Espressif ESP-NOW 2.4GHz Low-Latency Peer-to-Peer UART Transceiver Breakout (ESP8266/ESP32-C3 Serial Bridge)
- **Sources:**
  - Espressif ESP-NOW Protocol Guide: https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/network/esp_now.html

## Physical Body & Dimensions
- **Body Shape:** Matte charcoal/crimson carrier PCB (`25 × 18 mm`) carrying an ESP RF shield can, top meander gold PCB trace antenna, blue link-activity status LED, and bottom 4-pin `2.54 mm` UART header (`VCC, GND, TX, RX`).

## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `vcc, gnd, tx, rx`

## Markings & Polarity
- Strictly **3.3V** power & UART TTL logic (`<= 3.6V` max, draws transient ~240 mA RF burst). Simplified wireless peer-to-peer packet bridge model; 2.4GHz MAC frame transport is not simulated.
