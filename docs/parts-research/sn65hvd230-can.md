# SN65HVD230 3.3V CAN Bus Transceiver (`sn65hvd230-can`)
- **Part ID:** `sn65hvd230-can`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Texas Instruments SN65HVD230 3.3V Differential CAN Transceiver (`3.0V–3.6V`)
- **Sources:**
  - TI SN65HVD230 Datasheet: https://www.ti.com/lit/ds/symlink/sn65hvd230.pdf
## Physical Body & Dimensions
- Waveshare-style blue breakout PCB with SN65HVD230 SOIC-8, 120Ω CAN termination resistor, and 6 pins (`3V3, GND, CTX, CRX, CANH, CANL`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `v3_3, gnd, ctx, crx, canh, canl`
## Uncertainty & Model Notes
- Strictly `3.3V` supply (5V damages transceiver!). Includes 120Ω differential bus termination modeled between `CANH` and `CANL` in MNA.
