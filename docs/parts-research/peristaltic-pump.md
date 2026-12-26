# 12V DC Dosing Peristaltic Pump (`peristaltic-pump`)
- **Part ID:** `peristaltic-pump`
- **Model Quality:** `Full`
- **Datasheet / Reference:** 12V DC Reversible Precision Peristaltic Dosing Pump (`~300mA`)
- **Sources:**
  - Kamoer / Adafruit 12V Peristaltic Pump Spec: https://www.adafruit.com/product/1150
## Physical Body & Dimensions
- Transparent pump head showing silicone squeeze tube + 3-roller rotor over cylindrical 12V DC motor housing (`VCC, GND`).
## Pin Count & Order
- **Pin Count:** `2`
- **Pin Order:** `vcc, gnd`
## Uncertainty & Model Notes
- Bidirectional flow based on DC polarity (`~32Ω` DC motor winding impedance in MNA; never drive directly from MCU GPIO!).
