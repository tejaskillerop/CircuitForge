# Optical Water Turbidity Sensor (`turbidity-sensor`)
- **Part ID:** `turbidity-sensor`
- **Model Quality:** `Full`
- **Datasheet / Reference:** DFRobot Analog/Digital Turbidity Sensor (`SEN0189`, `5V DC`, `0–4.5V AO`)
- **Sources:**
  - DFRobot SEN0189 Wiki: https://wiki.dfrobot.com/Turbidity_sensor_SKU__SEN0189
## Physical Body & Dimensions
- Signal adapter PCB with threshold trimmer pot, analog/digital switch, probe connector, and 4-pin output header (`VCC, GND, AO, DO`).
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `vcc, gnd, ao, do`
## Uncertainty & Model Notes
- Note inverse optical slope from SEN0189 datasheet: higher turbidity (`NTU`) reduces IR light transmission, lowering `AO` (`~4.2V` clean water down to `~0.5V` muddy water). `DO` trips below threshold.
