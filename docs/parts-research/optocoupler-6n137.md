# 6N137 10MBd High-Speed Logic Optocoupler (`optocoupler-6n137`)
- **Part ID:** `optocoupler-6n137`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Vishay / Broadcom 6N137 High-Speed 10Mbps Open-Drain Optocoupler (`DIP-8`)
- **Sources:**
  - Vishay 6N137 Datasheet: https://www.vishay.com/docs/84732/6n137.pdf
## Physical Body & Dimensions
- DIP-8 package counter-clockwise pins `1..8`: `NC, Anode, Cathode, NC` left; `GND, VO, VE, VCC` right bottom-up.
## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `nc1, anode, cathode, nc4, gnd, vo, ve, vcc`
## Uncertainty & Model Notes
- Input LED (`Vf=1.4V`) modeled directly in MNA; `VO` open-drain inverting output pulls LOW when LED & `VE` active (needs external pull-up resistor to `VCC`!).
