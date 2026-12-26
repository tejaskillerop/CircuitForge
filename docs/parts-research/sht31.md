# SHT31-D High-Accuracy Temp & Humidity (`sht31`)

- **Part ID:** `sht31`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Sensirion SHT31-DIS ±0.2°C / ±2%RH Digital I2C Sensor Breakout
- **Sources:**
  - Sensirion SHT3x Datasheet: https://sensirion.com/media/documents/213E6A3B/63A5A569/Datasheet_SHT3x_DIS.pdf

## Physical Body & Dimensions
- **Body Shape:** 18 × 16 mm black PCB breakout with PTFE membrane DFN-8 sensor, `2.15–5.5V` VIN, and 6-pin bottom header.

## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `vin, gnd, scl, sda, adr, al`

## Uncertainty & Model Notes
- `ADR` LOW = `0x44`, HIGH = `0x45`. Includes environment temp & humidity sliders.
