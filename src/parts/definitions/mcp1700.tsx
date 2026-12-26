import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND Ground (Pin 1)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vin', name: 'VIN Input (3.5V–6.0V Max, Pin 2)', shortLabel: 'IN', type: 'power', maxV: 6.0, optional: false },
    { id: 'vout', name: 'VOUT +3.3V 250mA Output (Pin 3)', shortLabel: '3V3', type: 'output', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 70, startOffset: 20, pitch: 20 }
);

export const mcp1700Part: PartDefinition = {
  id: 'mcp1700',
  name: 'MCP1700 3.3V 1.6µA Low-IQ LDO (TO-92)',
  category: 'power',
  subcategory: 'Voltage Regulators',
  modelQuality: 'full',
  datasheetUrl: 'https://ww1.microchip.com/downloads/en/DeviceDoc/20001826D.pdf',
  description: 'Ultra-low quiescent current (1.6µA) 250mA LDO ideal for 18650 battery IoT sensors (6.0V max!).',
  pinoutNote: 'Datasheet Ref: Microchip MCP1700-3302E/TO front flat view (Pin 1 GND, Pin 2 VIN, Pin 3 VOUT).',
  tags: ['mcp1700', '3.3v', 'ldo', 'low-power', 'iot', 'to-92', 'microchip'],
  width: 80,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'MCP1700-3302E/TO 3.3V LDO', partNumber: 'MCP1700-3302E/TO', valueLabel: '3.3V 1.6µA TO-92', category: 'Power', approxCostUsd: 0.6 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vin && pinNetMap.gnd) {
      out.push({ kind: 'resistor', id: `mcp1700_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 250000, pinAId: 'vin', pinBId: 'gnd' });
    }
    if (pinNetMap.vout && pinNetMap.gnd) {
      out.push({ kind: 'voltage_source', id: `mcp1700_reg_${instance.instanceId}`, posNode: pinNetMap.vout, negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 0.4, posPinId: 'vout', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MCP1700', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 3.5, maxV: 6.0 })],
  getLiveReading: (runtime) => ({ label: `Out ${(runtime.pinVoltages.vout ?? 0).toFixed(2)}V` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to92" label="MCP1700" subLabel="3.3V" width={80} height={70} />,
};
