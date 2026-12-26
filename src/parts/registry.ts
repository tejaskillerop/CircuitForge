import { PartCategory, PartDefinition, PartModelQuality } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const partRegistry = new Map<string, PartDefinition<any>>();

const FULL_MODEL_IDS = new Set([
  'battery',
  'usb-power',
  'ground',
  'breadboard',
  'breadboard-full',
  'resistor',
  'capacitor',
  'ceramic-capacitor',
  'supercapacitor',
  'inductor',
  'ferrite-bead',
  'diode',
  'diode-1n4148',
  'diode-schottky',
  'diode-zener',
  'diode-tvs',
  'bridge-rectifier',
  'led',
  'rgb-led',
  'buzzer',
  'passive-buzzer',
  'speaker',
  'dc-motor',
  'hobby-gear-motor',
  'vibration-motor',
  'solenoid',
  'push-button',
  'toggle-switch',
  'slide-switch',
  'dip-switch',
  'reed-switch',
  'tilt-switch',
  'limit-switch',
  'potentiometer',
  'trimmer-pot',
  'ldr',
  'thermistor-ntc',
  'thermistor-ptc',
  'varistor-mov',
  'fuse',
  'transformer',
  'npn-transistor',
  'bc547',
  'transistor-2n3904',
  'transistor-2n3906',
  'tip120',
  'irf540',
  'irfz44n',
  'irlz44n',
  'relay',
  'relay-4ch',
  'ssr-relay',
  'mosfet-module',
  'lm7805',
  'lm7812',
  'ams1117',
  'lm317',
  'battery-holder',
  'aa-battery-pack',
  'cell18650',
  'coin-cell',
  'solar-panel',
]);

export const MODEL_QUALITY_META: Record<
  PartModelQuality,
  { label: string; shortLabel: string; badgeClass: string; summary: string }
> = {
  full: {
    label: 'Full Model',
    shortLabel: 'Full',
    badgeClass:
      'bg-emerald-500/20 text-emerald-950 border border-emerald-600/30 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/30',
    summary: 'Solved with direct DC/circuit equations and pin ratings.',
  },
  simplified: {
    label: 'Simplified Model',
    shortLabel: 'Simplified',
    badgeClass:
      'bg-amber-500/20 text-amber-950 border border-amber-600/30 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30',
    summary: 'Accurate physical pinout & power/logic model; full protocol firmware is simplified.',
  },
  visual: {
    label: 'Visual Only',
    shortLabel: 'Visual',
    badgeClass:
      'bg-slate-500/20 text-slate-900 border border-slate-600/30 dark:bg-slate-500/25 dark:text-slate-200 dark:border-slate-400/30',
    summary: 'Mechanical or prototyping accessory with reference geometry only.',
  },
};

export function getPartModelQuality(def: PartDefinition): PartModelQuality {
  if (def.modelQuality) return def.modelQuality;
  if (FULL_MODEL_IDS.has(def.id)) return 'full';
  return 'simplified';
}

