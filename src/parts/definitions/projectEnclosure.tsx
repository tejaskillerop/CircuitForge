import { PartDefinition } from '../types';

export const projectEnclosurePart: PartDefinition<{ sizeMm: string }> = {
  id: 'project-enclosure',
  name: 'ABS Project Enclosure Box (BOM Helper)',
  category: 'passive',
  subcategory: 'Lab & Prototyping',
  modelQuality: 'visual',
  datasheetUrl: 'https://www.hammfg.com/part/1591XXBSBK',
  description: 'Visual & BOM weather-resistant ABS project enclosure case for finished student prototypes.',
  pinoutNote: 'Visual / mechanical BOM helper only (0 electrical pins).',
  tags: ['enclosure', 'case', 'box', 'ip65', 'abs', 'mechanical', 'bom'],
  width: 118,
  height: 82,
  defaultProps: { sizeMm: '100x68x50' },
  propertySchema: [{ key: 'sizeMm', label: 'Enclosure Size (mm)', type: 'text' }],
  pins: [],
  bomSpec: (p) => ({ partName: 'IP65 ABS Project Enclosure Box', partNumber: 'BOX-ABS-100', valueLabel: `${p.sizeMm ?? '100x68x50'} mm`, category: 'Hardware', approxCostUsd: 4.9 }),
  getElectricalElements: () => [],
  checkerRules: [],
  getLiveReading: (_r, props) => ({ label: `ABS ${props.sizeMm ?? '100x68x50'}mm` }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={6} y={6} width={106} height={70} rx={8} fill="#1e293b" stroke="#090d16" strokeWidth={2.6} />
      <rect x={14} y={14} width={90} height={54} rx={5} fill="none" stroke="#64748b" strokeWidth={1.2} strokeDasharray="4 2" />
      {[[15, 15], [103, 15], [15, 67], [103, 67]].map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={3.2} fill="#d97706" stroke="#090d16" strokeWidth={1.2} />
      ))}
      <text x={59} y={38} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
        PROJECT BOX
      </text>
      <text x={59} y={51} textAnchor="middle" fill="#fb923c" fontSize={6.8} fontFamily="JetBrains Mono, monospace">
        {String(instance.props.sizeMm ?? '100x68x50')} mm
      </text>
    </g>
  ),
};
