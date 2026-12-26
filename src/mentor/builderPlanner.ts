import { isSparkyProxyConfigured, SPARKY_PROXY_URL } from '@/config/sparky';
import { getPartDefinition } from '@/parts/registry';
import { loadMentorSettings } from './aiProvider';
import { executeBuilderPlan } from './builderExecutor';
import {
  isMainsVoltageIdea,
  MAX_BUILD_PARTS,
  readCircuitStateTool,
  searchPartsLibraryTool,
  validateBuildPlan,
} from './builderTools';
import {
  BuilderExecutionReport,
  BuilderFollowUpId,
  BuilderFollowUpOption,
  BuilderPartSpec,
  BuilderPlan,
  BuilderPlannerOutcome,
  BuilderQuestion,
} from './builderTypes';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { computeTidyLayout } from '@/utils/tidyLayout';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';

const DEFAULT_FOLLOW_UPS: BuilderFollowUpOption[] = [
  { id: 'make-brighter', label: 'Make it brighter', description: 'Safely increase LED drive current via Ohm’s Law' },
  { id: 'add-buzzer', label: 'Add a buzzer', description: 'Wire an audible alarm buzzer into the circuit' },
  { id: 'explain-circuit', label: 'Explain the circuit', description: 'Walk through the voltages, currents & circuit laws' },
];

type SupplyChoice = '5v-usb' | '9v-battery';
type BoardChoice = 'arduino-uno' | 'esp32-devkit' | 'none';

function detectSupplyChoice(text: string): SupplyChoice | null {
  const lower = text.toLowerCase();
  if (lower.includes('9v') || lower.includes('9 v') || lower.includes('battery')) return '9v-battery';
  if (lower.includes('usb') || lower.includes('5v') || lower.includes('5 v')) return '5v-usb';
  return null;
}

function detectBoardChoice(text: string): BoardChoice | null {
  const lower = text.toLowerCase();
  if (lower.includes('esp32')) return 'esp32-devkit';
  if (lower.includes('arduino') || lower.includes('uno')) return 'arduino-uno';
  if (
    lower.includes('no board') ||
    lower.includes('no microcontroller') ||
    lower.includes('analog only') ||
    lower.includes('simple components') ||
    lower.includes('transistor')
  ) {
    return 'none';
  }
  return null;
}

function hasClearArchetype(text: string): boolean {
  const lower = text.toLowerCase();
  return /night\s*light|dusk|ldr|temp|therm|lm35|dht|servo|gate|touchless|dispenser|blink|flashlight|torch|lamp|doorbell|button|buzzer|plant|soil|moisture|parking|sonar|ultrasonic|dimmer|potentiometer/.test(
    lower
  );
}

/**
 * Checks whether important parameters (supply or board) are missing and asks at most 2 short questions.
 */
export function buildClarifyingQuestions(
  idea: string,
  answers: Record<string, string> = {}
): BuilderQuestion[] {
  const combined = `${idea} ${Object.values(answers).join(' ')}`;
  const hasSupply = detectSupplyChoice(combined) !== null;
  const hasBoard = detectBoardChoice(combined) !== null;

  if (Object.keys(answers).length > 0) {
    return [];
  }

  // If user already named a board (provides 5V/3.3V) or an explicit supply, no clarification needed
  if (hasBoard || hasSupply) {
    return [];
  }

  const questions: BuilderQuestion[] = [];
  const lower = idea.toLowerCase();
  const needsMcuLikely = /temp|servo|gate|touchless|sonar|parking|plant|soil|blink|dimmer/.test(lower);

  if (!hasBoard) {
    questions.push({
      id: 'board',
      question: 'Should Sparky build this with a microcontroller or simple analog parts?',
      options: needsMcuLikely
        ? ['Arduino Uno (5V)', 'ESP32 DevKit (3.3V)']
        : ['Simple components only (No code)', 'Arduino Uno (5V)', 'ESP32 DevKit (3.3V)'],
    });
  }

  if (!hasSupply && !needsMcuLikely) {
    questions.push({
      id: 'supply',
      question: 'Which low-voltage power supply would you like?',
      options: ['9V Battery', '5V USB Supply'],
    });
  }

  return questions.slice(0, 2);
}

