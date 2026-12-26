# Benewake TF-Luna 8m LiDAR (`tf-luna`)
- **Part ID:** `tf-luna`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Benewake TF-Luna Single-Point Solid-State ToF LiDAR (`0.2m–8m`, UART/I2C, 5V Power / 3.3V Logic)
- **Sources:**
  - Benewake TF-Luna Datasheet: https://www.waveshare.com/w/upload/a/a3/TF-Luna_Datasheet.pdf
## Physical Body & Dimensions
- Compact 35 × 21 mm dark optical PCB housing dual collimating IR emitter + avalanche photodiode lenses and 6-pin JST connector.
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `vcc, rxd, txd, gnd, cfg, io`
## Uncertainty & Model Notes
- `VCC` requires 3.7–5.2V (~70 mA typ), while `RXD/SDA` and `TXD/SCL` use **3.3V logic**. Pin 5 (`cfg`) selects I2C when pulled to GND.
