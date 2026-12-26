# 0.96" I2C OLED Display (`oled-ssd1306`)

- **Part ID:** `oled-ssd1306`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Solomon Systech SSD1306 128×64 Dot Matrix OLED Module
- **Sources:**
  - Solomon Systech SSD1306 Datasheet: https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf

## Physical Body & Dimensions
- **Body Shape:** Dark navy/cobalt PCB (`27 × 27 mm`) with 4 corner M2 mounting holes, 4-pin `2.54 mm` top female/male header (`GND, VCC, SCL, SDA`), **black smoked-glass OLED panel** on top with ribbon flex tab visible at bottom border, and classic yellow-top + cyan-bottom pixel regions.

## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `gnd, vcc, scl, sda`
- **Spacing:** Top header `2.54 mm` equivalent (`x=35, 55, 75, 95` at `y=0`).

## Markings & Polarity
- `0x3C` default 7-bit I2C address (`3.3V–5V` via onboard XC6206 regulator). *(Caution: some clones swap Pin 1/2 `VCC` & `GND` — this module follows the common `GND, VCC, SCL, SDA` silkscreen.)*

## Uncertainties & Simplifications
- Simplified display model renders live power status and inspector `textLine` on the OLED matrix; full pixel framebuffer SPI/I2C decoding is not simulated.
