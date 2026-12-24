export interface PartTeachingGuide {
  id: string;
  title: string;
  howItWorks: string;
  pinsSummary: string;
  typicalRatings: string;
  commonMistakes: string;
  realWorldUpgrades: [string, string, string];
}

export const TEACHING_GUIDES: Record<string, PartTeachingGuide> = {
  'temperature-sensor': {
    id: 'temperature-sensor',
    title: 'Analog Temperature Sensor (LM35 / TMP36 / Thermistor)',
    howItWorks:
      'Outputs an analog voltage proportional to ambient temperature (e.g., 10 mV/°C on an LM35/TMP36, or via a thermistor voltage divider) that the Arduino ADC reads on A0–A5.',
    pinsSummary: 'VCC (power), VOUT (analog signal to A0), and GND (0V reference).',
    typicalRatings: '2.7V–5.5V supply; ~0.1V–2.0V output (~0°C to 100°C).',
    commonMistakes:
      'Swapping VCC and GND heats up the sensor rapidly; forgetting common GND causes erratic ADC readings.',
    realWorldUpgrades: [
      'Baby Room Comfort Monitor: trigger a gentle amber LED & buzzer alert if room temperature leaves 20–24°C.',
      'Greenhouse Overheat Fan Controller: drive a cooling DC motor via an L293D driver when temp crosses 30°C.',
      'Cold-Chain / Medicine Fridge Logger: log Serial timestamps and alarm when a cooler rises above safe threshold.',
    ],
  },
  led: {
    id: 'led',
    title: 'Light-Emitting Diode (LED)',
    howItWorks:
      'A semiconductor PN junction that emits light when forward-biased above its threshold voltage (Vf). Once above Vf, current rises steeply unless limited by a resistor.',
    pinsSummary: 'Anode (+) connects toward higher voltage; Cathode (-) connects toward GND.',
    typicalRatings: 'Vf ~2.0V (Red), ~2.2V (Green), ~3.0V (Blue/White); safe continuous current ~20 mA (max 30 mA).',
    commonMistakes:
      'Connecting an LED straight across a battery or 5V rail with no resistor — it pops almost instantly!',
    realWorldUpgrades: [
      'Medicine Pillbox Reminder: pulse a warm alert LED at scheduled hours until a push button confirms the dose.',
      'Water Tank Level Indicator: illuminate green/amber/red LEDs as sensor levels cross safe thresholds.',
      'Desk Focus Pomodoro Beacon: softly fade PWM brightness from teal/blue to amber when break time arrives.',
    ],
  },
  resistor: {
    id: 'resistor',
    title: 'Resistor',
    howItWorks:
      'Opposes electric current linearly following Ohm’s Law (V = I · R), protecting LEDs, setting transistor base current, and dividing voltages.',
    pinsSummary: 'Non-polarized Terminal A and Terminal B (works in either orientation).',
    typicalRatings: 'Standard through-hole resistors are rated for 0.25W (1/4 W) power dissipation (P = V · I).',
    commonMistakes:
      'Using a resistance too low for high-voltage LEDs or ignoring P = I²R wattage limits on low-ohm loads.',
    realWorldUpgrades: [
      'Voltage Divider Battery Monitor: scale a 9V–12V battery safely below 5V to track charge on Arduino A0.',
      'LDR / Thermistor Bridge: pair a known resistor with a light or temp sensor to measure environment changes.',
      'Current-Sense Shunt: measure voltage across a small resistor to detect motor stall before damage.',
    ],
  },
  potentiometer: {
    id: 'potentiometer',
    title: 'Potentiometer (Variable Voltage Divider)',
    howItWorks:
      'A 3-terminal resistive track with a sliding wiper. Across outer pins 1 and 2 it forms a fixed resistor; the wiper taps a smooth voltage between Terminal 1 and Terminal 2.',
    pinsSummary: 'Terminal 1 (e.g. GND), Wiper (variable output to A0 or load), Terminal 2 (e.g. 5V).',
    typicalRatings: 'Typically 10 kΩ total; safe analog divider voltage 0–5V for microcontroller ADCs.',
    commonMistakes:
      'Wiring 5V to Wiper and GND to Terminal 1 — turning the knob to 0% creates a dead short!',
    realWorldUpgrades: [
      'Plant Soil Moisture Threshold Dial: adjust the dryness trigger point on a plant watering alarm.',
      'Baby Room Nightlight Dimmer: smoothly control PWM LED brightness via Arduino A0 and D9.',
      'Precision Thermostat Dial: set a custom target temperature threshold for a cooling fan controller.',
    ],
  },
  'push-button': {
    id: 'push-button',
    title: 'Tactile Push Button',
    howItWorks:
      'Momentary SPST mechanical switch that bridges its two terminals only while pressed.',
    pinsSummary: 'Pin 1 and Pin 2 — connect one side to GND and the other to a pin configured with INPUT_PULLUP.',
    typicalRatings: 'Low-current signal switching (up to ~50 mA DC); ~0.05Ω when closed.',
    commonMistakes:
      'Leaving an input pin floating when the button is open — always use INPUT_PULLUP or an external 10 kΩ pull-down resistor.',
    realWorldUpgrades: [
      'Crosswalk Pedestrian Signal: trigger a safe timed sequence with warning blink before crossing.',
      'Emergency Machine Stop Latch: cut motor driver EN1 immediately and sound a safety buzzer.',
      'Door / Window Intrusion Contact: alert via Serial & buzzer whenever a door sensor opens.',
    ],
  },
  'toggle-switch': {
    id: 'toggle-switch',
    title: 'SPST Toggle Switch',
    howItWorks:
      'A latching mechanical switch that stays open or closed until flipped again.',
    pinsSummary: 'Common and Switched terminals placed in series with a power rail or control signal.',
    typicalRatings: 'Handles general DC switching; ~0.05Ω closed resistance.',
    commonMistakes:
      'Connecting the switch directly across + and - of a battery instead of in series with the load (creates a short when closed!).',
    realWorldUpgrades: [
      'Master Arming Safety Switch: isolate motor power (VCC2) while testing microcontroller logic safely.',
      'Night-Mode Mute Switch: silence an alarm buzzer while keeping status LED alerts active.',
      'Dual-Mode Rover Selector: switch between manual speed control and autonomous sensor mode.',
    ],
  },
  'dc-motor': {
    id: 'dc-motor',
    title: 'Brushed DC Motor',
    howItWorks:
      'Converts DC electrical energy into rotation using magnetic coils. Speed scales with applied voltage, and reversing polarity reverses spin direction.',
    pinsSummary: 'Terminal A (+) and Terminal B (-) — inductive coil winding (~15–30 Ω DC resistance).',
    typicalRatings: '3V–12V hobby motors typically draw 150–500 mA under load (well above a 40 mA Arduino pin!).',
    commonMistakes:
      'Driving a DC motor straight from an Arduino pin — high current and inductive kickback spikes can damage the chip.',
    realWorldUpgrades: [
      'Automated Plant Watering Pump: switch a 9V pump on for 5 seconds when soil sensor reading drops.',
      'Smart Greenhouse Cooling Fan: spin proportionally faster with PWM as temperature rises.',
      'Autonomous Corridor Rover: drive dual motors bidirectionally through an L293D H-bridge.',
    ],
  },
  l293d: {
    id: 'l293d',
    title: 'L293D Dual H-Bridge Motor Driver',
    howItWorks:
      'Uses four internal power transistors per channel to steer high motor current from VCC2 using low-current 5V logic signals (EN1, IN1, IN2) from a microcontroller.',
    pinsSummary: 'VCC1 (5V logic), VCC2 (motor battery), GND, EN1 (PWM speed), IN1/IN2 (direction), OUT1/OUT2 (motor).',
    typicalRatings: 'VCC1: 5V; VCC2: 4.5V–36V; up to 600 mA continuous per channel (~1.2V internal H-bridge drop).',
    commonMistakes:
      'Forgetting to share a common GND between Arduino and the motor battery, or leaving EN1 unconnected.',
    realWorldUpgrades: [
      'Smart Motorized Window Blinds: open at sunrise and close at dusk using an analog light sensor.',
      'Automated Pet Feeder Dispensing Auger: run motor forward briefly on a timer, then reverse slightly to unjam.',
      'Line-Following Lab Delivery Cart: use two channels with PWM speed steering.',
    ],
  },
  'npn-transistor': {
    id: 'npn-transistor',
    title: 'NPN Transistor (2N2222)',
    howItWorks:
      'Acts as an electronic valve: a small Base-Emitter current (above ~0.7V) lets a much larger Collector-Emitter current flow (Ic ≈ β · Ib).',
    pinsSummary: 'Collector (C to load), Base (B through a ~1 kΩ resistor to control signal), Emitter (E to GND).',
    typicalRatings: 'Vbe(on) ≈ 0.7V; gain β ≈ 100; max collector current ~600 mA.',
    commonMistakes:
      'Driving the Base directly from 5V or 9V without a base resistor — Base-Emitter is a 0.7V diode and will overcurrent immediately.',
    realWorldUpgrades: [
      'Automatic Porch Nightlight: turn on a bright LED array automatically when a light sensor drops.',
      'Loud Piezo / Relay Driver: amplify a microcontroller signal to switch higher-current actuators.',
      'Water Leak Buzzer Amplifier: detect tiny moisture conductivity at the base to sound an alarm.',
    ],
  },
  'arduino-uno': {
    id: 'arduino-uno',
    title: 'Arduino Uno (ATmega328P)',
    howItWorks:
      '8-bit 16 MHz microcontroller running setup() once and loop() continuously. Reads digital/analog sensors and drives outputs, PWM, and Serial telemetry.',
    pinsSummary: '5V/3.3V/GND power rails, D2–D13 digital I/O (~marked pins support PWM), and A0–A2 10-bit ADC inputs.',
    typicalRatings: '5V logic; absolute max 40 mA per GPIO pin (recommend ≤ 20 mA). ADC maps 0–5V to 0–1023.',
    commonMistakes:
      'Powering motors directly from GPIO pins or omitting a common GND wire to external sensors/batteries.',
    realWorldUpgrades: [
      'Plant Watering & Moisture Station: read soil sensor on A0, log moisture over Serial, and trigger pump via L293D.',
      'Smart Baby Room Monitor: combine temperature threshold alerts, nightlight PWM dimming, and mute switch.',
      'Interactive Lab Power Bench Monitor: display voltage/current telemetry over Serial with overload alarm.',
    ],
  },
  capacitor: {
    id: 'capacitor',
    title: 'Electrolytic Capacitor',
    howItWorks:
      'Stores charge on internal plates separated by an insulator, smoothing supply voltage dips and setting RC timing intervals.',
    pinsSummary: 'Polarized Positive (+) and Negative (-) leads.',
    typicalRatings: 'Observe max voltage rating (e.g. 16V or 25V) — keep supply well below rated voltage.',
    commonMistakes:
      'Installing polarized electrolytic capacitors backwards or exceeding their voltage rating.',
    realWorldUpgrades: [
      'Motor Noise Filter: place across VCC2 and GND to absorb brush spikes from a DC motor.',
      'Soft Power-Hold Timer: keep a warning LED glowing briefly after power loss.',
      'RC Debounce Filter: smooth noisy mechanical button bounces before reading on a digital pin.',
    ],
  },
  buzzer: {
    id: 'buzzer',
    title: 'Piezo Buzzer',
    howItWorks:
      'Uses a piezoelectric crystal that vibrates audibly when energized above ~2V DC.',
    pinsSummary: 'Positive (+) and Negative (-) terminals.',
    typicalRatings: '3V–12V DC operation, ~20–40 mA draw.',
    commonMistakes:
      'Applying >12V directly or forgetting a transistor driver when using higher-power sirens.',
    realWorldUpgrades: [
      'Baby Room / Freezer Over-Temp Alarm: beep immediately when temperature drifts out of range.',
      'Plant Moisture Reminder: chime gently until the soil sensor detects watering.',
      'Ultrasonic / Proximity Parking Alert: beep faster as distance shrinks.',
    ],
  },
  servo: {
    id: 'servo',
    title: 'Micro Servo (SG90)',
    howItWorks:
      'Contains a DC motor, gearbox, and feedback potentiometer that rotates its horn to a target angle (0°–180°) set by PWM pulses.',
    pinsSummary: 'SIG (PWM pin e.g. D9), VCC (5V — never 9V!), and GND.',
    typicalRatings: '4.8V–6.0V supply; up to ~500 mA peak torque current.',
    commonMistakes:
      'Connecting a 9V battery to the servo VCC pin — exceeds the 6.5V limit and damages control electronics.',
    realWorldUpgrades: [
      'Smart Pet Feeder Gate: rotate open 90° on button or timer trigger, then close cleanly.',
      'Sun-Tracking Solar Panel Tilt: adjust angle from analog light sensor readings.',
      'Automated Valve / Plant Dripper: open water tubing only when soil reads dry.',
    ],
  },
  battery: {
    id: 'battery',
    title: 'DC Battery',
    howItWorks:
      'Electrochemical voltage source with a nominal voltage (e.g. 9V) and real internal resistance (~1.5 Ω) that causes terminal voltage to sag under heavy loads.',
    pinsSummary: 'Positive (+) higher potential and Negative (-) return.',
    typicalRatings: '1.5V–24V configurable; internal resistance limits short-circuit current to a few amps.',
    commonMistakes:
      'Shorting + directly to - with no resistor or load, or wiring 9V straight to 5V-only parts like servos.',
    realWorldUpgrades: [
      'Portable Sensor Node: power an Arduino + transistor-switched alarm safely from an external pack.',
      'Dual-Supply Motor Rig: keep noisy 9V motor power on VCC2 separate from 5V logic on VCC1.',
      'Battery-Low Indicator: monitor divided battery voltage on A0 and light an amber warning LED.',
    ],
  },
  'usb-power': {
    id: 'usb-power',
    title: 'USB 5V Supply',
    howItWorks: 'Provides a clean, regulated 5.0V (or 3.3V) DC rail up to 500 mA.',
    pinsSummary: 'VBUS (+5V) and GND (0V).',
    typicalRatings: '5.0V regulated; 500 mA USB 2.0 budget.',
    commonMistakes: 'Drawing more than 500 mA with stalled DC motors.',
    realWorldUpgrades: [
      'USB Desk Air-Quality / Temp Monitor: steady 5V sensor telemetry.',
      'USB Nightlight Controller: PWM-dimmed ambient LED lamp.',
      'Portable Logic Tester: 5V probe supply for testing gates and ICs.',
    ],
  },
  ground: {
    id: 'ground',
    title: 'Ground (GND — 0V Reference)',
    howItWorks:
      'Defines the shared 0V reference node so Kirchhoff’s Voltage Law holds across batteries, microcontrollers, and ICs.',
    pinsSummary: 'Single GND terminal tied to all negative return rails.',
    typicalRatings: '0.00 V reference node.',
    commonMistakes:
      'Using two separate power supplies (like Arduino 5V and a 9V motor battery) without tying their GNDs together.',
    realWorldUpgrades: [
      'Star-Ground Motor Rig: keep noisy motor currents returning cleanly to common GND.',
      'Multi-Sensor Bus: give all analog sensors a single quiet 0V reference.',
      'H-Bridge Isolation: unite logic GND and motor supply GND safely.',
    ],
  },
  inductor: {
    id: 'inductor',
    title: 'Inductor',
    howItWorks:
      'Coiled wire storing energy in a magnetic field; resists rapid current changes (V = L · dI/dt).',
    pinsSummary: 'Coil Terminal A and Terminal B.',
    typicalRatings: 'Measured in mH; low DC resistance at steady state.',
    commonMistakes:
      'Switching an inductor off abruptly without a flyback diode — creates high voltage spikes.',
    realWorldUpgrades: [
      'LC Power Supply Filter: smooth motor ripple alongside a capacitor.',
      'Buck/Boost Energy Storage Demo: pair with a fast diode and switching transistor.',
      'Relay/Solenoid Protection Study: test flyback diode clamping safely.',
    ],
  },
  diode: {
    id: 'diode',
    title: 'Rectifier Diode (1N4007)',
    howItWorks:
      'Conducts current in one direction (Anode → Cathode) once forward voltage exceeds ~0.7V, and blocks reverse current.',
    pinsSummary: 'Anode (+) to Cathode (-) marked by the silver band.',
    typicalRatings: 'Vf ≈ 0.7V; rated up to 1A forward current.',
    commonMistakes:
      'Reversing the silver cathode band when placing a flyback protection diode across a motor (which shorts the supply!).',
    realWorldUpgrades: [
      'Reverse-Polarity Battery Guard: protect an Arduino project if a battery is plugged in backwards.',
      'Motor Flyback Clamp: place reverse-biased across a DC motor driven by an NPN transistor.',
      'OR-ing Backup Battery: seamlessly switch from USB 5V to battery backup on power loss.',
    ],
  },
  'timer-555': {
    id: 'timer-555',
    title: 'NE555 Timer IC',
    howItWorks:
      'Classic analog/digital timer using internal comparators at 1/3 VCC and 2/3 VCC to generate delays, pulses, or oscillations without code.',
    pinsSummary: 'VCC (8), GND (1), TRIG (2), OUT (3), RESET (4), CTRL (5), THRES (6), DISCH (7).',
    typicalRatings: '4.5V–16V supply; OUT can source/sink up to 200 mA.',
    commonMistakes:
      'Exceeding 16V on VCC or forgetting to tie VCC and GND.',
    realWorldUpgrades: [
      'Hardware Watchdog Alarm: sound a buzzer automatically if a microcontroller stops pulsing.',
      'PWM Motor Speed Pulser: vary DC motor speed using a potentiometer with zero code.',
      'Touch-Activated Stairway Delay: keep a hallway LED lit for 30 seconds after tap.',
    ],
  },
};

