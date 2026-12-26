# Feather nRF52840 Express BLE MCU (`nrf52840-feather`)
- **Part ID:** `nrf52840-feather`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Adafruit Feather nRF52840 Express (`ARM Cortex-M4F 64MHz`, `BLE 5.0`, `3.3V Logic`, `AREF P0.31`)
- **Sources:**
  - Adafruit Feather nRF52840 Pinouts: https://learn.adafruit.com/introducing-the-adafruit-nrf52840-feather/pinouts
## Physical Body & Dimensions
- Standard `51 × 23 mm` Adafruit Feather form factor with 16-pin left header + 12-pin right header (`28` I/O pins total), USB micro/C, and LiPo JST port.
## Pin Count & Order
- **Pin Count:** `28`
- **Pin Order:** `rst, v3_3, aref, gnd, a0, a1, a2, a3, a4, a5, sck, mosi, miso, rx, tx, d2, vbat, en, vbus, d13, d12, d11, d10, d9, d6, d5, scl, sda`
## Uncertainty & Model Notes
- Exact Feather 28-pin header (`16` left: `RST..D2`; `12` right: `VBAT..SDA`). Strictly `3.3V` GPIO logic (checked via `runMcuLogicChecker`).
