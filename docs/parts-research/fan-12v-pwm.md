# 12V 4-Pin PWM Cooling Fan (`fan-12v-pwm`)
- **Part ID:** `fan-12v-pwm`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Intel 4-Wire PWM Controlled Cooling Fan Standard (`GND, +12V, TACH, PWM`)
- **Sources:**
  - Intel 4-Wire PWM Fan Spec: https://noctua.at/en/what-pin-configuration-do-noctua-fans-use
## Physical Body & Dimensions
- Square 7-blade axial fan frame with keyed 4-pin Molex KK connector (`Pin 1 GND, Pin 2 +12V, Pin 3 TACH, Pin 4 PWM`).
## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `gnd, v12, tach, pwm`
## Uncertainty & Model Notes
- Pin order matches Intel/Noctua wire standard (`GND=1, +12V=2, TACH=3, PWM=4`). `TACH` is open-collector output; spins fan blades proportionally to supply & PWM duty!
