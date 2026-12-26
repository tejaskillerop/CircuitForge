# 16×2 Character LCD Module (`lcd-16x2`)

- **Part ID:** `lcd-16x2`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Hitachi HD44780 / LCD1602A 16-Pin Character Display
- **Sources:**
  - Hitachi HD44780U Datasheet: https://www.sparkfun.com/datasheets/LCD/HD44780.pdf

## Physical Body & Dimensions
- **Body Shape:** Classic green solder-mask PCB (`80.0 × 36.0 mm`) with 4 corner copper-ringed M2.5 mounting holes, top-edge 16-pin `2.54 mm` header row (`1..16`), stamped black matte steel retaining bezel clamping a backlit olive-green/blue `64.5 × 16.0 mm` LCD glass window (`16 × 2` 5×8 character dot cells).

## Pin Count & Order
- **Pin Count:** `16`
- **Pin Order:** `vss, vdd, v0, rs, rw, e, d0, d1, d2, d3, d4, d5, d6, d7, bla, blk`

## Markings & Polarity
- `VSS=GND` (Pin 1), `VDD=+5V` (Pin 2), `A=+5V BL` (Pin 15), `K=GND BL` (Pin 16). Backlight LED drop `~3.2V`; simplified model shows user text when `VDD >= 4.2V`.
