import { describe, expect, it } from 'vitest';
import { getAllParts, getPartDefinition } from '@/parts';
import {
  E12_VALUES,
  E24_VALUES,
  getResistorBandDetails,
  getResistorColorBands,
  parseResistanceNotation,
} from '@/parts/definitions/resistor';
import { formatCapacitorEiaCode } from '@/parts/definitions/capacitor';
import { STARTER_EXAMPLES } from '@/examples';
import { parseProjectJson } from '@/state/storage';
import { solveCircuitDC } from '@/engine/mnaSolver';

const RESEARCH_NOTES = import.meta.glob('../docs/parts-research/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('Component Upgrade Part 3: IEC 60062 Resistor Color Code & Capacitor EIA Code', () => {
  it('matches standard 4-band & 5-band resistor color codes across 34 distinct values', () => {
    const fourBandCases: Array<[number, number, [string, string, string, string]]> = [
      [0.47, 5, ['Yellow', 'Violet', 'Silver', 'Gold']],
      [1.0, 5, ['Brown', 'Black', 'Gold', 'Gold']],
      [4.7, 5, ['Yellow', 'Violet', 'Gold', 'Gold']],
      [10, 5, ['Brown', 'Black', 'Black', 'Gold']],
      [22, 5, ['Red', 'Red', 'Black', 'Gold']],
      [47, 5, ['Yellow', 'Violet', 'Black', 'Gold']],
      [100, 5, ['Brown', 'Black', 'Brown', 'Gold']],
      [150, 5, ['Brown', 'Green', 'Brown', 'Gold']],
      [220, 5, ['Red', 'Red', 'Brown', 'Gold']],
      [330, 5, ['Orange', 'Orange', 'Brown', 'Gold']],
      [470, 5, ['Yellow', 'Violet', 'Brown', 'Gold']],
      [560, 5, ['Green', 'Blue', 'Brown', 'Gold']],
      [680, 5, ['Blue', 'Grey', 'Brown', 'Gold']],
      [1000, 5, ['Brown', 'Black', 'Red', 'Gold']],
      [2200, 5, ['Red', 'Red', 'Red', 'Gold']],
      [4700, 5, ['Yellow', 'Violet', 'Red', 'Gold']],
      [10000, 5, ['Brown', 'Black', 'Orange', 'Gold']],
      [47000, 5, ['Yellow', 'Violet', 'Orange', 'Gold']],
      [100000, 5, ['Brown', 'Black', 'Yellow', 'Gold']],
      [470000, 5, ['Yellow', 'Violet', 'Yellow', 'Gold']],
      [1000000, 5, ['Brown', 'Black', 'Green', 'Gold']],
      [2200000, 10, ['Red', 'Red', 'Green', 'Silver']],
      [10000000, 2, ['Brown', 'Black', 'Blue', 'Red']],
    ];

    for (const [ohms, tol, expectedNames] of fourBandCases) {
      const details = getResistorBandDetails(ohms, tol, 4);
      expect(details).toHaveLength(4);
      expect(details.map((d) => d.colorName), `4-band mismatch for ${ohms}Ω`).toEqual(expectedNames);
      expect(getResistorColorBands(ohms, tol, 4)).toHaveLength(4);
    }

    const fiveBandCases: Array<[number, number, [string, string, string, string, string]]> = [
      [10, 1, ['Brown', 'Black', 'Black', 'Gold', 'Brown']],
      [47, 1, ['Yellow', 'Violet', 'Black', 'Gold', 'Brown']],
      [100, 1, ['Brown', 'Black', 'Black', 'Black', 'Brown']],
      [330, 1, ['Orange', 'Orange', 'Black', 'Black', 'Brown']],
      [499, 1, ['Yellow', 'White', 'White', 'Black', 'Brown']],
      [1000, 1, ['Brown', 'Black', 'Black', 'Brown', 'Brown']],
      [2490, 0.5, ['Red', 'Yellow', 'White', 'Brown', 'Green']],
      [4700, 1, ['Yellow', 'Violet', 'Black', 'Brown', 'Brown']],
      [10000, 0.25, ['Brown', 'Black', 'Black', 'Red', 'Blue']],
      [47500, 0.1, ['Yellow', 'Violet', 'Green', 'Red', 'Violet']],
      [2200000, 1, ['Red', 'Red', 'Black', 'Yellow', 'Brown']],
    ];

    for (const [ohms, tol, expectedNames] of fiveBandCases) {
      const details = getResistorBandDetails(ohms, tol, 5);
      expect(details).toHaveLength(5);
      expect(details.map((d) => d.colorName), `5-band mismatch for ${ohms}Ω`).toEqual(expectedNames);
      expect(getResistorColorBands(ohms, tol, 5)).toHaveLength(5);
    }
  });

  it('parses human resistance notations (330, 4.7k, 2M2, 4R7) and exposes E12/E24 series', () => {
    expect(E12_VALUES).toHaveLength(12);
    expect(E24_VALUES).toHaveLength(24);
    expect(parseResistanceNotation('330')).toBe(330);
    expect(parseResistanceNotation('4.7k')).toBe(4700);
    expect(parseResistanceNotation('4k7')).toBe(4700);
    expect(parseResistanceNotation('2M2')).toBe(2_200_000);
    expect(parseResistanceNotation('4R7')).toBe(4.7);
    expect(parseResistanceNotation('10 ohm')).toBe(10);
    expect(parseResistanceNotation('invalid')).toBeNull();
  });

  it('formats 3-digit EIA capacitor markings correctly', () => {
    expect(formatCapacitorEiaCode(100_000)).toBe('104');
    expect(formatCapacitorEiaCode(10_000)).toBe('103');
    expect(formatCapacitorEiaCode(4_700)).toBe('472');
    expect(formatCapacitorEiaCode(1_000)).toBe('102');
    expect(formatCapacitorEiaCode(22)).toBe('220');
    expect(formatCapacitorEiaCode(4.7)).toBe('4R7');
    expect(formatCapacitorEiaCode(100_000_000)).toBe('107');
  });
});

