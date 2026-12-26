# NE555 Precision Timer IC (`timer-555`)

- **Part ID:** `timer-555`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Texas Instruments NE555P PDIP-8 Precision Timer Datasheet
- **Sources:**
  - TI NE555 Datasheet (SLFS022I): https://www.ti.com/lit/ds/symlink/ne555.pdf

## Physical Body & Dimensions
- **Body Shape:** Matte charcoal epoxy **8-pin PDIP (`9.81 × 6.35 mm`)** with molded **top semicircular orientation notch** and recessed **Pin 1 dot** at top-left, plus formed tinned copper gull-wing/DIP leads (`2.54 mm` pitch).

## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `gnd, trig, out, reset, vcc, disch, thres, ctrl`
- **Pinout Mapping (Counter-Clockwise DIP-8):**
  - Left top-to-bottom: `1 GND, 2 TRIG, 3 OUT, 4 RESET`
  - Right top-to-bottom (Pins 8..5): `8 VCC, 7 DISCH, 6 THRES, 5 CTRL`

## Markings & Polarity
- Laser-etched `NE555P` & TI logo; Supply `4.5V–16V`, Output sink/source up to `200 mA`.

## Uncertainties & Simplifications
- Behavioral MNA comparator/flip-flop snapshot model for DC operating point.
