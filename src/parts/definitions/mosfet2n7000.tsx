import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'source', name: 'Source (S, Pin 1)', shortLabel: 'S', type: 'passive', optional: false },
    { id: 'gate', name: 'Gate (G, Pin 2)', shortLabel: 'G', type: 'digital', optional: false },
    { id: 'drain', name: 'Drain (D, Pin 3)', shortLabel: 'D', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 20, pitch: 20 }
);

export const mosfet2n7000Part: PartDefinition<{ gateClosed: boolean }> = {
  id: 'mosfet-2n7000',
  name: '2N7000 N-Channel MOSFET (TO-92)',
  category: 'ic',
  subcategory: 'Transistors & FETs',
  modelQuality: 'full',
  datasheetUrl: 'https://www.onsemi.com/pdf/datasheet/2n7000-d.pdf',
  description: 'Classic 60V 200mA TO-92 N-channel small-signal MOSFET for logic level shifting & LED switching (S-G-D).',
  pinoutNote: 'Datasheet Ref: ON Semi 2N7000 TO-92 flat view (Pin 1 S, Pin 2 G, Pin 3 D).',
  tags: ['2n7000', 'mosfet', 'n-channel', 'level-shifter', 'to-92'],
  width: 80,
  height: 70,
  defaultProps: { gateClosed: true },
  propertySchema: [{ key: 'gateClosed', label: 'Gate Channel Active (Vgs > 2.1V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: '2N7000 N-Channel Small-Signal MOSFET', partNumber: '2N7000', valueLabel: '60V 200mA TO-92', category: 'Semiconductors', approxCostUsd: 0.25 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.drain && pinNetMap.source) out.push({ kind: 'resistor', id: `2n7000_ds_${instance.instanceId}`, nodeA: pinNetMap.drain, nodeB: pinNetMap.source, resistance: instance.props.gateClosed ? 2.2 : 1e7, pinAId: 'drain', pinBId: 'source' });
    if (pinNetMap.gate && pinNetMap.source) out.push({ kind: 'resistor', id: `2n7000_gs_${instance.instanceId}`, nodeA: pinNetMap.gate, nodeB: pinNetMap.source, resistance: 1e6, pinAId: 'gate', pinBId: 'source' });
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime, props) => ({ label: `${props.gateClosed ? 'ON (2Ω)' : 'OFF'} • Id ${(Math.abs(runtime.pinCurrents.drain ?? 0) * 1000).toFixed(1)}mA` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to92" label="2N7000" subLabel="N-FET SGD" width={80} height={70} />,
};
