# LM339 Quad Differential Comparator (`ic-lm339`)
- **Part ID:** `ic-lm339`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Texas Instruments LM339N Quad Open-Collector Comparator (`2V–36V`, `DIP-14`)
- **Sources:**
  - TI LM339 Datasheet: https://www.ti.com/lit/ds/symlink/lm339.pdf
## Physical Body & Dimensions
- DIP-14 package counter-clockwise `1..14`: `OUT1, OUT2, VCC, IN2-, IN2+, IN1-, IN1+` left; `GND, IN4-, IN4+, IN3-, IN3+, OUT3, OUT4` right bottom-up.
## Pin Count & Order
- **Pin Count:** `14`
- **Pin Order:** `out1, out2, vcc, in2_neg, in2_pos, in1_neg, in1_pos, gnd, in4_neg, in4_pos, in3_neg, in3_pos, out3, out4`
## Uncertainty & Model Notes
- Exact TI LM339N DIP-14 pinout (`VCC=3`, `GND=8`, different from op-amps!). Open-collector outputs need external pull-up resistors.
