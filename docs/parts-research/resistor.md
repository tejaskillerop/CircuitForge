# Axial Carbon/Metal Film Resistor (`resistor`)

- **Part ID:** `resistor`
- **Status:** `existing-improved`
- **Datasheet / Reference:** IEC 60062 Marking Codes for Resistors & Capacitors; Vishay MBA/SMA 0204 & CFR-25 1/4W Axial Resistor
- **Sources:**
  - IEC 60062 Color Code Standard (4-band & 5-band): https://en.wikipedia.org/wiki/Electronic_color_code
  - Vishay CFR / MBB Axial Film Datasheet: https://www.vishay.com/docs/28722/mba0204.pdf

## Physical Body & Dimensions
- **Body Shape:** Classic peanut / dog-bone ceramic-coated axial body (`~6.3 mm × 2.5 mm` for 1/4W) with flared end-caps and tinned copper axial wire leads exiting left and right.
- **Body Tint:** Tan beige (`5%` / 4-band carbon film) or sky/slate-blue (`1%` / 5-band precision metal film) — updated dynamically in SVG.

## Pin Count & Order
- **Pin Count:** `2`
- **Pin Order:** `a, b`
- **Spacing:** Horizontal axial leads (`x=0, y=20` and `x=100, y=20`), symmetric non-polarized.

## Markings & Color Code Rules (IEC 60062)
- **4-Band Code:** `[Digit 1] [Digit 2] [Multiplier] [Tolerance]`
  - Example `10 Ω ±5%`: `Brown (1), Black (0), Black (×1), Gold (±5%)`
  - Example `330 Ω ±5%`: `Orange (3), Orange (3), Brown (×10), Gold (±5%)`
- **5-Band Code:** `[Digit 1] [Digit 2] [Digit 3] [Multiplier] [Tolerance]`
  - Digits `0–9`: Black, Brown, Red, Orange, Yellow, Green, Blue, Violet, Grey, White
  - Multipliers: Silver (`×0.01`), Gold (`×0.1`), Black (`×1`) .. Violet (`×10M`), Grey (`×100M`), White (`×1G`)
  - Tolerances: Brown (`±1%`), Red (`±2%`), Green (`±0.5%`), Blue (`±0.25%`), Violet (`±0.1%`), Grey (`±0.05%`), Gold (`±5%`), Silver (`±10%`).
- **Preferred Series:** E12 (`12/decade`) and E24 (`24/decade`).

## Uncertainties & Simplifications
- Non-inductive ideal Ohmic resistance (`I = V/R`), thermal overload flagged when `P = I²R` exceeds selected `powerRating` (default `0.25W`).
