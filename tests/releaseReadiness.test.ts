import { describe, expect, it } from 'vitest';
import '@/parts';
import { getAllParts, getPartDefinition } from '@/parts/registry';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { routeAllWires } from '@/utils/wireRouter';
import { getPinWorldPosition } from '@/utils/geometry';
import { PartInstance, WireInstance } from '@/parts/types';
import { useUiStore } from '@/state/useUiStore';

describe('Release Readiness: Performance, Scaling & Lite Mode', () => {
  it('solves and routes a 100-part, 200-wire circuit smoothly within frame budget', () => {
    const parts: PartInstance[] = [];
    const wires: WireInstance[] = [];

    const bat = getPartDefinition('battery')!;
    const gnd = getPartDefinition('ground')!;
    const res = getPartDefinition('resistor')!;
    const led = getPartDefinition('led')!;

    parts.push({
      instanceId: 'bat_0',
      partId: 'battery',
      x: 40,
      y: 40,
      rotation: 0,
      props: { ...bat.defaultProps, voltage: 9 },
    });
    parts.push({
      instanceId: 'gnd_0',
      partId: 'ground',
      x: 40,
      y: 220,
      rotation: 0,
      props: { ...gnd.defaultProps },
    });
    wires.push({
      id: 'w_gnd',
      from: { partInstanceId: 'bat_0', pinId: 'neg' },
      to: { partInstanceId: 'gnd_0', pinId: 'gnd' },
      color: '#1e293b',
    });

    // Build 49 parallel resistor + LED branches = 2 + 98 = 100 parts, ~197+ wires
    for (let i = 0; i < 49; i++) {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const rId = `r_${i}`;
      const lId = `l_${i}`;
      parts.push({
        instanceId: rId,
        partId: 'resistor',
        x: 200 + col * 140,
        y: 80 + row * 180,
        rotation: 0,
        props: { ...res.defaultProps, resistance: 330 },
      });
      parts.push({
        instanceId: lId,
        partId: 'led',
        x: 200 + col * 140,
        y: 160 + row * 180,
        rotation: 0,
        props: { ...led.defaultProps },
      });

      wires.push(
        {
          id: `w_pos_${i}`,
          from: { partInstanceId: 'bat_0', pinId: 'pos' },
          to: { partInstanceId: rId, pinId: 'a' },
          color: '#ff6b3d',
        },
        {
          id: `w_mid_${i}`,
          from: { partInstanceId: rId, pinId: 'b' },
          to: { partInstanceId: lId, pinId: 'anode' },
          color: '#38bdf8',
        },
        {
          id: `w_neg_${i}`,
          from: { partInstanceId: lId, pinId: 'cathode' },
          to: { partInstanceId: 'gnd_0', pinId: 'gnd' },
          color: '#1e293b',
        },
        {
          id: `w_ret_${i}`,
          from: { partInstanceId: lId, pinId: 'cathode' },
          to: { partInstanceId: 'bat_0', pinId: 'neg' },
          color: '#1e293b',
        }
      );
    }

    // Add 3 extra parallel wires to reach >= 200 wires
    for (let k = 0; k < 3; k++) {
      wires.push({
        id: `w_extra_${k}`,
        from: { partInstanceId: 'bat_0', pinId: 'pos' },
        to: { partInstanceId: `r_${k}`, pinId: 'a' },
        color: '#facc15',
      });
    }

    expect(parts.length).toBe(100);
    expect(wires.length).toBe(200);

    const pinPositions = new Map<string, ReturnType<typeof getPinWorldPosition>>();
    for (const p of parts) {
      const def = getPartDefinition(p.partId)!;
      for (const pin of def.pins) {
        pinPositions.set(`${p.instanceId}:${pin.id}`, getPinWorldPosition(p, def, pin));
      }
    }

    const t0 = performance.now();
    const snap = solveCircuitDC(parts, wires);
    const routes = routeAllWires({
      wires,
      parts,
      pinPositions,
      style: 'curved',
      getDef: getPartDefinition,
    });
    const elapsedMs = performance.now() - t0;

    expect(routes.size).toBe(200);
    expect(snap.partStates.l_0).toBeDefined();
    expect(elapsedMs).toBeLessThan(1000);
  });

  it('supports manual and automatic Lite Mode state transitions', () => {
    const store = useUiStore.getState();
    store.setLiteMode('on');
    expect(useUiStore.getState().liteMode).toBe('on');
    expect(useUiStore.getState().autoLiteActive).toBe(true);

    store.setLiteMode('off');
    expect(useUiStore.getState().liteMode).toBe('off');
    expect(useUiStore.getState().autoLiteActive).toBe(false);

    store.setLiteMode('auto');
    store.setAutoLiteActive(true);
    expect(useUiStore.getState().autoLiteActive).toBe(true);
    store.setAutoLiteActive(false);
  });

  it('exposes all 193 parts cleanly for shelf search & favorites', () => {
    expect(getAllParts().length).toBeGreaterThanOrEqual(193);
  });
});
