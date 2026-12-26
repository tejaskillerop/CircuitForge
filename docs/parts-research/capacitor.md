# Radial Electrolytic Capacitor (`capacitor`)

- **Part ID:** `capacitor`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Panasonic ECA-M / Nichicon UVZ Series Aluminum Electrolytic Capacitor
- **Sources:**
  - Panasonic ECA-M Series Datasheet: https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1063.pdf

## Physical Body & Dimensions
- **Body Shape:** Cylindrical aluminum can wrapped in matte dark-indigo/slate shrink sleeve with an exposed brushed aluminum top vent cross-score (`K` or `+` pressure relief vent) and black rubber bung base.
- **Leads:** Two bottom radial leads; **Anode (`+`) lead is visibly longer**, **Cathode (`-`) side has a bright grey vertical stripe** printed with `−` arrows.

## Pin Count & Order
- **Pin Count:** `2`
- **Pin Order:** `pos, neg`
- **Spacing:** Polarized radial bottom leads (`x=20, y=70` and `x=50, y=70`).

## Markings & Polarity
- Capacitance value in `µF` and maximum WVDC (`V`), plus EIA 3-digit `µF` / `pF` reference shown on body (`104`/`106`/numeric value + rated voltage).

## Uncertainties & Simplifications
- In DC MNA solver, steady-state leakage is high-impedance (`~5MΩ`), with polarity reversal and over-voltage checks enforced by Smart Checker. Transient RC charging is modeled in time-domain scope helper.
