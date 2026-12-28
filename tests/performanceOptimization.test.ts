import { describe, expect, it, beforeEach } from 'vitest';
import '@/parts';
import { getPartDefinition } from '@/parts/registry';
import { PartInstance, WireInstance } from '@/parts/types';
import {
  computeVisibleWorldBounds,
  cullVisibleWires,
  isPartInViewport,
} from '@/utils/viewportCulling';
import {
  liteModeToPerformanceTier,
  performanceTierToLiteMode,
  useUiStore,
} from '@/state/useUiStore';
import { solveCircuitInWorker } from '@/workers/simWorkerClient';

describe('Wave 1 Performance — Viewport Culling, Performance Tiers, Mobile Lite & Worker Solve', () => {
  beforeEach(() => {
    useUiStore.getState().setPerformanceTier('auto');
    useUiStore.getState().setAutoLiteActive(false);
    useUiStore.getState().setIsSmallScreen(false);
  });

  it('culls off-screen parts and wires accurately on a 100-part 200-wire layout', () => {
    const parts: PartInstance[] = [];
    const pinPositions = new Map<string, { x: number; y: number }>();

    for (let i = 0; i < 100; i++) {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const id = `r_${i}`;
      const x = col * 300;
      const y = row * 240;
      parts.push({
        instanceId: id,
        partId: 'resistor',
        x,
        y,
        rotation: i % 2 === 0 ? 0 : 90,
        props: { resistance: 330 },
      });
      pinPositions.set(`${id}:a`, { x, y: y + 20 });
      pinPositions.set(`${id}:b`, { x: x + 80, y: y + 20 });
    }

    const wires: WireInstance[] = [];
    for (let i = 0; i < 200; i++) {
      const a = parts[i % 99];
      const b = parts[(i + 1) % 99];
      wires.push({
        id: `w_${i}`,
        from: { partInstanceId: a.instanceId, pinId: 'b' },
        to: { partInstanceId: b.instanceId, pinId: 'a' },
        color: '#ff6b3d',
      });
    }

    const bounds = computeVisibleWorldBounds({ x: 0, y: 0, zoom: 1 }, 800, 600, 60);
    const rDef = getPartDefinition('resistor')!;

    const visibleParts = parts.filter((p) => isPartInViewport(p, rDef, bounds));
    const visibleWires = cullVisibleWires(wires, pinPositions, bounds, (_id, pin) => pin);

    expect(visibleParts.length).toBeGreaterThan(0);
    expect(visibleParts.length).toBeLessThan(25);
    expect(visibleWires.length).toBeGreaterThan(0);
    expect(visibleWires.length).toBeLessThan(60);
  });

  it('maps Performance setting tiers Auto / High / Lite and activates Lite automatically on small screens', () => {
    expect(performanceTierToLiteMode('auto')).toBe('auto');
    expect(performanceTierToLiteMode('high')).toBe('off');
    expect(performanceTierToLiteMode('lite')).toBe('on');
    expect(liteModeToPerformanceTier('auto')).toBe('auto');
    expect(liteModeToPerformanceTier('off')).toBe('high');
    expect(liteModeToPerformanceTier('on')).toBe('lite');

    useUiStore.getState().setPerformanceTier('high');
    expect(useUiStore.getState().liteMode).toBe('off');
    expect(useUiStore.getState().autoLiteActive).toBe(false);

    useUiStore.getState().setPerformanceTier('lite');
    expect(useUiStore.getState().liteMode).toBe('on');
    expect(useUiStore.getState().autoLiteActive).toBe(true);

    // Small phone viewport in Auto mode engages Lite automatically
    useUiStore.getState().setPerformanceTier('auto');
    useUiStore.getState().setIsSmallScreen(true);
    expect(useUiStore.getState().isSmallScreen).toBe(true);
    expect(useUiStore.getState().autoLiteActive).toBe(true);
  });

  it('solves DC snapshot and Smart Checker diagnostics cleanly via solveCircuitInWorker', async () => {
    const bat: PartInstance = {
      instanceId: 'bat_1',
      partId: 'battery',
      x: 100,
      y: 100,
      rotation: 0,
      props: { voltage: 9 },
    };
    const r: PartInstance = {
      instanceId: 'r_1',
      partId: 'resistor',
      x: 240,
      y: 100,
      rotation: 0,
      props: { resistance: 330 },
    };
    const led: PartInstance = {
      instanceId: 'led_1',
      partId: 'led',
      x: 380,
      y: 100,
      rotation: 0,
      props: { color: 'red' },
    };
    const gnd: PartInstance = {
      instanceId: 'gnd_1',
      partId: 'ground',
      x: 100,
      y: 260,
      rotation: 0,
      props: {},
    };
    const wires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'r_1', pinId: 'a' }, color: '#f43f5e' },
      { id: 'w2', from: { partInstanceId: 'r_1', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#ff6b3d' },
      { id: 'w3', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'bat_1', pinId: 'neg' }, color: '#334155' },
      { id: 'w4', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
    ];

    const res = await solveCircuitInWorker([bat, r, led, gnd], wires, {
      simTimeSec: 0,
      isRunning: true,
    });
    expect(Math.abs(res.snapshot.wireMetrics.w2.current)).toBeCloseTo(0.021, 2);
    expect(res.diagnostics.filter((d) => d.severity === 'error')).toHaveLength(0);
  });
});
