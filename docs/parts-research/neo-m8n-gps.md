# u-blox NEO-M8N Precision GNSS/GPS Module (`neo-m8n-gps`)
- **Part ID:** `neo-m8n-gps`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** u-blox NEO-M8N Multi-Constellation GPS/GLONASS Breakout (`GY-GPSV3`, `3.3V–5V`)
- **Sources:**
  - u-blox NEO-M8 Datasheet: https://content.u-blox.com/sites/default/files/NEO-M8-FW3_DataSheet_UBX-15031086.pdf
## Physical Body & Dimensions
- Blue GY-GPSV3 module with ceramic patch antenna, backup MS621FE cell, and 5-pin UART+PPS header (`VCC, RX, TX, GND, PPS`).
## Pin Count & Order
- **Pin Count:** `5`
- **Pin Order:** `vcc, rx, tx, gnd, pps`
## Uncertainty & Model Notes
- `3.3V` UART TX/RX; `PPS` pulses 1Hz upon 3D satellite lock. NMEA stream abstracted cleanly.
