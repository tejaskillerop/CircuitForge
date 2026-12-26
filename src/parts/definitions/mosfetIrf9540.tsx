import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gate', name: 'Gate (G, Pin 1)', shortLabel: 'G', type: 'digital', optional: false },
    { id: 'drain', name: 'Drain (D, Pin 2 / Tab)', shortLabel: 'D', type: 'passive', optional: false },
    { id: 'source', name: 'Source (S, Pin 3)', shortLabel: 'S', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const mosfetIrf9540Part: PartDefinition<{ pGateActive: boolean }> = {
  id: 'mosfet-irf9540',
  name: 'IRF9540N P-Channel Power MOSFET',
  category: 'ic',
  subcategory: 'Transistors & FETs',
  modelQuality: 'full',
  datasheetUrl: 'https://www.infineon.com/dgdl/Infineon-IRF9540N-DataSheet-v01_01-EN.pdf',
  description: 'High-side -100V -23A P-channel HEXFET Power MOSFET (TO-220 G-D-S, Rdson = 0.117Ω).',
  pinoutNote: 'Datasheet Ref: Infineon IRF9540N TO-220 front view (Pin 1 G, Pin 2 D, Pin 3 S).',
  tags: ['irf9540', 'p-channel', 'mosfet', 'high-side', 'to-220', 'power'],
  width: 92,
  height: 76,
  defaultProps: { pGateActive: true },
  propertySchema: [{ key: 'pGateActive', label: 'High-Side Conducting (Gate LOW)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'IRF9540N P-Channel Power MOSFET', partNumber: 'IRF9540NPBF', valueLabel: '-100V -23A TO-220', category: 'Semiconductors', approxCostUsd: 1.35 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.source && pinNetMap.drain) out.push({ kind: 'resistor', id: `irf9540_sd_${instance.instanceId}`, nodeA: pinNetMap.source, nodeB: pinNetMap.drain, resistance: instance.props.pGateActive ? 0.12 : 1e8, pinAId: 'source', pinBId: 'drain' });
    if (pinNetMap.gate && pinNetMap.source) out.push({ kind: 'resistor', id: `irf9540_gs_${instance.instanceId}`, nodeA: pinNetMap.gate, nodeB: pinNetMap.source, resistance: 1e6, pinAId: 'gate', pinBId: 'source' });
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime, props) => ({ label: `${props.pGateActive ? 'HS ON' : 'OFF'} • ${(Math.abs(runtime.pinCurrents.drain ?? 0) * 1000).toFixed(0)}mA` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to220" label="IRF9540" subLabel="P-CH FET" width={92} height={76} />,
};
