import { Diagnostic, MnaElement, PartDefinition, PinDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { UnoPinElectricalState } from '@/engine/avrRunner';

export interface Esp32Props extends Record<string, unknown> {
  gpio2High: boolean;
}

// Channel mapping from simplified shared Arduino runtime to ESP32 DevKit V1 GPIOs (scaled to 3.3V logic)
const ESP32_BEHAVIORAL_MAP: Record<string, string> = {
  GPIO2: 'D2',
  GPIO4: 'D3',
  GPIO5: 'D5',
  GPIO18: 'D6',
  GPIO19: 'D9',
  GPIO21: 'D10',
  GPIO22: 'D11',
  GPIO13: 'D13',
  GPIO34: 'A0',
  GPIO35: 'A1',
  GPIO32: 'A2',
};

const INPUT_ONLY_PINS = new Set(['GPIO34', 'GPIO35', 'GPIO36', 'GPIO39']);
const GPIO_PINS = [
  'GPIO36', 'GPIO39', 'GPIO34', 'GPIO35', 'GPIO32', 'GPIO33', 'GPIO25', 'GPIO26', 'GPIO27',
  'GPIO14', 'GPIO12', 'GPIO13', 'GPIO23', 'GPIO22', 'GPIO1', 'GPIO3', 'GPIO21', 'GPIO19',
  'GPIO18', 'GPIO5', 'GPIO17', 'GPIO16', 'GPIO4', 'GPIO2', 'GPIO15',
];

function buildEsp32Pins(): PinDefinition[] {
  const leftSpecs: Array<[string, string, string, PinDefinition['electricalType'], boolean?]> = [
    ['EN', 'EN (CHIP_PU Reset)', 'EN', 'digital', true],
    ['GPIO36', 'GPIO36 (VP / ADC1_CH0 Input-Only)', 'VP', 'analog', true],
    ['GPIO39', 'GPIO39 (VN / ADC1_CH3 Input-Only)', 'VN', 'analog', true],
    ['GPIO34', 'GPIO34 (ADC1_CH6 Input-Only)', 'D34', 'analog', true],
    ['GPIO35', 'GPIO35 (ADC1_CH7 Input-Only)', 'D35', 'analog', true],
    ['GPIO32', 'GPIO32 (ADC1_CH4 / Touch9)', 'D32', 'analog', true],
    ['GPIO33', 'GPIO33 (ADC1_CH5 / Touch8)', 'D33', 'analog', true],
    ['GPIO25', 'GPIO25 (DAC1 / ADC2_CH8)', 'D25', 'pwm', true],
    ['GPIO26', 'GPIO26 (DAC2 / ADC2_CH9)', 'D26', 'pwm', true],
    ['GPIO27', 'GPIO27 (ADC2_CH7)', 'D27', 'digital', true],
    ['GPIO14', 'GPIO14 (HSPI_CLK)', 'D14', 'digital', true],
    ['GPIO12', 'GPIO12 (Strapping Boot-LOW)', 'D12', 'digital', true],
    ['GND', 'Ground (GND Left)', 'GND', 'ground', false],
    ['GPIO13', 'GPIO13 (HSPI_MOSI / Built-in Ch13)', 'D13', 'pwm', true],
    ['VIN', 'VIN (5V USB / Ext Supply)', 'VIN', 'power', true],
  ];

  const rightSpecs: Array<[string, string, string, PinDefinition['electricalType'], boolean?]> = [
    ['GPIO23', 'GPIO23 (VSPI_MOSI)', 'D23', 'digital', true],
    ['GPIO22', 'GPIO22 (I2C_SCL)', 'D22', 'digital', true],
    ['GPIO1', 'GPIO1 (UART0_TX)', 'TX0', 'digital', true],
    ['GPIO3', 'GPIO3 (UART0_RX)', 'RX0', 'digital', true],
    ['GPIO21', 'GPIO21 (I2C_SDA)', 'D21', 'digital', true],
    ['GPIO19', 'GPIO19 (VSPI_MISO)', 'D19', 'pwm', true],
    ['GPIO18', 'GPIO18 (VSPI_CLK)', 'D18', 'pwm', true],
    ['GPIO5', 'GPIO5 (VSPI_CS / Strapping)', 'D5', 'pwm', true],
    ['GPIO17', 'GPIO17 (UART2_TX)', 'TX2', 'digital', true],
    ['GPIO16', 'GPIO16 (UART2_RX)', 'RX2', 'digital', true],
    ['GPIO4', 'GPIO4 (ADC2_CH0)', 'D4', 'pwm', true],
    ['GPIO2', 'GPIO2 (Built-in Blue LED / Strapping)', 'D2', 'pwm', true],
    ['GPIO15', 'GPIO15 (Strapping)', 'D15', 'digital', true],
    ['GND2', 'Ground (GND Right)', 'GND', 'ground', true],
    ['3V3', '3.3V Regulated Output', '3V3', 'power', true],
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
      maxVoltage: id === 'VIN' ? 12 : 3.6,
      maxCurrentMa: INPUT_ONLY_PINS.has(id) ? 1 : id === '3V3' ? 600 : 40,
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
      maxCurrentMa: id === '3V3' ? 600 : 40,
      optional,
    });
  });
  return pins;
}

