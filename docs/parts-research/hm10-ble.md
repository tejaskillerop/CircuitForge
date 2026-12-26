# HM-10 BLE 4.0 Bluetooth Module (`hm10-ble`)
- **Part ID:** `hm10-ble`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** JNHuaMao / TI CC2541 HM-10 Bluetooth 4.0 BLE 6-Pin Breakout (`3.3V–6V VCC`, `3.3V UART`)
- **Sources:**
  - HM-10 BLE Breakout Reference: https://www.martyncurrey.com/hm-10-bluetooth-4ble-modules/
## Physical Body & Dimensions
- Blue carrier PCB with green CC2541 BLE daughterboard, PCB meander antenna, and 6-pin header (`STATE, RXD, TXD, GND, VCC, BRK`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `state, rxd, txd, gnd, vcc, brk`
## Uncertainty & Model Notes
- Logic UART `RXD/TXD` operates at `3.3V` (5V Arduino TX needs resistor divider!). BLE radio frames simplified.
