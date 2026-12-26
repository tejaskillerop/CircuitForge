import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';
import { formatResistanceLabel } from './resistor';

export interface LdrProps extends Record<string, unknown> {
  lightLevelPct: number; // 0 (dark ~100kΩ) .. 100 (bright ~500Ω)
}

function ldrResistanceOhms(lightPct: number): number {
  const clamped = Math.max(0, Math.min(100, lightPct));
  // Exponential GL5528 curve: 0% -> ~100kΩ, 50% -> ~7kΩ, 100% -> 500Ω
  return Math.round(500 * Math.pow(200, 1 - clamped / 100));
}

export const ldrPart: PartDefinition<LdrProps> = {
  id: 'ldr',
  name: 'Photoresistor (LDR)',
  category: 'input',
  description: 'GL5528 CdS light-dependent resistor whose resistance drops as ambient light increases.',
  pinoutNote:
    'GL5528 CdS cell is non-polarized (2 symmetric leads). Pair with a fixed 10kΩ resistor in a voltage divider to convert resistance changes into a readable Arduino analog voltage.',
  tags: ['ldr', 'photoresistor', 'light', 'sensor', 'gl5528', 'analog'],
  width: 80,
  height: 55,
  defaultProps: {
    lightLevelPct: 60,
  },
  propertySchema: [
    { key: 'lightLevelPct', label: 'Light Intensity', type: 'number', unit: '%', min: 0, max: 100, step: 10 },
  ],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 28, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 80, y: 28, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'GL5528 CdS Photoresistor (LDR)',
    partNumber: 'GL5528',
    valueLabel: '500Ω (Bright) – 100kΩ (Dark)',
    category: 'Input',
    approxCostUsd: 0.25,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') {
      const next = Number(instance.props.lightLevelPct ?? 60) >= 80 ? 10 : Number(instance.props.lightLevelPct ?? 60) + 30;
      return { lightLevelPct: Math.min(100, next) };
    }
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'resistor',
      id: `ldr_${instance.instanceId}`,
      nodeA: pinNetMap.a,
      nodeB: pinNetMap.b,
      resistance: ldrResistanceOhms(Number(instance.props.lightLevelPct ?? 60)),
      pinAId: 'a',
      pinBId: 'b',
    },
  ],
  getLiveReading: (runtime, props) => {
    const r = ldrResistanceOhms(Number(props.lightLevelPct ?? 60));
    const i = Math.abs(runtime.pinCurrents.a ?? 0);
    return {
      label: `${formatResistanceLabel(r)} • ${formatCurrent(i)}`,
      status: 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, pinNetMap, allParts, netInfo }) => {
      const diagnostics: Diagnostic[] = [];
      if (connectedPins.a && connectedPins.b) {
        const powerSources = allParts.filter((p) => p.partId === 'battery' || p.partId === 'usb-power');
        const directPower = powerSources.some((src) => {
          const srcPos = netInfo.pinKeyToNet[`${src.instanceId}:pos`] ?? netInfo.pinKeyToNet[`${src.instanceId}:vcc`];
          const srcNeg = netInfo.pinKeyToNet[`${src.instanceId}:neg`] ?? netInfo.pinKeyToNet[`${src.instanceId}:gnd`];
          return (srcPos === pinNetMap.a && srcNeg === pinNetMap.b) || (srcPos === pinNetMap.b && srcNeg === pinNetMap.a);
        });
        if (directPower) {
          diagnostics.push({
            id: `ldr_div_${instance.instanceId}`,
            severity: 'warning',
            title: 'LDR Needs a Divider Resistor',
            message: 'Wiring an LDR straight across power produces a fixed supply voltage instead of a changing light signal.',
            fixHint: 'Connect a 10kΩ resistor in series with the LDR and measure the midpoint voltage.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'a' }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => {
    const light = Number(instance.props.lightLevelPct ?? 60);
    const r = ldrResistanceOhms(light);
    return (
      <g className="cursor-pointer">
        <line x1="0" y1="28" x2="21" y2="28" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="0" y1="28" x2="21" y2="28" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="59" y1="28" x2="80" y2="28" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="59" y1="28" x2="80" y2="28" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="40" cy="28" r="19" fill="#f1e4c8" stroke="#0b0e14" strokeWidth="2.4" />
        <circle cx="40" cy="28" r="15" fill="#fef3c7" stroke="#b45309" strokeWidth="1" />
        <path
          d="M 27 21 L 53 21 L 28 28 L 52 28 L 27 35 L 53 35"
          fill="none"
          stroke="#9a3412"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="40" y="53" textAnchor="middle" fill="#fed7aa" fontSize="6.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          {formatResistanceLabel(r)}
        </text>
      </g>
    );
  },
};
