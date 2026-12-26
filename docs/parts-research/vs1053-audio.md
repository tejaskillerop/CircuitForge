# VS1053B MP3/OGG SPI Audio Decoder Breakout (`vs1053-audio`)
- **Part ID:** `vs1053-audio`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** VLSI Solution VS1053B Ogg Vorbis / MP3 / AAC / MIDI SPI Audio Codec Module
- **Sources:**
  - VLSI VS1053B Datasheet: https://www.vlsi.fi/fileadmin/datasheets/vs1053.pdf
## Physical Body & Dimensions
- Red/blue breakout PCB with 48-LQFP VS1053B codec, 12.288MHz crystal, 3.5mm TRS jack, and 9-pin SPI control header (`VCC, GND, SCK, MOSI, MISO, XCS, XDCS, DREQ, XRST`).
## Pin Count & Order
- **Pin Count:** `9`
- **Pin Order:** `vcc, gnd, sck, mosi, miso, xcs, xdcs, dreq, xrst`
## Uncertainty & Model Notes
- Dual SPI chip-select lines (`XCS` control vs `XDCS` audio stream) + `DREQ` flow control handshake modeled at simplified SPI bus level.
