# TM1637 4-Digit 7-Segment Module (`tm1637-4digit`)

- **Part ID:** `tm1637-4digit`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Titan Micro TM1637 4-Digit 7-Segment LED Display Module with Colon
- **Sources:**
  - TM1637 Datasheet: https://www.makerguides.com/wp-content/uploads/2019/08/TM1637-Datasheet.pdf

## Physical Body & Dimensions
- **Body Shape:** 42 × 24 mm blue PCB hosting a 4-digit red 7-segment display with center clock colon and 4-pin header (`CLK, DIO, VCC, GND`).

## Pin Count & Order
- **Pin Count:** `4`
- **Pin Order:** `clk, dio, vcc, gnd`

## Uncertainty & Model Notes
- Uses a 2-wire synchronous protocol similar to (but not compatible with standard) I2C (no slave address, LSB-first). Operates `3.3V–5V`. Simplified configurable `HH:MM` clock preview.
