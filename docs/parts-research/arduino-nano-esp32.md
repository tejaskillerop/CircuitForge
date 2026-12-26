# Arduino Nano ESP32 (`arduino-nano-esp32`)

- **Part ID:** `arduino-nano-esp32`
- **Status:** `new-added`
- **Datasheet / Reference:** Arduino Nano ESP32 Datasheet (`ABX00083`, u-blox NORA-W106 / ESP32-S3)
- **Sources:**
  - Arduino Nano ESP32 Datasheet: https://docs.arduino.cc/resources/datasheets/ABX00083-datasheet.pdf
  - Official Hardware Docs: https://docs.arduino.cc/hardware/nano-esp32/

## Physical Body & Dimensions
- **Body Shape:** Iconic compact teal Arduino Nano PCB (`45 × 18 mm`) with silver USB-C connector on top edge, metallic u-blox NORA-W106 RF shield module, RGB status LED, single tactile reset button, and dual 15-pin `2.54 mm` side headers (`J1` left analog/power, `J2` right digital).

## Pin Count & Order
- **Pin Count:** `30`
- **Pin Order:** `D13, 3V3, AREF, A0, A1, A2, A3, A4, A5, A6, A7, VBUS, B1, GND, VIN, D12, D11, D10, D9, D8, D7, D6, D5, D4, D3, D2, GND2, RST, D0, D1`
- **Header Layout:**
  - Left J1 top-to-bottom: `D13, 3V3, AREF, A0, A1, A2, A3, A4(SDA), A5(SCL), A6, A7, VBUS(5V USB), B1(BOOT/GPIO0), GND, VIN(6–21V)`
  - Right J2 top-to-bottom: `D12(CIPO), D11(COPI), D10, D9, D8, D7, D6, D5, D4, D3, D2, GND2, RST, D0(RX), D1(TX)`

## Markings & Polarity
- Strictly **3.3V** I/O logic (do NOT connect 5V signals to GPIO/ADC pins); `VBUS` supplies ~5V only when powered by USB.

## Uncertainties & Simplifications
- Simplified ESP32-S3 behavioral model maps D2/D3/D5/D6/D9/D10/D11/D13 & A0–A2 to the shared Arduino sketch runner at 3.3V logic; Wi-Fi/BLE radios are not emulated.