describe('Component Upgrade Part 5: Research Notes, Legacy Compatibility & Examples', () => {
  it('matches every docs/parts-research note pin count and pin order against live registry', () => {
    const entries = Object.entries(RESEARCH_NOTES);
    expect(entries.length).toBeGreaterThanOrEqual(38);

    for (const [file, content] of entries) {
      const idMatch = /- \*\*Part ID:\*\*\s*`([^`]+)`/.exec(content);
      const countMatch = /- \*\*Pin Count:\*\*\s*`(\d+)`/.exec(content);
      const orderMatch = /- \*\*Pin Order:\*\*\s*`([^`]+)`/.exec(content);

      expect(idMatch, `${file} missing Part ID`).toBeTruthy();
      expect(countMatch, `${file} missing Pin Count`).toBeTruthy();
      expect(orderMatch, `${file} missing Pin Order`).toBeTruthy();

      const partId = idMatch![1];
      const expectedCount = Number(countMatch![1]);
      const rawOrder = orderMatch![1].trim();
      const expectedOrder = rawOrder === 'none' || expectedCount === 0 ? [] : rawOrder.split(',').map((s) => s.trim());

      const def = getPartDefinition(partId);
      expect(def, `Part '${partId}' from ${file} must be registered`).toBeDefined();
      expect(def!.pins.length, `${partId} pin count`).toBe(expectedCount);
      expect(def!.pins.map((p) => p.id), `${partId} pin order`).toEqual(expectedOrder);
    }
  });

  it('keeps unique pin IDs on all registered parts and preserves core legacy pin coordinates', () => {
    const all = getAllParts();
    expect(all.length).toBeGreaterThanOrEqual(193);
    for (const def of all) {
      const ids = def.pins.map((p) => p.id);
      expect(new Set(ids).size, `Duplicate pin ID on ${def.id}`).toBe(ids.length);
    }

    expect(getPartDefinition('resistor')!.pins.map((p) => [p.id, p.x, p.y])).toEqual([
      ['a', 0, 20],
      ['b', 100, 20],
    ]);
    expect(getPartDefinition('capacitor')!.pins.map((p) => [p.id, p.x, p.y])).toEqual([
      ['pos', 20, 70],
      ['neg', 50, 70],
    ]);
    expect(getPartDefinition('ceramic-capacitor')!.pins.map((p) => [p.id, p.x, p.y])).toEqual([
      ['a', 0, 27],
      ['b', 86, 27],
    ]);
    expect(getPartDefinition('led')!.pins.map((p) => [p.id, p.x, p.y])).toEqual([
      ['anode', 22, 76],
      ['cathode', 44, 76],
    ]);
    expect(getPartDefinition('battery')!.pins.map((p) => [p.id, p.x, p.y])).toEqual([
      ['pos', 112, 22],
      ['neg', 112, 54],
    ]);
  });

  it('loads legacy saved JSON projects and runs every starter example cleanly', () => {
    const legacyJson = JSON.stringify({
      version: 1,
      projectName: 'Legacy Saved LED Circuit',
      parts: [
        { instanceId: 'b1', partId: 'battery', x: 40, y: 80, rotation: 0, props: { voltage: 9, internalResistance: 1.5 } },
        { instanceId: 'r1', partId: 'resistor', x: 200, y: 80, rotation: 0, props: { resistance: 330, powerRating: 0.25 } },
        { instanceId: 'd1', partId: 'led', x: 360, y: 80, rotation: 0, props: { color: 'red' } },
        { instanceId: 'g1', partId: 'ground', x: 40, y: 200, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'b1', pinId: 'pos' }, to: { partInstanceId: 'r1', pinId: 'a' }, color: '#f97316' },
        { id: 'w2', from: { partInstanceId: 'r1', pinId: 'b' }, to: { partInstanceId: 'd1', pinId: 'anode' }, color: '#38bdf8' },
        { id: 'w3', from: { partInstanceId: 'd1', pinId: 'cathode' }, to: { partInstanceId: 'b1', pinId: 'neg' }, color: '#14b8a6' },
        { id: 'w4', from: { partInstanceId: 'b1', pinId: 'neg' }, to: { partInstanceId: 'g1', pinId: 'gnd' }, color: '#14b8a6' },
      ],
    });

    const parsed = parseProjectJson(legacyJson);
    expect(parsed.parts).toHaveLength(4);
    const snapshot = solveCircuitDC(parsed.parts, parsed.wires, 0, true);
    expect(snapshot.singularMatrix).toBe(false);
    expect(Math.abs(snapshot.partStates.d1.pinCurrents.anode ?? 0) * 1000).toBeGreaterThan(18);
    expect(Math.abs(snapshot.partStates.d1.pinCurrents.anode ?? 0) * 1000).toBeLessThan(24);

    for (const ex of STARTER_EXAMPLES) {
      const partMap = new Map(ex.project.parts.map((p) => [p.instanceId, p]));
      for (const p of ex.project.parts) {
        expect(getPartDefinition(p.partId), `Example ${ex.id} uses unknown part ${p.partId}`).toBeDefined();
      }
      for (const w of ex.project.wires) {
        const fp = partMap.get(w.from.partInstanceId);
        const tp = partMap.get(w.to.partInstanceId);
        expect(fp, `${ex.id} wire missing source`).toBeDefined();
        expect(tp, `${ex.id} wire missing target`).toBeDefined();
        const fd = getPartDefinition(fp!.partId)!;
        const td = getPartDefinition(tp!.partId)!;
        expect(fd.pins.some((pin) => pin.id === w.from.pinId), `${ex.id}: ${fp!.partId} missing pin ${w.from.pinId}`).toBe(true);
        expect(td.pins.some((pin) => pin.id === w.to.pinId), `${ex.id}: ${tp!.partId} missing pin ${w.to.pinId}`).toBe(true);
      }
      const exSnap = solveCircuitDC(ex.project.parts, ex.project.wires, 0, true);
      expect(exSnap.singularMatrix, `Example ${ex.id} produced singular matrix`).toBe(false);
    }
  });
});
