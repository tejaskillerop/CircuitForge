import { describe, expect, it } from 'vitest';
import { getPartDefinition } from '@/parts/registry';
import '@/parts';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { PartInstance, WireInstance } from '@/parts/types';

function makeInst(
  instanceId: string,
  partId: string,
  props: Record<string, unknown> = {}
): PartInstance {
  const def = getPartDefinition(partId);
  return {
    instanceId,
    partId,
    x: 100,
    y: 100,
    rotation: 0,
    props: { ...(def?.defaultProps ?? {}), ...props },
  };
}

function wire(
  id: string,
  p1: string,
  pin1: string,
  p2: string,
  pin2: string
): WireInstance {
  return {
    id,
    from: { partInstanceId: p1, pinId: pin1 },
    to: { partInstanceId: p2, pinId: pin2 },
    color: '#ff6b3d',
  };
}

describe('Stage 8 Wave 1: Boards & MCUs Datasheet Pin Counts & Rules', () => {
  const expectedWave1Pins: Array<[string, number]> = [
    ['raspberry-pi-4', 40],
    ['raspberry-pi-zero-2w', 40],
    ['pi-pico-w', 40],
    ['esp32-s3', 44],
    ['esp32-c3', 16],
    ['esp-01', 8],
    ['arduino-nano', 30],
    ['arduino-mega', 85],
    ['arduino-leonardo', 31],
    ['arduino-pro-mini', 24],
    ['arduino-nano-every', 30],
    ['stm32-blue-pill', 40],
    ['teensy-40', 28],
    ['attiny85', 8],
    ['atmega328p-bare', 28],
    ['microbit', 25],
  ];

  it('registers all 16 Wave 1 MCUs/boards with exact datasheet pin counts and pinout notes', () => {
    for (const [id, pinCount] of expectedWave1Pins) {
      const def = getPartDefinition(id);
      expect(def, `Missing part ${id}`).toBeDefined();
      expect(def!.pins, `Wrong pin count for ${id}`).toHaveLength(pinCount);
      expect(def!.pinoutNote?.length ?? 0).toBeGreaterThan(20);
    }
  });

  it('flags 5V fed into a 3.3V-only Teensy 4.0 pin while allowing 5V on STM32 Blue Pill FT pin', () => {
    const bat5v = makeInst('bat1', 'battery', { voltage: 5.0 });
    const gnd = makeInst('gnd1', 'ground');
    const teensy = makeInst('t40', 'teensy-40');
    const wires = [
      wire('w1', 'bat1', 'neg', 'gnd1', 'gnd'),
      wire('w2', 't40', 'GND_L', 'gnd1', 'gnd'),
      wire('w3', 'bat1', 'pos', 't40', 'D2'),
    ];
    const runtime = solveCircuitDC([bat5v, gnd, teensy], wires);
    const diags = runSmartChecker([bat5v, gnd, teensy], wires, runtime);
    expect(diags.some((d) => d.title.includes('5V Into 3.3V Pin'))).toBe(true);

    // STM32 Blue Pill PA8 is 5V-tolerant (FT)
    const bp = makeInst('bp1', 'stm32-blue-pill');
    const bpWires = [
      wire('w4', 'bat1', 'neg', 'gnd1', 'gnd'),
      wire('w5', 'bp1', 'GND_L1', 'gnd1', 'gnd'),
      wire('w6', 'bat1', 'pos', 'bp1', 'PA8'),
    ];
    const bpRuntime = solveCircuitDC([bat5v, gnd, bp], bpWires);
    const bpDiags = runSmartChecker([bat5v, gnd, bp], bpWires, bpRuntime);
    expect(bpDiags.some((d) => d.title.includes('5V Into 3.3V Pin'))).toBe(false);
  });
});

describe('Stage 8 Wave 2: Passives, Diodes, Displays & Switches', () => {
  const expectedWave2Pins: Array<[string, number]> = [
    ['trimmer-pot', 3],
    ['thermistor-ntc', 2],
    ['thermistor-ptc', 2],
    ['varistor-mov', 2],
    ['ceramic-capacitor', 2],
    ['ferrite-bead', 2],
    ['fuse', 2],
    ['crystal', 2],
    ['ceramic-resonator', 3],
    ['transformer', 4],
    ['diode-1n4148', 2],
    ['diode-schottky', 2],
    ['diode-zener', 2],
    ['diode-tvs', 2],
    ['bridge-rectifier', 4],
    ['rgb-led', 4],
    ['ws2812b', 4],
    ['four-digit-7seg', 12],
    ['dot-matrix-8x8', 16],
    ['max7219', 5],
    ['slide-switch', 3],
    ['dip-switch', 8],
  ];

  it('registers all 22 Wave 2 parts with exact datasheet pin counts', () => {
    for (const [id, pinCount] of expectedWave2Pins) {
      const def = getPartDefinition(id);
      expect(def, `Missing part ${id}`).toBeDefined();
      expect(def!.pins, `Wrong pin count for ${id}`).toHaveLength(pinCount);
    }
  });
});

