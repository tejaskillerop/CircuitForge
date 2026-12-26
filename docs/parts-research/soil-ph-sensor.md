# PH-4502C Analog Soil/Liquid pH Sensor (`soil-ph-sensor`)
- **Part ID:** `soil-ph-sensor`
- **Model Quality:** `Full`
- **Datasheet / Reference:** PH-4502C BNC pH Electrode Signal Conditioning Board (`5V`, `PO Analog 0–5V`)
- **Sources:**
  - PH-4502C Module Pinout: https://www.circuits-diy.com/ph-meter-arduino-ph-sensor-bnc-probe/
## Physical Body & Dimensions
- Red/blue BNC electrode amplifier PCB with offset & limit pots and 5-pin header (`VCC, GND, PO, DO, TO`).
## Pin Count & Order
- **Pin Count:** `5`
- **Pin Order:** `vcc, gnd, po, do, to`
## Uncertainty & Model Notes
- `PO` outputs ~`2.50V` at neutral `pH 7.0`, rising in acidic solution and dropping in alkaline solution per Nernst slope (`~170mV/pH` amplified).
