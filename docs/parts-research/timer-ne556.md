# NE556 Dual Precision Timer IC (`timer-ne556`)
- **Part ID:** `timer-ne556`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Texas Instruments NE556N Dual 555 Timer IC (`4.5V–16V`, `DIP-14`)
- **Sources:**
  - TI NE556 Datasheet: https://www.ti.com/lit/ds/symlink/ne556.pdf
## Physical Body & Dimensions
- DIP-14 package counter-clockwise `1..14`: Timer 1 pins `1..6` + `GND (7)` on left; Timer 2 `TRIG2 (8)..DISCH2 (13)` + `VCC (14)` on right bottom-up.
## Pin Count & Order
- **Pin Count:** `14`
- **Pin Order:** `disch1, thres1, ctrl1, rst1, out1, trig1, gnd, trig2, out2, rst2, ctrl2, thres2, disch2, vcc`
## Uncertainty & Model Notes
- Exact TI NE556 DIP-14 pinout `1..14`. Supply rail & dual timer oscillation abstraction verified.