export const esp32DevKitPart: PartDefinition<Esp32Props> = {
  id: 'esp32-devkit',
  name: 'ESP32 DevKit V1',
  category: 'brain',
  description:
    'DOIT ESP32-WROOM-32 30-pin 3.3V Wi-Fi/BLE DevKit with input-only VP/VN/34/35 and ADC/DAC pins.',
  pinoutNote:
    'DOIT ESP32 DevKit V1 30-pin layout (15 left + 15 right). All GPIOs are strictly 3.3V logic (NOT 5V tolerant); GPIO34/35/36(VP)/39(VN) are input-only with no internal pullups; GPIO12 is a boot strapping pin. Simplified behavioral model: sketch execution maps D2→GPIO2, D3→GPIO4, D5→GPIO5, D6→GPIO18, D9→GPIO19, D10→GPIO21, D11→GPIO22, D13→GPIO13, A0→GPIO34, A1→GPIO35, A2→GPIO32 scaled to 3.3V (Wi-Fi/BLE radio not simulated).',
  tags: ['esp32', 'devkit', 'wifi', 'ble', '3.3v', 'microcontroller', 'brain', 'mcu'],
  model3d: { kind: 'esp32-devkit' },
  width: 170,
  height: 288,
  defaultProps: {
    gpio2High: true,
  },
  propertySchema: [
    { key: 'gpio2High', label: 'GPIO2 Idle Output (HIGH 3.3V)', type: 'boolean' },
  ],
  pins: buildEsp32Pins(),
  bomSpec: () => ({
    partName: 'DOIT ESP32 DevKit V1 (30-Pin ESP-WROOM-32)',
    partNumber: 'ESP32-DEVKIT-V1-30P',
    valueLabel: '3.3V Logic • Wi-Fi/BLE',
    category: 'Brains',
    approxCostUsd: 7.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime, isRunning }) => {
    const elements: MnaElement[] = [
      {
        kind: 'voltage_source',
        id: `esp32_3v3_${instance.instanceId}`,
        posNode: pinNetMap['3V3'],
        negNode: pinNetMap.GND,
        voltage: 3.3,
        seriesResistance: 0.12,
        posPinId: '3V3',
        negPinId: 'GND',
      },
      { kind: 'resistor', id: `esp32_gnd2_${instance.instanceId}`, nodeA: pinNetMap.GND2, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND2', pinBId: 'GND' },
      { kind: 'resistor', id: `esp32_vin_${instance.instanceId}`, nodeA: pinNetMap.VIN, nodeB: pinNetMap.GND, resistance: 100_000, pinAId: 'VIN' },
      { kind: 'voltage_source', id: `esp32_en_${instance.instanceId}`, posNode: pinNetMap.EN, negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 10_000, posPinId: 'EN' },
    ];

    const unoPins = runtime.internalState?.unoPins as Record<string, UnoPinElectricalState> | undefined;

    for (const gpio of GPIO_PINS) {
      const mappedAvr = ESP32_BEHAVIORAL_MAP[gpio];
      if (isRunning && unoPins && mappedAvr && unoPins[mappedAvr]) {
        const st = unoPins[mappedAvr];
        if (st.isOutput && !INPUT_ONLY_PINS.has(gpio)) {
          elements.push({
            kind: 'voltage_source',
            id: `esp32_${gpio}_${instance.instanceId}`,
            posNode: pinNetMap[gpio],
            negNode: pinNetMap.GND,
            voltage: Number(((st.voltage / 5.0) * 3.3).toFixed(3)),
            seriesResistance: 1,
            posPinId: gpio,
          });
          continue;
        }
        if (st.isPullup && !INPUT_ONLY_PINS.has(gpio)) {
          elements.push({
            kind: 'voltage_source',
            id: `esp32_pu_${gpio}_${instance.instanceId}`,
            posNode: pinNetMap[gpio],
            negNode: pinNetMap.GND,
            voltage: 3.3,
            seriesResistance: 45_000,
            posPinId: gpio,
          });
          continue;
        }
      } else if (!isRunning && gpio === 'GPIO2') {
        elements.push({
          kind: 'voltage_source',
          id: `esp32_idle2_${instance.instanceId}`,
          posNode: pinNetMap.GPIO2,
          negNode: pinNetMap.GND,
          voltage: instance.props.gpio2High ? 3.3 : 0.0,
          seriesResistance: 1,
          posPinId: 'GPIO2',
        });
        continue;
      }

      elements.push({
        kind: 'resistor',
        id: `esp32_in_${gpio}_${instance.instanceId}`,
        nodeA: pinNetMap[gpio],
        nodeB: pinNetMap.GND,
        resistance: 1_000_000,
        pinAId: gpio,
      });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const v2 = runtime.pinVoltages.GPIO2 ?? 0;
    const i2 = Math.abs(runtime.pinCurrents.GPIO2 ?? 0);
    return {
      label: `3.3V • GPIO2 ${formatVoltage(v2)} (${formatCurrent(i2)})`,
      status: i2 > 0.04 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, definition, runtime, allWires, allParts }) => {
      const diagnostics: Diagnostic[] = [];
      for (const pin of definition.pins) {
        if (pin.electricalType === 'ground' || pin.id === 'VIN') continue;
        const v = (runtime.pinVoltages[pin.id] ?? 0) - (runtime.pinVoltages.GND ?? 0);
        if (v > 3.65) {
          diagnostics.push({
            id: `esp32_ov_${instance.instanceId}_${pin.id}`,
            severity: 'error',
            title: `5V / Over-Voltage on 3.3V Pin ${pin.id}!`,
            message: `${pin.id} sees ${formatVoltage(v)}, exceeding the ESP32 3.3V logic ceiling (3.6V abs max).`,
            fixHint: 'Use a 1kΩ/2kΩ voltage divider or bidirectional 3.3V logic level shifter before wiring 5V signals.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: pin.id }],
            wireIds: [],
          });
        }
        if (pin.id === '3V3') continue;
        const ma = Math.abs(runtime.pinCurrents[pin.id] ?? 0) * 1000;
        if (ma > 40) {
          diagnostics.push({
            id: `esp32_oc_${instance.instanceId}_${pin.id}`,
            severity: 'error',
            title: `ESP32 Pin ${pin.id} Overcurrent!`,
            message: `${pin.id} is carrying ${ma.toFixed(1)} mA (ESP32 absolute max is 40 mA per GPIO, 20 mA safe).`,
            fixHint: 'Add a 220Ω resistor for LEDs or use an NPN/MOSFET/L293D driver for motors.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: pin.id }],
            wireIds: [],
          });
        }
      }

      // Strapping pin GPIO12 check
      const v12 = (runtime.pinVoltages.GPIO12 ?? 0) - (runtime.pinVoltages.GND ?? 0);
      if (v12 > 2.0) {
        diagnostics.push({
          id: `esp32_strap12_${instance.instanceId}`,
          severity: 'warning',
          title: 'Boot Strapping Pin GPIO12 Pulled HIGH',
          message: 'GPIO12 selects flash voltage at boot; external pull-ups above 2V can prevent the ESP32 from booting.',
          fixHint: 'Move active HIGH inputs off GPIO12 onto GPIO32 or GPIO33.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'GPIO12' }],
          wireIds: [],
        });
      }

      // Input-only pins check against output loads like LED/motor/buzzer
      for (const w of allWires) {
        const isFromThis = w.from.partInstanceId === instance.instanceId;
        const isToThis = w.to.partInstanceId === instance.instanceId;
        if (!isFromThis && !isToThis) continue;
        const localPin = isFromThis ? w.from.pinId : w.to.pinId;
        const remoteId = isFromThis ? w.to.partInstanceId : w.from.partInstanceId;
        const remotePart = allParts.find((p) => p.instanceId === remoteId);
        if (INPUT_ONLY_PINS.has(localPin) && remotePart && ['led', 'dc-motor', 'buzzer', 'relay'].includes(remotePart.partId)) {
          diagnostics.push({
            id: `esp32_inonly_${instance.instanceId}_${localPin}`,
            severity: 'error',
            title: `${localPin} is Input-Only on ESP32!`,
            message: `${localPin} (GPIO34–39) cannot output current to drive a ${remotePart.partId}.`,
            fixHint: 'Move this output load to GPIO2, GPIO4, GPIO13, or GPIO18–23.',
            partInstanceIds: [instance.instanceId, remoteId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: localPin }],
            wireIds: [w.id],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const ledOn = isRunning && (runtime.pinVoltages.GPIO2 ?? 0) > 1.8;
    const leftShort = ['EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', 'VIN'];
    const rightShort = ['23', '22', 'TX', 'RX', '21', '19', '18', '5', '17', '16', '4', '2', '15', 'GND', '3V3'];
    return (
      <g>
        <rect x="6" y="4" width="158" height="280" rx="10" fill="#0f172a" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        {/* ESP-WROOM-32 Metal RF Shield + Top PCB Antenna */}
        <rect x="46" y="6" width="78" height="24" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1" />
        <path d="M 55 24 L 55 12 L 66 12 L 66 24 L 77 24 L 77 12 L 88 12 L 88 24 L 99 24 L 99 12 L 112 12" fill="none" stroke="#eab308" strokeWidth="2" />
        <rect x="44" y="30" width="82" height="72" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.1" />
        <text x="85" y="63" textAnchor="middle" fill="#1e293b" fontSize="8.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ESP-WROOM-32
        </text>
        <text x="85" y="75" textAnchor="middle" fill="#475569" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
          3.3V Wi-Fi / BLE
        </text>

        {/* EN & BOOT Tactile Buttons + USB Micro */}
        <rect x="34" y="242" width="14" height="14" rx="2" fill="#cbd5e1" />
        <rect x="122" y="242" width="14" height="14" rx="2" fill="#cbd5e1" />
        <rect x="64" y="264" width="42" height="20" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />

        {/* Onboard PWR & GPIO2 LEDs */}
        <circle cx="52" cy="248" r="3.8" fill={isRunning ? '#ef4444' : '#450a0a'} />
        <circle cx="112" cy="248" r="3.8" fill={ledOn ? '#38bdf8' : '#082f49'} />

        {/* 15 Left + 15 Right Header Pads & Silkscreen */}
        {leftShort.map((lbl, i) => (
          <g key={`l-${i}`}>
            <circle cx="6" cy={44 + i * 16} r="3.2" fill="#fbbf24" />
            <text
              x="14"
              y={46.5 + i * 16}
              fill={lbl === 'GND' ? '#2dd4bf' : lbl === 'VIN' ? '#fb923c' : '#e2e8f0'}
              fontSize="6"
              fontFamily="JetBrains Mono, monospace"
            >
              {lbl}
            </text>
          </g>
        ))}
        {rightShort.map((lbl, i) => (
          <g key={`r-${i}`}>
            <circle cx="164" cy={44 + i * 16} r="3.2" fill="#fbbf24" />
            <text
              x="156"
              y={46.5 + i * 16}
              textAnchor="end"
              fill={lbl === 'GND' ? '#2dd4bf' : lbl === '3V3' ? '#fb923c' : '#e2e8f0'}
              fontSize="6"
              fontFamily="JetBrains Mono, monospace"
            >
              {lbl}
            </text>
          </g>
        ))}
        <text x="85" y="135" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ESP32
        </text>
        <text x="85" y="148" textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="JetBrains Mono, monospace">
          DevKit V1 (30P)
        </text>
        <title>ESP32 DevKit V1 {instance.instanceId}</title>
      </g>
    );
  },
};