describe('Stage 8 Wave 3: Switches, Transistors & Power', () => {
  const expectedWave3Pins: Array<[string, number]> = [
    ['rotary-encoder', 5],
    ['joystick', 5],
    ['keypad-4x4', 8],
    ['touch-ttp223', 3],
    ['reed-switch', 2],
    ['tilt-switch', 2],
    ['limit-switch', 3],
    ['bc547', 3],
    ['transistor-2n3904', 3],
    ['transistor-2n3906', 3],
    ['tip120', 3],
    ['irfz44n', 3],
    ['irlz44n', 3],
    ['ssr-relay', 4],
    ['lm7812', 3],
    ['lm317', 3],
    ['lm2596-buck', 4],
    ['mt3608-boost', 4],
    ['tp4056', 6],
    ['battery-holder', 2],
    ['cell-18650', 2],
    ['coin-cell', 2],
    ['solar-panel', 2],
  ];

  it('registers all 23 Wave 3 parts with exact datasheet pin counts', () => {
    for (const [id, pinCount] of expectedWave3Pins) {
      const def = getPartDefinition(id);
      expect(def, `Missing part ${id}`).toBeDefined();
      expect(def!.pins, `Wrong pin count for ${id}`).toHaveLength(pinCount);
    }
  });
});

describe('Stage 8 Wave 4: ICs, Drivers, ADCs, DAC & RTC', () => {
  const expectedWave4Pins: Array<[string, number]> = [
    ['tl072', 8],
    ['ic-74hc00', 14],
    ['ic-74hc04', 14],
    ['ic-74hc08', 14],
    ['ic-74hc14', 14],
    ['ic-74hc74', 14],
    ['ic-74hc165', 16],
    ['cd4511', 16],
    ['cd4051', 16],
    ['l298n', 13],
    ['tb6612fng', 16],
    ['mcp3008', 16],
    ['ads1115', 10],
    ['mcp4725', 5],
    ['ds3231', 6],
    ['pcf8574', 16],
  ];

  it('registers all 16 Wave 4 ICs with exact datasheet pin counts', () => {
    for (const [id, pinCount] of expectedWave4Pins) {
      const def = getPartDefinition(id);
      expect(def, `Missing part ${id}`).toBeDefined();
      expect(def!.pins, `Wrong pin count for ${id}`).toHaveLength(pinCount);
    }
  });
});

describe('Stage 8 Wave 5: Environment-Slider Sensors', () => {
  const expectedWave5Pins: Array<[string, number]> = [
    ['dht22', 4],
    ['ds18b20', 3],
    ['bmp280', 6],
    ['bme280', 6],
    ['pir-sensor', 3],
    ['mq2-gas', 4],
    ['mq135-gas', 4],
    ['soil-moisture', 4],
    ['rain-sensor', 4],
    ['sound-sensor', 4],
    ['flame-sensor', 4],
    ['adxl345', 8],
    ['hmc5883l', 5],
    ['max30102', 5],
    ['acs712', 5],
    ['ina219', 6],
    ['hx711-loadcell', 6],
    ['gps-neo6m', 4],
  ];

  it('registers all 18 Wave 5 sensors with exact datasheet pin counts and environment sliders', () => {
    for (const [id, pinCount] of expectedWave5Pins) {
      const def = getPartDefinition(id);
      expect(def, `Missing part ${id}`).toBeDefined();
      expect(def!.pins, `Wrong pin count for ${id}`).toHaveLength(pinCount);
      expect(def!.propertySchema.length, `Missing environment slider on ${id}`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('Stage 8 Wave 6: Displays, Motors, Communication & Lab Tools', () => {
  const expectedWave6Pins: Array<[string, number]> = [
    ['lcd-20x4-i2c', 4],
    ['tft-st7735', 8],
    ['passive-buzzer', 2],
    ['speaker', 2],
    ['dfplayer-mini', 16],
    ['hobby-gear-motor', 2],
    ['servo-mg996r', 3],
    ['stepper-28byj48', 5],
    ['stepper-nema17', 4],
    ['driver-a4988', 16],
    ['driver-drv8825', 16],
    ['bldc-esc', 8],
    ['solenoid', 2],
    ['vibration-motor', 2],
    ['hc06', 4],
    ['nrf24l01', 8],
    ['lora-sx1278', 8],
    ['sim800l', 7],
    ['rfid-rc522', 8],
    ['nfc-pn532', 4],
    ['ir-receiver', 3],
    ['rf-433-pair', 6],
    ['can-mcp2515', 9],
    ['rs485-max485', 8],
    ['function-generator', 2],
    ['bench-psu', 2],
    ['multimeter', 2],
    ['scope-probe', 2],
    ['logic-analyzer', 5],
    ['aa-battery-pack', 2],
  ];

  it('registers all 30 Wave 6 parts with exact datasheet pin counts', () => {
    for (const [id, pinCount] of expectedWave6Pins) {
      const def = getPartDefinition(id);
      expect(def, `Missing part ${id}`).toBeDefined();
      expect(def!.pins, `Wrong pin count for ${id}`).toHaveLength(pinCount);
    }
  });
});
