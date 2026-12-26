# Arduino Uno R3 (`arduino-uno`)

- **Part ID:** `arduino-uno`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Arduino Uno R3 Official Schematic & Datasheet (`SKU: A000066`, ATmega328P-PU DIP-28 + ATmega16U2 USB-UART)
- **Sources:**
  - Arduino Docs A000066 Datasheet: https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf
  - Arduino Uno R3 Pinout & Hardware Reference: https://docs.arduino.cc/hardware/uno-rev3/

## Physical Body & Dimensions
- **Body Shape:** Iconic asymmetric teal-blue rectangular PCB (`68.6 mm × 53.4 mm`) with chamfered right nose steps (`4` M3 mounting holes).
- **Key Features:** Silver USB Type-B square receptacle top-left, black DC 2.1 mm barrel jack bottom-left, DIP-28 socketed ATmega328P-PU MCU bottom-right, 16 MHz HC-49S crystal resonator, ATmega16U2 QFN USB bridge near USB jack, red/orange tactile RESET pushbutton top-left, ON/L/TX/RX SMD LEDs, and 6-pin ICSP headers.

## Pin Count & Order
- **Pin Count:** `37`
- **Pin Order:** `SCL, SDA, AREF, GND_TOP, D13, D12, D11, D10, D9, D8, D7, D6, D5, D4, D3, D2, D1, D0, IOREF, RESET, 3V3, 5V, GND, GND2, VIN, A0, A1, A2, A3, A4, A5, ICSP_MISO, ICSP_VCC, ICSP_SCK, ICSP_MOSI, ICSP_RST, ICSP_GND`
- **Header Layout & Spacing:** `2.54 mm` (`0.1"`) female headers:
  - **Top Digital/I2C:** `SCL, SDA, AREF, GND, D13, D12, ~11, ~10, ~9, 8` (10-pin) + standard Uno offset gap + `7, ~6, ~5, 4, ~3, 2, 1(TX), 0(RX)` (8-pin)
  - **Bottom Power & Analog:** `NC (unpopulated slot), IOREF, RESET, 3V3, 5V, GND, GND, VIN` (8-pin) + `A0, A1, A2, A3, A4, A5` (6-pin)
  - **Right Edge 2×3 ICSP:** `MISO (1), 5V (2), SCK (3), MOSI (4), RESET (5), GND (6)` (modeled along right edge pins for single-layer wire access).

## Markings & Polarity
- Logic level: **5V** (`20 mA` recommended, `40 mA` absolute max per GPIO). PWM pins marked `~` (`3, 5, 6, 9, 10, 11`). `A4=SDA`, `A5=SCL` silkscreen equivalence.

## Uncertainties & Simplifications
- `avr8js` executes real ATmega328P machine code for core digital/PWM/ADC/UART pins; USB-to-serial firmware on ATmega16U2 is abstracted to the UART Serial Monitor channel.
