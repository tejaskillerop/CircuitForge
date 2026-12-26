# MP1584EN 3A Adjustable Buck Converter Module (`mp1584-buck`)
- **Part ID:** `mp1584-buck`
- **Model Quality:** `Full`
- **Datasheet / Reference:** MPS MP1584EN 3A 1.5MHz Step-Down Buck Converter Breakout (`4.5V–28V In`, `0.8V–20V Out`)
- **Sources:**
  - MPS MP1584EN Datasheet: https://www.monolithicpower.com/en/documentview/productdocument/index/version/2/document_type/Datasheet/lang/en/sku/MP1584/
## Physical Body & Dimensions
- 22 × 17 mm tiny green buck PCB with shielded 4.7µH inductor, trimmer pot, and 4 corner pads (`IN+, IN-, OUT+, OUT-`).
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `in_pos, in_neg, out_pos, out_neg`
## Uncertainty & Model Notes
- Step-down only (`Vout <= Vin - 0.5V`), up to 3A continuous; user-adjustable `targetVolts` clamped by input rail inside MNA.
