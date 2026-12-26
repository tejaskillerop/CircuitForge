# ACS758LCB 50A/100A Hall Current Sensor (`acs758-current`)
- **Part ID:** `acs758-current`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Allegro ACS758LCB-050B 50A Bi-Directional Hall-Effect Current Sensor (`40mV/A`, `0.1mΩ` Copper Bar)
- **Sources:**
  - Allegro ACS758 Datasheet: https://www.allegromicro.com/-/media/files/datasheets/acs758-datasheet.pdf
## Physical Body & Dimensions
- Heavy 5-pin CB package breakout (`VCC, GND, VOUT` logic side + thick copper `IP+, IP-` high-current conductor terminals).
## Pin Count & Order
- **Pin Count:** `5`
- **Pin Order:** `vcc, gnd, vout, ip_pos, ip_neg`
## Uncertainty & Model Notes
- `VOUT` centered at `VCC/2` (`2.50V` at 5V) shifting `±40mV/A` (or driven by Current Load slider/MNA shunt through `IP+ ↔ IP-`!).
