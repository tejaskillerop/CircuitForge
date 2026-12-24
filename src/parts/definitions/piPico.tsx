import { Diagnostic, MnaElement, PartDefinition, PinDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { UnoPinElectricalState } from '@/engine/avrRunner';

export interface PiPicoProps extends Record<string, unknown> {
  gp2High: boolean;
}

const PICO_BEHAVIORAL_MAP: Record<string, string> = {
  GP2: 'D2',
  GP3: 'D3',
  GP5: 'D5',
  GP6: 'D6',
  GP9: 'D9',
  GP10: 'D10',
  GP11: 'D11',
  GP13: 'D13',
  GP26: 'A0',
  GP27: 'A1',
  GP28: 'A2',
};

const PICO_ALL_GPIOS = [
  'GP0', 'GP1', 'GP2', 'GP3', 'GP4', 'GP5', 'GP6', 'GP7', 'GP8', 'GP9', 'GP10', 'GP11', 'GP12',
  'GP13', 'GP14', 'GP15', 'GP16', 'GP17', 'GP18', 'GP19', 'GP20', 'GP21', 'GP22', 'GP26', 'GP27', 'GP28',
];

function buildPicoPins(): PinDefinition[] {
  // Official RPi Pico 40-pin DIP (Left 1..20 top-to-bottom, Right 40..21 top-to-bottom)
  const leftSpecs: Array<[string, string, PinDefinition['electricalType'], boolean?]> = [
    ['GP0', 'Pin 1: GP0 (UART0 TX / SPI0 RX)', 'pwm', true],
    ['GP1', 'Pin 2: GP1 (UART0 RX / SPI0 CSn)', 'pwm', true],
    ['GND', 'Pin 3: GND', 'ground', false],
    ['GP2', 'Pin 4: GP2 (SPI0 SCK)', 'pwm', true],
    ['GP3', 'Pin 5: GP3 (SPI0 TX)', 'pwm', true],
    ['GP4', 'Pin 6: GP4 (I2C0 SDA)', 'pwm', true],
    ['GP5', 'Pin 7: GP5 (I2C0 SCL)', 'pwm', true],
    ['GND2', 'Pin 8: GND', 'ground', true],
    ['GP6', 'Pin 9: GP6', 'pwm', true],
    ['GP7', 'Pin 10: GP7', 'pwm', true],
    ['GP8', 'Pin 11: GP8', 'pwm', true],
    ['GP9', 'Pin 12: GP9', 'pwm', true],
    ['GND3', 'Pin 13: GND', 'ground', true],
    ['GP10', 'Pin 14: GP10', 'pwm', true],
    ['GP11', 'Pin 15: GP11', 'pwm', true],
    ['GP12', 'Pin 16: GP12', 'pwm', true],
    ['GP13', 'Pin 17: GP13', 'pwm', true],
    ['GND4', 'Pin 18: GND', 'ground', true],
    ['GP14', 'Pin 19: GP14', 'pwm', true],
    ['GP15', 'Pin 20: GP15', 'pwm', true],
  ];

  const rightSpecs: Array<[string, string, PinDefinition['electricalType'], boolean?]> = [
    ['VBUS', 'Pin 40: VBUS (+5V USB)', 'power', true],
    ['VSYS', 'Pin 39: VSYS (1.8V–5.5V System Input)', 'power', true],
    ['GND5', 'Pin 38: GND', 'ground', true],
    ['3V3_EN', 'Pin 37: 3V3_EN (Regulator Enable)', 'digital', true],
    ['3V3', 'Pin 36: 3V3 (OUT 300mA)', 'power', true],
    ['ADC_VREF', 'Pin 35: ADC_VREF (3.3V Ref)', 'analog', true],
    ['GP28', 'Pin 34: GP28 (ADC2)', 'analog', true],
    ['AGND', 'Pin 33: ADC_GND', 'ground', true],
    ['GP27', 'Pin 32: GP27 (ADC1)', 'analog', true],
    ['GP26', 'Pin 31: GP26 (ADC0)', 'analog', true],
    ['RUN', 'Pin 30: RUN (Reset Active-LOW)', 'digital', true],
    ['GP22', 'Pin 29: GP22', 'pwm', true],
    ['GND6', 'Pin 28: GND', 'ground', true],
    ['GP21', 'Pin 27: GP21', 'pwm', true],
    ['GP20', 'Pin 26: GP20', 'pwm', true],
    ['GP19', 'Pin 25: GP19', 'pwm', true],
    ['GP18', 'Pin 24: GP18', 'pwm', true],
    ['GND7', 'Pin 23: GND', 'ground', true],
    ['GP17', 'Pin 22: GP17', 'pwm', true],
    ['GP16', 'Pin 21: GP16', 'pwm', true],
  ];

  const pins: PinDefinition[] = [];
  leftSpecs.forEach(([id, name, electricalType, optional], i) => {
    pins.push({
      id,
      name,
      shortLabel: id.startsWith('GND') ? 'GND' : id,
      x: 0,
      y: 34 + i * 14,
      side: 'left',
      electricalType,
      maxVoltage: 3.6,
      maxCurrentMa: id.startsWith('GND') ? undefined : 16,
      optional,
    });
  });
  rightSpecs.forEach(([id, name, electricalType, optional], i) => {
    pins.push({
      id,
      name,
      shortLabel: id.startsWith('GND') ? 'GND' : id === 'ADC_VREF' ? 'VRF' : id,
      x: 150,
      y: 34 + i * 14,
      side: 'right',
      electricalType,
      maxVoltage: id === 'VBUS' || id === 'VSYS' ? 5.5 : 3.6,
      maxCurrentMa: id === '3V3' ? 300 : id.startsWith('GND') || id === 'AGND' ? undefined : 16,
      optional,
    });
  });
  return pins;
}

export const piPicoPart: PartDefinition<PiPicoProps> = {
  id: 'raspberry-pi-pico',
  name: 'Raspberry Pi Pico',
  category: 'brain',
  description: 'RP2040 Dual-Cortex-M0+ 40-pin DIP board with 3.3V PIO GPIOs and 3× 12-bit ADCs (GP26–28).',
  pinoutNote:
    'Official Raspberry Pi Pico 40-pin datasheet layout (Pins 1–20 left, 40–21 right; internal green LED on GP25). All GPIOs & ADC0–2 are strictly 3.3V tolerant (50 mA combined bank ceiling, 12–16 mA per pin). Simplified behavioral 3.3V execution maps Arduino pins D2/D3/D5/D6/D9/D10/D11/D13 to GP2/3/5/6/9/10/11/13 and A0–A2 to GP26–28 (PIO state machines not emulated).',
  tags: ['pico', 'rp2040', 'raspberry pi', '3.3v', 'mcu', 'brain'],
  width: 150,
  height: 320,
  defaultProps: { gp2High: true },
  propertySchema: [
    { key: 'gp2High', label: 'GP2 Idle Output (HIGH 3.3V)', type: 'boolean' },
  ],
  pins: buildPicoPins(),
  bomSpec: () => ({
    partName: 'Raspberry Pi Pico (RP2040 40-Pin)',
    partNumber: 'SC0915',
    valueLabel: '3.3V • RP2040 • 40-Pin DIP',
    category: 'Brains',
    approxCostUsd: 4.0,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime, isRunning }) => {
    const elements: MnaElement[] = [
      { kind: 'voltage_source', id: `pico_vbus_${instance.instanceId}`, posNode: pinNetMap.VBUS, negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 0.1, posPinId: 'VBUS' },
      { kind: 'voltage_source', id: `pico_3v3_${instance.instanceId}`, posNode: pinNetMap['3V3'], negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 0.15, posPinId: '3V3', negPinId: 'GND' },
      { kind: 'voltage_source', id: `pico_vref_${instance.instanceId}`, posNode: pinNetMap.ADC_VREF, negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 220, posPinId: 'ADC_VREF' },
      { kind: 'resistor', id: `pico_vsys_${instance.instanceId}`, nodeA: pinNetMap.VSYS, nodeB: pinNetMap.GND, resistance: 100_000, pinAId: 'VSYS' },
      { kind: 'voltage_source', id: `pico_en_${instance.instanceId}`, posNode: pinNetMap['3V3_EN'], negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 100_000, posPinId: '3V3_EN' },
      { kind: 'voltage_source', id: `pico_run_${instance.instanceId}`, posNode: pinNetMap.RUN, negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 10_000, posPinId: 'RUN' },
    ];
    for (const g of ['GND2', 'GND3', 'GND4', 'GND5', 'GND6', 'GND7', 'AGND']) {
      elements.push({ kind: 'resistor', id: `pico_${g}_${instance.instanceId}`, nodeA: pinNetMap[g], nodeB: pinNetMap.GND, resistance: 0.01, pinAId: g });
    }

    const unoPins = runtime.internalState?.unoPins as Record<string, UnoPinElectricalState> | undefined;
    for (const gp of PICO_ALL_GPIOS) {
      const mapped = PICO_BEHAVIORAL_MAP[gp];
      if (isRunning && unoPins && mapped && unoPins[mapped]) {
        const st = unoPins[mapped];
        if (st.isOutput && !['GP26', 'GP27', 'GP28'].includes(gp)) {
          elements.push({
            kind: 'voltage_source',
            id: `pico_${gp}_${instance.instanceId}`,
            posNode: pinNetMap[gp],
            negNode: pinNetMap.GND,
            voltage: Number(((st.voltage / 5.0) * 3.3).toFixed(3)),
            seriesResistance: 1,
            posPinId: gp,
          });
          continue;
        }
      } else if (!isRunning && gp === 'GP2') {
        elements.push({
          kind: 'voltage_source',
          id: `pico_idle_gp2_${instance.instanceId}`,
          posNode: pinNetMap.GP2,
          negNode: pinNetMap.GND,
          voltage: instance.props.gp2High ? 3.3 : 0.0,
          seriesResistance: 1,
          posPinId: 'GP2',
        });
        continue;
      }
      elements.push({ kind: 'resistor', id: `pico_in_${gp}_${instance.instanceId}`, nodeA: pinNetMap[gp], nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: gp });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const v2 = runtime.pinVoltages.GP2 ?? 0;
    const i2 = Math.abs(runtime.pinCurrents.GP2 ?? 0);
    return {
      label: `3.3V • GP2 ${formatVoltage(v2)} (${formatCurrent(i2)})`,
      status: i2 > 0.016 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, definition, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      for (const pin of definition.pins) {
        if (pin.electricalType === 'ground' || pin.id === 'VBUS' || pin.id === 'VSYS') continue;
        const v = (runtime.pinVoltages[pin.id] ?? 0) - (runtime.pinVoltages.GND ?? 0);
        if (v > 3.65) {
          diagnostics.push({
            id: `pico_ov_${instance.instanceId}_${pin.id}`,
            severity: 'error',
            title: `Over-Voltage on RP2040 ${pin.id}!`,
            message: `${pin.id} receives ${formatVoltage(v)}; Raspberry Pi Pico GPIOs & ADCs are NOT 5V tolerant (max 3.6V).`,
            fixHint: 'Convert 5V signals down to 3.3V using a level shifter or resistor divider.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: pin.id }],
            wireIds: [],
          });
        }
        if (pin.id === '3V3' || pin.id === 'ADC_VREF') continue;
        const ma = Math.abs(runtime.pinCurrents[pin.id] ?? 0) * 1000;
        if (ma > 16) {
          diagnostics.push({
            id: `pico_oc_${instance.instanceId}_${pin.id}`,
            severity: 'error',
            title: `Pico ${pin.id} Overcurrent!`,
            message: `${pin.id} is drawing ${ma.toFixed(1)} mA (RP2040 max configurable drive is 12–16 mA).`,
            fixHint: 'Use a higher LED resistor (>=150Ω) or a transistor/MOSFET driver for motors.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: pin.id }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const ledOn = isRunning && ((runtime.pinVoltages.GP13 ?? 0) > 1.8 || (runtime.pinVoltages.GP2 ?? 0) > 1.8);
    const leftLbl = ['GP0', 'GP1', 'GND', 'GP2', 'GP3', 'GP4', 'GP5', 'GND', 'GP6', 'GP7', 'GP8', 'GP9', 'GND', 'GP10', 'GP11', 'GP12', 'GP13', 'GND', 'GP14', 'GP15'];
    const rightLbl = ['VBUS', 'VSYS', 'GND', '3V_EN', '3V3', 'VREF', 'GP28', 'AGND', 'GP27', 'GP26', 'RUN', 'GP22', 'GND', 'GP21', 'GP20', 'GP19', 'GP18', 'GND', 'GP17', 'GP16'];
    return (
      <g>
        <rect x="6" y="4" width="138" height="312" rx="8" fill="#15803d" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        {/* USB Micro Top */}
        <rect x="52" y="0" width="46" height="20" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
        {/* Internal Green GP25 LED & BOOTSEL Button */}
        <circle cx="42" cy="34" r="3.8" fill={ledOn ? '#4ade80' : '#052e16'} />
        <rect x="64" y="64" width="22" height="16" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
        {/* RP2040 QFN-56 Chip */}
        <rect x="56" y="138" width="38" height="38" rx="4" fill="#18181b" stroke="#475569" strokeWidth="1" />
        <text x="75" y="156" textAnchor="middle" fill="#cbd5e1" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          RP2040
        </text>
        <text x="75" y="122" textAnchor="middle" fill="#f0fdf4" fontSize="8" fontWeight="700">
          Pi Pico
        </text>

        {leftLbl.map((lbl, i) => (
          <g key={`pl-${i}`}>
            <circle cx="6" cy={34 + i * 14} r="3" fill="#fbbf24" />
            <text x="13" y={36 + i * 14} fill={lbl === 'GND' ? '#99f6e4' : '#f0fdf4'} fontSize="5.4" fontFamily="JetBrains Mono, monospace">
              {lbl}
            </text>
          </g>
        ))}
        {rightLbl.map((lbl, i) => (
          <g key={`pr-${i}`}>
            <circle cx="144" cy={34 + i * 14} r="3" fill="#fbbf24" />
            <text x="137" y={36 + i * 14} textAnchor="end" fill={lbl === 'GND' || lbl === 'AGND' ? '#99f6e4' : lbl === 'VBUS' || lbl === '3V3' ? '#fed7aa' : '#f0fdf4'} fontSize="5.4" fontFamily="JetBrains Mono, monospace">
              {lbl}
            </text>
          </g>
        ))}
        <title>Raspberry Pi Pico {instance.instanceId}</title>
      </g>
    );
  },
};
