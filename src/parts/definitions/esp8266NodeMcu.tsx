import { Diagnostic, MnaElement, PartDefinition, PinDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { UnoPinElectricalState } from '@/engine/avrRunner';

export interface Esp8266Props extends Record<string, unknown> {
  d4High: boolean;
}

const NODEMCU_BEHAVIORAL_MAP: Record<string, string> = {
  D4: 'D2', // Built-in LED / GPIO2
  D1: 'D3', // GPIO5
  D2: 'D5', // GPIO4
  D5: 'D6', // GPIO14
  D6: 'D9', // GPIO12
  D7: 'D10', // GPIO13
  D8: 'D11', // GPIO15
  D0: 'D13', // GPIO16
  A0: 'A0',
};

const NODEMCU_GPIO_PINS = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'RX', 'TX', 'A0', 'SD3', 'SD2', 'SD1', 'CMD', 'SDO', 'CLK'];

function buildNodeMcuPins(): PinDefinition[] {
  const leftSpecs: Array<[string, string, string, PinDefinition['electricalType'], boolean?]> = [
    ['A0', 'A0 (ADC0 • 0–3.3V on NodeMCU divider)', 'A0', 'analog', true],
    ['RSV1', 'Reserved (NC)', 'RSV', 'passive', true],
    ['RSV2', 'Reserved (NC)', 'RSV', 'passive', true],
    ['SD3', 'SDD3 (GPIO10)', 'SD3', 'digital', true],
    ['SD2', 'SDD2 (GPIO9)', 'SD2', 'digital', true],
    ['SD1', 'SDD1 (MOSI / Flash)', 'SD1', 'digital', true],
    ['CMD', 'SDCMD (CS / Flash)', 'CMD', 'digital', true],
    ['SDO', 'SDD0 (MISO / Flash)', 'SD0', 'digital', true],
    ['CLK', 'SDCLK (SCLK / Flash)', 'CLK', 'digital', true],
    ['GND', 'Ground (GND Left)', 'GND', 'ground', false],
    ['3V3_1', '3.3V Out (Left)', '3V3', 'power', true],
    ['EN', 'EN (CH_PD Chip Enable)', 'EN', 'digital', true],
    ['RST', 'RST (Reset Active-LOW)', 'RST', 'digital', true],
    ['GND2', 'Ground (GND Bottom-Left)', 'GND', 'ground', true],
    ['VIN', 'VIN (5V USB / Ext Supply)', 'VIN', 'power', true],
  ];

  const rightSpecs: Array<[string, string, string, PinDefinition['electricalType'], boolean?]> = [
    ['D0', 'D0 (GPIO16 / WAKE)', 'D0', 'digital', true],
    ['D1', 'D1 (GPIO5 / I2C SCL)', 'D1', 'pwm', true],
    ['D2', 'D2 (GPIO4 / I2C SDA)', 'D2', 'pwm', true],
    ['D3', 'D3 (GPIO0 / FLASH Strapping)', 'D3', 'digital', true],
    ['D4', 'D4 (GPIO2 / Built-in LED)', 'D4', 'pwm', true],
    ['3V3', '3.3V Regulated Output (Primary)', '3V3', 'power', true],
    ['GND3', 'Ground (GND Mid-Right)', 'GND', 'ground', true],
    ['D5', 'D5 (GPIO14 / HSCLK)', 'D5', 'pwm', true],
    ['D6', 'D6 (GPIO12 / HMISO)', 'D6', 'pwm', true],
    ['D7', 'D7 (GPIO13 / HMOSI)', 'D7', 'pwm', true],
    ['D8', 'D8 (GPIO15 / Strapping Boot-LOW)', 'D8', 'pwm', true],
    ['RX', 'RX (GPIO3 / UART RX)', 'RX', 'digital', true],
    ['TX', 'TX (GPIO1 / UART TX)', 'TX', 'digital', true],
    ['GND4', 'Ground (GND Bottom-Right)', 'GND', 'ground', true],
    ['3V3_2', '3.3V Out (Bottom-Right)', '3V3', 'power', true],
  ];

  const pins: PinDefinition[] = [];
  leftSpecs.forEach(([id, name, shortLabel, electricalType, optional], i) => {
    pins.push({
      id,
      name,
      shortLabel,
      x: 0,
      y: 44 + i * 16,
      side: 'left',
      electricalType,
      maxVoltage: id === 'VIN' ? 10 : 3.6,
      maxCurrentMa: id.startsWith('3V3') ? 500 : 12,
      optional,
    });
  });
  rightSpecs.forEach(([id, name, shortLabel, electricalType, optional], i) => {
    pins.push({
      id,
      name,
      shortLabel,
      x: 170,
      y: 44 + i * 16,
      side: 'right',
      electricalType,
      maxVoltage: 3.6,
      maxCurrentMa: id.startsWith('3V3') ? 500 : 12,
      optional,
    });
  });
  return pins;
}

