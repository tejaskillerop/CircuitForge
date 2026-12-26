# IRF520 MOSFET Driver Module (`mosfet-module`)

- **Part ID:** `mosfet-module`
- **Status:** `new-added`
- **Datasheet / Reference:** HCMODU0083 / Keyes IRF520 N-Channel MOSFET Switching Breakout (`24V / 5A`)
- **Sources:**
  - Vishay IRF520 Datasheet & Module Reference: https://www.vishay.com/docs/91017/irf520.pdf

## Physical Body & Dimensions
- **Body Shape:** Matte red/slate breakout PCB (`33 × 24 mm`) with 4 corner M2 holes, upright silver-tabbed **TO-220 IRF520** MOSFET + gate pull-down SMD resistor (`1kΩ`) + red gate LED, left 3-pin header (`SIG, VCC, GND`), and two green 2-pin screw terminal blocks on the right (`VIN/GND` supply in, `V+/V-` load out).

## Pin Count & Order
- **Pin Count:** `7`
- **Pin Order:** `sig, vcc, gnd, vin, pwr_gnd, load_pos, load_neg`
- **Notes:** Low-side switching: `VIN` connects directly to `V+` (`load_pos`); MOSFET drains `V-` (`load_neg`) to `GND` when `SIG` >= 3.3V (note IRF520 switches cleanly at `>= 4.5V` and weakly/partially at `3.3V`).
