# CH340G USB-to-TTL Serial Adapter (`ch340g-uart`)
- **Part ID:** `ch340g-uart`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** WCH CH340G USB-Serial Module with 3.3V/5V Voltage Jumper (`DTR, RXD, TXD, VCC, 3V3, GND`)
- **Sources:**
  - WCH CH340G Datasheet: https://cdn.sparkfun.com/datasheets/Dev/Arduino/Other/CH340DS1.PDF
## Physical Body & Dimensions
- Gold-trimmed blue USB-to-TTL adapter with CH340G SOIC-16, 12MHz crystal, voltage selector jumper, and 6-pin header (`DTR, RXD, TXD, VCC, 3V3, GND`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `dtr, rxd, txd, vcc, v3_3, gnd`
## Uncertainty & Model Notes
- Remember `TXD → Target RX` and `RXD → Target TX`; match logic jumper (`3.3V` vs `5V`) to target MCU!
