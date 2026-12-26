# PZEM-004T v3 Energy Monitor — LV Sandbox (`pzem004t-meter`)
- **Part ID:** `pzem004t-meter`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Peacefair PZEM-004T v3.0 TTL UART Power & Energy Monitor (`Low-Voltage Sandbox`)
- **Sources:**
  - PZEM-004T v3 Reference: https://innovatorsguru.com/pzem-004t-v3/
## Physical Body & Dimensions
- Green opto-isolated TTL meter board with CT coil port, 4-pin UART header (`V5, RX, TX, GND`), and 2 low-voltage sense terminals (`V_IN1, V_IN2`).
## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `v5, rx, tx, gnd, ac_in1, ac_in2`
## Uncertainty & Model Notes
- **SAFETY WARNING (LOW VOLTAGE ONLY):** Strictly simulated in low-voltage (`<= 24V`) bench mode; never test bare mains voltages on student breadboards! Modbus-RTU frames simplified.
