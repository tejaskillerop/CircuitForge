import { beforeEach, describe, expect, it } from 'vitest';
import '@/parts';
import { BACKDROP_THEMES, BackdropId } from '@/app/themes';
import { getPartDefinition } from '@/parts/registry';
import { buildCircuitNetlist, makePinKey } from '@/engine/netlist';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { parseProjectJson } from '@/state/storage';
import { useCircuitStore, WIRE_COLORS } from '@/state/useCircuitStore';
import { getPinWorldPosition } from '@/utils/geometry';
import { computeTidyLayout } from '@/utils/tidyLayout';
import {
  analyzeWiringLayout,
  getPartWorldBox,
  getSemanticWireColor,
  routeAllWires,
} from '@/utils/wireRouter';
import { runSmartChecker } from '@/checker/runner';
import { buildQuickFixForDiagnostic } from '@/mentor/fixActions';
import { getCircuitMentorSnapshot } from '@/mentor/mentorHook';
import { DEFAULT_WIRE_SETTINGS, PartInstance, WireInstance, WireStyle } from '@/parts/types';

function makePart(
  instanceId: string,
  partId: string,
  x: number,
  y: number,
  props: Record<string, unknown> = {}
): PartInstance {
  const def = getPartDefinition(partId)!;
  return {
    instanceId,
    partId,
    x,
    y,
    rotation: 0,
    props: { ...def.defaultProps, ...props },
  };
}

function wire(id: string, p1: string, pin1: string, p2: string, pin2: string): WireInstance {
  return {
    id,
    from: { partInstanceId: p1, pinId: pin1 },
    to: { partInstanceId: p2, pinId: pin2 },
    color: '#ff6b3d',
  };
}

function buildPinMap(parts: PartInstance[]) {
  const map = new Map<string, ReturnType<typeof getPinWorldPosition>>();
  for (const part of parts) {
    const def = getPartDefinition(part.partId)!;
    for (const pin of def.pins) {
      map.set(makePinKey(part.instanceId, pin.id), getPinWorldPosition(part, def, pin));
    }
  }
  return map;
}

