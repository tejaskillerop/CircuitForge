# 2.2-inch Resistive Flex Bend Sensor (`flex-sensor`)
- **Part ID:** `flex-sensor`
- **Model Quality:** `Full`
- **Datasheet / Reference:** Spectra Symbol FS-L-0055-253-ST 2.2" Variable Resistance Flex Sensor (`~25kΩ Flat → 110kΩ Bent`)
- **Sources:**
  - Spectra Symbol Flex Sensor Datasheet: https://cdn.sparkfun.com/datasheets/Sensors/ForceFlex/FLEX%20SENSOR%20DATA%20SHEET%202014.pdf
## Physical Body & Dimensions
- Thin flexible amber polyimide strip (`55mm`) with printed carbon-ink resistor bars and 2 crimp solder pins (`PIN1, PIN2`).
## Pin Count & Order
- **Pin Count:** `2`
- **Pin Order:** `pin1, pin2`
## Uncertainty & Model Notes
- Non-polarized variable resistor (`25kΩ` at `0°` flat up to `110kΩ` at `90°` bend) solved directly inside MNA! Pair with a `22kΩ–47kΩ` pull-down divider to read via ADC.
