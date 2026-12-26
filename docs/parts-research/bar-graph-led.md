# 10-Segment LED Bar Graph (`bar-graph-led`)

- **Part ID:** `bar-graph-led`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Kingbright DC10GWA / Standard 20-Pin 10-Segment LED Bar Graph Array
- **Sources:**
  - Kingbright 10-Segment Datasheet: https://www.kingbrightusa.com/images/catalog/SPEC/DC10GWA.pdf

## Physical Body & Dimensions
- **Body Shape:** Rectangular 25.4 × 10.1 mm matte dark epoxy housing containing 10 recessed green/yellow/red rectangular LED bars, chamfered pin-1 notch, and 20 DIP pins (`a1–a10` Anodes, `k1–k10` Cathodes).

## Pin Count & Order
- **Pin Count:** `20`
- **Pin Order:** `a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, k1, k2, k3, k4, k5, k6, k7, k8, k9, k10`

## Uncertainty & Model Notes
- Each LED diode is modeled directly in MNA (`Vf ≈ 2.0V`); needs external series resistors per segment!
