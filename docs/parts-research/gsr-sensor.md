# Grove GSR Galvanic Skin Response Sensor (`gsr-sensor`)
- **Part ID:** `gsr-sensor`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Seeed Studio Grove GSR Skin Conductance Module (`3.3V–5V`, 4-pin Grove connector)
- **Sources:**
  - Seeed Studio Grove GSR Wiki: https://wiki.seeedstudio.com/Grove-GSR_Sensor/
## Physical Body & Dimensions
- 24 × 20 mm blue/green sensor PCB with LM324 op-amp bridge, electrode jack, trimmer pot, and 4-pin header (`GND, VCC, NC, SIG`).
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `gnd, vcc, nc, sig`
## Uncertainty & Model Notes
- Grove pin 3 (`NC`) is physically present on the 4-pin JST header but unconnected internally. Skin conductance slider maps linearly to analog `SIG` output in MNA.
