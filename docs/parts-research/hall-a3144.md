# A3144 Unipolar Hall Switch TO-92 (`hall-a3144`)
- **Part ID:** `hall-a3144`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Allegro A3144EUA Hall-Effect Latch / Unipolar Switch (TO-92 3-Pin)
- **Sources:**
  - Allegro A3144 Datasheet: https://www.allegromicro.com/-/media/files/datasheets/a3141-2-3-4-datasheet.pdf
## Physical Body & Dimensions
- Flat TO-92UA 3-lead package (`vcc 4.5–24V`, `gnd`, open-collector `out` sinking up to 25mA when South magnetic pole is near).
## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `vcc, gnd, out`
## Uncertainty & Model Notes
- Needs external pull-up resistor (~10kΩ) on `OUT` because internal transistor is open-collector! Magnetic field toggle switches `OUT` LOW in MNA.
