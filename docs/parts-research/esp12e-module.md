# ESP-12E / ESP-12F Bare Wi-Fi Module (`esp12e-module`)
- **Part ID:** `esp12e-module`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Ai-Thinker ESP-12E / ESP-12F ESP8266EX 16-Pin Castellated Wi-Fi Module (`3.0V–3.6V`)
- **Sources:**
  - Ai-Thinker ESP-12F / ESP8266EX Spec: https://www.espressif.com/sites/default/files/documentation/0a-esp8266ex_datasheet_en.pdf
## Physical Body & Dimensions
- `24 × 16 mm` matte black castellated module with silver RF shield (`Wi-Fi FCC`), meander antenna, and 16 edge pins (left `1..8`, right bottom-up `9..16`).
## Pin Count & Order
- **Pin Count:** `16`
- **Pin Order:** `rst, adc, en, io16, io14, io12, io13, vcc, gnd, io15, io2, io0, io4, io5, rxd0, txd0`
## Uncertainty & Model Notes
- `ADC` input range strictly `0V–1.0V` (`>1.1V` flagged!). Requires `EN=HIGH`, `IO15=LOW`, `IO0=HIGH` for normal boot.
