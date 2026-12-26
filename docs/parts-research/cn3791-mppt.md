# CN3791 1S MPPT Solar Li-Ion Charger (`cn3791-mppt`)
- **Part ID:** `cn3791-mppt`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Consonance CN3791 PWM Switch-Mode 1S Li-Ion MPPT Solar Charger (`4.5V–28V VIN → 4.2V BAT`)
- **Sources:**
  - Consonance CN3791 Reference: https://www.consonance-elec.com/pdf/datasheet/DSE-CN3791.pdf
## Physical Body & Dimensions
- 45 × 20 mm blue solar charger PCB with JST connectors + solder pads (`VIN, GND, BAT+`) and status LEDs.
## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `vin, gnd, bat_pos`
## Uncertainty & Model Notes
- Models regulated `4.2V` 1S Li-Ion charge rail on `BAT+` whenever solar `VIN >= 5.0V`. MPPT tracking curve is simplified.