export function findTeachingGuideForQuery(query: string): PartTeachingGuide | null {
  const q = query.toLowerCase();
  if (q.includes('temp') || q.includes('lm35') || q.includes('tmp36') || q.includes('thermistor') || q.includes('sensor')) {
    return TEACHING_GUIDES['temperature-sensor'];
  }
  if (TEACHING_GUIDES[q]) return TEACHING_GUIDES[q];
  for (const guide of Object.values(TEACHING_GUIDES)) {
    if (q.includes(guide.id.replace('-', ' ')) || q.includes(guide.title.toLowerCase())) {
      return guide;
    }
  }
  // Keyword shortcuts
  if (q.includes('led')) return TEACHING_GUIDES.led;
  if (q.includes('resistor')) return TEACHING_GUIDES.resistor;
  if (q.includes('potentiometer') || q.includes('pot')) return TEACHING_GUIDES.potentiometer;
  if (q.includes('motor')) return TEACHING_GUIDES['dc-motor'];
  if (q.includes('l293') || q.includes('driver') || q.includes('h-bridge')) return TEACHING_GUIDES.l293d;
  if (q.includes('transistor') || q.includes('2n2222') || q.includes('npn')) return TEACHING_GUIDES['npn-transistor'];
  if (q.includes('arduino') || q.includes('uno')) return TEACHING_GUIDES['arduino-uno'];
  if (q.includes('button')) return TEACHING_GUIDES['push-button'];
  if (q.includes('switch')) return TEACHING_GUIDES['toggle-switch'];
  if (q.includes('servo')) return TEACHING_GUIDES.servo;
  if (q.includes('buzzer')) return TEACHING_GUIDES.buzzer;
  if (q.includes('555')) return TEACHING_GUIDES['timer-555'];
  if (q.includes('capacitor')) return TEACHING_GUIDES.capacitor;
  if (q.includes('diode')) return TEACHING_GUIDES.diode;
  if (q.includes('battery')) return TEACHING_GUIDES.battery;
  return null;
}