describe('Wire Styles, Smart Routing, Semantic Colors & Persistence', () => {
  it('renders every wire style (curved, right-angle, classic, straight, octilinear) while keeping identical simulation results', () => {
    const parts = [
      makePart('bat1', 'battery', 40, 120, { voltage: 9 }),
      makePart('r1', 'resistor', 260, 140, { resistance: 330 }),
      makePart('led1', 'led', 460, 120, { color: 'red' }),
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'r1', 'a'),
      wire('w2', 'r1', 'b', 'led1', 'anode'),
      wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
    ];
    const pinPositions = buildPinMap(parts);
    const styles: WireStyle[] = ['curved', 'right-angle', 'classic', 'straight', 'octilinear'];

    for (const style of styles) {
      const routes = routeAllWires({
        wires,
        parts,
        pinPositions,
        style,
        getDef: getPartDefinition,
      });
      expect(routes.size).toBe(3);
      for (const w of wires) {
        expect(routes.get(w.id)?.path.startsWith('M ')).toBe(true);
      }

      // Solver result must be completely invariant to wire visual style
      const snap = solveCircuitDC(parts, wires);
      const ledMa = Math.abs(snap.partStates.led1.pinCurrents.anode) * 1000;
      expect(ledMa).toBeGreaterThan(20.5);
      expect(ledMa).toBeLessThan(21.6);
    }
  });

  it('right-angle smart routing routes around blocking components, bundles parallel pins, and inserts bridge hops on crossings', () => {
    // Place an obstacle resistor directly between bat1 and led1
    const parts = [
      makePart('bat1', 'battery', 40, 150, { voltage: 9 }),
      makePart('blocker', 'arduino-uno', 240, 80),
      makePart('led1', 'led', 660, 150, { color: 'red' }),
      makePart('r1', 'resistor', 340, 340, { resistance: 330 }),
    ];
    // Create two crossing right-angle wires + two wires leaving the same pin (bat1:pos)
    const wires = [
      wire('w_cross_h', 'bat1', 'pos', 'led1', 'anode'),
      wire('w_bundle', 'bat1', 'pos', 'r1', 'a'),
      wire('w_cross_v', 'blocker', 'D13', 'r1', 'b'),
    ];
    const pinPositions = buildPinMap(parts);
    const routes = routeAllWires({
      wires,
      parts,
      pinPositions,
      style: 'right-angle',
      getDef: getPartDefinition,
    });

    // No interior vertex of w_cross_h passes under the obstacle Arduino Uno box
    expect(routes.get('w_cross_h')?.crossedObstacle).toBe(false);
    // Two wires from bat1:pos exit along distinct bundled paths
    expect(routes.get('w_cross_h')?.path).not.toBe(routes.get('w_bundle')?.path);

    // Explicit crossing test for orthogonal bridge hop ("A 5 5 ...")
    const crossParts = [
      makePart('rL', 'resistor', 40, 200),
      makePart('rR', 'resistor', 340, 200),
      makePart('rT', 'resistor', 200, 40),
      makePart('rB', 'resistor', 200, 360),
    ];
    const crossWires = [
      wire('wH', 'rL', 'b', 'rR', 'a'),
      wire('wV', 'rT', 'a', 'rB', 'b'),
    ];
    const crossRoutes = routeAllWires({
      wires: crossWires,
      parts: crossParts,
      pinPositions: buildPinMap(crossParts),
      style: 'right-angle',
      getDef: getPartDefinition,
    });
    const totalBridges =
      (crossRoutes.get('wH')?.bridgeCount ?? 0) + (crossRoutes.get('wV')?.bridgeCount ?? 0);
    expect(totalBridges).toBeGreaterThanOrEqual(1);
    expect(crossRoutes.get('wV')?.path).toContain('A 6.5 6.5');
  });

  it('colors wires semantically by meaning (Power red, Ground dark/black) and saves wireSettings + labels in project JSON', () => {
    const parts = [
      makePart('bat1', 'battery', 40, 120, { voltage: 9 }),
      makePart('r1', 'resistor', 240, 120, { resistance: 330 }),
      makePart('led1', 'led', 420, 120),
      makePart('g1', 'ground', 40, 280),
    ];
    const wires: WireInstance[] = [
      { ...wire('w_pwr', 'bat1', 'pos', 'r1', 'a'), label: 'VCC' },
      wire('w_sig', 'r1', 'b', 'led1', 'anode'),
      { ...wire('w_gnd', 'led1', 'cathode', 'bat1', 'neg'), label: 'GND' },
      wire('w_gnd_ref', 'bat1', 'neg', 'g1', 'gnd'),
    ];
    const netInfo = buildCircuitNetlist(parts, wires);
    expect(getSemanticWireColor(wires[0], parts, netInfo, getPartDefinition)).toBe('#ef4444');
    expect(getSemanticWireColor(wires[2], parts, netInfo, getPartDefinition)).toBe('#1e293b');

    const parsed = parseProjectJson(
      JSON.stringify({
        version: 1,
        projectName: 'Wire Test',
        backdrop: 'sunset-clouds',
        parts,
        wires,
        arduinoCode: '',
        wireSettings: {
          style: 'right-angle',
          thickness: 5,
          showCurrentDots: false,
          colorByMeaning: true,
          highlightNetOnClick: true,
        },
        savedAt: '2026-01-01T00:00:00.000Z',
      })
    );
    expect(parsed.wireSettings?.style).toBe('right-angle');
    expect(parsed.wireSettings?.thickness).toBe(5);
    expect(parsed.wireSettings?.showCurrentDots).toBe(false);
    expect(parsed.wireSettings?.highlightNetOnClick).toBe(true);
    expect(parsed.wires[0].label).toBe('VCC');
  });

  it('supports Custom Wire Settings persistence, custom hex color, Reset to Default, and all four core visual themes', () => {
    const store = useCircuitStore.getState();
    store.setWireColor('#00ffcc');
    store.updateWireSettings({
      style: 'octilinear',
      thickness: 5.5,
      showCurrentDots: false,
      colorByMeaning: true,
    });

    const serialized = useCircuitStore.getState().toSerializedProject();
    expect(serialized.wireColor).toBe('#00ffcc');
    expect(serialized.wireSettings?.style).toBe('octilinear');
    expect(serialized.wireSettings?.thickness).toBe(5.5);

    const parsed = parseProjectJson(JSON.stringify(serialized));
    expect(parsed.wireColor).toBe('#00ffcc');
    expect(parsed.wireSettings?.style).toBe('octilinear');

    useCircuitStore.getState().resetWireSettings();
    expect(useCircuitStore.getState().wireColor).toBe(WIRE_COLORS[0].hex);
    expect(useCircuitStore.getState().wireSettings).toEqual(DEFAULT_WIRE_SETTINGS);

    // Verify the 4 visual themes + backwards-compatible atmospheric themes
    const coreThemes: BackdropId[] = ['dark-glass', 'midnight-blue', 'cyberpunk-neon', 'clean-light'];
    for (const id of coreThemes) {
      const theme = BACKDROP_THEMES[id];
      expect(theme).toBeDefined();
      expect(theme.cssVars?.['--popover-bg']).toBeDefined();
      expect(theme.cssVars?.['--canvas-surface']).toBeDefined();
    }
    expect(BACKDROP_THEMES['clean-light'].isDark).toBe(false);
    expect(BACKDROP_THEMES['dark-glass'].isDark).toBe(true);
    expect(BACKDROP_THEMES['midnight-blue'].isDark).toBe(true);
    expect(BACKDROP_THEMES['cyberpunk-neon'].isDark).toBe(true);
  });
});

