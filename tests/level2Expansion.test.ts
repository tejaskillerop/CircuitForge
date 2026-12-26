import { describe, expect, it } from 'vitest';
import {
  getAllParts,
  getPartDefinition,
  getPartModelQuality,
  getPartSubcategory,
  getSubcategoriesForCategory,
  searchParts,
} from '@/parts';
import { useUiStore } from '@/state/useUiStore';
import { useCircuitStore } from '@/state/useCircuitStore';
import { STARTER_EXAMPLES } from '@/examples';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { parseProjectJson } from '@/state/storage';
import { searchPartsLibraryTool } from '@/mentor/builderTools';

const RESEARCH_NOTES = import.meta.glob('../docs/parts-research/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('Level-2 Component Expansion Verification', () => {
  it('registers +150 new components (350+ total) with valid categories, subcategories, modelQuality & unique pins', () => {
    const all = getAllParts();
    expect(all.length).toBeGreaterThanOrEqual(350);

    const qualities = new Set<string>();
    for (const def of all) {
      const sub = getPartSubcategory(def);
      const q = getPartModelQuality(def);
      qualities.add(q);
      expect(sub.length).toBeGreaterThan(2);
      expect(['full', 'simplified', 'visual']).toContain(q);
      const ids = def.pins.map((p) => p.id);
      expect(new Set(ids).size, `Duplicate pin on ${def.id}`).toBe(ids.length);
    }

    expect(qualities.has('full')).toBe(true);
    expect(qualities.has('simplified')).toBe(true);
    expect(qualities.has('visual')).toBe(true);
    expect(getSubcategoriesForCategory('brain').length).toBeGreaterThanOrEqual(3);
    expect(searchParts('nokia 5110', 'output').some((p) => p.id === 'nokia-5110')).toBe(true);
    expect(searchParts('heatsink', 'passive', 'Lab & Prototyping').some((p) => p.id === 'heatsink-to220')).toBe(true);
  });

  it('tracks recently placed parts in Shelf store cleanly', () => {
    useUiStore.setState({ recentPartIds: [] });
    useCircuitStore.getState().addPart('teensy-41', 120, 120);
    expect(useUiStore.getState().recentPartIds[0]).toBe('teensy-41');
  });

  it('matches every research note pin count and exact pin order in docs/parts-research/', () => {
    const entries = Object.entries(RESEARCH_NOTES);
    expect(entries.length).toBeGreaterThanOrEqual(140);

    for (const [file, content] of entries) {
      const idMatch = /- \*\*Part ID:\*\*\s*`([^`]+)`/.exec(content);
      const countMatch = /- \*\*Pin Count:\*\*\s*`(\d+)`/.exec(content);
      const orderMatch = /- \*\*Pin Order:\*\*\s*`([^`]+)`/.exec(content);
      expect(idMatch, `${file} missing Part ID`).toBeTruthy();
      expect(countMatch, `${file} missing Pin Count`).toBeTruthy();
      expect(orderMatch, `${file} missing Pin Order`).toBeTruthy();

      const def = getPartDefinition(idMatch![1]);
      expect(def, `Missing part ${idMatch![1]}`).toBeDefined();
      expect(def!.pins.length, `${idMatch![1]} pin count`).toBe(Number(countMatch![1]));

      const rawOrder = orderMatch![1].trim();
      const expectedPins = rawOrder === 'none' ? [] : rawOrder.split(',').map((s) => s.trim());
      expect(def!.pins.map((p) => p.id), `${idMatch![1]} pin order`).toEqual(expectedPins);
    }
  });

  it('exposes all new Level-2 parts & real pins to Sparky Builder searchPartsLibraryTool', () => {
    const found = searchPartsLibraryTool('74hc245', 'all', 5);
    expect(found.length).toBe(1);
    expect(found[0].id).toBe('ic-74hc245');
    expect(found[0].pinIds.length).toBe(20);
    expect(found[0].pinIds).toContain('dir');
  });

  it('keeps legacy saved JSON projects and all starter examples running cleanly', () => {
    const legacy = JSON.stringify({
      version: 1,
      projectName: 'Legacy Test Circuit',
      parts: [
        { instanceId: 'b1', partId: 'battery', x: 80, y: 100, rotation: 0, props: { voltage: 9, internalResistance: 1.2 } },
        { instanceId: 'r1', partId: 'resistor', x: 240, y: 100, rotation: 0, props: { resistance: 330, powerRatingW: 0.25 } },
        { instanceId: 'l1', partId: 'led', x: 400, y: 100, rotation: 0, props: { color: 'red' } },
        { instanceId: 'g1', partId: 'ground', x: 240, y: 240, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w1', from: { partInstanceId: 'b1', pinId: 'pos' }, to: { partInstanceId: 'r1', pinId: 'a' }, color: '#ef4444' },
        { id: 'w2', from: { partInstanceId: 'r1', pinId: 'b' }, to: { partInstanceId: 'l1', pinId: 'anode' }, color: '#f97316' },
        { id: 'w3', from: { partInstanceId: 'l1', pinId: 'cathode' }, to: { partInstanceId: 'g1', pinId: 'gnd' }, color: '#3b82f6' },
        { id: 'w4', from: { partInstanceId: 'b1', pinId: 'neg' }, to: { partInstanceId: 'g1', pinId: 'gnd' }, color: '#3b82f6' },
      ],
    });
    const parsed = parseProjectJson(legacy);
    useCircuitStore.getState().loadProject(parsed);
    const snap = useCircuitStore.getState();
    const res = solveCircuitDC(snap.parts, snap.wires);
    expect(Math.abs(res.partStates.l1?.pinCurrents?.anode ?? 0)).toBeGreaterThan(0.015);

    expect(STARTER_EXAMPLES.length).toBeGreaterThanOrEqual(10);
    for (const ex of STARTER_EXAMPLES) {
      expect(() => solveCircuitDC(ex.project.parts, ex.project.wires)).not.toThrow();
    }
  });
});
