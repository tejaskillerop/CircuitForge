# TTP229 16-Key Capacitive Touch Keypad (`touch-ttp229`)

- **Part ID:** `touch-ttp229`
- **Status:** `new-added`
- **Datasheet / Reference:** TonTek TTP229-LSF 16-Key Capacitive Touch Sensor Module
- **Sources:**
  - TonTek TTP229 Reference & Phipps Electronics Guide: https://www.phippselectronics.com/wp-content/uploads/2020/08/TTP229.pdf

## Physical Body & Dimensions
- **Body Shape:** Dark navy/cobalt PCB with crisp numbered `4 × 4` (`1..16`) gold/copper capacitive touch pads enclosed by silkscreen rings, onboard TTP229 SOIC-28 IC, status power LED, TP2 mode jumper graphic, and 8-pin bottom header (`VCC, GND, SCL, SDO, OUT1..OUT4`).

## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `vcc, gnd, scl, sdo, out1, out2, out3, out4`
- **Note:** Breakout header variants expose `4` header pins (`VCC, GND, SCL, SDO`) + optional parallel `OUT1..OUT8` block; modeled as compact 8-pin header (`VCC, GND, SCL, SDO, OUT1..OUT4`) supporting both 2-wire serial & direct parallel outputs. Simplified interactive key press (`activeKey 0..16`).