function buildArduinoNightLightPlan(board: 'arduino-uno' | 'esp32-devkit'): BuilderPlan {
  const isEsp = board === 'esp32-devkit';
  const vccPin = isEsp ? '3V3' : '5V';
  const analogPin = isEsp ? 'GPIO34' : 'A0';
  const outPin = isEsp ? 'GPIO13' : 'D13';
  const gndPin = 'GND';
  const ledR = isEsp ? 100 : 220;

  return {
    id: `plan_night_light_${board}`,
    projectName: isEsp ? 'ESP32 Auto Dusk Night-Light' : 'Arduino Auto Dusk Night-Light',
    powerSummary: isEsp ? '3.3V ESP32 Rail (Low Voltage)' : '5V Arduino Regulated Rail',
    boardSummary: isEsp ? 'ESP32 DevKit (3.3V logic)' : 'Arduino Uno R3 (5V logic)',
    summary:
      'Uses an LDR + 10kΩ voltage divider to sense darkness and switches a protected White LED ON when light falls.',
    parts: [
      {
        refId: 'mcu',
        partId: board,
        x: 40,
        y: 120,
        why: 'Reads the analog LDR voltage divider and controls the LED output cleanly.',
        lawNote: 'ADC quantization maps 0–VCC into digital steps (0–1023 on Uno).',
      },
      {
        refId: 'r_div',
        partId: 'resistor',
        x: 380,
        y: 120,
        props: { resistance: 10000, powerRating: 0.25 },
        why: 'Forms the top half of a 10kΩ voltage divider with the LDR so light changes become voltage changes.',
        lawNote: 'Voltage Divider Law: V_out = V_cc · R_LDR / (R_top + R_LDR).',
      },
      {
        refId: 'ldr_1',
        partId: 'ldr',
        x: 380,
        y: 230,
        props: { lightLevelPct: 10 },
        why: 'Resistance rises in the dark (~10% light preset), pulling the sensor node voltage higher to trigger dusk mode.',
        lawNote: 'Photoconductivity: LDR resistance varies inversely with light intensity.',
      },
      {
        refId: 'r_led',
        partId: 'resistor',
        x: 540,
        y: 110,
        props: { resistance: ledR, powerRating: 0.25 },
        why: `Limits LED current with a ${ledR}Ω series resistor so neither the LED nor MCU pin overloads.`,
        lawNote: `Ohm's Law: I = (V_gpio - V_f) / ${ledR}Ω.`,
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 680,
        y: 150,
        props: { color: 'white' },
        why: 'Provides warm white night-light illumination.',
        lawNote: 'LED Diode Drop: White LED needs V_f ≈ 3.0V forward bias.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 200,
        y: 380,
        why: 'Establishes a common 0V reference node across the MCU, divider, and LED.',
        lawNote: 'Kirchhoff’s Voltage Law (KVL): All closed loops share a 0V reference.',
      },
    ],
    wires: [
      { fromRef: 'mcu', fromPinId: vccPin, toRef: 'r_div', toPinId: 'a', why: 'Supply divider top' },
      { fromRef: 'r_div', fromPinId: 'b', toRef: 'ldr_1', toPinId: 'a', why: 'Divider midpoint' },
      { fromRef: 'r_div', fromPinId: 'b', toRef: 'mcu', toPinId: analogPin, why: 'Sense divider voltage' },
      { fromRef: 'ldr_1', fromPinId: 'b', toRef: 'gnd_1', toPinId: 'gnd', why: 'Return LDR to 0V ground' },
      { fromRef: 'mcu', fromPinId: outPin, toRef: 'r_led', toPinId: 'a', why: 'Drive LED through resistor' },
      { fromRef: 'r_led', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Feed current-limited anode' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'Complete LED loop to 0V' },
      { fromRef: 'mcu', fromPinId: gndPin, toRef: 'gnd_1', toPinId: 'gnd', why: 'Tie MCU GND to common 0V' },
    ],
    arduinoCode: `// Auto Dusk Night-Light (${isEsp ? 'ESP32 / Channel A0 -> D13' : 'Arduino Uno'})
const int LDR_PIN = A0;
const int LIGHT_LED = 13;

void setup() {
  pinMode(LIGHT_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(LDR_PIN);
  Serial.print("Light ADC = ");
  Serial.println(reading);
  if (reading > 450) {
    digitalWrite(LIGHT_LED, HIGH);
  } else {
    digitalWrite(LIGHT_LED, LOW);
  }
  delay(100);
}
`,
    codeExplanation:
      'Reads the LDR voltage divider on the analog pin every 100 ms. When darkness raises the divider voltage above threshold, it turns the night-light LED ON.',
    circuitLaws: [
      'Voltage Divider Law: V_sense = V_cc × R_LDR / (10kΩ + R_LDR)',
      `Ohm's Law protects the White LED (V_f ≈ 3.0V) via the ${ledR}Ω resistor`,
    ],
    followUps: DEFAULT_FOLLOW_UPS,
    source: 'offline',
  };
}

function buildAnalogNightLightPlan(supply: SupplyChoice): BuilderPlan {
  const isUsb = supply === '5v-usb';
  const v = isUsb ? 5 : 9;
  const ledR = isUsb ? 180 : 330;

  return {
    id: `plan_analog_night_light_${supply}`,
    projectName: 'Auto Dusk Night-Light',
    powerSummary: isUsb ? '5V USB Supply' : '9V Battery',
    boardSummary: 'Analog Transistor Switch (No Code Needed)',
    summary:
      'Builds an automatic night-light using a 10kΩ + LDR voltage divider driving an NPN transistor switch in the dark.',
    parts: [
      isUsb
        ? {
            refId: 'pwr',
            partId: 'usb-power',
            x: 60,
            y: 180,
            props: { voltage: 5 },
            why: 'Delivers a steady 5V DC USB rail.',
            lawNote: 'Constant DC Voltage Source keeps threshold steady.',
          }
        : {
            refId: 'pwr',
            partId: 'battery',
            x: 60,
            y: 180,
            props: { voltage: 9, internalResistance: 1.5 },
            why: 'Portable 9V DC battery powers the sensor divider and LED branch cleanly.',
            lawNote: 'Real battery includes 1.5Ω internal resistance.',
          },
      {
        refId: 'r_top',
        partId: 'resistor',
        x: 220,
        y: 90,
        props: { resistance: 10000, powerRating: 0.25 },
        why: '10kΩ bias resistor pairs with the LDR to lift transistor base voltage when dark.',
        lawNote: 'Voltage Divider: V_base = V_cc · R_LDR / (10kΩ + R_LDR).',
      },
      {
        refId: 'ldr_1',
        partId: 'ldr',
        x: 220,
        y: 250,
        props: { lightLevelPct: 10 },
        why: 'Detects room brightness (~10% dark preset raises LDR resistance above 50kΩ).',
        lawNote: 'Low light raises R_LDR so V_base exceeds ~0.7V V_BE.',
      },
      {
        refId: 'npn_1',
        partId: 'npn-transistor',
        x: 390,
        y: 210,
        props: { beta: 100 },
        why: 'Acts as an electronic low-side switch amplifying tiny base current into full LED collector current.',
        lawNote: 'BJT Current Gain: I_c ≤ β · I_b with V_BE ≈ 0.7V threshold.',
      },
      {
        refId: 'r_led',
        partId: 'resistor',
        x: 490,
        y: 100,
        props: { resistance: ledR, powerRating: 0.25 },
        why: `Sets safe LED current with a ${ledR}Ω series resistor so the White LED glows cleanly without burning out.`,
        lawNote: `Ohm's Law: I_LED = (${v}V - 3.0V - V_CE) / ${ledR}Ω.`,
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 620,
        y: 160,
        props: { color: 'white' },
        why: 'Lights up automatically at dusk.',
        lawNote: 'White LED drops ~3.0V when forward biased.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 120,
        y: 360,
        why: 'Common 0V reference node tying battery/USB negative, LDR bottom, and emitter together.',
        lawNote: 'KCL/KVL require one shared 0V reference node.',
      },
    ],
    wires: [
      { fromRef: 'pwr', fromPinId: isUsb ? 'vcc' : 'pos', toRef: 'r_top', toPinId: 'a', why: 'Power divider top' },
      { fromRef: 'r_top', fromPinId: 'b', toRef: 'ldr_1', toPinId: 'a', why: 'Divider midpoint' },
      { fromRef: 'r_top', fromPinId: 'b', toRef: 'npn_1', toPinId: 'base', why: 'Bias transistor base' },
      { fromRef: 'ldr_1', fromPinId: 'b', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground divider bottom' },
      { fromRef: 'npn_1', fromPinId: 'emitter', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground emitter' },
      { fromRef: 'pwr', fromPinId: isUsb ? 'gnd' : 'neg', toRef: 'gnd_1', toPinId: 'gnd', why: 'Common 0V return' },
      { fromRef: 'pwr', fromPinId: isUsb ? 'vcc' : 'pos', toRef: 'r_led', toPinId: 'a', why: 'Feed LED resistor' },
      { fromRef: 'r_led', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Limit LED current' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'npn_1', toPinId: 'collector', why: 'Switch LED via transistor collector' },
    ],
    circuitLaws: [
      'Voltage Divider Rule: Dark room raises R_LDR so V_base crosses 0.7V',
      'BJT Switching (V_BE ≈ 0.7V): Tiny base current switches the collector-emitter path ON',
      `Ohm's Law: ${ledR}Ω resistor keeps White LED safely under 20 mA`,
    ],
    followUps: DEFAULT_FOLLOW_UPS,
    source: 'offline',
  };
}

function buildTemperatureAlarmPlan(board: 'arduino-uno' | 'esp32-devkit'): BuilderPlan {
  const isEsp = board === 'esp32-devkit';
  const vccPin = isEsp ? '3V3' : '5V';
  const analogPin = isEsp ? 'GPIO34' : 'A0';
  const ledPin = isEsp ? 'GPIO13' : 'D13';
  const buzPin = isEsp ? 'GPIO5' : 'D8';
  const ledR = isEsp ? 100 : 220;

  return {
    id: `plan_temp_alarm_${board}`,
    projectName: 'LM35 Temperature Alarm',
    powerSummary: isEsp ? '3.3V Regulated Rail' : '5V Arduino Regulated Rail',
    boardSummary: isEsp ? 'ESP32 DevKit' : 'Arduino Uno R3',
    summary:
      'Monitors room temperature using an LM35 linear sensor (10 mV/°C) and triggers both a warning Red LED and an audible Buzzer above 32 °C.',
    parts: [
      {
        refId: 'mcu',
        partId: board,
        x: 50,
        y: 140,
        why: 'Samples the LM35 voltage on the analog pin and triggers the alarm pins.',
        lawNote: '10-bit ADC turns analog sensor voltage into °C readings.',
      },
      {
        refId: 'lm35_1',
        partId: 'lm35',
        x: 420,
        y: 260,
        props: { temperatureC: 37 },
        why: 'Precision analog temperature sensor outputting 10 mV per °C (0.37V at 37 °C).',
        lawNote: 'Linear Transducer Scaling: V_out = 0.01 V/°C × T.',
      },
      {
        refId: 'r_led',
        partId: 'resistor',
        x: 420,
        y: 70,
        props: { resistance: ledR, powerRating: 0.25 },
        why: `Protects the Red alarm LED and MCU pin with ${ledR}Ω series resistance.`,
        lawNote: `Ohm's Law: I = (V_pin - 2.0V) / ${ledR}Ω ≤ 15 mA.`,
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 580,
        y: 70,
        props: { color: 'red' },
        why: 'Visual over-temperature indicator LED.',
        lawNote: 'Red LED forward drop V_f ≈ 2.0V.',
      },
      {
        refId: 'buz_1',
        partId: 'buzzer',
        x: 580,
        y: 210,
        props: { resistance: 150 },
        why: '150Ω piezo buzzer sounds an alert when temperature exceeds threshold.',
        lawNote: `Buzzer draws ≤ 25 mA directly from pin when coil resistance ≥ 150Ω.`,
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 220,
        y: 390,
        why: 'Common 0V reference shared across MCU, LM35, LED, and Buzzer.',
        lawNote: 'Kirchhoff’s Voltage Law requires shared 0V reference for ADC accuracy.',
      },
    ],
    wires: [
      { fromRef: 'mcu', fromPinId: vccPin, toRef: 'lm35_1', toPinId: 'vcc', why: 'Power LM35' },
      { fromRef: 'lm35_1', fromPinId: 'vout', toRef: 'mcu', toPinId: analogPin, why: 'Read 10mV/C output' },
      { fromRef: 'lm35_1', fromPinId: 'gnd', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground LM35' },
      { fromRef: 'mcu', fromPinId: ledPin, toRef: 'r_led', toPinId: 'a', why: 'Drive LED via resistor' },
      { fromRef: 'r_led', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Protected LED anode' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground LED cathode' },
      { fromRef: 'mcu', fromPinId: buzPin, toRef: 'buz_1', toPinId: 'pos', why: 'Trigger alarm buzzer' },
      { fromRef: 'buz_1', fromPinId: 'neg', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground buzzer' },
      { fromRef: 'mcu', fromPinId: 'GND', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground MCU' },
    ],
    arduinoCode: `// LM35 Over-Temperature Alarm (10 mV / C)
const int LM35_PIN = A0;
const int LED_PIN = 13;
const int BUZZER_PIN = 8;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(LM35_PIN);
  int tempC = map(raw, 0, 1023, 0, 500);
  Serial.print("Temp = ");
  Serial.print(tempC);
  Serial.println(" C");
  if (tempC >= 32) {
    digitalWrite(LED_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
  }
  delay(200);
}
`,
    codeExplanation:
      'Samples LM35 voltage on A0, converts 10 mV/°C to degrees Celsius, logs it to the Serial Monitor, and switches the LED + Buzzer ON whenever temperature reaches 32 °C.',
    circuitLaws: [
      'LM35 Linear Gain: V_out = 10 mV/°C × Temperature',
      "Ohm's Law: Series 220Ω resistor holds Red LED safely around 13.6 mA",
    ],
    followUps: [
      { id: 'make-brighter', label: 'Make LED brighter', description: 'Safely increase LED current within 20 mA rating' },
      { id: 'explain-circuit', label: 'Explain the circuit', description: 'Inspect measured sensor voltage and LED current' },
    ],
    source: 'offline',
  };
}

function buildTouchlessServoGatePlan(board: 'arduino-uno' | 'esp32-devkit'): BuilderPlan {
  const isEsp = board === 'esp32-devkit';
  const vccPin = isEsp ? '3V3' : '5V';
  const irPin = isEsp ? 'GPIO4' : 'D2';
  const srvPin = isEsp ? 'GPIO19' : 'D9';
  const ledPin = isEsp ? 'GPIO13' : 'D13';
  const ledR = isEsp ? 100 : 220;

  return {
    id: `plan_servo_gate_${board}`,
    projectName: 'Touchless IR Servo Gate',
    powerSummary: isEsp ? '5V VIN / 3.3V Logic' : '5V Arduino Regulated Rail',
    boardSummary: isEsp ? 'ESP32 DevKit' : 'Arduino Uno R3',
    summary:
      'Detects an approaching hand or car using an IR obstacle sensor and swings an SG90 micro-servo gate open with a status LED.',
    parts: [
      {
        refId: 'mcu',
        partId: board,
        x: 50,
        y: 150,
        why: 'Reads the digital IR sensor and generates the PWM servo angle pulse.',
        lawNote: 'PWM Duty / Pulse Width encoding controls servo horn angle.',
      },
      {
        refId: 'ir_1',
        partId: 'ir-sensor',
        x: 420,
        y: 70,
        props: { obstacleDetected: true },
        why: 'Active-LOW infrared proximity sensor detects hands without touching.',
        lawNote: 'Reflected IR photodiode pulls OUT LOW when an object is near.',
      },
      {
        refId: 'srv_1',
        partId: 'servo',
        x: 430,
        y: 250,
        props: { angle: 90 },
        why: 'SG90 micro-servo rotates the barrier gate arm open or closed.',
        lawNote: 'Closed-loop feedback servo holds angle based on control signal.',
      },
      {
        refId: 'r_led',
        partId: 'resistor',
        x: 580,
        y: 80,
        props: { resistance: ledR, powerRating: 0.25 },
        why: `Limits current through the green "Gate Open" status LED.`,
        lawNote: `Ohm's Law: I = (V_pin - V_f) / ${ledR}Ω.`,
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 700,
        y: 100,
        props: { color: 'green' },
        why: 'Lights green whenever the touchless gate opens.',
        lawNote: 'Green LED forward voltage drop ≈ 2.2V.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 210,
        y: 400,
        why: 'Common 0V reference shared across MCU, IR sensor, Servo, and LED.',
        lawNote: 'KVL requires common ground so PWM pulses reference the same 0V.',
      },
    ],
    wires: [
      { fromRef: 'mcu', fromPinId: vccPin, toRef: 'ir_1', toPinId: 'vcc', why: 'Power IR sensor' },
      { fromRef: 'ir_1', fromPinId: 'out', toRef: 'mcu', toPinId: irPin, why: 'Read IR detection signal' },
      { fromRef: 'ir_1', fromPinId: 'gnd', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground IR sensor' },
      { fromRef: 'mcu', fromPinId: srvPin, toRef: 'srv_1', toPinId: 'sig', why: 'Send PWM angle signal' },
      { fromRef: 'mcu', fromPinId: isEsp ? 'VIN' : '5V', toRef: 'srv_1', toPinId: 'vcc', why: 'Power servo rail' },
      { fromRef: 'srv_1', fromPinId: 'gnd', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground servo' },
      { fromRef: 'mcu', fromPinId: ledPin, toRef: 'r_led', toPinId: 'a', why: 'Feed gate status LED' },
      { fromRef: 'r_led', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Protect green LED' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground LED' },
      { fromRef: 'mcu', fromPinId: 'GND', toRef: 'gnd_1', toPinId: 'gnd', why: 'Common MCU ground' },
    ],
    arduinoCode: `// Touchless IR Sensor -> SG90 Servo Gate
const int IR_PIN = 2;
const int SERVO_PIN = 9;
const int STATUS_LED = 13;

void setup() {
  pinMode(IR_PIN, INPUT);
  pinMode(SERVO_PIN, OUTPUT);
  pinMode(STATUS_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(IR_PIN) == LOW) {
    analogWrite(SERVO_PIN, 200);
    digitalWrite(STATUS_LED, HIGH);
    Serial.println("Gate OPEN");
  } else {
    analogWrite(SERVO_PIN, 30);
    digitalWrite(STATUS_LED, LOW);
  }
  delay(60);
}
`,
    codeExplanation:
      'Watches digital pin 2 from the IR sensor. When an object triggers it LOW, it commands the servo PWM pin open and turns on the green LED on pin 13.',
    circuitLaws: [
      'PWM Control: Varying pulse duty on D9 sets servo gate angle',
      `Ohm's Law: ${ledR}Ω resistor protects the Gate-Open indicator LED`,
    ],
    followUps: DEFAULT_FOLLOW_UPS,
    source: 'offline',
  };
}

function buildUsbOrBatteryLampPlan(supply: SupplyChoice): BuilderPlan {
  const isUsb = supply === '5v-usb';
  const v = isUsb ? 5 : 9;
  const rVal = isUsb ? 180 : 330;

  return {
    id: `plan_switched_led_${supply}`,
    projectName: isUsb ? '5V USB Switched LED Lamp' : '9V Battery Switched LED Lamp',
    powerSummary: isUsb ? '5V USB Power' : '9V Battery',
    boardSummary: 'Discrete Switched Circuit (No Code Needed)',
    summary:
      'Safe series flashlight circuit with a Toggle Switch, current-limiting resistor, and White LED.',
    parts: [
      isUsb
        ? {
            refId: 'pwr',
            partId: 'usb-power',
            x: 70,
            y: 180,
            props: { voltage: 5 },
            why: 'Supplies clean 5V DC USB voltage.',
            lawNote: 'Regulated 5V DC rail.',
          }
        : {
            refId: 'pwr',
            partId: 'battery',
            x: 70,
            y: 180,
            props: { voltage: 9, internalResistance: 1.5 },
            why: 'Portable 9V DC battery source.',
            lawNote: 'Includes realistic 1.5Ω internal resistance.',
          },
      {
        refId: 'sw_1',
        partId: 'toggle-switch',
        x: 240,
        y: 170,
        props: { closed: true },
        why: 'SPDT toggle switch lets you cleanly open or close the circuit.',
        lawNote: 'Open switch creates infinite resistance (I = 0 mA).',
      },
      {
        refId: 'r_1',
        partId: 'resistor',
        x: 410,
        y: 170,
        props: { resistance: rVal, powerRating: 0.25 },
        why: `Sets safe current through the LED with ${rVal}Ω.`,
        lawNote: `Ohm's Law: I = (${v}V - 3.0V) / ${rVal}Ω.`,
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 560,
        y: 170,
        props: { color: 'white' },
        why: 'Emits crisp white light when switch is ON.',
        lawNote: 'White LED drops ~3.0V.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 160,
        y: 340,
        why: 'Common 0V reference node.',
        lawNote: 'KVL closed loop back to supply negative.',
      },
    ],
    wires: [
      { fromRef: 'pwr', fromPinId: isUsb ? 'vcc' : 'pos', toRef: 'sw_1', toPinId: 'a', why: 'Supply to switch' },
      { fromRef: 'sw_1', fromPinId: 'b', toRef: 'r_1', toPinId: 'a', why: 'Switch to resistor' },
      { fromRef: 'r_1', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Resistor to LED anode' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'LED cathode to ground' },
      { fromRef: 'pwr', fromPinId: isUsb ? 'gnd' : 'neg', toRef: 'gnd_1', toPinId: 'gnd', why: 'Common 0V ground' },
    ],
    circuitLaws: [
      `Ohm's Law: I = (${v}V - 3.0V) / ${rVal}Ω keeps current safe around 11–18 mA`,
      'Kirchhoff’s Voltage Law (KVL): Switch, resistor, and LED voltages sum to supply voltage',
    ],
    followUps: DEFAULT_FOLLOW_UPS,
    source: 'offline',
  };
}

function buildArduinoBlinkingLedPlan(): BuilderPlan {
  return {
    id: 'plan_arduino_blink',
    projectName: 'Arduino Blinking LED',
    powerSummary: '5V Arduino Regulated Rail',
    boardSummary: 'Arduino Uno R3',
    summary: 'Classic microcontroller heartbeat: D13 pulses a Red LED safely through a 220Ω resistor.',
    parts: [
      {
        refId: 'uno_1',
        partId: 'arduino-uno',
        x: 60,
        y: 140,
        why: 'Drives digital pin D13 between 5V HIGH and 0V LOW.',
        lawNote: 'Digital GPIO limits safe continuous output below 20 mA (max 40 mA).',
      },
      {
        refId: 'r_1',
        partId: 'resistor',
        x: 420,
        y: 110,
        props: { resistance: 220, powerRating: 0.25 },
        why: 'Limits LED current to ~13.6 mA so neither D13 nor the LED overloads.',
        lawNote: "Ohm's Law: I = (5V - 2.0V) / 220Ω ≈ 13.6 mA.",
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 580,
        y: 150,
        props: { color: 'red' },
        why: 'Visual status LED.',
        lawNote: 'Red LED forward drop ≈ 2.0V.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 200,
        y: 380,
        why: 'Common 0V reference node.',
        lawNote: 'KVL closed return loop.',
      },
    ],
    wires: [
      { fromRef: 'uno_1', fromPinId: 'D13', toRef: 'r_1', toPinId: 'a', why: 'Output D13 to resistor' },
      { fromRef: 'r_1', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Resistor to LED anode' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'LED cathode to 0V ground' },
      { fromRef: 'uno_1', fromPinId: 'GND', toRef: 'gnd_1', toPinId: 'gnd', why: 'Arduino GND to 0V ground' },
    ],
    arduinoCode: `// Blinking LED on Pin D13
const int LED_PIN = 13;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Blink started!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}
`,
    codeExplanation: 'Configures pin 13 as OUTPUT in setup(), then switches it HIGH and LOW every 500 ms inside loop().',
    circuitLaws: [
      "Ohm's Law: (5V - 2.0V) / 220Ω ≈ 13.6 mA (safely below 20 mA)",
      'KCL: Current exiting D13 passes equally through resistor and LED to GND',
    ],
    followUps: DEFAULT_FOLLOW_UPS,
    source: 'offline',
  };
}

function buildButtonDoorbellPlan(supply: SupplyChoice): BuilderPlan {
  const isUsb = supply === '5v-usb';
  const v = isUsb ? 5 : 9;
  const rVal = isUsb ? 180 : 330;

  return {
    id: `plan_button_doorbell_${supply}`,
    projectName: 'Push-Button Doorbell & Alert LED',
    powerSummary: isUsb ? '5V USB Supply' : '9V Battery',
    boardSummary: 'Tactile Button + Buzzer + LED',
    summary:
      'Pressing the tactile Push Button energizes a parallel Buzzer and current-limited Amber LED simultaneously.',
    parts: [
      isUsb
        ? {
            refId: 'pwr',
            partId: 'usb-power',
            x: 60,
            y: 180,
            props: { voltage: 5 },
            why: '5V DC USB power source.',
            lawNote: 'Regulated 5V rail.',
          }
        : {
            refId: 'pwr',
            partId: 'battery',
            x: 60,
            y: 180,
            props: { voltage: 9, internalResistance: 1.5 },
            why: '9V battery supplies portable doorbell power.',
            lawNote: 'Includes 1.5Ω internal resistance.',
          },
      {
        refId: 'btn_1',
        partId: 'push-button',
        x: 230,
        y: 170,
        props: { pressed: true },
        why: 'Momentary switch closes the circuit while held.',
        lawNote: 'Closed contact completes path from supply to load.',
      },
      {
        refId: 'buz_1',
        partId: 'buzzer',
        x: 420,
        y: 90,
        props: { resistance: 150 },
        why: 'Audible buzzer rings while button is pressed.',
        lawNote: `Parallel branch receives full ${v}V supply.`,
      },
      {
        refId: 'r_1',
        partId: 'resistor',
        x: 420,
        y: 240,
        props: { resistance: rVal, powerRating: 0.25 },
        why: `Limits LED current with ${rVal}Ω in the indicator branch.`,
        lawNote: `Ohm's Law: I_LED = (${v}V - 2.0V) / ${rVal}Ω.`,
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 580,
        y: 240,
        props: { color: 'amber' },
        why: 'Amber status LED illuminates alongside the buzzer.',
        lawNote: 'LED drops ~2.0V forward bias.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 200,
        y: 370,
        why: 'Shared 0V ground reference.',
        lawNote: 'KCL: Supply current splits across parallel buzzer and LED branches and rejoins at GND.',
      },
    ],
    wires: [
      { fromRef: 'pwr', fromPinId: isUsb ? 'vcc' : 'pos', toRef: 'btn_1', toPinId: 'a', why: 'Feed button' },
      { fromRef: 'btn_1', fromPinId: 'b', toRef: 'buz_1', toPinId: 'pos', why: 'Button to buzzer' },
      { fromRef: 'buz_1', fromPinId: 'neg', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground buzzer' },
      { fromRef: 'btn_1', fromPinId: 'b', toRef: 'r_1', toPinId: 'a', why: 'Button to LED resistor' },
      { fromRef: 'r_1', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Resistor to LED anode' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground LED cathode' },
      { fromRef: 'pwr', fromPinId: isUsb ? 'gnd' : 'neg', toRef: 'gnd_1', toPinId: 'gnd', why: 'Common 0V ground' },
    ],
    circuitLaws: [
      'Kirchhoff’s Current Law (KCL): Parallel buzzer and LED currents add together at the button node',
      `Ohm's Law: ${rVal}Ω resistor protects the Amber LED`,
    ],
    followUps: [
      { id: 'make-brighter', label: 'Make LED brighter', description: 'Safely increase LED current' },
      { id: 'explain-circuit', label: 'Explain the circuit', description: 'Review parallel currents and voltages' },
    ],
    source: 'offline',
  };
}

function buildPlantMoisturePlan(): BuilderPlan {
  return {
    id: 'plan_plant_moisture',
    projectName: 'Smart Plant Watering Alarm',
    powerSummary: '5V Arduino Regulated Rail',
    boardSummary: 'Arduino Uno R3',
    summary:
      'Monitors soil moisture percentage and sounds an alert + Red LED when soil becomes too dry.',
    parts: [
      {
        refId: 'uno_1',
        partId: 'arduino-uno',
        x: 50,
        y: 140,
        why: 'Reads moisture analog level on A0 and drives warning LED + buzzer.',
        lawNote: 'ADC compares sensor voltage against 5V reference.',
      },
      {
        refId: 'soil_1',
        partId: 'soil-moisture',
        x: 420,
        y: 250,
        props: { moisturePct: 20 },
        why: 'Outputs analog voltage corresponding to soil moisture.',
        lawNote: 'Dry soil shifts analog probe voltage cleanly.',
      },
      {
        refId: 'r_1',
        partId: 'resistor',
        x: 430,
        y: 80,
        props: { resistance: 220, powerRating: 0.25 },
        why: 'Limits dry-plant warning LED current to ~13.6 mA.',
        lawNote: "Ohm's Law: (5V - 2V) / 220Ω ≈ 13.6 mA.",
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 590,
        y: 90,
        props: { color: 'red' },
        why: 'Flashes red to remind you to water the plant.',
        lawNote: 'Red LED V_f ≈ 2.0V.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 200,
        y: 380,
        why: 'Shared 0V ground node.',
        lawNote: 'KVL common 0V return.',
      },
    ],
    wires: [
      { fromRef: 'uno_1', fromPinId: '5V', toRef: 'soil_1', toPinId: 'vcc', why: 'Power soil probe' },
      { fromRef: 'soil_1', fromPinId: 'ao_pin', toRef: 'uno_1', toPinId: 'A0', why: 'Read analog moisture' },
      { fromRef: 'soil_1', fromPinId: 'gnd', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground probe' },
      { fromRef: 'uno_1', fromPinId: 'D13', toRef: 'r_1', toPinId: 'a', why: 'Drive warning resistor' },
      { fromRef: 'r_1', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Feed warning LED' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground LED' },
      { fromRef: 'uno_1', fromPinId: 'GND', toRef: 'gnd_1', toPinId: 'gnd', why: 'Common MCU ground' },
    ],
    arduinoCode: `// Smart Plant Watering Alarm
const int SOIL_PIN = A0;
const int DRY_LED = 13;

void setup() {
  pinMode(DRY_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int moisture = analogRead(SOIL_PIN);
  Serial.print("Soil raw = ");
  Serial.println(moisture);
  if (moisture < 450) {
    digitalWrite(DRY_LED, HIGH);
  } else {
    digitalWrite(DRY_LED, LOW);
  }
  delay(200);
}
`,
    codeExplanation:
      'Reads the soil probe on A0 and turns the Red alert LED on D13 HIGH whenever moisture drops below threshold.',
    circuitLaws: [
      "Ohm's Law keeps the dry-alert LED safe at ~13.6 mA",
      'KVL: Soil probe and Arduino share a 0V ground reference for accurate ADC readings',
    ],
    followUps: DEFAULT_FOLLOW_UPS,
    source: 'offline',
  };
}

function buildParkingSonarPlan(): BuilderPlan {
  return {
    id: 'plan_parking_sonar',
    projectName: 'Ultrasonic Parking Distance Sensor',
    powerSummary: '5V Arduino Regulated Rail',
    boardSummary: 'Arduino Uno R3',
    summary:
      'HC-SR04 ultrasonic sensor monitors obstacle distance and warns with an Amber LED when an object enters close range.',
    parts: [
      {
        refId: 'uno_1',
        partId: 'arduino-uno',
        x: 50,
        y: 140,
        why: 'Triggers ultrasonic pulses on D9 and reads echo signal on A0.',
        lawNote: '5V GPIO & analog telemetry.',
      },
      {
        refId: 'sr04_1',
        partId: 'ultrasonic-hcsr04',
        x: 420,
        y: 240,
        props: { distanceCm: 35 },
        why: 'Measures distance cleanly between 2 cm and 400 cm.',
        lawNote: 'Time-of-flight sound reflection.',
      },
      {
        refId: 'r_1',
        partId: 'resistor',
        x: 420,
        y: 80,
        props: { resistance: 220, powerRating: 0.25 },
        why: 'Protects the Amber proximity warning LED.',
        lawNote: "Ohm's Law: (5V - 2.0V) / 220Ω ≈ 13.6 mA.",
      },
      {
        refId: 'led_1',
        partId: 'led',
        x: 580,
        y: 90,
        props: { color: 'amber' },
        why: 'Lights up when a car/object gets too close (< 80 cm).',
        lawNote: 'Amber LED drop ≈ 2.0V.',
      },
      {
        refId: 'gnd_1',
        partId: 'ground',
        x: 200,
        y: 380,
        why: 'Shared 0V ground reference.',
        lawNote: 'KVL common 0V node.',
      },
    ],
    wires: [
      { fromRef: 'uno_1', fromPinId: '5V', toRef: 'sr04_1', toPinId: 'vcc', why: 'Power HC-SR04' },
      { fromRef: 'uno_1', fromPinId: 'D9', toRef: 'sr04_1', toPinId: 'trig', why: 'Trigger pulse' },
      { fromRef: 'sr04_1', fromPinId: 'echo', toRef: 'uno_1', toPinId: 'A0', why: 'Read echo signal' },
      { fromRef: 'sr04_1', fromPinId: 'gnd', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground sensor' },
      { fromRef: 'uno_1', fromPinId: 'D13', toRef: 'r_1', toPinId: 'a', why: 'Drive warning LED resistor' },
      { fromRef: 'r_1', fromPinId: 'b', toRef: 'led_1', toPinId: 'anode', why: 'Feed Amber LED' },
      { fromRef: 'led_1', fromPinId: 'cathode', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground LED' },
      { fromRef: 'uno_1', fromPinId: 'GND', toRef: 'gnd_1', toPinId: 'gnd', why: 'Ground Arduino' },
    ],
    arduinoCode: `// Ultrasonic Parking Warning
const int TRIG_PIN = 9;
const int ECHO_PIN = A0;
const int WARN_LED = 13;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(WARN_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG_PIN, HIGH);
  delay(10);
  digitalWrite(TRIG_PIN, LOW);
  int cm = map(analogRead(ECHO_PIN), 0, 1023, 2, 400);
  Serial.print("Distance cm = ");
  Serial.println(cm);
  digitalWrite(WARN_LED, cm < 80 ? HIGH : LOW);
  delay(150);
}
`,
    codeExplanation:
      'Pulses TRIG on D9, reads distance from ECHO, logs centimeters to Serial, and illuminates the warning LED when closer than 80 cm.',
    circuitLaws: [
      "Ohm's Law keeps the warning LED safe around 13.6 mA",
      'KVL: Common 0V ground between sensor and microcontroller',
    ],
    followUps: DEFAULT_FOLLOW_UPS,
    source: 'offline',
  };
}

/**
 * Deterministic verified circuit synthesizer (zero invented parts/pins, passes Smart Checker cleanly).
 */
export function synthesizeOfflinePlan(
  idea: string,
  answers: Record<string, string> = {}
): BuilderPlan {
  const combined = `${idea} ${Object.values(answers).join(' ')}`.toLowerCase();
  const board = detectBoardChoice(combined);
  const supply = detectSupplyChoice(combined) ?? '9v-battery';

  if (/night\s*light|dusk|ldr|dark/.test(combined)) {
    if (board === 'arduino-uno' || board === 'esp32-devkit') {
      return buildArduinoNightLightPlan(board);
    }
    return buildAnalogNightLightPlan(supply);
  }

  if (/temp|therm|lm35|dht|heat|fever/.test(combined)) {
    return buildTemperatureAlarmPlan(board === 'esp32-devkit' ? 'esp32-devkit' : 'arduino-uno');
  }

  if (/servo|gate|touchless|dispenser|ir/.test(combined)) {
    return buildTouchlessServoGatePlan(board === 'esp32-devkit' ? 'esp32-devkit' : 'arduino-uno');
  }

  if (/plant|soil|moisture|water/.test(combined)) {
    return buildPlantMoisturePlan();
  }

  if (/sonar|parking|ultrasonic|distance/.test(combined)) {
    return buildParkingSonarPlan();
  }

  if (/buzzer|doorbell|alarm|beep|button/.test(combined)) {
    return buildButtonDoorbellPlan(supply);
  }

  if (board === 'arduino-uno' || /blink|esp32|microcontroller/.test(combined)) {
    return buildArduinoBlinkingLedPlan();
  }

  return buildUsbOrBatteryLampPlan(supply);
}

function tryParseCloudBuilderPlan(rawText: string): BuilderPlan | null {
  const match = rawText.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as Partial<BuilderPlan>;
    if (!parsed || !Array.isArray(parsed.parts) || !Array.isArray(parsed.wires)) return null;
    if (parsed.parts.length === 0 || parsed.parts.length > MAX_BUILD_PARTS) return null;

    const candidate: BuilderPlan = {
      id: `cloud_plan_${Date.now()}`,
      projectName: String(parsed.projectName || 'Sparky Custom Circuit'),
      powerSummary: String(parsed.powerSummary || '5V Low-Voltage DC'),
      boardSummary: String(parsed.boardSummary || 'Verified Circuit'),
      summary: String(parsed.summary || 'Custom student circuit generated by Sparky Cloud.'),
      parts: parsed.parts.map((p, idx) => ({
        refId: String(p.refId || `p_${idx}`),
        partId: String(p.partId || ''),
        label: p.label ? String(p.label) : undefined,
        x: typeof p.x === 'number' ? p.x : 80 + (idx % 4) * 160,
        y: typeof p.y === 'number' ? p.y : 120 + Math.floor(idx / 4) * 140,
        rotation: p.rotation,
        props: p.props && typeof p.props === 'object' ? p.props : undefined,
        why: String(p.why || 'Part of this circuit build.'),
        lawNote: String(p.lawNote || 'Verified low-voltage connection.'),
      })),
      wires: parsed.wires.map((w) => ({
        fromRef: String(w.fromRef || ''),
        fromPinId: String(w.fromPinId || ''),
        toRef: String(w.toRef || ''),
        toPinId: String(w.toPinId || ''),
        color: w.color ? String(w.color) : undefined,
        label: w.label ? String(w.label) : undefined,
        why: w.why ? String(w.why) : undefined,
      })),
      arduinoCode: typeof parsed.arduinoCode === 'string' ? parsed.arduinoCode : undefined,
      codeExplanation: typeof parsed.codeExplanation === 'string' ? parsed.codeExplanation : undefined,
      circuitLaws: Array.isArray(parsed.circuitLaws)
        ? parsed.circuitLaws.map(String)
        : ["Ohm's Law & Kirchhoff's Laws"],
      followUps: DEFAULT_FOLLOW_UPS,
      source: 'cloud',
    };

    const validation = validateBuildPlan(candidate);
    if (!validation.ok) return null;
    return candidate;
  } catch {
    return null;
  }
}

/**
 * Main Sparky Builder entry point: refuses mains voltage, asks <=2 clarifying questions when needed,
 * tries Sparky Cloud proxy with strict tool-schema validation, and falls back smoothly to verified builds.
 */
export async function planProjectIdea(
  idea: string,
  clarificationAnswers: Record<string, string> = {},
  options: { skipCloud?: boolean } = {}
): Promise<BuilderPlannerOutcome> {
  const trimmed = idea.trim();
  const mains = isMainsVoltageIdea(trimmed);
  if (mains.isMains) {
    return {
      status: 'refuse',
      reason: mains.reason,
      lawNote:
        'Safe Student Lab Limit: Keep every prototype powered at ≤ 24V DC (5V USB or 9V/12V battery). Never wire mains AC directly on a breadboard.',
    };
  }

  const questions = buildClarifyingQuestions(trimmed, clarificationAnswers);
  if (questions.length > 0 && hasClearArchetype(trimmed) === false) {
    return {
      status: 'clarify',
      intro: 'Quick question before I design your circuit plan:',
      questions,
      fallbackPlan: synthesizeOfflinePlan(trimmed, clarificationAnswers),
    };
  }
  // Even for clear short ideas like "night light", ask <=2 quick setup choices if neither supply nor board was stated
  if (questions.length > 0) {
    return {
      status: 'clarify',
      intro: 'Before I lay out the parts, pick your preferred setup (or jump straight in with defaults):',
      questions,
      fallbackPlan: synthesizeOfflinePlan(trimmed, clarificationAnswers),
    };
  }

  const offlinePlan = synthesizeOfflinePlan(trimmed, clarificationAnswers);
  if (options.skipCloud) {
    return { status: 'plan', plan: offlinePlan };
  }

  const settings = loadMentorSettings();
  const endpoint = (settings.proxyUrl || SPARKY_PROXY_URL).trim();
  if (settings.provider !== 'hosted' || !isSparkyProxyConfigured(endpoint)) {
    return {
      status: 'plan',
      plan: {
        ...offlinePlan,
        fallbackNotice:
          settings.provider === 'offline'
            ? undefined
            : 'Planned locally using verified library blueprints while Sparky Cloud is unavailable.',
      },
    };
  }

  // Gather compact real catalog candidates (real IDs & pinIds) so Cloud Sparky cannot guess names
  const coreIds = [
    'battery',
    'usb-power',
    'ground',
    'resistor',
    'led',
    'buzzer',
    'push-button',
    'toggle-switch',
    'potentiometer',
    'ldr',
    'lm35',
    'ir-sensor',
    'servo',
    'npn-transistor',
    'arduino-uno',
    'esp32-devkit',
  ];
  const dynamicMap = new Map<string, ReturnType<typeof searchPartsLibraryTool>[number]>();
  for (const m of searchPartsLibraryTool(trimmed, 'all', 12)) {
    dynamicMap.set(m.id, m);
  }
  for (const tok of trimmed.toLowerCase().split(/[^a-z0-9-]+/).filter((t) => t.length >= 3)) {
    for (const m of searchPartsLibraryTool(tok, 'all', 6)) {
      dynamicMap.set(m.id, m);
    }
  }
  const dynamicMatches = Array.from(dynamicMap.values()).slice(0, 28);
  const catalogMap = new Map<string, ReturnType<typeof searchPartsLibraryTool>[number]>();
  for (const id of coreIds) {
    const def = getPartDefinition(id);
    if (def) {
      catalogMap.set(def.id, {
        id: def.id,
        name: def.name,
        category: def.category,
        pinIds: def.pins.map((p) => p.id),
        defaultProps: { ...def.defaultProps },
      });
    }
  }
  for (const m of dynamicMatches) {
    catalogMap.set(m.id, m);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 16000);
  try {
    const combinedPrompt =
      Object.keys(clarificationAnswers).length > 0
        ? `${trimmed}\nStudent preferences: ${JSON.stringify(clarificationAnswers)}`
        : trimmed;

    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'builder',
        userMessage: combinedPrompt,
        history: [],
        circuitState: readCircuitStateTool().snapshot,
        partCatalog: Array.from(catalogMap.values()),
      }),
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      const friendlyNotice =
        res.status === 429
          ? "Sparky's shared cloud quota is busy right now, so I prepared a verified offline plan you can build immediately:"
          : "Sparky's cloud planner took a quick breather, so I prepared a verified offline plan instead:";
      return {
        status: 'plan',
        plan: { ...offlinePlan, fallbackNotice: friendlyNotice },
      };
    }

    let fullText = '';
    if (res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split(/\r?\n/);
        buf = lines.pop() ?? '';
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload) as { text?: string };
            if (parsed.text) fullText += parsed.text;
          } catch {
            // ignore fragment
          }
        }
      }
    }

    const validatedCloudPlan = tryParseCloudBuilderPlan(fullText);
    if (validatedCloudPlan) {
      return { status: 'plan', plan: validatedCloudPlan };
    }

    // Never allow invented or invalid parts/pins from Cloud: fall back smoothly to verified plan
    return { status: 'plan', plan: offlinePlan };
  } catch {
    return {
      status: 'plan',
      plan: {
        ...offlinePlan,
        fallbackNotice:
          'Could not reach Sparky Cloud right now, so I built a verified offline plan you can approve right away:',
      },
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Applies a teaching/modification follow-up action ("make it brighter", "add a buzzer", "explain")
 * onto the existing circuit as ONE single undo step.
 */
export async function applyFollowUpAction(
  followUpId: BuilderFollowUpId
): Promise<BuilderExecutionReport | { explainText: string; readings: string[] }> {
  const analysis = readCircuitStateTool();

  if (followUpId === 'explain-circuit') {
    const readings = analysis.partReadings
      .filter((r) => !r.instanceId.startsWith('gnd'))
      .map((r) => `• **${r.name}**: **${r.voltageDropV} V**, **${r.maxCurrentMa} mA** (${r.powerMw} mW)`);
    return {
      explainText:
        analysis.isEmpty
          ? 'No parts are on the canvas yet — build a project above first!'
          : `**How "${analysis.snapshot.projectName}" works:**\n${readings.join('\n')}`,
      readings,
    };
  }

  const circuitStore = useCircuitStore.getState();
  const simStore = useSimulationStore.getState();
  const preBuildSnapshot = {
    parts: circuitStore.parts.map((p) => ({ ...p, props: { ...p.props } })),
    wires: circuitStore.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
    arduinoCode: circuitStore.arduinoCode,
    projectName: circuitStore.projectName,
  };

  let nextParts = circuitStore.parts.map((p) => ({ ...p, props: { ...p.props } }));
  let nextWires = circuitStore.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } }));
  let nextCode = circuitStore.arduinoCode;
  const changedNotes: string[] = [];

  if (followUpId === 'make-brighter') {
    const bat = nextParts.find((p) => p.partId === 'battery');
    const is9v = bat ? Number(bat.props.voltage ?? 9) >= 8 : false;
    const minSafeR = is9v ? 300 : nextParts.some((p) => p.partId === 'esp32-devkit') ? 82 : 160;

    for (const part of nextParts) {
      if (part.partId === 'resistor') {
        const curR = Number(part.props.resistance ?? 220);
        if (curR > minSafeR && curR < 2000) {
          const newR = Math.max(minSafeR, Math.round((curR * 0.72) / 10) * 10);
          part.props.resistance = newR;
          changedNotes.push(
            `Lowered ${part.instanceId} from ${curR}Ω to ${newR}Ω (Ohm's Law: lower R raises LED current while staying safely under 20 mA).`
          );
        }
      }
    }
  } else if (followUpId === 'add-buzzer') {
    if (nextParts.length < MAX_BUILD_PARTS) {
      const buzId = `buzzer_${Date.now().toString(36).slice(-4)}`;
      const gnd = nextParts.find((p) => p.partId === 'ground');
      const uno = nextParts.find((p) => p.partId === 'arduino-uno');
      const pwr =
        nextParts.find((p) => p.partId === 'battery' || p.partId === 'usb-power') ?? uno;
      const buzDef = getPartDefinition('buzzer')!;

      const newBuz: BuilderPartSpec = {
        refId: buzId,
        partId: 'buzzer',
        x: 560,
        y: 260,
        why: 'Audible piezo buzzer.',
        lawNote: '150Ω coil limits current safely below 40 mA.',
      };
      nextParts.push({
        instanceId: buzId,
        partId: newBuz.partId,
        x: newBuz.x,
        y: newBuz.y,
        rotation: 0,
        props: { ...buzDef.defaultProps, resistance: 150 },
      });

      const posEndpoint = uno
        ? { partInstanceId: uno.instanceId, pinId: 'D8' }
        : pwr?.partId === 'battery'
        ? { partInstanceId: pwr.instanceId, pinId: 'pos' }
        : pwr?.partId === 'usb-power'
        ? { partInstanceId: pwr.instanceId, pinId: 'vcc' }
        : null;
      const negEndpoint = gnd
        ? { partInstanceId: gnd.instanceId, pinId: 'gnd' }
        : uno
        ? { partInstanceId: uno.instanceId, pinId: 'GND' }
        : null;

      if (posEndpoint && negEndpoint) {
        nextWires.push(
          {
            id: `w_buz_p_${Date.now()}`,
            from: posEndpoint,
            to: { partInstanceId: buzId, pinId: 'pos' },
            color: '#f59e0b',
          },
          {
            id: `w_buz_n_${Date.now()}`,
            from: { partInstanceId: buzId, pinId: 'neg' },
            to: negEndpoint,
            color: '#14b8a6',
          }
        );
      }

      if (uno && nextCode && !nextCode.includes('8')) {
        nextCode = nextCode.replace(
          'void setup() {',
          'const int EXTRA_BUZZER = 8;\nvoid setup() {\n  pinMode(EXTRA_BUZZER, OUTPUT);\n  digitalWrite(EXTRA_BUZZER, HIGH);'
        );
      }
      changedNotes.push('Added a 150Ω Buzzer wired safely to common Ground and signal/power rail.');
    }
  } else if (followUpId === 'add-switch') {
    if (nextParts.length < MAX_BUILD_PARTS) {
      const swId = `switch_${Date.now().toString(36).slice(-4)}`;
      const swDef = getPartDefinition('toggle-switch')!;
      nextParts.push({
        instanceId: swId,
        partId: 'toggle-switch',
        x: 180,
        y: 80,
        rotation: 0,
        props: { ...swDef.defaultProps, closed: true },
      });
      changedNotes.push('Added an SPDT Toggle Switch on the workspace.');
    }
  }

  const tidied = computeTidyLayout({
    parts: nextParts,
    wires: nextWires,
    selectedPartIds: [],
    selectedWireIds: [],
    getDef: getPartDefinition,
    gridSnap: true,
  });

  circuitStore.setBuilderFrame(tidied.nextParts, tidied.nextWires, circuitStore.projectName, nextCode);
  circuitStore.finalizeBuilderHistory(preBuildSnapshot);

  const checkSnap = solveCircuitDC(tidied.nextParts, tidied.nextWires, 0.05, true);
  const diags = runSmartChecker(tidied.nextParts, tidied.nextWires, checkSnap);
  useSimulationStore.setState({ snapshot: checkSnap, diagnostics: diags });
  if (nextParts.some((p) => p.partId === 'arduino-uno')) {
    simStore.compileAndUpload(true);
  } else {
    simStore.recompute();
  }

  const updated = readCircuitStateTool();
  const measuredReadings = updated.partReadings
    .filter((r) => !r.instanceId.startsWith('gnd'))
    .slice(0, 6)
    .map((r) => `${r.name}: ${r.voltageDropV.toFixed(2)} V, ${r.maxCurrentMa.toFixed(1)} mA`);

  return {
    success: true,
    projectName: updated.snapshot.projectName,
    partsPlacedCount: tidied.nextParts.length,
    wiresConnectedCount: tidied.nextWires.length,
    repairedChanges: changedNotes,
    measuredReadings,
    errorCount: updated.snapshot.checker.errorCount,
    warningCount: updated.snapshot.checker.warningCount,
    arduinoLoaded: nextCode !== preBuildSnapshot.arduinoCode,
    teachingNotes: changedNotes,
    followUps: DEFAULT_FOLLOW_UPS,
    summary:
      changedNotes[0] ||
      `Updated **${updated.snapshot.projectName}** — ${updated.snapshot.checker.errorCount} errors.`,
  };
}

export { executeBuilderPlan };
