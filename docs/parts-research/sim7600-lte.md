# SIM7600 4G LTE + GNSS Cellular Module (`sim7600-lte`)
- **Part ID:** `sim7600-lte`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** SIMCom SIM7600E/G 4G LTE Cat-1/Cat-4 UART Breakout (`5V 2A Peak`, `PWRKEY, RI`)
- **Sources:**
  - SIMCom SIM7600 Reference Guide: https://simcom.ee/documents/SIM7600E/
## Physical Body & Dimensions
- Dark teal cellular breakout PCB with SIM7600 RF shield, micro-SIM slot, uFL LTE+GPS sockets, and 6-pin control header (`VCC, GND, TXD, RXD, PWRKEY, RI`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `vcc, gnd, txd, rxd, pwrkey, ri`
## Uncertainty & Model Notes
- Draws up to `2A` bursts on 4G transmit (do not power directly from Arduino `5V` linear regulator!). AT-command cellular link abstracted.
