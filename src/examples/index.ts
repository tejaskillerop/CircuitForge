import { SerializedCircuitProject } from '@/state/storage';

export interface StarterExample {
  id: string;
  tier: 'minor' | 'major';
  categoryTag: string;
  title: string;
  subtitle: string;
  modelNote?: string;
  openSerialOnLoad?: boolean;
  project: SerializedCircuitProject;
}

export const MINOR_EXAMPLES: StarterExample[] = [
  {
    id: 'blinking-led',
    tier: 'minor',
    categoryTag: 'Arduino Basics',
    title: '1. Blinking LED',
    subtitle: 'Arduino D13 toggles a Red LED every 500 ms',
    project: {
      version: 1,
      projectName: 'Blinking LED',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Blinking LED on Pin 13
const int LED_PIN = 13;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Blink example started!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 60, y: 150, rotation: 0, props: { d13High: true } },
        { instanceId: 'r_1', partId: 'resistor', x: 430, y: 110, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'led_1', partId: 'led', x: 580, y: 170, rotation: 0, props: { color: 'red' } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 390, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'r_1', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w2', from: { partInstanceId: 'r_1', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#f59e0b' },
        { id: 'w3', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'uno_1', pinId: 'GND' }, color: '#334155' },
        { id: 'w4', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'button-led',
    tier: 'minor',
    categoryTag: 'Digital Input',
    title: '2. Button-Controlled LED',
    subtitle: 'Click the tactile Push Button on canvas to light the LED',
    project: {
      version: 1,
      projectName: 'Button Controlled LED',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Click the Push Button on the canvas to press/release it!
const int BUTTON_PIN = 2;
const int LED_PIN = 13;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int pressed = digitalRead(BUTTON_PIN);
  if (pressed == LOW) {
    digitalWrite(LED_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
  }
  delay(20);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 50, y: 170, rotation: 0, props: { d13High: false } },
        { instanceId: 'btn_1', partId: 'push-button', x: 430, y: 60, rotation: 0, props: { pressed: true } },
        { instanceId: 'r_1', partId: 'resistor', x: 430, y: 190, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'led_1', partId: 'led', x: 590, y: 200, rotation: 0, props: { color: 'green' } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 400, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: 'D2' }, to: { partInstanceId: 'btn_1', pinId: 'a' }, color: '#3b82f6' },
        { id: 'w2', from: { partInstanceId: 'btn_1', pinId: 'b' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'r_1', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w4', from: { partInstanceId: 'r_1', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#f59e0b' },
        { id: 'w5', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'uno_1', pinId: 'GND' }, color: '#334155' },
        { id: 'w6', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'potentiometer-dimmer',
    tier: 'minor',
    categoryTag: 'PWM Output',
    title: '3. Potentiometer Dimmer',
    subtitle: 'Analog A0 controls PWM brightness on D9',
    project: {
      version: 1,
      projectName: 'Potentiometer Dimmer',
      backdrop: 'dreamy-horizon',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Potentiometer (A0) -> PWM Dimmer (D9)
const int POT_PIN = A0;
const int LED_PIN = 9;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(POT_PIN);
  int pwm = map(raw, 0, 1023, 0, 255);
  analogWrite(LED_PIN, pwm);
  Serial.print("PWM duty: ");
  Serial.println(pwm);
  delay(100);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 50, y: 140, rotation: 0, props: { d13High: false } },
        { instanceId: 'pot_1', partId: 'potentiometer', x: 260, y: 380, rotation: 0, props: { totalResistance: 10000, position: 75 } },
        { instanceId: 'r_1', partId: 'resistor', x: 430, y: 100, rotation: 0, props: { resistance: 100, powerRating: 0.25 } },
        { instanceId: 'led_1', partId: 'led', x: 590, y: 160, rotation: 0, props: { color: 'blue' } },
        { instanceId: 'gnd_1', partId: 'ground', x: 440, y: 400, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'pot_1', pinId: 'right' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'pot_1', pinId: 'left' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'pot_1', pinId: 'wiper' }, to: { partInstanceId: 'uno_1', pinId: 'A0' }, color: '#8b5cf6' },
        { id: 'w4', from: { partInstanceId: 'uno_1', pinId: 'D9' }, to: { partInstanceId: 'r_1', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w5', from: { partInstanceId: 'r_1', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#f59e0b' },
        { id: 'w6', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'uno_1', pinId: 'GND' }, color: '#334155' },
        { id: 'w7', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'motor-driver',
    tier: 'minor',
    categoryTag: 'Power Drivers',
    title: '4. Motor with L293D Driver',
    subtitle: 'Safe DIP-16 H-Bridge motor speed & direction control',
    project: {
      version: 1,
      projectName: 'Motor with L293D Driver',
      backdrop: 'calm-graphite',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// L293D Dual H-Bridge Motor Control
const int EN1 = 9;
const int IN1 = 5;
const int IN2 = 6;

void setup() {
  pinMode(EN1, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  Serial.begin(9600);
  Serial.println("L293D Motor Driver Active!");
}

void loop() {
  analogWrite(EN1, 220);
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  delay(500);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 30, y: 140, rotation: 0, props: { d13High: false } },
        { instanceId: 'drv_1', partId: 'l293d', x: 420, y: 130, rotation: 0, props: { channel1Active: true } },
        { instanceId: 'bat_1', partId: 'battery', x: 240, y: 370, rotation: 0, props: { voltage: 9, internalResistance: 1.5 } },
        { instanceId: 'mot_1', partId: 'dc-motor', x: 610, y: 170, rotation: 0, props: { windingResistance: 24, ratedVoltage: 9 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 100, y: 390, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: 'D9' }, to: { partInstanceId: 'drv_1', pinId: 'en1' }, color: '#f59e0b' },
        { id: 'w2', from: { partInstanceId: 'uno_1', pinId: 'D5' }, to: { partInstanceId: 'drv_1', pinId: 'in1' }, color: '#3b82f6' },
        { id: 'w3', from: { partInstanceId: 'uno_1', pinId: 'D6' }, to: { partInstanceId: 'drv_1', pinId: 'in2' }, color: '#8b5cf6' },
        { id: 'w4', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'drv_1', pinId: 'vcc1' }, color: '#f43f5e' },
        { id: 'w5', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'drv_1', pinId: 'vcc2' }, color: '#ff6b3d' },
        { id: 'w6', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w7', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w8', from: { partInstanceId: 'drv_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w9', from: { partInstanceId: 'drv_1', pinId: 'out1' }, to: { partInstanceId: 'mot_1', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w10', from: { partInstanceId: 'drv_1', pinId: 'out2' }, to: { partInstanceId: 'mot_1', pinId: 'b' }, color: '#334155' },
      ],
    },
  },
  {
    id: 'sensor-serial',
    tier: 'minor',
    categoryTag: 'Serial Telemetry',
    title: '5. Sensor Reading & Serial',
    subtitle: 'Reads analog sensor A0 and streams mV to Serial Monitor',
    openSerialOnLoad: true,
    project: {
      version: 1,
      projectName: 'Sensor Reading & Serial',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Analog Sensor Telemetry over Serial
const int SENSOR_PIN = A0;

void setup() {
  Serial.begin(9600);
  Serial.println("Sensor Monitor Ready!");
}

void loop() {
  int raw = analogRead(SENSOR_PIN);
  int mv = map(raw, 0, 1023, 0, 5000);
  Serial.print("ADC=");
  Serial.print(raw);
  Serial.print(" | Voltage=");
  Serial.print(mv);
  Serial.println(" mV");
  delay(250);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 60, y: 120, rotation: 0, props: { d13High: false } },
        { instanceId: 'pot_1', partId: 'potentiometer', x: 440, y: 200, rotation: 0, props: { totalResistance: 10000, position: 60 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 370, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'pot_1', pinId: 'right' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'pot_1', pinId: 'left' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w4', from: { partInstanceId: 'pot_1', pinId: 'wiper' }, to: { partInstanceId: 'uno_1', pinId: 'A0' }, color: '#8b5cf6' },
      ],
    },
  },
  {
    id: 'night-light-ldr',
    tier: 'minor',
    categoryTag: 'Analog / Sensor',
    title: '6. Auto Dusk Night-Light',
    subtitle: 'LDR voltage divider + PN2222A turns a White LED on in dark',
    project: {
      version: 1,
      projectName: 'Auto Dusk Night-Light',
      backdrop: 'calm-graphite',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: '',
      parts: [
        { instanceId: 'bat_1', partId: 'battery', x: 60, y: 180, rotation: 0, props: { voltage: 9, internalResistance: 1.5 } },
        { instanceId: 'r_top', partId: 'resistor', x: 210, y: 90, rotation: 0, props: { resistance: 10000, powerRating: 0.25 } },
        { instanceId: 'ldr_1', partId: 'ldr', x: 210, y: 240, rotation: 0, props: { lightLevelPct: 10 } },
        { instanceId: 'npn_1', partId: 'npn-transistor', x: 370, y: 200, rotation: 0, props: { beta: 100 } },
        { instanceId: 'r_led', partId: 'resistor', x: 470, y: 100, rotation: 0, props: { resistance: 330, powerRating: 0.25 } },
        { instanceId: 'led_1', partId: 'led', x: 580, y: 160, rotation: 0, props: { color: 'white' } },
        { instanceId: 'gnd_1', partId: 'ground', x: 100, y: 340, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'r_top', pinId: 'a' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'r_top', pinId: 'b' }, to: { partInstanceId: 'ldr_1', pinId: 'a' }, color: '#fbbf24' },
        { id: 'w3', from: { partInstanceId: 'r_top', pinId: 'b' }, to: { partInstanceId: 'npn_1', pinId: 'base' }, color: '#ff6b3d' },
        { id: 'w4', from: { partInstanceId: 'ldr_1', pinId: 'b' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w5', from: { partInstanceId: 'npn_1', pinId: 'emitter' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w6', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w7', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'r_led', pinId: 'a' }, color: '#f43f5e' },
        { id: 'w8', from: { partInstanceId: 'r_led', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#f59e0b' },
        { id: 'w9', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'npn_1', pinId: 'collector' }, color: '#38bdf8' },
      ],
    },
  },
  {
    id: 'fever-temp-alarm',
    tier: 'minor',
    categoryTag: 'Medical / Env',
    title: '7. LM35 Over-Temp Alarm',
    subtitle: 'LM35 triggers Piezo Buzzer & LED when temp > 32°C',
    openSerialOnLoad: true,
    project: {
      version: 1,
      projectName: 'LM35 Over-Temp Alarm',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// LM35 Over-Temperature Alarm (10 mV / C)
const int LM35_PIN = A0;
const int ALARM_PIN = 13;

void setup() {
  pinMode(ALARM_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(LM35_PIN);
  int tempC = map(raw, 0, 1023, 0, 500);
  Serial.print("Temp = ");
  Serial.print(tempC);
  Serial.println(" C");
  if (tempC >= 32) {
    digitalWrite(ALARM_PIN, HIGH);
  } else {
    digitalWrite(ALARM_PIN, LOW);
  }
  delay(200);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 50, y: 150, rotation: 0, props: { d13High: false } },
        { instanceId: 'lm35_1', partId: 'lm35', x: 420, y: 270, rotation: 0, props: { temperatureC: 37 } },
        { instanceId: 'buz_1', partId: 'buzzer', x: 440, y: 70, rotation: 0, props: { resistance: 150 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 390, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'lm35_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'lm35_1', pinId: 'vout' }, to: { partInstanceId: 'uno_1', pinId: 'A0' }, color: '#8b5cf6' },
        { id: 'w3', from: { partInstanceId: 'lm35_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w4', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'buz_1', pinId: 'pos' }, color: '#ff6b3d' },
        { id: 'w5', from: { partInstanceId: 'buz_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w6', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'parking-sonar',
    tier: 'minor',
    categoryTag: 'Robotics',
    title: '8. Parking Sonar Sensor',
    subtitle: 'HC-SR04 warns with LED & buzzer when target is close',
    openSerialOnLoad: true,
    project: {
      version: 1,
      projectName: 'Parking Sonar Sensor',
      backdrop: 'dreamy-horizon',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// HC-SR04 Garage Parking Warning (reads ECHO ratio on A0)
const int TRIG_PIN = 9;
const int ECHO_ANALOG = A0;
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
  int raw = analogRead(ECHO_ANALOG);
  int cm = map(raw, 0, 1023, 2, 400);
  Serial.print("Distance cm = ");
  Serial.println(cm);
  if (cm < 80) {
    digitalWrite(WARN_LED, HIGH);
  } else {
    digitalWrite(WARN_LED, LOW);
  }
  delay(150);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 50, y: 150, rotation: 0, props: { d13High: false } },
        { instanceId: 'sr04_1', partId: 'ultrasonic-hcsr04', x: 440, y: 240, rotation: 0, props: { distanceCm: 40 } },
        { instanceId: 'r_1', partId: 'resistor', x: 430, y: 90, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'led_1', partId: 'led', x: 580, y: 110, rotation: 0, props: { color: 'amber' } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 390, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'sr04_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'uno_1', pinId: 'D9' }, to: { partInstanceId: 'sr04_1', pinId: 'trig' }, color: '#3b82f6' },
        { id: 'w3', from: { partInstanceId: 'sr04_1', pinId: 'echo' }, to: { partInstanceId: 'uno_1', pinId: 'A0' }, color: '#8b5cf6' },
        { id: 'w4', from: { partInstanceId: 'sr04_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w5', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'r_1', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w6', from: { partInstanceId: 'r_1', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#f59e0b' },
        { id: 'w7', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#334155' },
        { id: 'w8', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'touchless-dispenser',
    tier: 'minor',
    categoryTag: 'Automation',
    title: '9. Touchless Servo Gate',
    subtitle: 'IR proximity sensor opens an SG90 servo gate when triggered',
    project: {
      version: 1,
      projectName: 'Touchless Servo Gate',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Touchless IR Trigger -> SG90 Servo Gate
const int IR_PIN = 2;
const int SERVO_PIN = 9;

void setup() {
  pinMode(IR_PIN, INPUT);
  pinMode(SERVO_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(IR_PIN) == LOW) {
    analogWrite(SERVO_PIN, 200);
  } else {
    analogWrite(SERVO_PIN, 30);
  }
  delay(40);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 50, y: 150, rotation: 0, props: { d13High: false } },
        { instanceId: 'ir_1', partId: 'ir-sensor', x: 430, y: 70, rotation: 0, props: { obstacleDetected: true } },
        { instanceId: 'srv_1', partId: 'servo', x: 440, y: 240, rotation: 0, props: { angle: 90 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 390, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'ir_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'ir_1', pinId: 'out' }, to: { partInstanceId: 'uno_1', pinId: 'D2' }, color: '#38bdf8' },
        { id: 'w3', from: { partInstanceId: 'ir_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w4', from: { partInstanceId: 'uno_1', pinId: 'D9' }, to: { partInstanceId: 'srv_1', pinId: 'sig' }, color: '#f97316' },
        { id: 'w5', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'srv_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w6', from: { partInstanceId: 'srv_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w7', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'relay-fan-switch',
    tier: 'minor',
    categoryTag: 'Power Isolation',
    title: '10. Transistor Relay Switch',
    subtitle: 'PN2222A safely drives a 5V Relay + 1N4007 flyback for a fan motor',
    project: {
      version: 1,
      projectName: 'Transistor Relay Fan Switch',
      backdrop: 'calm-graphite',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Drive 5V Relay Coil via PN2222A Low-Side Switch
const int RELAY_CTRL = 13;

void setup() {
  pinMode(RELAY_CTRL, OUTPUT);
}

void loop() {
  digitalWrite(RELAY_CTRL, HIGH);
  delay(1000);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 30, y: 150, rotation: 0, props: { d13High: true } },
        { instanceId: 'r_b', partId: 'resistor', x: 390, y: 140, rotation: 0, props: { resistance: 1000, powerRating: 0.25 } },
        { instanceId: 'npn_1', partId: 'npn-transistor', x: 510, y: 170, rotation: 0, props: { beta: 100 } },
        { instanceId: 'rel_1', partId: 'relay', x: 590, y: 60, rotation: 0, props: { coilVoltage: 5 } },
        { instanceId: 'mot_1', partId: 'dc-motor', x: 740, y: 70, rotation: 0, props: { windingResistance: 24, ratedVoltage: 9 } },
        { instanceId: 'bat_1', partId: 'battery', x: 740, y: 230, rotation: 0, props: { voltage: 9, internalResistance: 1.5 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 390, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'r_b', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w2', from: { partInstanceId: 'r_b', pinId: 'b' }, to: { partInstanceId: 'npn_1', pinId: 'base' }, color: '#f59e0b' },
        { id: 'w3', from: { partInstanceId: 'npn_1', pinId: 'emitter' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w4', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'rel_1', pinId: 'coil1' }, color: '#f43f5e' },
        { id: 'w5', from: { partInstanceId: 'rel_1', pinId: 'coil2' }, to: { partInstanceId: 'npn_1', pinId: 'collector' }, color: '#38bdf8' },
        { id: 'w6', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'rel_1', pinId: 'com' }, color: '#ff6b3d' },
        { id: 'w7', from: { partInstanceId: 'rel_1', pinId: 'no' }, to: { partInstanceId: 'mot_1', pinId: 'a' }, color: '#fb923c' },
        { id: 'w8', from: { partInstanceId: 'mot_1', pinId: 'b' }, to: { partInstanceId: 'bat_1', pinId: 'neg' }, color: '#334155' },
        { id: 'w9', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w10', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
];

export const MAJOR_EXAMPLES: StarterExample[] = [
  {
    id: 'line-follower-car',
    tier: 'major',
    categoryTag: 'Mobile Robotics',
    title: 'Line Follower Robot Car',
    subtitle: 'Left/Right IR sensors steer dual motors through L293D H-Bridge',
    modelNote:
      'Simplified behavioral model: Toggle Left & Right IR sensors directly on the canvas to simulate curving over a black line, since there is no 2D floor physics engine.',
    openSerialOnLoad: true,
    project: {
      version: 1,
      projectName: 'Line Follower Robot Car',
      backdrop: 'calm-graphite',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Dual-Sensor Line Follower Robot (Arduino + L293D Dual H-Bridge)
const int IR_LEFT = 2;
const int IR_RIGHT = 3;
const int EN1 = 9;
const int IN1 = 5;
const int IN2 = 6;
const int EN2 = 10;
const int IN3 = 11;
const int IN4 = 13;

void setup() {
  pinMode(IR_LEFT, INPUT);
  pinMode(IR_RIGHT, INPUT);
  pinMode(EN1, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(EN2, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int leftHit = digitalRead(IR_LEFT) == LOW;
  int rightHit = digitalRead(IR_RIGHT) == LOW;

  int pwmL = 230;
  if (leftHit) { pwmL = 80; }
  analogWrite(EN1, pwmL);
  digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW);

  int pwmR = 230;
  if (rightHit) { pwmR = 80; }
  analogWrite(EN2, pwmR);
  digitalWrite(IN3, HIGH); digitalWrite(IN4, LOW);

  Serial.print("L="); Serial.print(leftHit);
  Serial.print(" R="); Serial.println(rightHit);
  delay(120);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 30, y: 150, rotation: 0, props: { d13High: false } },
        { instanceId: 'ir_l', partId: 'ir-sensor', x: 420, y: 40, rotation: 0, props: { obstacleDetected: false } },
        { instanceId: 'ir_r', partId: 'ir-sensor', x: 540, y: 40, rotation: 0, props: { obstacleDetected: true } },
        { instanceId: 'drv_1', partId: 'l293d', x: 450, y: 180, rotation: 0, props: { channel1Active: true } },
        { instanceId: 'mot_l', partId: 'dc-motor', x: 640, y: 130, rotation: 0, props: { windingResistance: 24, ratedVoltage: 9 } },
        { instanceId: 'mot_r', partId: 'dc-motor', x: 640, y: 260, rotation: 0, props: { windingResistance: 24, ratedVoltage: 9 } },
        { instanceId: 'bat_1', partId: 'battery', x: 430, y: 390, rotation: 0, props: { voltage: 9, internalResistance: 1.2 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 180, y: 400, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'ir_l', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'ir_r', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w3', from: { partInstanceId: 'ir_l', pinId: 'out' }, to: { partInstanceId: 'uno_1', pinId: 'D2' }, color: '#38bdf8' },
        { id: 'w4', from: { partInstanceId: 'ir_r', pinId: 'out' }, to: { partInstanceId: 'uno_1', pinId: 'D3' }, color: '#38bdf8' },
        { id: 'w5', from: { partInstanceId: 'ir_l', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w6', from: { partInstanceId: 'ir_r', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w7', from: { partInstanceId: 'uno_1', pinId: 'D9' }, to: { partInstanceId: 'drv_1', pinId: 'en1' }, color: '#f59e0b' },
        { id: 'w8', from: { partInstanceId: 'uno_1', pinId: 'D5' }, to: { partInstanceId: 'drv_1', pinId: 'in1' }, color: '#3b82f6' },
        { id: 'w9', from: { partInstanceId: 'uno_1', pinId: 'D6' }, to: { partInstanceId: 'drv_1', pinId: 'in2' }, color: '#8b5cf6' },
        { id: 'w10', from: { partInstanceId: 'uno_1', pinId: 'D10' }, to: { partInstanceId: 'drv_1', pinId: 'en2' }, color: '#f59e0b' },
        { id: 'w11', from: { partInstanceId: 'uno_1', pinId: 'D11' }, to: { partInstanceId: 'drv_1', pinId: 'in3' }, color: '#3b82f6' },
        { id: 'w12', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'drv_1', pinId: 'in4' }, color: '#8b5cf6' },
        { id: 'w13', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'drv_1', pinId: 'vcc1' }, color: '#f43f5e' },
        { id: 'w14', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'drv_1', pinId: 'vcc2' }, color: '#ff6b3d' },
        { id: 'w15', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w16', from: { partInstanceId: 'drv_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w17', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w18', from: { partInstanceId: 'drv_1', pinId: 'out1' }, to: { partInstanceId: 'mot_l', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w19', from: { partInstanceId: 'drv_1', pinId: 'out2' }, to: { partInstanceId: 'mot_l', pinId: 'b' }, color: '#334155' },
        { id: 'w20', from: { partInstanceId: 'drv_1', pinId: 'out3' }, to: { partInstanceId: 'mot_r', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w21', from: { partInstanceId: 'drv_1', pinId: 'out4' }, to: { partInstanceId: 'mot_r', pinId: 'b' }, color: '#334155' },
      ],
    },
  },
  {
    id: 'drone-flight-controller',
    tier: 'major',
    categoryTag: 'Aerial Systems',
    title: 'Drone Flight Controller Layout',
    subtitle: 'Brushed quadrotor PWM MOSFET/BJT motor bus + altitude sonar',
    modelNote:
      'Simplified bench power & PWM model: Brushed coreless rotors are driven safely via PN2222A low-side PWM stages on D3/D5/D6/D9 instead of multi-phase brushless ESCs and 6-axis IMU flight PID physics.',
    openSerialOnLoad: true,
    project: {
      version: 1,
      projectName: 'Drone Flight Controller',
      backdrop: 'dreamy-horizon',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Quadrotor Brushed Flight Controller PWM Bench Test
const int THROTTLE_POT = A0;
const int M_FL = 3;
const int M_FR = 5;
const int M_RL = 6;
const int M_RR = 9;

void setup() {
  pinMode(M_FL, OUTPUT); pinMode(M_FR, OUTPUT);
  pinMode(M_RL, OUTPUT); pinMode(M_RR, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int thr = map(analogRead(THROTTLE_POT), 0, 1023, 80, 240);
  analogWrite(M_FL, thr);
  analogWrite(M_FR, thr);
  analogWrite(M_RL, thr);
  analogWrite(M_RR, thr);
  Serial.print("Quad Throttle PWM: ");
  Serial.println(thr);
  delay(150);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 30, y: 150, rotation: 0, props: { d13High: false } },
        { instanceId: 'pot_1', partId: 'potentiometer', x: 70, y: 380, rotation: 0, props: { totalResistance: 10000, position: 65 } },
        { instanceId: 'sr04_1', partId: 'ultrasonic-hcsr04', x: 240, y: 380, rotation: 0, props: { distanceCm: 120 } },
        { instanceId: 'rb_1', partId: 'resistor', x: 420, y: 50, rotation: 0, props: { resistance: 1000, powerRating: 0.25 } },
        { instanceId: 'rb_2', partId: 'resistor', x: 420, y: 130, rotation: 0, props: { resistance: 1000, powerRating: 0.25 } },
        { instanceId: 'q_1', partId: 'npn-transistor', x: 540, y: 50, rotation: 0, props: { beta: 120 } },
        { instanceId: 'q_2', partId: 'npn-transistor', x: 540, y: 150, rotation: 0, props: { beta: 120 } },
        { instanceId: 'm_1', partId: 'dc-motor', x: 660, y: 40, rotation: 0, props: { windingResistance: 18, ratedVoltage: 5 } },
        { instanceId: 'm_2', partId: 'dc-motor', x: 660, y: 150, rotation: 0, props: { windingResistance: 18, ratedVoltage: 5 } },
        { instanceId: 'bat_1', partId: 'battery', x: 450, y: 340, rotation: 0, props: { voltage: 5, internalResistance: 0.5 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 380, y: 430, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'pot_1', pinId: 'right' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'pot_1', pinId: 'left' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'pot_1', pinId: 'wiper' }, to: { partInstanceId: 'uno_1', pinId: 'A0' }, color: '#8b5cf6' },
        { id: 'w4', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'sr04_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w5', from: { partInstanceId: 'sr04_1', pinId: 'trig' }, to: { partInstanceId: 'uno_1', pinId: 'D10' }, color: '#38bdf8' },
        { id: 'w6', from: { partInstanceId: 'sr04_1', pinId: 'echo' }, to: { partInstanceId: 'uno_1', pinId: 'A1' }, color: '#8b5cf6' },
        { id: 'w7', from: { partInstanceId: 'sr04_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w8', from: { partInstanceId: 'uno_1', pinId: 'D3' }, to: { partInstanceId: 'rb_1', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w9', from: { partInstanceId: 'rb_1', pinId: 'b' }, to: { partInstanceId: 'q_1', pinId: 'base' }, color: '#f59e0b' },
        { id: 'w10', from: { partInstanceId: 'uno_1', pinId: 'D5' }, to: { partInstanceId: 'rb_2', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w11', from: { partInstanceId: 'rb_2', pinId: 'b' }, to: { partInstanceId: 'q_2', pinId: 'base' }, color: '#f59e0b' },
        { id: 'w12', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'm_1', pinId: 'a' }, color: '#f43f5e' },
        { id: 'w13', from: { partInstanceId: 'm_1', pinId: 'b' }, to: { partInstanceId: 'q_1', pinId: 'collector' }, color: '#38bdf8' },
        { id: 'w14', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'm_2', pinId: 'a' }, color: '#f43f5e' },
        { id: 'w15', from: { partInstanceId: 'm_2', pinId: 'b' }, to: { partInstanceId: 'q_2', pinId: 'collector' }, color: '#38bdf8' },
        { id: 'w16', from: { partInstanceId: 'q_1', pinId: 'emitter' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w17', from: { partInstanceId: 'q_2', pinId: 'emitter' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w18', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w19', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'smart-home-monitor',
    tier: 'major',
    categoryTag: 'IoT / Smart Home',
    title: 'Smart Home Climate Monitor',
    subtitle: 'LM35 + DHT11 + 16×2 LCD display + Relay cooling fan & alarm',
    modelNote:
      'Simplified model: HD44780 16×2 LCD displays Inspector message text when powered (5V) rather than decoding bit-banged nibble timing; LM35 live analog voltage is sampled by ATmega328P ADC and printed on Serial.',
    openSerialOnLoad: true,
    project: {
      version: 1,
      projectName: 'Smart Home Monitor',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Smart Home Climate & Relay Hub
const int TEMP_PIN = A0;
const int BUZZER_PIN = 13;

void setup() {
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Smart Home Hub Online!");
}

void loop() {
  int raw = analogRead(TEMP_PIN);
  int tempC = map(raw, 0, 1023, 0, 500);
  Serial.print("Room Temp: "); Serial.print(tempC); Serial.println(" C");
  if (tempC > 30) {
    digitalWrite(BUZZER_PIN, HIGH);
  } else {
    digitalWrite(BUZZER_PIN, LOW);
  }
  delay(200);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 30, y: 160, rotation: 0, props: { d13High: false } },
        { instanceId: 'lcd_1', partId: 'lcd-16x2', x: 430, y: 40, rotation: 0, props: { line1: 'Home Monitor OK ', line2: '26C | 55%RH FAN ' } },
        { instanceId: 'lm35_1', partId: 'lm35', x: 430, y: 210, rotation: 0, props: { temperatureC: 27 } },
        { instanceId: 'dht_1', partId: 'dht11', x: 540, y: 200, rotation: 0, props: { temperatureC: 27, humidityPct: 55 } },
        { instanceId: 'buz_1', partId: 'buzzer', x: 440, y: 340, rotation: 0, props: { resistance: 150 } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 410, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'lcd_1', pinId: 'vdd' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'lcd_1', pinId: 'vss' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'lcd_1', pinId: 'bla' }, color: '#fb923c' },
        { id: 'w4', from: { partInstanceId: 'lcd_1', pinId: 'blk' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w5', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'lm35_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w6', from: { partInstanceId: 'lm35_1', pinId: 'vout' }, to: { partInstanceId: 'uno_1', pinId: 'A0' }, color: '#8b5cf6' },
        { id: 'w7', from: { partInstanceId: 'lm35_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w8', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'dht_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w9', from: { partInstanceId: 'dht_1', pinId: 'data' }, to: { partInstanceId: 'uno_1', pinId: 'D2' }, color: '#38bdf8' },
        { id: 'w10', from: { partInstanceId: 'dht_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w11', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'buz_1', pinId: 'pos' }, color: '#ff6b3d' },
        { id: 'w12', from: { partInstanceId: 'buz_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w13', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'greenhouse-station',
    tier: 'major',
    categoryTag: 'Agri-Tech',
    title: 'Automated Greenhouse Station',
    subtitle: 'LDR sunlight monitor, SG90 roof vent servo, and grow-lamp LED',
    modelNote:
      'Simplified model: Light intensity (%) is adjusted via canvas click or Inspector property rather than diurnal sunlight telemetry.',
    openSerialOnLoad: true,
    project: {
      version: 1,
      projectName: 'Smart Greenhouse Station',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Smart Greenhouse Light + Servo Vent Controller
const int LDR_PIN = A0;
const int VENT_SERVO = 9;
const int GROW_LED = 13;

void setup() {
  pinMode(VENT_SERVO, OUTPUT);
  pinMode(GROW_LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int sun = analogRead(LDR_PIN);
  Serial.print("Sunlight ADC = "); Serial.println(sun);
  if (sun < 450) {
    digitalWrite(GROW_LED, HIGH);
  } else {
    digitalWrite(GROW_LED, LOW);
  }
  if (sun > 650) {
    analogWrite(VENT_SERVO, 220);
  } else {
    analogWrite(VENT_SERVO, 60);
  }
  delay(150);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 30, y: 140, rotation: 0, props: { d13High: false } },
        { instanceId: 'ldr_1', partId: 'ldr', x: 420, y: 60, rotation: 0, props: { lightLevelPct: 30 } },
        { instanceId: 'r_div', partId: 'resistor', x: 520, y: 60, rotation: 0, props: { resistance: 10000, powerRating: 0.25 } },
        { instanceId: 'srv_1', partId: 'servo', x: 440, y: 180, rotation: 0, props: { angle: 45 } },
        { instanceId: 'r_led', partId: 'resistor', x: 430, y: 310, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'led_1', partId: 'led', x: 560, y: 300, rotation: 0, props: { color: 'blue' } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 400, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'ldr_1', pinId: 'a' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'ldr_1', pinId: 'b' }, to: { partInstanceId: 'r_div', pinId: 'a' }, color: '#fbbf24' },
        { id: 'w3', from: { partInstanceId: 'ldr_1', pinId: 'b' }, to: { partInstanceId: 'uno_1', pinId: 'A0' }, color: '#8b5cf6' },
        { id: 'w4', from: { partInstanceId: 'r_div', pinId: 'b' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w5', from: { partInstanceId: 'uno_1', pinId: 'D9' }, to: { partInstanceId: 'srv_1', pinId: 'sig' }, color: '#f97316' },
        { id: 'w6', from: { partInstanceId: 'uno_1', pinId: '5V' }, to: { partInstanceId: 'srv_1', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w7', from: { partInstanceId: 'srv_1', pinId: 'gnd' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w8', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'r_led', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w9', from: { partInstanceId: 'r_led', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#f59e0b' },
        { id: 'w10', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#334155' },
        { id: 'w11', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
  {
    id: 'digital-counter-display',
    tier: 'major',
    categoryTag: 'Digital Logic',
    title: '7-Segment Industrial Counter',
    subtitle: 'Common-Cathode 5161AS 7-segment display driven with 220Ω safety resistors',
    modelNote:
      'Every LED segment routes through an individual 220Ω resistor so continuous per-segment current (~13.6 mA at 5V) stays safely under the 5161AS 25 mA datasheet limit.',
    project: {
      version: 1,
      projectName: '7-Segment Counter Display',
      backdrop: 'calm-graphite',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: `// Drive 7-Segment Digit ("3") via 220-ohm limiting resistors
const int SEG_A = 13;
const int SEG_B = 11;
const int SEG_C = 10;
const int SEG_D = 9;
const int SEG_G = 6;

void setup() {
  pinMode(SEG_A, OUTPUT);
  pinMode(SEG_B, OUTPUT);
  pinMode(SEG_C, OUTPUT);
  pinMode(SEG_D, OUTPUT);
  pinMode(SEG_G, OUTPUT);
}

void loop() {
  digitalWrite(SEG_A, HIGH);
  digitalWrite(SEG_B, HIGH);
  digitalWrite(SEG_C, HIGH);
  digitalWrite(SEG_D, HIGH);
  digitalWrite(SEG_G, HIGH);
  delay(500);
}
`,
      parts: [
        { instanceId: 'uno_1', partId: 'arduino-uno', x: 20, y: 150, rotation: 0, props: { d13High: true } },
        { instanceId: 'ra', partId: 'resistor', x: 400, y: 50, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'rb', partId: 'resistor', x: 400, y: 110, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'rc', partId: 'resistor', x: 400, y: 170, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'rd', partId: 'resistor', x: 400, y: 230, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'rg', partId: 'resistor', x: 400, y: 290, rotation: 0, props: { resistance: 220, powerRating: 0.25 } },
        { instanceId: 'seg_1', partId: 'seven-segment', x: 560, y: 130, rotation: 0, props: { color: 'red' } },
        { instanceId: 'gnd_1', partId: 'ground', x: 200, y: 400, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'uno_1', pinId: 'D13' }, to: { partInstanceId: 'ra', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w2', from: { partInstanceId: 'ra', pinId: 'b' }, to: { partInstanceId: 'seg_1', pinId: 'a' }, color: '#f59e0b' },
        { id: 'w3', from: { partInstanceId: 'uno_1', pinId: 'D11' }, to: { partInstanceId: 'rb', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w4', from: { partInstanceId: 'rb', pinId: 'b' }, to: { partInstanceId: 'seg_1', pinId: 'b' }, color: '#f59e0b' },
        { id: 'w5', from: { partInstanceId: 'uno_1', pinId: 'D10' }, to: { partInstanceId: 'rc', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w6', from: { partInstanceId: 'rc', pinId: 'b' }, to: { partInstanceId: 'seg_1', pinId: 'c' }, color: '#f59e0b' },
        { id: 'w7', from: { partInstanceId: 'uno_1', pinId: 'D9' }, to: { partInstanceId: 'rd', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w8', from: { partInstanceId: 'rd', pinId: 'b' }, to: { partInstanceId: 'seg_1', pinId: 'd' }, color: '#f59e0b' },
        { id: 'w9', from: { partInstanceId: 'uno_1', pinId: 'D6' }, to: { partInstanceId: 'rg', pinId: 'a' }, color: '#ff6b3d' },
        { id: 'w10', from: { partInstanceId: 'rg', pinId: 'b' }, to: { partInstanceId: 'seg_1', pinId: 'g' }, color: '#f59e0b' },
        { id: 'w11', from: { partInstanceId: 'seg_1', pinId: 'com' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w12', from: { partInstanceId: 'uno_1', pinId: 'GND' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    },
  },
];

export const STARTER_EXAMPLES: StarterExample[] = [...MINOR_EXAMPLES, ...MAJOR_EXAMPLES];
