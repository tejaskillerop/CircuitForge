# IRF520 High-Side/Low-Side MOSFET Driver Module (`irf520-module`)
- **Part ID:** `irf520-module`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Vishay IRF520 N-Channel Power MOSFET Breakout Module (`0–24V` DC Load Switch)
- **Sources:**
  - IRF520 Breakout Reference: https://www.handsontec.com/dataspecs/module/IRF520-MOSFET.pdf
## Physical Body & Dimensions
- Compact breakout PCB with TO-220 IRF520 MOSFET, 3-pin MCU header (`SIG, VCC, GND`), and 4 screw terminals (`VIN, GND, V+, V-`).
## Pin Count & Order
- **Pin Count:** `7`
- **Pin Order:** `sig, vcc, gnd_ctrl, vin, gnd_pwr, v_plus, v_minus`
## Uncertainty & Model Notes
- `V+` bridges `VIN`; `V-` switches to `GND` via low-side MOSFET when `SIG` exceeds gate threshold (`~3.3V–5V`).
