# ENC28J60 SPI Ethernet Module (`enc28j60-ethernet`)
- **Part ID:** `enc28j60-ethernet`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Microchip ENC28J60 10BASE-T Stand-Alone Ethernet Controller Module (`3.3V`, 10-pin SPI Header)
- **Sources:**
  - Microchip ENC28J60 Datasheet: https://ww1.microchip.com/downloads/en/devicedoc/39662c.pdf
## Physical Body & Dimensions
- Blue 50 × 35 mm Ethernet PCB with HanRun HR911105A RJ45 jack, ENC28J60 28-pin IC, 25MHz crystal, and 2×5-pin SPI header (`VCC_3V3, GND, CS, SI, SO, SCK, RST, INT, CLKOUT, WOL`).
## Pin Count & Order
- **Pin Count:** `10`
- **Pin Order:** `v3_3, gnd, cs, si, so, sck, rst, int, clkout, wol`
## Uncertainty & Model Notes
- Some bare boards omit an onboard 5V→3.3V regulator so supply defaults to `3.3V max`; SPI lines are 5V-tolerant inputs on Microchip silicon, outputs are 3.3V. Ethernet frames abstracted.
