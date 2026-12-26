# STM32F411 Black Pill (`stm32-black-pill`)

- **Part ID:** `stm32-black-pill`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** WeAct Studio STM32F411CEU6 Black Pill v3.x (ARM Cortex-M4 100MHz + USB-C)
- **Sources:**
  - STM32-base / STM32F411 Datasheet: https://stm32-base.org/boards/STM32F411CEU6-WeAct-Black-Pill-V2.0.html

## Physical Body & Dimensions
- **Body Shape:** 52.8 × 20.8 mm matte-black PCB with USB-C port, 25MHz + 32.768kHz crystals, BOOT0/NRST/KEY tactile switches, and dual 20-pin headers.

## Pin Count & Order
- **Pin Count:** `40`
- **Pin Order:** `VB, C13, C14, C15, R, A0, A1, A2, A3, A4, A5, A6, A7, B0, B1, B2, B10, 3V3, GND1, 5V, B12, B13, B14, B15, A8, A9, A10, A11, A12, A15, B3, B4, B5, B6, B7, B8, B9, 5V2, GND2, 3V3_2`

## Uncertainty & Model Notes
- 3.3V nominal core/ADC; many `FT` digital pins on STM32F411 are 5V tolerant except `ADC/OSC` pins (`PA0..PB1`, `PC13..PC15`), so simplified checker treats board as 3.3V-safe default.
