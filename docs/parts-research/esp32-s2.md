# ESP32-S2 DevKit (`esp32-s2`)

- **Part ID:** `esp32-s2`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Espressif ESP32-S2-Saola-1 (Xtensa LX7 Single-Core 240MHz Wi-Fi + Native USB OTG + DAC)
- **Sources:**
  - Espressif ESP32-S2 Datasheet & Saola-1 Pinout: https://docs.espressif.com/projects/esp-idf/en/latest/esp32s2/hw-reference/esp32s2/user-guide-saola-1-v1.2.html

## Physical Body & Dimensions
- **Body Shape:** Slim dark PCB (`25.4 × 56 mm`) with WROVER/WROOM shield and dual 20-pin 0.1" headers.

## Pin Count & Order
- **Pin Count:** `40`
- **Pin Order:** `GND1, 3V3, 3V3_2, RST, GPIO4, GPIO5, GPIO6, GPIO7, GPIO15, GPIO16, GPIO17, GPIO18, GPIO8, GPIO19, GPIO20, GPIO3, GPIO46, GPIO9, GPIO10, GPIO11, GND2, GPIO43, GPIO44, GPIO1, GPIO2, GPIO42, GPIO41, GPIO40, GPIO39, GPIO38, GPIO37, GPIO36, GPIO35, GPIO0, GPIO45, GPIO34, GPIO33, GPIO21, GPIO14, 5V`

## Uncertainty & Model Notes
- Strictly 3.3V logic; no Bluetooth. `GPIO46` is input-only (`VP` / fixed pull-down); `GPIO17` (`DAC1`) & `GPIO18` (`DAC2`); `GPIO0, GPIO45, GPIO46` are strapping pins.
