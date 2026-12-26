# HTU21D Humidity & Temp Breakout (`htu21d`)

- **Part ID:** `htu21d`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** TE Connectivity / Measurement Specialties HTU21D(F) GY-21 Module (`I2C 0x40`)
- **Sources:**
  - TE HTU21D Datasheet: https://cdn-shop.adafruit.com/datasheets/1899_HTU21D.pdf

## Physical Body & Dimensions
- **Body Shape:** 13 × 10 mm plum/blue GY-21 PCB breakout with white PTFE DFN sensor filter and 4-pin header.

## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `vin, gnd, scl, sda`

## Uncertainty & Model Notes
- Bare HTU21D IC maxes at `3.6V` (`1.5–3.6V`); breakout modules often add a 3.3V LDO, whereas raw GY-21 3V3 versions warn above 3.6V (checker warns above 3.6V unless regulated).
