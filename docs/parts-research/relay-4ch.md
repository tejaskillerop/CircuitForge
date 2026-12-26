# 4-Channel 5V Optocoupled Relay Module (`relay-4ch`)

- **Part ID:** `relay-4ch`
- **Status:** `new-added`
- **Datasheet / Reference:** 4-Channel 5V Active-LOW Optocoupler Relay Board (4× Songle `SRD-05VDC-SL-C` + 4× `PC817`)
- **Sources:**
  - SainSmart / Songle 4-Ch 5V Relay Board Guide: https://components101.com/switches/5v-four-channel-relay-module-pinout-features-working-datasheet

## Physical Body & Dimensions
- **Body Shape:** Matte navy/blue PCB (`75 × 55 mm`) carrying **4 vivid cobalt-blue Songle SRD-05VDC cubes** lined cleanly above **4 green 3-pin screw terminal blocks** (`NO, COM, NC` per channel with slotted brass screws), 4 red LED status lamps, 4 black DIP-4 PC817 optocouplers, yellow `JD-VCC ↔ VCC` jumper cap, and a 6-pin logic header (`GND, IN1, IN2, IN3, IN4, VCC`).

## Pin Count & Order
- **Pin Count:** `14`
- **Pin Order:** `gnd, in1, in2, in3, in4, vcc, com1, no1, com2, no2, com3, no3, com4, no4`
- **Notes:** Exposed `NO + COM` switch terminals for all 4 channels plus full `GND, IN1..IN4, VCC` control header (`NC` omitted to fit standard canvas height cleanly; channels are Active-LOW `< 2V` at `INx` when powered at `5V`).
