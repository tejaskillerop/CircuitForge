import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDiscreteBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND Ground (Pin 1)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vout', name: 'VOUT +3.3V 800mA Output (Pin 2)', shortLabel: '3V3', type: 'output', maxV: 3.6 },
    { id: 'vin', name: 'VIN Input (4.5V–15V DC, Pin 3)', shortLabel: 'IN', type: 'power', maxV: 15, optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const ld1117v33Part: PartDefinition = {
  id: 'ld1117v33',
  name: 'LD1117V33 3.3V 800mA LDO Regulator',
  category: 'power',
  subcategory: 'Voltage Regulators',
  modelQuality: 'full',
  datasheetUrl: 'https://www.st.com/resource/en/datasheet/ld1117.pdf',
  description: 'ST low-dropout (1.1V typ) 3.3V 800mA fixed regulator in TO-220 for ESP8266/ESP32 breadboards.',
  pinoutNote: 'Datasheet Ref: ST LD1117V33 TO-220 front view (Pin 1 GND, Pin 2 VOUT, Pin 3 VIN).',
  tags: ['ld1117', '3.3v', 'ldo', 'regulator', '800ma', 'esp32', 'st'],
  width: 92,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'LD1117V33 +3.3V 800mA LDO', partNumber: 'LD1117V33', valueLabel: '3.3V 800mA TO-220', category: 'Power', approxCostUsd: 0.7 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.vin && pinNetMap.gnd) {
      out.push({ kind: 'resistor', id: `ld1117_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 1100, pinAId: 'vin', pinBId: 'gnd' });
    }
    if (pinNetMap.vout && pinNetMap.gnd) {
      out.push({ kind: 'voltage_source', id: `ld1117_reg_${instance.instanceId}`, posNode: pinNetMap.vout, negNode: pinNetMap.gnd, voltage: 3.3, seriesResistance: 0.35, posPinId: 'vout', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'LD1117V33', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 4.4, maxV: 15 })],
  getLiveReading: (runtime) => ({ label: `Out ${(runtime.pinVoltages.vout ?? 0).toFixed(2)}V` }),
  renderSvg: () => <IllustratedDiscreteBody shape="to220" label="LD1117" subLabel="3.3V" width={92} height={76} />,
};
