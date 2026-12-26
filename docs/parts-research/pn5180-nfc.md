# PN5180 Multi-Protocol ISO15693 NFC Reader (`pn5180-nfc`)
- **Part ID:** `pn5180-nfc`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** NXP PN5180 High-Power ISO14443 / ISO15693 NFC Frontend (`5V RF + 3.3V SPI`, `BUSY` Handshake)
- **Sources:**
  - NXP PN5180 Datasheet: https://www.nxp.com/docs/en/data-sheet/PN5180A0XX-C1-C2.pdf
## Physical Body & Dimensions
- Blue PCB with etched planar 13.56MHz NFC loop coil, PN5180 QFN, and 9-pin SPI header (`VCC_5V, V3_3, GND, RST, NSS, MOSI, MISO, SCK, BUSY`).
## Pin Count & Order
- **Pin Count:** `9`
- **Pin Order:** `vcc_5v, v3_3, gnd, rst, nss, mosi, miso, sck, busy`
## Uncertainty & Model Notes
- Requires **5V** for RF coil transmitter AND **3.3V** logic rail (SPI lines are NOT 5V tolerant!).
