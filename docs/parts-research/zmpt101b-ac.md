# ZMPT101B Voltage Transformer Sensor — LV Sandbox (`zmpt101b-ac`)
- **Part ID:** `zmpt101b-ac`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** ZMPT101B Precision Micro Voltage Transformer Module (`Low-Voltage Educational Sandbox`)
- **Sources:**
  - ZMPT101B Module Spec: https://www.electroschematics.com/zmpt101b-ac-voltage-sensor/
## Physical Body & Dimensions
- Blue 50 × 20 mm module with ZMPT101B isolation transformer, LM358 amplifier + trim pot, 2-pin terminal (`AC_L, AC_N`), and 4-pin MCU header (`VCC, OUT, GND1, GND2`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `vcc, gnd, out, gnd2, ac_in1, ac_in2`
## Uncertainty & Model Notes
- **SAFETY WARNING (LOW VOLTAGE ONLY):** Never connect household AC mains directly without certified isolation gear! Simulator limits sandbox test voltage to `<= 24V RMS` & outputs scaled `OUT` telemetry.
