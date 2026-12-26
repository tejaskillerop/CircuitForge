# W25Q32JV SPI NOR Flash Module (`flash-w25q32`)
- **Part ID:** `flash-w25q32`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Winbond W25Q32JV 32Mbit (4MB) 3.3V SPI NOR Flash Breakout (`2.7V–3.6V`)
- **Sources:**
  - Winbond W25Q32JV Datasheet: https://www.winbond.com/hq/product/code-storage-flash-memory/serial-nor-flash/
## Physical Body & Dimensions
- 15 × 14 mm compact blue breakout PCB with 8-pin SOIC W25Q32JV IC and 6-pin SPI header (`VCC, GND, CS, CLK, DI, DO`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `vcc, gnd, cs, clk, di, do`
## Uncertainty & Model Notes
- Strictly `2.7V–3.6V` supply & SPI logic (connecting 5V damages the IC). SPI Flash read/write pages modeled cleanly via supply & checker rules.
