# VL53L0X Time-of-Flight Laser Distance (`vl53l0x`)

- **Part ID:** `vl53l0x`
- **Status:** `new-added`
- **Datasheet / Reference:** STMicroelectronics VL53L0X Time-of-Flight (ToF) Ranging Sensor Module (Purple GY-530 Breakout)
- **Sources:**
  - ST VL53L0X Datasheet: https://www.st.com/resource/en/datasheet/vl53l0x.pdf

## Physical Body & Dimensions
- **Body Shape:** Deep violet/purple breakout PCB (`25 × 10.5 mm` scaled neatly for canvas readability) with two side mounting tabs, centered tiny ceramic Optical LGA-12 **940nm VCSEL emitter + SPAD receiver** dual window in a metal cap, XC6206 2.8V LDO, level-shift FETs, and 6-pin single-row header.

## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `vcc, gnd, scl, sda, gpio1, xshut`

## Markings & Polarity
- Accepts `2.8V–5.5V` on `VCC`. Range `30 mm – 2000 mm` configurable via inspector slider; `XSHUT` (active LOW) disables output, I2C address `0x29` (simplified I2C register simulation).
