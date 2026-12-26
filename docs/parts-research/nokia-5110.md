# Nokia 5110 PCD8544 84×48 LCD (`nokia-5110`)

- **Part ID:** `nokia-5110`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Philips/NXP PCD8544 84×48 Monochrome Graphic LCD Module
- **Sources:**
  - NXP PCD8544 Datasheet: https://www.sparkfun.com/datasheets/LCD/Monochrome/Nokia5110.pdf

## Physical Body & Dimensions
- **Body Shape:** Classic red/blue 45 × 45 mm metal-bezel LCD carrier with 4 mounting holes and 8-pin header (`RST, CE, DC, DIN, CLK, VCC, LIGHT, GND`).

## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `rst, ce, dc, din, clk, vcc, bl, gnd`

## Uncertainty & Model Notes
- **CRITICAL:** Strictly `2.7V–3.3V` power and logic! Feeding 5V damages PCD8544; `BL/LIGHT` is active-low or current-limited LED backlight depending on clone PCB (modeled as passive backlight load + 3.3V over-voltage check).
