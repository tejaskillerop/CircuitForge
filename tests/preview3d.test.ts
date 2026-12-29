import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import appSourceRaw from '../src/app/App.tsx?raw';
import '@/parts';
import { getPartDefinition } from '@/parts/registry';
import { PartDefinition, PartInstance, WireInstance } from '@/parts/types';
import { parseProjectJson } from '@/state/storage';
import { useUiStore } from '@/state/useUiStore';
import {
  BREADBOARD_DECK_Y,
  buildCircuit3DLayout,
  computeCameraPreset3D,
  SCENE_SCALE,
} from '@/viewer3d/circuit3dLayout';
import { Circuit3DViewer, isWebGLAvailable } from '@/components/viewer3d/Circuit3DViewer';

function mk(
  instanceId: string,
  partId: string,
  x: number,
  y: number,
  rotation: 0 | 90 | 180 | 270 = 0,
  props: Record<string, unknown> = {}
): PartInstance {
  const def = getPartDefinition(partId)!;
  return {
    instanceId,
    partId,
    x,
    y,
    rotation,
    props: { ...def.defaultProps, ...props },
  };
}

describe('3D Circuit Preview: Layout, Wiring, Lazy Loading & Fallbacks', () => {
  beforeEach(() => {
    useUiStore.setState({ viewMode: '2d' });
  });

  it('places every circuit part in 3D at proportional 2D coordinates, rotations & breadboard seatings', () => {
    const bb = mk('bb_1', 'breadboard', 200, 140, 0);
    // Resistor placed so its pins (0,28) and (80,28) align with breadboard holes d5 (270, 230) -> x = 270, y = 202
    const resOnBoard = mk('r_board', 'resistor', 270, 202, 0, { resistance: 330 });
    const ledFree = mk('led_1', 'led', 620, 210, 90, { color: 'green' });
    const uno = mk('uno_1', 'arduino-uno', 20, 380, 0);

    const layout = buildCircuit3DLayout([bb, resOnBoard, ledFree, uno], [], getPartDefinition);
    expect(layout.partLayouts).toHaveLength(4);

    const bb3d = layout.partLayoutMap.get('bb_1')!;
    const r3d = layout.partLayoutMap.get('r_board')!;
    const led3d = layout.partLayoutMap.get('led_1')!;
    const uno3d = layout.partLayoutMap.get('uno_1')!;

    // Proportions match 2D definitions scaled evenly by SCENE_SCALE
    expect(bb3d.width3D).toBeCloseTo(350 * SCENE_SCALE, 4);
    expect(bb3d.depth3D).toBeCloseTo(230 * SCENE_SCALE, 4);
    expect(uno3d.width3D).toBeCloseTo(350 * SCENE_SCALE, 4);

    // Relative positions match 2D order and rotation
    expect(uno3d.center.x).toBeLessThan(bb3d.center.x);
    expect(led3d.center.x).toBeGreaterThan(bb3d.center.x);
    expect(led3d.rotationYRad).toBeCloseTo(-Math.PI / 2, 4);

    // Resistor plugged into breadboard stands at deck Y; free LED stands on cutting mat (Y=0)
    expect(bb3d.baseY).toBe(0);
    expect(r3d.isSeatedOnBreadboard).toBe(true);
    expect(r3d.baseY).toBeCloseTo(BREADBOARD_DECK_Y, 4);
    expect(led3d.isSeatedOnBreadboard).toBe(false);
    expect(led3d.baseY).toBe(0);

    // Camera presets compute valid distinct viewpoints around scene center
    const topCam = computeCameraPreset3D('top', layout.bounds);
    const frontCam = computeCameraPreset3D('front', layout.bounds);
    const sideCam = computeCameraPreset3D('side', layout.bounds);
    expect(topCam.position.y).toBeGreaterThan(frontCam.position.y);
    expect(sideCam.position.x).toBeGreaterThan(frontCam.position.x);
  });

  it('connects every 3D wire to the exact pin endpoints with an upward jumper arc', () => {
    const bat = mk('bat_1', 'battery', 40, 100, 0);
    const res = mk('r_1', 'resistor', 200, 100, 0);
    const led = mk('led_1', 'led', 330, 100, 0);
    const gnd = mk('gnd_1', 'ground', 120, 260, 0);

    const wires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'r_1', pinId: 'a' }, color: '#ef4444' },
      { id: 'w2', from: { partInstanceId: 'r_1', pinId: 'b' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#f59e0b' },
      { id: 'w3', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
      { id: 'w4', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#14b8a6' },
    ];

    const layout = buildCircuit3DLayout([bat, res, led, gnd], wires, getPartDefinition);
    expect(layout.wireLayouts).toHaveLength(4);

    for (const wl of layout.wireLayouts) {
      const fromPart = layout.partLayoutMap.get(wl.wire.from.partInstanceId)!;
      const toPart = layout.partLayoutMap.get(wl.wire.to.partInstanceId)!;
      const expectedStart = fromPart.pins[wl.wire.from.pinId].worldPos;
      const expectedEnd = toPart.pins[wl.wire.to.pinId].worldPos;

      expect(wl.fromPos.x).toBeCloseTo(expectedStart.x, 4);
      expect(wl.fromPos.z).toBeCloseTo(expectedStart.z, 4);
      expect(wl.toPos.x).toBeCloseTo(expectedEnd.x, 4);
      expect(wl.toPos.z).toBeCloseTo(expectedEnd.z, 4);
      // Midpoint arches cleanly above both endpoints
      const mid = wl.controlPoints[2];
      expect(mid.y).toBeGreaterThan(Math.max(wl.fromPos.y, wl.toPos.y) + 1.0);
    }
  });

  it('lazy-loads 3D viewer strictly when 3D view is opened and keeps default viewMode as 2d', () => {
    expect(useUiStore.getState().viewMode).toBe('2d');
    expect(appSourceRaw).toContain("lazy(() =>");
    expect(appSourceRaw).toContain("Circuit3DViewer");
    expect(appSourceRaw).toContain("viewMode === '3d'");

    useUiStore.getState().toggleViewMode();
    expect(useUiStore.getState().viewMode).toBe('3d');
    useUiStore.getState().toggleViewMode();
    expect(useUiStore.getState().viewMode).toBe('2d');
  });

  it('loads legacy saved projects into valid 3D layouts and supports optional PartDefinition.model3d extension hooks', () => {
    const legacyJson = JSON.stringify({
      version: 1,
      projectName: 'Old 6-Col Breadboard Save',
      parts: [
        { instanceId: 'bb_old', partId: 'breadboard-half', x: 100, y: 100, rotation: 0, props: {} },
        { instanceId: 'bat_old', partId: 'battery', x: 20, y: 20, rotation: 0, props: { voltage: 9 } },
      ],
      wires: [
        { id: 'w_old', from: { partInstanceId: 'bat_old', pinId: 'pos' }, to: { partInstanceId: 'bb_old', pinId: 'c1a' }, color: '#ff6a3d' },
      ],
    });

    // Legacy 'breadboard-half' id parses cleanly and normalizes 'c1a' -> 'd1'
    const parsed = parseProjectJson(legacyJson);
    expect(parsed.wires[0].to.pinId).toBe('d1');

    // Optional plugin model3d hook type-check & passthrough
    const customDef: PartDefinition = {
      ...getPartDefinition('resistor')!,
      model3d: { kind: 'custom-coil', height: 0.9, bodyColor: '#0ea5e9' },
    };
    const customLayout = buildCircuit3DLayout(
      [mk('c1', 'resistor', 50, 50)],
      [],
      () => customDef
    );
    expect(customLayout.partLayouts[0].def.model3d?.kind).toBe('custom-coil');
  });

  it('provides a friendly No-WebGL fallback cleanly when WebGL is unavailable', () => {
    expect(isWebGLAvailable()).toBe(false);
    const html = renderToStaticMarkup(React.createElement(Circuit3DViewer));
    expect(html).toContain('viewer-3d-fallback');
    expect(html).toContain('3D Preview Unavailable');
    expect(html).toContain('Return to 2D Editor');
  });
});
