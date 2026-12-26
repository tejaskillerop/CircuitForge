# TMP36 Low-Voltage Temp Sensor (`tmp36`)

- **Part ID:** `tmp36`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Analog Devices TMP36GT9Z TO-92 Precision Centigrade Temp Sensor (`-40°C to +125°C`)
- **Sources:**
  - Analog Devices TMP36 Datasheet: https://www.analog.com/media/en/technical-documentation/data-sheets/TMP35_36_37.pdf

## Physical Body & Dimensions
- **Body Shape:** Standard TO-92 3-lead plastic half-cylinder (`4.8 × 4.6 mm`) facing flat front (`Vs`, `VOUT`, `GND`).

## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `vs, vout, gnd`

## Uncertainty & Model Notes
- True linear transfer modeled in MNA: `VOUT = 0.50V + 0.010 V/°C` (e.g., `25°C -> 0.750V`), operating from `2.7V–5.5V` with zero calibration required!
