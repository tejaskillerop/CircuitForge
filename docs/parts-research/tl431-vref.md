# TL431 Precision Programmable Reference (`tl431-vref`)
- **Part ID:** `tl431-vref`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Texas Instruments TL431 Adjustable Precision Zener Shunt Regulator (`2.5V–36V`, `TO-92`)
- **Sources:**
  - TI TL431 Datasheet: https://www.ti.com/lit/ds/symlink/tl431.pdf
## Physical Body & Dimensions
- TO-92 flat-face front view left-to-right: `Pin 1 REF (Reference), Pin 2 Anode (A), Pin 3 Cathode (K)` (TI standard R-A-K).
## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `ref, anode, cathode`
## Uncertainty & Model Notes
- Note some non-TI second-source clones swap Cathode & Ref; TI standard `REF-A-K` followed. Modeled as programmable `~2.5V–36V` zener clamp `Cathode → Anode` in MNA!
