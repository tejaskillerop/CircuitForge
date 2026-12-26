# RGB LED Common Anode 5mm (`rgb-led-ca`)
- **Part ID:** `rgb-led-ca`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Standard 5mm 4-Lead Common-Anode RGB LED (`R, Common +, G, B`)
- **Sources:**
  - Kingbright / SparkFun RGB Common-Anode LED Spec: https://cdn.sparkfun.com/datasheets/Components/LED/COM-00105-YSL-R596CR3G4B5C-C10.pdf
## Physical Body & Dimensions
- Frosted/clear 5mm 4-lead LED dome left-to-right: `Pin 1 Red Cathode (-), Pin 2 Common Anode (+ Longest Leg), Pin 3 Green Cathode (-), Pin 4 Blue Cathode (-)`.
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `r, anode, g, b`
## Uncertainty & Model Notes
- Inverted polarity vs `rgb-led` (Common Cathode): tie `anode` to `+5V/+3.3V` and sink `R/G/B` cathodes through current-limiting resistors! Solved with 3 real MNA diodes.
