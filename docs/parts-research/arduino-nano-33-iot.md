# Arduino Nano 33 IoT (`arduino-nano-33-iot`)

- **Part ID:** `arduino-nano-33-iot`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Arduino Nano 33 IoT (ABX00027, SAMD21G18 + u-blox NINA-W102 + LSM6DS3)
- **Sources:**
  - Arduino Docs Nano 33 IoT: https://docs.arduino.cc/hardware/nano-33-iot/

## Physical Body & Dimensions
- **Body Shape:** Compact 45 × 18 mm Nano DIP PCB with micro-USB port, dual 15-pin 0.1" headers, and metal NINA-W102 Wi-Fi/BLE shield.

## Pin Count & Order
- **Pin Count:** `30`
- **Pin Order:** `D13, 3V3, AREF, A0, A1, A2, A3, A4, A5, A6, A7, VUSB, RST2, GND2, VIN, D12, D11, D10, D9, D8, D7, D6, D5, D4, D3, D2, GND1, RST1, RX0, TX1`

## Uncertainty & Model Notes
- **Strictly 3.3V logic (NOT 5V tolerant)**. `VUSB` (5V USB VBUS) is isolated via solder jumper by default on stock boards. Simplified electrical model; Wi-Fi & IMU buses omitted from solver.
