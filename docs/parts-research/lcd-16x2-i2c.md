# 16×2 LCD with PCF8574 I2C Backpack (`lcd-16x2-i2c`)

- **Part ID:** `lcd-16x2-i2c`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** HD44780 16×2 Character LCD + PCF8574 I2C Expander Backpack (`0x27`/`0x3F`)
- **Sources:**
  - TI PCF8574 Datasheet: https://www.ti.com/lit/ds/symlink/pcf8574.pdf

## Physical Body & Dimensions
- **Body Shape:** 80 × 36 mm green/blue 16×2 character bezel PCB with 4-pin side I2C header and contrast trimpot.

## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `gnd, vcc, sda, scl`

## Uncertainty & Model Notes
- Backlight + HD44780 consumes ~25 mA at 5V (`0x27` typical I2C address). Displays configurable 2-line preview text when energized.
