# MB102 Dual-Rail Breadboard Power Supply (`breadboard-psu`)
- **Part ID:** `breadboard-psu`
- **Model Quality:** `Full`
- **Datasheet / Reference:** YwRobot MB102 3.3V/5V Breadboard Power Supply Module (`6.5V–12V DC / USB-A In`, `700mA Max`)
- **Sources:**
  - MB102 Breadboard PSU Spec: https://shillehtek.com/blogs/news/mb102-breadboard-power-supply-module-guide
## Physical Body & Dimensions
- Black MB102 carrier board straddling breadboard power rails, with barrel jack, USB-A port, latch switch, green LED, dual jumper rails (`L_VCC, L_GND, R_VCC, R_GND`), and 3V3/5V center header.
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `l_vcc, l_gnd, r_vcc, r_gnd`
## Uncertainty & Model Notes
- Independent left (`3.3V` or `5.0V` prop) and right (`3.3V` or `5.0V` prop) regulated rails solved directly in MNA (`<=700mA` AMS1117 rating)!
