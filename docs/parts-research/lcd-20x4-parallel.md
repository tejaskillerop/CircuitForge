# 20×4 Character LCD Parallel (`lcd-20x4-parallel`)

- **Part ID:** `lcd-20x4-parallel`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Hitachi HD44780 / ST7066U 20×4 Character LCD (16-Pin Parallel Interface)
- **Sources:**
  - HD44780U Datasheet: https://www.sparkfun.com/datasheets/LCD/HD44780.pdf

## Physical Body & Dimensions
- **Body Shape:** Wide 98 × 60 mm dark green/slate PCB with 20×4 STN backlit LCD bezel and top 16-pin parallel header.

## Pin Count & Order
- **Pin Count:** `16`
- **Pin Order:** `vss, vdd, v0, rs, rw, e, d0, d1, d2, d3, d4, d5, d6, d7, a, k`

## Uncertainty & Model Notes
- 4-bit or 8-bit parallel HD44780 bus at 5V (`A` = Backlight Anode, `K` = Kathode — requires series resistor or internal current limit on `A`/`K`). Simplified power/backlight load & character mockup.
