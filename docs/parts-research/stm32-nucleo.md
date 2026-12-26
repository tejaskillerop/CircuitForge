# STM32 Nucleo-64 (`stm32-nucleo`)

- **Part ID:** `stm32-nucleo`
- **Status:** `new-added`
- **Datasheet / Reference:** STMicroelectronics `UM1724` STM32 Nucleo-64 Boards (`MB1136`, e.g., `NUCLEO-F401RE` / `F446RE`)
- **Sources:**
  - STMicroelectronics UM1724 User Manual: https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf

## Physical Body & Dimensions
- **Body Shape:** Iconic white-solder-mask STMicroelectronics `70 × 82.5 mm` Nucleo-64 PCB with breakaway top **ST-LINK/V2-1** programmer section (USB mini/micro port, B1 blue user push button, black B2 RESET button, 64-pin LQFP STM32 MCU center, dual Morpho silkscreen framing), and standard **Arduino Uno V3** female socket headers (`CN6, CN8, CN5, CN9`).

## Pin Count & Order
- **Pin Count:** `31`
- **Pin Order:** `D15_SCL, D14_SDA, AREF, GND_TOP, D13, D12, D11, D10, D9, D8, D7, D6, D5, D4, D3, D2, D1, D0, IOREF, RESET, 3V3, 5V, GND, GND2, VIN, A0, A1, A2, A3, A4, A5`
- **Header Mapping:** Authentic UM1724 Arduino Uno V3 expansion headers (`CN5`: `D8..D15 + GND + AREF`, `CN9`: `D0..D7`, `CN6`: `IOREF, RESET, +3V3, +5V, GND, GND, VIN`, `CN8`: `A0..A5`).

## Markings & Polarity
- Natively **3.3V** logic (`IOREF = 3.3V`). Most digital pins are `FT` (5V-tolerant) EXCEPT analog pins (`A0–A5`)! Simplified behavioral MCU model.
