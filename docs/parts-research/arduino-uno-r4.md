# Arduino Uno R4 WiFi / Minima (`arduino-uno-r4`)

- **Part ID:** `arduino-uno-r4`
- **Status:** `new-added`
- **Datasheet / Reference:** Arduino Uno R4 WiFi (`ABX00087`) & Minima (`ABX00080`) Official Datasheet (Renesas RA4M1 Cortex-M4 48 MHz + ESP32-S3 WiFi)
- **Sources:**
  - Arduino Uno R4 WiFi Datasheet: https://docs.arduino.cc/resources/datasheets/ABX00087-datasheet.pdf
  - Arduino Uno R4 Pinout: https://docs.arduino.cc/hardware/uno-r4-wifi/

## Physical Body & Dimensions
- **Body Shape:** Teal Uno form factor PCB (`68.85 × 53.34 mm`) with silver USB-C receptacle, black DC barrel jack, Renesas `RA4M1` QFP-64 MCU, onboard red **12×8 LED matrix** graphic silkscreen + ESP32-S3 mini module on top-left, plus standard Uno female headers (`D0–D13`, `A0–A5`, Power, and `ICSP`).

## Pin Count & Order
- **Pin Count:** `37`
- **Pin Order:** `SCL, SDA, AREF, GND_TOP, D13, D12, D11, D10, D9, D8, D7, D6, D5, D4, D3, D2, D1, D0, IOREF, RESET, 3V3, 5V, GND, GND2, VIN, A0, A1, A2, A3, A4, A5, ICSP_MISO, ICSP_VCC, ICSP_SCK, ICSP_MOSI, ICSP_RST, ICSP_GND`

## Markings & Polarity
- Operates natively at **5V logic** (unique among 32-bit Arm MCUs). `A0` doubles as a true 12-bit `DAC`, and `VIN` supports `6V–24V` via buck converter.

## Uncertainties & Simplifications
- Simplified RA4M1 behavioral model aligns core digital/PWM/ADC channels with the shared sketch runner; the ESP32-S3 Wi-Fi/BLE bridge and CAN/12×8 LED matrix pixels are represented visually/behaviorally. (Auxiliary `JOFF` / `Qwiic` header noted in docs; omitted from edge pins to maintain clean Uno shield footprint.)
