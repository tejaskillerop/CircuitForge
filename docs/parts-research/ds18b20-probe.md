# DS18B20 Waterproof Stainless Temperature Probe (`ds18b20-probe`)
- **Part ID:** `ds18b20-probe`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Maxim DS18B20 Waterproof 1m Stainless Probe (`Red VCC 3–5.5V`, `Yellow DQ 1-Wire`, `Black GND`)
- **Sources:**
  - Analog Devices DS18B20 Datasheet: https://www.analog.com/media/en/technical-documentation/data-sheets/DS18B20.pdf
## Physical Body & Dimensions
- Sealed `6 × 50 mm` stainless steel thermal sleeve with 3 color-coded silicone leads (`VCC Red, DQ Yellow, GND Black`).
## Pin Count & Order
- **Pin Count:** `3`
- **Pin Order:** `vcc, dq, gnd`
## Uncertainty & Model Notes
- Requires external `4.7kΩ` pull-up resistor between `DQ` and `VCC` on real 1-Wire bus (`-55°C to +125°C` temperature slider). Wire color variations exist on clone cables; standard Red/Yellow/Black documented.
