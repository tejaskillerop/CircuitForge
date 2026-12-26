# LSM6DS3 6-Axis IMU (`lsm6ds3`)

- **Part ID:** `lsm6ds3`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** STMicroelectronics LSM6DS3 / LSM6DS3TR-C 3D Accelerometer & 3D Gyroscope Breakout
- **Sources:**
  - ST LSM6DS3 Datasheet: https://www.st.com/resource/en/datasheet/lsm6ds3.pdf

## Physical Body & Dimensions
- **Body Shape:** 25 × 18 mm red SparkFun/ST breakout PCB with LGA-14 MEMS sensor and 8 I2C/SPI + interrupt pins.

## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `vin, gnd, sda, scl, sdo, cs, int1, int2`

## Uncertainty & Model Notes
- Default I2C address `0x6A`/`0x6B`; supports SPI when `CS` pulled low. Simplified inertial slider model.
