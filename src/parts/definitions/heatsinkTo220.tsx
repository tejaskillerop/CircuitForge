import { PartDefinition } from '../types';

export const heatsinkTo220Part: PartDefinition<{ ratingCw: number }> = {
  id: 'heatsink-to220',
  name: 'TO-220 Aluminum Finned Heatsink',
  category: 'passive',
  subcategory: 'Lab & Prototyping',
  modelQuality: 'visual',
  datasheetUrl: 'https://www.ohmite.com/thermal-solutions',
  description: 'Visual & BOM anodized aluminum clip-on/M3 TO-220 heatsink for LM7805, MOSFETs & TIP120 transistors.',
  pinoutNote: 'Visual / mechanical BOM helper only (0 electrical pins).',
  tags: ['heatsink', 'to-220', 'cooling', 'thermal', 'aluminum', 'mechanical'],
  width: 78,
  height: 64,
  defaultProps: { ratingCw: 19 },
  propertySchema: [{ key: 'ratingCw', label: 'Thermal Resistance (°C/W)', type: 'number', min: 5, max: 35, step: 1 }],
  pins: [],
  bomSpec: (p) => ({ partName: 'Anodized Aluminum TO-220 Heatsink + M3 Kit', partNumber: 'HS-TO220-BLK', valueLabel: `${p.ratingCw ?? 19}°C/W`, category: 'Hardware', approxCostUsd: 0.65 }),
  getElectricalElements: () => [],
  checkerRules: [],
  getLiveReading: (_r, props) => ({ label: `Thermal ${props.ratingCw ?? 19}°C/W` }),
  renderSvg: () => (
    <g>
      <rect x={8} y={6} width={62} height={46} rx={4} fill="#1f2937" stroke="#090d16" strokeWidth={2.4} />
      {[14, 24, 34, 44, 54, 62].map((x) => (
        <line key={x} x1={x} y1={8} x2={x} y2={38} stroke="#475569" strokeWidth={3} />
      ))}
      <circle cx={39} cy={45} r={4} fill="#cbd5e1" stroke="#090d16" strokeWidth={1.2} />
      <text x={39} y={60} textAnchor="middle" fill="#cbd5e1" fontSize={7} fontWeight={700} fontFamily="JetBrains Mono, monospace">
        TO-220 SINK
      </text>
    </g>
  ),
};
