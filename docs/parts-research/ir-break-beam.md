# IR Break-Beam 5mm Emitter & Receiver Pair (`ir-break-beam`)
- **Part ID:** `ir-break-beam`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Adafruit 5mm IR Break Beam Sensor Set (`3.3V–5V`, Open-Collector `OUT` Receiver)
- **Sources:**
  - Adafruit IR Break Beam Guide: https://learn.adafruit.com/ir-breakbeam-sensors
## Physical Body & Dimensions
- Paired 5mm IR LED emitter (`TX+ Red, TX- Black`) + phototransistor open-collector receiver (`RX_VCC Red, RX_GND Black, RX_OUT White`).
## Pin Count & Order
- **Pin Count:** `5`
- **Pin Order:** `tx_vcc, tx_gnd, rx_vcc, rx_gnd, rx_out`
## Uncertainty & Model Notes
- Open-collector `RX_OUT` sinks LOW when beam is **broken** and pulls HIGH via pull-up when **intact** (`beamBroken` property in MNA!).
