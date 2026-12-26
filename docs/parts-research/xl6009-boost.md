# XL6009E1 4A DC-DC Step-Up Boost Module (`xl6009-boost`)
- **Part ID:** `xl6009-boost`
- **Model Quality:** `Full`
- **Datasheet / Reference:** XLSEMI XL6009E1 4A 400kHz Step-Up Boost Converter Module (`3.0V–32V In`, `5V–35V Out`)
- **Sources:**
  - XLSEMI XL6009 Datasheet: https://www.haoyuelectronics.com/Attachment/XL6009/XL6009-DC-DC-Converter-Datasheet.pdf
## Physical Body & Dimensions
- 43 × 21 mm blue DC-DC boost PCB with `47µH` toroid/power inductor, multi-turn blue pot, SS34 Schottky diode, and 4 pads (`IN+, IN-, OUT+, OUT-`).
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `in_pos, in_neg, out_pos, out_neg`
## Uncertainty & Model Notes
- Step-up only (`Vout >= Vin`), boosts `3V–32V` up to configured `targetVolts` (`5V–35V`) in MNA when `IN+ >= 3.0V`.
