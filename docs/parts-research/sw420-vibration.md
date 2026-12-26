# SW-420 Digital Vibration Detector (`sw420-vibration`)
- **Part ID:** `sw420-vibration`
- **Model Quality:** `Full`
- **Datasheet / Reference:** SW-420 Normally-Closed Roller Ball Vibration Sensor + LM393 Comparator Module
- **Sources:**
  - SunFounder SW-420 Spec: https://wiki.sunfounder.cc/index.php?title=Vibration_Sensor_Module
## Physical Body & Dimensions
- 32 × 14 mm blue PCB with gold SW-420 tilt/vibration cylinder, blue sensitivity trimmer, LM393 comparator, and 3 pins (`VCC, GND, DO`).
## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `vcc, gnd, do`
## Uncertainty & Model Notes
- `DO` outputs LOW when calm and HIGH (`VCC`) during vibration trigger. Directly solves comparator voltage on `DO`!
