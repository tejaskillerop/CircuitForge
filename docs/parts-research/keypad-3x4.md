# 3×4 Membrane Matrix Keypad (12-Key) (`keypad-3x4`)
- **Part ID:** `keypad-3x4`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Standard 7-Pin 3×4 Numeric Phone-Style Matrix Keypad (`1–9, *, 0, #`)
- **Sources:**
  - Arduino 3x4 Keypad Spec: https://phippselectronics.com/how-to-use-a-3x4-keypad-with-arduino/
## Physical Body & Dimensions
- Tactile 3×4 numeric phone membrane pad with 7-pin FFC ribbon (`R1, R2, R3, R4, C1, C2, C3`).
## Pin Count & Order
- **Pin Count:** `7`
- **Pin Order:** `r1, r2, r3, r4, c1, c2, c3`
## Uncertainty & Model Notes
- Inspector `pressedKey` property selects which matrix intersection (`R_i ↔ C_j`) closes cleanly (`0.5Ω`) inside MNA! Note some OEM keypads vary ribbon order (`C1` first vs `R1` first) — verify continuity on hardware.
