# MQ-3 Alcohol Vapor Sensor Module (`mq3-gas`)
- **Part ID:** `mq3-gas`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Hanwei MQ-3 SnO2 Alcohol / Ethanol Sensor + LM393 Comparator Module
- **Sources:**
  - Hanwei MQ-3 Datasheet: https://www.sparkfun.com/datasheets/Sensors/Biometric/MQ-3.pdf
## Physical Body & Dimensions
- 32 × 20 mm blue/red module with stainless-mesh cylindrical SnO2 heater cage, LM393 trimpot, and 4 pins (`VCC, GND, DO, AO`).
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `vcc, gnd, do, ao`
## Uncertainty & Model Notes
- 5V heater draws ~150 mA (`R_heater ≈ 33Ω`). `AO` scales 0.2–4.5V with alcohol ppm slider; `DO` trips LOW when above threshold.
