# TowerPro SG90 Micro Servo (`servo`)

- **Part ID:** `servo`
- **Status:** `existing-improved`
- **Datasheet / Reference:** TowerPro SG90 9g Micro Servo Technical Datasheet
- **Sources:**
  - FriendlyWire / TowerPro SG90 Datasheet: https://www.friendlywire.com/projects/ne555-servo-safe/SG90-datasheet.pdf

## Physical Body & Dimensions
- **Body Shape:** Translucent-cobalt/slate rectangular gear housing (`23.1 × 12.2 × 29 mm`) with dual side mounting flanges (screw holes), upper stacked gearbox turret, spline output shaft, and **removable white plastic control horn** with mounting holes that rotates to the commanded angle!
- **Cable:** 3-wire flat ribbon exiting left: **Orange = SIG (PWM)**, **Red = VCC (+5V)**, **Brown = GND**.

## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `sig, vcc, gnd`
- **Spacing:** Left-edge 3-pin wire exit (`y=20 sig`, `y=40 vcc`, `y=60 gnd`).

## Markings & Polarity
- Supply `4.8V–6.0V`; control pulse `1.0 ms – 2.0 ms` in `20 ms` (`50 Hz`) PWM frame.

## Uncertainties & Simplifications
- DC solver estimates shaft angle proportionally from PWM/average `sig` voltage when powered, plus manual inspector angle slider.
