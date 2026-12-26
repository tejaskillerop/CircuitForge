# NPN BJT Transistor (`npn-transistor`)

- **Part ID:** `npn-transistor`
- **Status:** `existing-improved`
- **Datasheet / Reference:** ON Semiconductor PN2222A TO-92 NPN General Purpose Amplifier
- **Sources:**
  - ON Semi PN2222A TO-92 Datasheet: https://www.onsemi.com/pdf/datasheet/pn2222a-d.pdf

## Physical Body & Dimensions
- **Body Shape:** Black epoxy **TO-92 D-shaped cylinder** (`4.58 mm` wide, `3.56 mm` thick) shown with the **flat front face toward the viewer** (`PN2222A` laser-etched text), and three splayed metallic leads exiting bottom (`Pin 1 E, Pin 2 B, Pin 3 C`).

## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `emitter, base, collector`
- **Spacing:** Left-to-right bottom leads (`x=20 E`, `x=35 B`, `x=50 C` at `y=70`).

## Markings & Polarity
- Note: North American **PN2222A / 2N3904** uses `E-B-C` left-to-right flat face forward, whereas European **BC547** uses `C-B-E`.

## Uncertainties & Simplifications
- Active BJT MNA piecewise model with configurable `beta (hFE)` and `Vbe ≈ 0.7V`.