export const esp8266NodeMcuPart: PartDefinition<Esp8266Props> = {
  id: 'esp8266-nodemcu',
  name: 'ESP8266 NodeMCU',
  category: 'brain',
  description: 'NodeMCU v1.0 (ESP-12E) 30-pin 3.3V Wi-Fi board with D0–D8 and A0 (0–3.3V) pins.',
  pinoutNote:
    'Amica NodeMCU v1.0 (ESP-12E) 30-pin layout (D0=GPIO16, D1=GPIO5, D2=GPIO4, D3=GPIO0, D4=GPIO2, D5=GPIO14, D6=GPIO12, D7=GPIO13, D8=GPIO15). Strictly 3.3V logic with 12 mA max per GPIO; D3(GPIO0) and D8(GPIO15) are boot strapping pins; SD1/CMD/SD0/CLK connect to internal SPI flash and should stay unwired. Simplified behavioral 3.3V sketch execution via shared editor (Wi-Fi stack not emulated).',
  tags: ['esp8266', 'nodemcu', 'esp-12e', 'wifi', '3.3v', 'mcu', 'brain'],
  width: 170,
  height: 288,
  defaultProps: { d4High: true },
  propertySchema: [
    { key: 'd4High', label: 'D4 (GPIO2) Idle Output (HIGH 3.3V)', type: 'boolean' },
  ],
  pins: buildNodeMcuPins(),
  bomSpec: () => ({
    partName: 'NodeMCU v1.0 ESP8266 (ESP-12E)',
    partNumber: 'NODEMCU-ESP12E-CP2102',
    valueLabel: '3.3V • 12mA GPIO • Wi-Fi',
    category: 'Brains',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime, isRunning }) => {
    const elements: MnaElement[] = [
      { kind: 'voltage_source', id: `n8266_3v3_${instance.instanceId}`, posNode: pinNetMap['3V3'], negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 0.15, posPinId: '3V3', negPinId: 'GND' },
      { kind: 'resistor', id: `n8266_3v1_${instance.instanceId}`, nodeA: pinNetMap['3V3_1'], nodeB: pinNetMap['3V3'], resistance: 0.01, pinAId: '3V3_1' },
      { kind: 'resistor', id: `n8266_3v2_${instance.instanceId}`, nodeA: pinNetMap['3V3_2'], nodeB: pinNetMap['3V3'], resistance: 0.01, pinAId: '3V3_2' },
      { kind: 'resistor', id: `n8266_g2_${instance.instanceId}`, nodeA: pinNetMap.GND2, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND2' },
      { kind: 'resistor', id: `n8266_g3_${instance.instanceId}`, nodeA: pinNetMap.GND3, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND3' },
      { kind: 'resistor', id: `n8266_g4_${instance.instanceId}`, nodeA: pinNetMap.GND4, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND4' },
      { kind: 'resistor', id: `n8266_vin_${instance.instanceId}`, nodeA: pinNetMap.VIN, nodeB: pinNetMap.GND, resistance: 100_000, pinAId: 'VIN' },
      { kind: 'voltage_source', id: `n8266_en_${instance.instanceId}`, posNode: pinNetMap.EN, negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 10_000, posPinId: 'EN' },
      { kind: 'voltage_source', id: `n8266_rst_${instance.instanceId}`, posNode: pinNetMap.RST, negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 10_000, posPinId: 'RST' },
    ];

    const unoPins = runtime.internalState?.unoPins as Record<string, UnoPinElectricalState> | undefined;
    for (const pin of NODEMCU_GPIO_PINS) {
      const mapped = NODEMCU_BEHAVIORAL_MAP[pin];
      if (isRunning && unoPins && mapped && unoPins[mapped]) {
        const st = unoPins[mapped];
        if (st.isOutput && pin !== 'A0') {
          elements.push({
            kind: 'voltage_source',
            id: `n8266_${pin}_${instance.instanceId}`,
            posNode: pinNetMap[pin],
            negNode: pinNetMap.GND,
            voltage: Number(((st.voltage / 5.0) * 3.3).toFixed(3)),
            seriesResistance: 1,
            posPinId: pin,
          });
          continue;
        }
      } else if (!isRunning && pin === 'D4') {
        elements.push({
          kind: 'voltage_source',
          id: `n8266_idle_d4_${instance.instanceId}`,
          posNode: pinNetMap.D4,
          negNode: pinNetMap.GND,
          voltage: instance.props.d4High ? 3.3 : 0.0,
          seriesResistance: 1,
          posPinId: 'D4',
        });
        continue;
      }
      elements.push({ kind: 'resistor', id: `n8266_in_${pin}_${instance.instanceId}`, nodeA: pinNetMap[pin], nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: pin });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const v4 = runtime.pinVoltages.D4 ?? 0;
    const i4 = Math.abs(runtime.pinCurrents.D4 ?? 0);
    return {
      label: `3.3V • D4 ${formatVoltage(v4)} (${formatCurrent(i4)})`,
      status: i4 > 0.012 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, definition, runtime, connectedPins }) => {
      const diagnostics: Diagnostic[] = [];
      for (const pin of definition.pins) {
        if (pin.electricalType === 'ground' || pin.id === 'VIN') continue;
        const v = (runtime.pinVoltages[pin.id] ?? 0) - (runtime.pinVoltages.GND ?? 0);
        if (v > 3.65) {
          diagnostics.push({
            id: `n8266_ov_${instance.instanceId}_${pin.id}`,
            severity: 'error',
            title: `Over-Voltage on NodeMCU ${pin.id}!`,
            message: `${pin.id} receives ${formatVoltage(v)}, exceeding ESP8266's 3.3V logic rating.`,
            fixHint: 'Step down 5V signals to 3.3V before connecting to NodeMCU.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: pin.id }],
            wireIds: [],
          });
        }
        if (!pin.id.startsWith('3V3')) {
          const ma = Math.abs(runtime.pinCurrents[pin.id] ?? 0) * 1000;
          if (ma > 12) {
            diagnostics.push({
              id: `n8266_oc_${instance.instanceId}_${pin.id}`,
              severity: 'error',
              title: `NodeMCU ${pin.id} Exceeds 12 mA Limit!`,
              message: `${pin.id} is passing ${ma.toFixed(1)} mA; ESP8266 GPIOs are rated for only 12 mA max.`,
              fixHint: 'Use a higher resistor (e.g. 330Ω for LEDs) or buffer heavy loads with an NPN/MOSFET.',
              partInstanceIds: [instance.instanceId],
              pinRefs: [{ partInstanceId: instance.instanceId, pinId: pin.id }],
              wireIds: [],
            });
          }
        }
      }
      for (const flashPin of ['SD1', 'CMD', 'SDO', 'CLK']) {
        if (connectedPins[flashPin]) {
          diagnostics.push({
            id: `n8266_flash_${instance.instanceId}_${flashPin}`,
            severity: 'warning',
            title: `Reserved Flash Pin ${flashPin} Connected`,
            message: `${flashPin} connects to the internal ESP-12E SPI flash chip; external wiring usually crashes the firmware.`,
            fixHint: 'Move connections to D1–D7 instead.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: flashPin }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const ledOn = isRunning && (runtime.pinVoltages.D4 ?? 0) > 1.8;
    const leftLbl = ['A0', 'RSV', 'RSV', 'SD3', 'SD2', 'SD1', 'CMD', 'SD0', 'CLK', 'GND', '3V3', 'EN', 'RST', 'GND', 'VIN'];
    const rightLbl = ['D0', 'D1', 'D2', 'D3', 'D4', '3V3', 'GND', 'D5', 'D6', 'D7', 'D8', 'RX', 'TX', 'GND', '3V3'];
    return (
      <g>
        <rect x="6" y="4" width="158" height="280" rx="10" fill="#1e293b" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        {/* ESP-12E RF Shield */}
        <rect x="46" y="6" width="78" height="24" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="1" />
        <path d="M 55 24 L 55 12 L 70 12 L 70 24 L 85 24 L 85 12 L 105 12" fill="none" stroke="#eab308" strokeWidth="2" />
        <rect x="44" y="30" width="82" height="68" rx="6" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.1" />
        <text x="85" y="60" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ESP-12E
        </text>
        <text x="85" y="72" textAnchor="middle" fill="#475569" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
          NodeMCU v1.0
        </text>

        <rect x="64" y="264" width="42" height="20" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="114" cy="40" r="3.6" fill={ledOn ? '#38bdf8' : '#082f49'} />

        {leftLbl.map((lbl, i) => (
          <g key={`nl-${i}`}>
            <circle cx="6" cy={44 + i * 16} r="3.2" fill="#fbbf24" />
            <text x="14" y={46.5 + i * 16} fill={lbl === 'GND' ? '#2dd4bf' : lbl === 'VIN' || lbl === '3V3' ? '#fb923c' : '#e2e8f0'} fontSize="6" fontFamily="JetBrains Mono, monospace">
              {lbl}
            </text>
          </g>
        ))}
        {rightLbl.map((lbl, i) => (
          <g key={`nr-${i}`}>
            <circle cx="164" cy={44 + i * 16} r="3.2" fill="#fbbf24" />
            <text x="156" y={46.5 + i * 16} textAnchor="end" fill={lbl === 'GND' ? '#2dd4bf' : lbl === '3V3' ? '#fb923c' : '#e2e8f0'} fontSize="6" fontFamily="JetBrains Mono, monospace">
              {lbl}
            </text>
          </g>
        ))}
        <text x="85" y="138" textAnchor="middle" fill="#2dd4bf" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ESP8266
        </text>
        <text x="85" y="150" textAnchor="middle" fill="#cbd5e1" fontSize="7" fontFamily="JetBrains Mono, monospace">
          3.3V / 12mA
        </text>
        <title>ESP8266 NodeMCU {instance.instanceId}</title>
      </g>
    );
  },
};
