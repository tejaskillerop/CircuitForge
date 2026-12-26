# W5500 USR-ES1 Hardware TCP/IP SPI Ethernet (`w5500-ethernet`)
- **Part ID:** `w5500-ethernet`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** WIZnet W5500 Hardwired TCP/IP SPI Ethernet Module (`USR-ES1`, `3.3V`, `MOSI, MISO, SCLK, CS, RST, INT`)
- **Sources:**
  - WIZnet W5500 Datasheet: https://docs.wiznet.io/Product/iEthernet/W5500/datasheet
## Physical Body & Dimensions
- Green USR-ES1 PCB with RJ45 MagJack, W5500 48-LQFP, 25MHz crystal, and dual 6-pin SPI headers (`8` active signals modeled cleanly: `VCC_3V3, GND, MOSI, MISO, SCLK, CS, RST, INT`).
## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `v3_3, gnd, mosi, miso, sclk, cs, rst, int`
## Uncertainty & Model Notes
- Strictly `3.3V` power rail (some larger shield versions include 5V LDO, bare USR-ES1 requires 3.3V!); TCP/IP stack abstracted cleanly.
