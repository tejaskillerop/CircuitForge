# DW01A + FS8205A 1S Li-Ion Protection BMS (`dw01a-bms`)
- **Part ID:** `dw01a-bms`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Fortune Semiconductor DW01A + FS8205A Single-Cell Li-Ion Battery Protection Board (`2.4V–4.25V`)
- **Sources:**
  - DW01A Datasheet / Protection Guide: https://datasheetspdf.com/pdf/790452/FortuneSemiconductor/DW01/1
## Physical Body & Dimensions
- Narrow rectangular 1S protection strip with DW01A SOT23-6, dual FS8205A MOSFETs, and 4 nickel/solder pads (`B+, B-, P+, P-`).
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `b_pos, b_neg, p_pos, p_neg`
## Uncertainty & Model Notes
- Connects `B+` directly to `P+` (`0.02Ω` trace) and switches negative path `B- ↔ P-` through `FS8205A` (~0.06Ω Rdson when cell `2.5V–4.35V`, cuts off outside safe thresholds!).
