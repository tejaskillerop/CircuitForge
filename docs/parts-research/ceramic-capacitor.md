# Ceramic Disc Capacitor (`ceramic-capacitor`)

- **Part ID:** `ceramic-capacitor`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Vishay K/561R Ceramic Disc Capacitor & EIA RS-198 3-Digit Marking Standard
- **Sources:**
  - EIA 3-Digit Capacitor Code Reference: https://www.electronics-tutorials.ws/capacitor/cap_5.html
  - Vishay Ceramic Disc Datasheet: https://www.vishay.com/docs/45171/kseries.pdf

## Physical Body & Dimensions
- **Body Shape:** Dipped mustard/ochre epoxy disc body (`~6–8 mm` diameter) with curved bottom epoxy drip fillets onto two symmetric tinned copper radial leads.

## Pin Count & Order
- **Pin Count:** `2`
- **Pin Order:** `a, b`
- **Spacing:** Symmetric non-polarized (`x=0, y=27` and `x=86, y=27`).

## Markings & Polarity
- **EIA 3-Digit Code:** First two digits = significant figures in pF, third digit = power-of-10 zeros (`104 = 100nF = 0.1µF`, `103 = 10nF`, `472 = 4.7nF`, `220 = 22pF`, sub-10pF uses `R` or integer). Marked directly on disc face + optional voltage rating.
- Non-polarized.

## Uncertainties & Simplifications
- DC blocking behavior represented by high DC insulation resistance (`5MΩ`) in static solver.