export function getPartSubcategory(def: PartDefinition): string {
  if (def.subcategory) return def.subcategory;
  const hay = `${def.id} ${def.name} ${def.tags.join(' ')}`.toLowerCase();
  if (def.category === 'brain') {
    if (hay.includes('esp')) return 'ESP & Wi-Fi';
    if (hay.includes('pico') || hay.includes('rp2040') || hay.includes('stm32') || hay.includes('teensy')) {
      return 'RP2040, ARM & STM32';
    }
    if (hay.includes('raspberry-pi') || hay.includes('microbit')) return 'SBC & Pocket';
    return 'Arduino & AVR';
  }
  if (def.category === 'power') {
    if (hay.includes('breadboard') || hay.includes('perfboard') || hay.includes('terminal') || hay.includes('header') || hay.includes('adapter') || hay.includes('heatsink') || hay.includes('enclosure') || hay.includes('probe') || hay.includes('psu') || hay.includes('multimeter') || hay.includes('generator') || hay.includes('analyzer')) {
      return 'Lab & Prototyping';
    }
    if (hay.includes('battery') || hay.includes('cell') || hay.includes('solar') || hay.includes('lipo') || hay.includes('aa')) {
      return 'Batteries & Solar';
    }
    return 'Supplies & Chargers';
  }
  if (def.category === 'passive') {
    if (hay.includes('resistor') || hay.includes('rheostat') || hay.includes('thermistor') || hay.includes('varistor') || hay.includes('ldr') || hay.includes('fuse')) {
      return 'Resistors & Protection';
    }
    if (hay.includes('capacitor')) return 'Capacitors';
    return 'Magnetics & Timing';
  }
  if (def.category === 'output') {
    if (hay.includes('oled') || hay.includes('tft') || hay.includes('lcd') || hay.includes('epaper') || hay.includes('nokia') || hay.includes('segment') || hay.includes('matrix') || hay.includes('nixie') || hay.includes('vu') || hay.includes('bar-graph')) {
      return 'Displays & Readouts';
    }
    if (hay.includes('motor') || hay.includes('servo') || hay.includes('stepper') || hay.includes('bldc') || hay.includes('solenoid') || hay.includes('actuator') || hay.includes('pump') || hay.includes('fan')) {
      return 'Motors & Actuators';
    }
    if (hay.includes('buzzer') || hay.includes('speaker') || hay.includes('dfplayer') || hay.includes('amp') || hay.includes('audio')) {
      return 'Audio & Indicators';
    }
    return 'LEDs & Opto';
  }
  if (def.category === 'input') {
    if (hay.includes('switch') || hay.includes('button') || hay.includes('potentiometer') || hay.includes('trimmer') || hay.includes('joystick') || hay.includes('keypad') || hay.includes('encoder') || hay.includes('touch') || hay.includes('membrane')) {
      return 'Switches & Controls';
    }
    if (hay.includes('temp') || hay.includes('dht') || hay.includes('bmp') || hay.includes('bme') || hay.includes('aht') || hay.includes('sht') || hay.includes('htu') || hay.includes('ms56') || hay.includes('thermocouple') || hay.includes('max66') || hay.includes('max318') || hay.includes('tmp36') || hay.includes('lm75') || hay.includes('mlx') || hay.includes('amg') || hay.includes('lm35') || hay.includes('ds18')) {
      return 'Temp & Weather';
    }
    if (hay.includes('mq') || hay.includes('ccs') || hay.includes('sgp') || hay.includes('pms') || hay.includes('mhz') || hay.includes('soil') || hay.includes('rain') || hay.includes('water') || hay.includes('turbid') || hay.includes('tds') || hay.includes('ph')) {
      return 'Gas & Water';
    }
    if (hay.includes('mpu') || hay.includes('bno') || hay.includes('lsm') || hay.includes('adxl') || hay.includes('hmc') || hay.includes('as5') || hay.includes('hall') || hay.includes('vl53') || hay.includes('vl61') || hay.includes('ultrasonic') || hay.includes('lidar') || hay.includes('tf-luna') || hay.includes('pir')) {
      return 'Motion, Mag & Distance';
    }
    if (hay.includes('ina') || hay.includes('acs') || hay.includes('zmpt') || hay.includes('pzem') || hay.includes('hx711') || hay.includes('strain') || hay.includes('flex') || hay.includes('fsr') || hay.includes('piezo') || hay.includes('vibrat') || hay.includes('max3010') || hay.includes('ad8232') || hay.includes('gsr') || hay.includes('pulse')) {
      return 'Force, Bio & Current';
    }
    return 'Optical & Audio Sensors';
  }
  // ic category
  if (hay.includes('hc-') || hay.includes('hm10') || hay.includes('nrf') || hay.includes('lora') || hay.includes('sim') || hay.includes('gps') || hay.includes('rfid') || hay.includes('nfc') || hay.includes('rf-') || hay.includes('can-') || hay.includes('rs485') || hay.includes('max232') || hay.includes('eth-') || hay.includes('esp-now') || hay.includes('usb')) {
    return 'Wireless & Comms';
  }
  if (hay.includes('transistor') || hay.includes('bc5') || hay.includes('2n') || hay.includes('tip') || hay.includes('mje') || hay.includes('irf') || hay.includes('irl') || hay.includes('bs170') || hay.includes('igbt') || hay.includes('scr') || hay.includes('triac') || hay.includes('diac') || hay.includes('ujt') || hay.includes('opto') || hay.includes('pc817') || hay.includes('mosfet')) {
    return 'Transistors & Thyristors';
  }
  if (hay.includes('l29') || hay.includes('l9110') || hay.includes('tb66') || hay.includes('drv') || hay.includes('a4988') || hay.includes('tmc') || hay.includes('uln') || hay.includes('pca9685') || hay.includes('tlc59') || hay.includes('relay')) {
    return 'Motor, Relay & LED Drivers';
  }
  if (hay.includes('lm78') || hay.includes('lm79') || hay.includes('lm317') || hay.includes('lm337') || hay.includes('1117') || hay.includes('mcp1700') || hay.includes('2596') || hay.includes('mp1584') || hay.includes('mt3608') || hay.includes('xl6009') || hay.includes('tp4056') || hay.includes('tp5100') || hay.includes('dw01') || hay.includes('bms') || hay.includes('tl431') || hay.includes('ref3025')) {
    return 'Regulators & BMS';
  }
  return 'Op-Amps, Logic & Memory';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerPart(def: PartDefinition<any>): void {
  partRegistry.set(def.id, def);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getPartDefinition(partId: string): PartDefinition<any> | undefined {
  return partRegistry.get(partId);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getAllParts(): PartDefinition<any>[] {
  return Array.from(partRegistry.values());
}

export function getSubcategoriesForCategory(category: PartCategory | 'all'): string[] {
  const seen = new Set<string>();
  for (const p of getAllParts()) {
    if (category === 'all' || p.category === category) {
      seen.add(getPartSubcategory(p));
    }
  }
  return Array.from(seen).sort();
}

export function searchParts(
  query: string,
  category: PartCategory | 'all' = 'all',
  subcategory: string = 'all'
) {
  const normalized = query.trim().toLowerCase();
  return getAllParts().filter((part) => {
    if (category !== 'all' && part.category !== category) {
      return false;
    }
    const sub = getPartSubcategory(part);
    if (subcategory !== 'all' && sub !== subcategory) {
      return false;
    }
    if (!normalized) return true;
    return (
      part.id.toLowerCase().includes(normalized) ||
      part.name.toLowerCase().includes(normalized) ||
      part.description.toLowerCase().includes(normalized) ||
      sub.toLowerCase().includes(normalized) ||
      part.tags.some((t) => t.toLowerCase().includes(normalized))
    );
  });
}
