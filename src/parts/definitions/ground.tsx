import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

/**
 * Datasheet Reference: IEC 60417-5017 Common Ground (0V Earth Reference) Terminal Lug
 * - Pins: 1 common 0V node ('gnd')
 */
export const groundPart: PartDefinition = {
  id: 'ground',
  name: 'Ground (GND)',
  category: 'power',
  description: '0V electrical reference node for circuits.',
  pinoutNote:
    'Datasheet Ref: IEC 60417-5017 0V reference lug (1 terminal pin: gnd). Every subcircuit needs a path to Ground.',
  tags: ['ground', 'gnd', '0v', 'reference', 'negative'],
  width: 68,
  height: 66,
  defaultProps: {},
  propertySchema: [],
  pins: [
    {
      id: 'gnd',
      name: 'Ground (0V)',
      shortLabel: 'GND',
      x: 34,
      y: 0,
      side: 'top',
      electricalType: 'ground',
    },
  ],
  bomSpec: () => ({
    partName: 'Common Ground Reference Lug',
    partNumber: 'GND-REF-0V',
    valueLabel: '0V',
    category: 'Power',
    approxCostUsd: 0,
  }),
  getLiveReading: (runtime) => ({
    label: `${formatVoltage(runtime.pinVoltages.gnd ?? 0)} REF`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <defs>
        <pattern id={`gndGrain-${instance.instanceId}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.5" fill="rgba(255,255,255,0.06)" />
        </pattern>
      </defs>
      {/* Heavy stem */}
      <line x1="34" y1="0" x2="34" y2="18" stroke="#0b0e14" strokeWidth="5.4" strokeLinecap="round" />
      <line x1="34" y1="0" x2="34" y2="18" stroke="#eab308" strokeWidth="2.4" strokeLinecap="round" />

      {/* Matte Hexagonal Ground Lug Housing */}
      <path
        d="M 18 14 L 50 14 L 62 34 L 50 56 L 18 56 L 6 34 Z"
        fill="#232a34"
        stroke="#0b0e14"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M 18 14 L 50 14 L 62 34 L 50 56 L 18 56 L 6 34 Z"
        fill={`url(#gndGrain-${instance.instanceId})`}
      />

      {/* Tiny side fastening screws */}
      <circle cx="14" cy="35" r="2.2" fill="#64748b" stroke="#0b0e14" strokeWidth="1" />
      <circle cx="54" cy="35" r="2.2" fill="#64748b" stroke="#0b0e14" strokeWidth="1" />

      {/* IEC 3-Bar Earth Symbol in crisp yellow/orange pop */}
      <line x1="34" y1="18" x2="34" y2="27" stroke="#ff7a3d" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="20" y1="28" x2="48" y2="28" stroke="#eab308" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="24" y1="35" x2="44" y2="35" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
      <line x1="28" y1="42" x2="40" y2="42" stroke="#ff7a3d" strokeWidth="2.8" strokeLinecap="round" />

      {/* Printed Ground Stamp */}
      <text x="34" y="52.5" textAnchor="middle" fill="#e2e8f0" fontSize="6.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        0V GND
      </text>
    </g>
  ),
};