describe('Tidy Layout Preserves Every Electrical Connection & Supports Single-Step Undo', () => {
  beforeEach(() => {
    useCircuitStore.setState({
      parts: [],
      wires: [],
      selectedPartIds: [],
      selectedWireId: null,
      selectedWireIds: [],
      past: [],
      future: [],
    });
  });

  it('spaces overlapping components with zero bounding-box overlap while preserving 100% identical electrical nets & current', () => {
    // Deliberately stack overlapping parts on the same coordinates!
    const parts = [
      makePart('bat1', 'battery', 100, 100, { voltage: 9 }),
      makePart('r1', 'resistor', 110, 105, { resistance: 330 }),
      makePart('led1', 'led', 120, 110, { color: 'red' }),
      makePart('g1', 'ground', 125, 115),
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'r1', 'a'),
      wire('w2', 'r1', 'b', 'led1', 'anode'),
      wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
      wire('w4', 'bat1', 'neg', 'g1', 'gnd'),
    ];

    const netBefore = buildCircuitNetlist(parts, wires);
    const simBefore = solveCircuitDC(parts, wires);

    const plan = computeTidyLayout({
      parts,
      wires,
      selectedPartIds: [],
      selectedWireIds: [],
      getDef: getPartDefinition,
    });

    // Verify ZERO overlapping part bounding boxes after Tidy
    const boxes = plan.nextParts.map((p) => getPartWorldBox(p, getPartDefinition(p.partId)!, 0));
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlap =
          !(a.maxX <= b.minX || b.maxX <= a.minX || a.maxY <= b.minY || b.maxY <= a.minY);
        expect(overlap).toBe(false);
      }
    }

    // Verify EVERY pin pair retains exact same electrical connectivity before vs after Tidy
    const netAfter = buildCircuitNetlist(plan.nextParts, plan.nextWires);
    const allKeys = Object.keys(netBefore.pinKeyToNet);
    for (const kA of allKeys) {
      for (const kB of allKeys) {
        const sameBefore = netBefore.pinKeyToNet[kA] === netBefore.pinKeyToNet[kB];
        const sameAfter = netAfter.pinKeyToNet[kA] === netAfter.pinKeyToNet[kB];
        expect(sameAfter).toBe(sameBefore);
      }
    }

    const simAfter = solveCircuitDC(plan.nextParts, plan.nextWires);
    expect(simAfter.partStates.led1.pinCurrents.anode).toBeCloseTo(
      simBefore.partStates.led1.pinCurrents.anode,
      5
    );

    // Apply via store as ONE undo step and confirm Ctrl+Z restores original coordinates cleanly
    useCircuitStore.setState({ parts, wires, past: [], future: [] });
    useCircuitStore.getState().applyTidySnapshot(plan.nextParts, plan.nextWires);
    expect(useCircuitStore.getState().past.length).toBe(1);
    expect(useCircuitStore.getState().parts[1].x).not.toBe(110);

    useCircuitStore.getState().undo();
    expect(useCircuitStore.getState().parts.map((p) => [p.x, p.y])).toEqual([
      [100, 100],
      [110, 105],
      [120, 110],
      [125, 115],
    ]);
  });

  it('keeps components plugged straight into breadboard holes seated during Tidy & respects partial selection', () => {
    const parts = [
      makePart('bb1', 'breadboard', 60, 60),
      makePart('r1', 'resistor', 180, 140, { resistance: 330 }), // seated in e10 & e20
      makePart('led1', 'led', 258, 64, { color: 'red' }), // seated in c20 & c22
      makePart('bat1', 'battery', 70, 70, { voltage: 9 }), // overlapping bb1 intentionally
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'bb1', 'a10'),
      wire('w2', 'bat1', 'neg', 'bb1', 'a22'),
    ];

    const planAll = computeTidyLayout({
      parts,
      wires,
      selectedPartIds: [],
      selectedWireIds: [],
      getDef: getPartDefinition,
    });

    const netAfterAll = buildCircuitNetlist(planAll.nextParts, planAll.nextWires);
    // Seated LED + Resistor remain connected through breadboard holes!
    expect(netAfterAll.seatedLinks?.length).toBe(4);
    const simAfterAll = solveCircuitDC(planAll.nextParts, planAll.nextWires);
    expect(Math.abs(simAfterAll.partStates.led1.pinCurrents.anode) * 1000).toBeGreaterThan(20.5);

    // Partial selection Tidy: only move selected bat1 while leaving bb1 fixed
    const planPartial = computeTidyLayout({
      parts,
      wires,
      selectedPartIds: ['bat1'],
      selectedWireIds: [],
      getDef: getPartDefinition,
    });
    expect(planPartial.scopeLabel).toBe('Selection');
    const bbAfter = planPartial.nextParts.find((p) => p.instanceId === 'bb1')!;
    expect([bbAfter.x, bbAfter.y]).toEqual([60, 60]);
  });

  it('supports bulk wire recoloring, wire routeOffset moves, curved obstacle deflection, and Checker Fix wiring', () => {
    const store = useCircuitStore.getState();
    const b = store.addPart('battery', 100, 100)!;
    const r = store.addPart('resistor', 110, 105)!;
    const l = store.addPart('led', 120, 110)!;
    const g = store.addPart('ground', 125, 115)!;
    store.updatePartProps(r, { resistance: 330 }, false);

    const w1 = store.addWire({ partInstanceId: b, pinId: 'pos' }, { partInstanceId: r, pinId: 'a' })!;
    const w2 = store.addWire({ partInstanceId: r, pinId: 'b' }, { partInstanceId: l, pinId: 'anode' })!;
    store.addWire({ partInstanceId: l, pinId: 'cathode' }, { partInstanceId: b, pinId: 'neg' });
    store.addWire({ partInstanceId: b, pinId: 'neg' }, { partInstanceId: g, pinId: 'gnd' });

    // 1. Marquee selection + Bulk recolor + Undo
    store.setMarqueeSelection([], [w1, w2], false);
    expect(useCircuitStore.getState().selectedWireIds).toEqual([w1, w2]);

    useCircuitStore.getState().setWiresColor([w1, w2], '#8b5cf6');
    const afterColorWires = useCircuitStore.getState().wires;
    expect(afterColorWires.find((w) => w.id === w1)?.color).toBe('#8b5cf6');
    expect(afterColorWires.find((w) => w.id === w2)?.color).toBe('#8b5cf6');

    useCircuitStore.getState().undo();
    expect(useCircuitStore.getState().wires.find((w) => w.id === w1)?.color).toBe('#ff6b3d');

    // 2. Wire routeOffset move alters curved & right-angle SVG routes
    useCircuitStore.getState().setWireRouteOffset(w1, 45, true);
    const curState = useCircuitStore.getState();
    expect(curState.wires.find((w) => w.id === w1)?.routeOffset).toBe(45);
    const pinMap = buildPinMap(curState.parts);
    const routesWithOff = routeAllWires({
      wires: curState.wires,
      parts: curState.parts,
      pinPositions: pinMap,
      style: 'curved',
      getDef: getPartDefinition,
    });
    expect(routesWithOff.get(w1)?.path).toContain('C ');

    // 3. Messy overlapping layout triggers Checker Fix wiring warning & 1-click Fix resolves it preserving current
    const snapBefore = solveCircuitDC(curState.parts, curState.wires);
    const ledMaBefore = Math.abs(snapBefore.partStates[l].pinCurrents.anode) * 1000;
    const diags = runSmartChecker(curState.parts, curState.wires, snapBefore);
    const messyDiag = diags.find((d) => d.id === 'global_messy_wiring');
    expect(messyDiag).toBeDefined();

    const fix = buildQuickFixForDiagnostic(messyDiag!, getCircuitMentorSnapshot());
    expect(fix?.label).toBe('Apply Fix: Fix wiring');
    expect(fix!.apply()).toBe(true);

    const tidied = useCircuitStore.getState();
    const afterAnalysis = analyzeWiringLayout({
      parts: tidied.parts,
      wires: tidied.wires,
      getDef: getPartDefinition,
    });
    expect(afterAnalysis.overlapPairs).toBe(0);

    const snapAfter = solveCircuitDC(tidied.parts, tidied.wires);
    const ledMaAfter = Math.abs(snapAfter.partStates[l].pinCurrents.anode) * 1000;
    expect(ledMaAfter).toBeCloseTo(ledMaBefore, 2);
  });
});
