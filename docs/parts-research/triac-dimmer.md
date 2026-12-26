# TRIAC Dimmer Module — Low-Voltage Sandbox Model (`triac-dimmer`)
- **Part ID:** `triac-dimmer`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** RobotDyn / MOC3021 + BTA16 Opto-Isolated Phase-Angle TRIAC Dimmer (`Low-Voltage Educational Sandbox`)
- **Sources:**
  - RobotDyn AC Dimmer Pinout Reference: https://github.com/RobotDynOfficial/RBDDimmer
## Physical Body & Dimensions
- Black opto-isolated dimmer PCB with MOC3021 optotriac, BTA16 heatsinked TRIAC, 4-pin MCU header (`VCC, GND, ZC, PWM`), and isolated load terminals (`AC_IN1, AC_IN2, LOAD1, LOAD2`).
## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `vcc, gnd, zc, pwm, ac_in1, ac_in2, load1, load2`
## Uncertainty & Model Notes
- **SAFETY WARNING (LOW VOLTAGE ONLY):** Never build with mains AC (`110V–240V`) without insulated lab supervision! Simulator enforces strict low-voltage (`<= 24V`) phase-control simplified model & displays permanent Checker safety warning above 24V.
