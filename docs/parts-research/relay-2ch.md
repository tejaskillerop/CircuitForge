# 2-Channel 5V Opto-Isolated Relay Module (`relay-2ch`)
- **Part ID:** `relay-2ch`
- **Model Quality:** `Full`
- **Datasheet / Reference:** 2-Channel SRD-05VDC-SL-C Optocoupler Relay Breakout (`VCC, GND, IN1, IN2` + `COM/NO/NC` terminals)
- **Sources:**
  - SRD-05VDC-SL-C 2-Ch Relay Module Guide: https://lastminuteengineers.com/two-channel-relay-module-arduino-tutorial/
## Physical Body & Dimensions
- Dual blue Songle 5V relays, PC817 optocouplers, two green 3-pin screw terminals (`NO1, COM1, NC1` & `NO2, COM2, NC2`), and 4-pin header (`GND, IN1, IN2, VCC`).
## Pin Count & Order
- **Pin Count:** `10`
- **Pin Order:** `gnd, in1, in2, vcc, com1, no1, nc1, com2, no2, nc2`
## Uncertainty & Model Notes
- JD-VCC coil jumper assumed closed to `VCC` for compact 10-pin layout; relays switch `COM ↔ NO` / `COM ↔ NC` directly in MNA when `INx` energized!
