# 4N35 Phototransistor Optocoupler (`optocoupler-4n35`)
- **Part ID:** `optocoupler-4n35`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Vishay 4N35 General-Purpose Optocoupler with Base Lead (`DIP-6`, `5000Vrms` Isolation)
- **Sources:**
  - Vishay 4N35 Datasheet: https://www.vishay.com/docs/81181/4n35.pdf
## Physical Body & Dimensions
- Standard 6-pin DIP IC: left pins 1–3 (`Anode, Cathode, NC`), right pins 4–6 bottom-up (`Emitter, Collector, Base`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `anode, cathode, nc, emitter, collector, base`
## Uncertainty & Model Notes
- Models input IR diode (`Vf=1.25V`) + isolated phototransistor CE conductance in MNA (`CTR ~100%`). Always add series current-limiting resistor on Pin 1 `Anode`!
