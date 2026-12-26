# KY-040 Rotary Encoder Module (`ky040-encoder`)
- **Part ID:** `ky040-encoder`
- **Model Quality:** `Full`
- **Datasheet / Reference:** KY-040 Incremental EC11 Rotary Encoder Module with Push Switch & Pull-Up Resistors
- **Sources:**
  - Handson Technology KY-040 Guide: https://www.handsontec.com/dataspecs/module/KY-040%20Rotary%20Encoder.pdf
## Physical Body & Dimensions
- 31 × 19 mm black PCB carrying metal-knurled shaft EC11 quadrature encoder, two onboard 10kΩ pull-up resistors, and 5-pin right-angle header (`GND, VCC, SW, DT, CLK`).
## Pin Count & Order
- **Pin Count:** `5`
- **Pin Order:** `gnd, vcc, sw, dt, clk`
## Uncertainty & Model Notes
- Onboard 10kΩ pull-ups sit on `CLK` & `DT` (some clone boards omit the `SW` pull-up!). Rotation step & press button drive quadrature levels directly in MNA.
