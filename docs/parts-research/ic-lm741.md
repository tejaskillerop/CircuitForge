# LM741 General-Purpose Operational Amplifier (`ic-lm741`)
- **Part ID:** `ic-lm741`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Texas Instruments LM741CN Single Operational Amplifier (`±5V to ±18V`, `DIP-8`)
- **Sources:**
  - TI LM741 Datasheet: https://www.ti.com/lit/ds/symlink/lm741.pdf
## Physical Body & Dimensions
- Standard DIP-8 counter-clockwise pins `1..8`: `OFFSET_N1, IN-, IN+, V-` left; `OFFSET_N2, OUT, V+, NC` right bottom-up.
## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `off_n1, in_neg, in_pos, v_neg, off_n2, out, v_pos, nc`
## Uncertainty & Model Notes
- Exact TI LM741 DIP-8 pinout `1..8`. Open-loop differential DC clamp modeled cleanly on `OUT` relative to rails!
