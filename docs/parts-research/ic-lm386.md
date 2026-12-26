# LM386 Low-Voltage Audio Power Amplifier (`ic-lm386`)
- **Part ID:** `ic-lm386`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Texas Instruments LM386N-1 325mW Audio Amplifier (`4V–12V`, `DIP-8`)
- **Sources:**
  - TI LM386 Datasheet: https://www.ti.com/lit/ds/symlink/lm386.pdf
## Physical Body & Dimensions
- Standard DIP-8 counter-clockwise pins `1..8`: `GAIN1, IN-, IN+, GND` left; `OUT, VCC, BYPASS, GAIN8` right bottom-up.
## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `gain1, in_neg, in_pos, gnd, out, vcc, bypass, gain8`
## Uncertainty & Model Notes
- Default internal gain `20x` (`26 dB`), or `200x` with 10µF cap across Pins 1–8. Biases Pin 5 `OUT` at `VCC/2` in MNA!
