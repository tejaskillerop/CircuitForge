# E32-433T20D Ebyte UART LoRa Transceiver (`e32-lora`)
- **Part ID:** `e32-lora`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Ebyte E32-433T20D SX1278 433MHz 100mW Long-Range UART LoRa Module (`2.3V–5.5V VCC`)
- **Sources:**
  - Chengdu Ebyte E32-433T20D Datasheet: https://www.cdebyte.com/products/E32-433T20D
## Physical Body & Dimensions
- Metal-shielded LoRa transceiver module with SMA antenna jack and 7-pin `2.54mm` header (`M0, M1, RXD, TXD, AUX, VCC, GND`).
## Pin Count & Order
- **Pin Count:** `7`
- **Pin Order:** `m0, m1, rxd, txd, aux, vcc, gnd`
## Uncertainty & Model Notes
- `M0/M1` select mode (`00` Transparent UART); never leave `M0/M1` floating on hardware! `UART` logic runs at `3.3V`.
