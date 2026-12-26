# Arduino Uno R4 Minima (`arduino-uno-r4-minima`)

- **Part ID:** `arduino-uno-r4-minima`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Arduino Uno R4 Minima (ABX00080, Renesas RA4M1 Cortex-M4 48 MHz)
- **Sources:**
  - Arduino Docs ABX00080 Pinout: https://docs.arduino.cc/hardware/uno-r4-minima/

## Physical Body & Dimensions
- **Body Shape:** Classic Arduino Uno R3 68.6 × 53.4 mm dark teal/slate PCB with USB-C port, DC barrel jack, 4 mounting holes, and 2×3 ICSP header (no ESP32-S3 module or LED matrix).

## Pin Count & Order
- **Pin Count:** `37`
- **Pin Order:** `SCL, SDA, AREF, GND_TOP, D13, D12, D11, D10, D9, D8, D7, D6, D5, D4, D3, D2, D1, D0, IOREF, RESET, 3V3, 5V, GND, GND2, VIN, A0, A1, A2, A3, A4, A5, ICSP_MISO, ICSP_VCC, ICSP_SCK, ICSP_MOSI, ICSP_RST, ICSP_GND`

## Uncertainty & Model Notes
- 5V native logic; A0 also serves as 12-bit DAC output. Simplified runtime maps GPIO/PWM/ADC to the shared Arduino engine; CAN & SWD pad signals are documented only.
