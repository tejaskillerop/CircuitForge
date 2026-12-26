# 5V/12V Submersible Mini Water Pump (`water-pump-mini`)
- **Part ID:** `water-pump-mini`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Micro DC 3V–6V Submersible Centrifugal Water Pump (`120L/H`, `~200mA`)
- **Sources:**
  - Mini DC Submersible Water Pump Spec: https://wiki.dfrobot.com/Immersion_Water_Pump_SKU_FIT0563
## Physical Body & Dimensions
- White vertical ABS cylindrical pump housing with intake grille, top discharge nozzle, and 2 power leads (`VCC+, GND-`).
## Pin Count & Order
- **Pin Count:** `2`
- **Pin Order:** `vcc, gnd`
## Uncertainty & Model Notes
- Modeled as `22Ω` DC pump motor load in MNA; spins impeller visually above `2.5V` and flags GPIO-direct overcurrent (>40mA) in Checker!
