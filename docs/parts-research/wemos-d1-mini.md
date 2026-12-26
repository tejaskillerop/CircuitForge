# WeMos / LOLIN D1 Mini (`wemos-d1-mini`)

- **Part ID:** `wemos-d1-mini`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** LOLIN / WeMos D1 Mini v3/v4 ESP8266EX 16-pin Shield Module
- **Sources:**
  - Wemos Documentation: https://www.wemos.cc/en/latest/d1/d1_mini.html

## Physical Body & Dimensions
- **Body Shape:** Compact 34.2 × 25.6 mm blue PCB with stamped ESP-12F RF module, chamfered antenna end, USB port, reset button, and dual 8-pin headers.

## Pin Count & Order
- **Pin Count:** `16`
- **Pin Order:** `RST, A0, D0, D5, D6, D7, D8, 3V3, TX, RX, D1, D2, D3, D4, GND, 5V`

## Uncertainty & Model Notes
- All GPIO operate at **3.3V logic**. `A0` accepts `0–3.3V` via onboard voltage divider (`220kΩ/100kΩ`) to the bare 1.0V chip ADC. `D3 (GPIO0)` & `D4 (GPIO2)` are pulled up for boot.
