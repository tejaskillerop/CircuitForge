import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import appSourceRaw from '../src/app/App.tsx?raw';
import '@/parts';
import { getPartDefinition } from '@/parts/registry';
import { PartDefinition, PartInstance, WireInstance } from '@/parts/types';
import { parseProjectJson } from '@/state/storage';
import { useUiStore } from '@/state/useUiStore';
import { solveCircuitDC } from '@/engine/mnaSolver';
import {
  BREADBOARD_DECK_Y,
  buildCircuit3DLayout,
  computeCameraPreset3D,
  describeWireInspection3D,
  findNearestBreadboardHole3D,
  resolvePinLiveTelemetry3D,
  SCENE_SCALE,
} from '@/viewer3d/circuit3dLayout';
import { buildPartMesh3D, isSpecialized3DPart } from '@/viewer3d/models3d';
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
        { instanceId: 'bb_old', partId: 'breadboard', x: 100, y: 100, rotation: 0, props: {} },
        { instanceId: 'bat_old', partId: 'battery', x: 20, y: 20, rotation: 0, props: { voltage: 9 } },
      ],
      wires: [
        { id: 'w_old', from: { partInstanceId: 'bat_old', pinId: 'pos' }, to: { partInstanceId: 'bb_old', pinId: 'c1a' }, color: '#ff6a3d' },
      ],
    });

    // Legacy 'breadboard' id parses cleanly and normalizes 'c1a' -> 'd1' and resolves in 3D layout
    const parsed = parseProjectJson(legacyJson);
    expect(parsed.wires[0].to.pinId).toBe('d1');
    const parsedLayout = buildCircuit3DLayout(parsed.parts, parsed.wires, getPartDefinition);
    expect(parsedLayout.wireLayouts).toHaveLength(1);
    expect(parsedLayout.wireLayouts[0].toPos.x).toBeCloseTo(
      parsedLayout.partLayoutMap.get('bb_old')!.pins.d1.worldPos.x,
      4
    );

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

  it('maps half (400-pt) and full (830-pt) breadboard holes accurately and rejects clicks in the center gap', () => {
    const half = mk('bb_half', 'breadboard', 100, 80, 0);
    const full = mk('bb_full', 'breadboard-full', 100, 360, 0, { splitRails: true });
    const halfRot = mk('bb_rot', 'breadboard', 600, 100, 90);

    const layout = buildCircuit3DLayout([half, full, halfRot], [], getPartDefinition);
    const half3d = layout.partLayoutMap.get('bb_half')!;
    const full3d = layout.partLayoutMap.get('bb_full')!;
    const rot3d = layout.partLayoutMap.get('bb_rot')!;

    expect(Object.keys(half3d.pins)).toHaveLength(400);
    expect(Object.keys(full3d.pins)).toHaveLength(830);

    // Every breadboard hole lies flat on the top deck surface
    expect(half3d.pins.a12.worldPos.y).toBeCloseTo(BREADBOARD_DECK_Y + 0.03, 4);
    expect(full3d.pins.bn50.worldPos.y).toBeCloseTo(BREADBOARD_DECK_Y + 0.03, 4);

    // Exact hits resolve to exact holes (including rotated boards)
    const a12 = half3d.pins.a12.worldPos;
    expect(findNearestBreadboardHole3D(half3d, a12.x + 0.04, a12.z - 0.03)?.pinId).toBe('a12');

    const tp5 = full3d.pins.tp5.worldPos;
    expect(findNearestBreadboardHole3D(full3d, tp5.x, tp5.z)?.pinId).toBe('tp5');

    const bn50 = full3d.pins.bn50.worldPos;
    expect(findNearestBreadboardHole3D(full3d, bn50.x, bn50.z)?.pinId).toBe('bn50');

    const rotHole = rot3d.pins.e15.worldPos;
    expect(findNearestBreadboardHole3D(rot3d, rotHole.x + 0.02, rotHole.z + 0.02)?.pinId).toBe('e15');

    // Center DIP channel gap between row e (y=100) and row f (y=130) must return null
    const midGapZ = (half3d.pins.e10.worldPos.z + half3d.pins.f10.worldPos.z) / 2;
    expect(findNearestBreadboardHole3D(half3d, half3d.pins.e10.worldPos.x, midGapZ)).toBeNull();
  });

  it('seats jumper wires in exact breadboard holes and reports live wire & hole voltages', () => {
    const bat = mk('bat_1', 'battery', 20, 120, 0, { voltage: 9 });
    const bb = mk('bb_1', 'breadboard', 180, 100, 0);
    const res = mk('r_1', 'resistor', 560, 120, 0, { resistance: 330 });
    const led = mk('led_1', 'led', 560, 220, 0, { color: 'red' });
    const gnd = mk('gnd_1', 'ground', 40, 280, 0);

    const wires: WireInstance[] = [
      { id: 'w_vcc', from: { partInstanceId: 'bat_1', pinId: 'pos' }, to: { partInstanceId: 'bb_1', pinId: 'tp1' }, color: '#ef4444', label: 'VCC_FEED' },
      { id: 'w_rail_r', from: { partInstanceId: 'bb_1', pinId: 'tp5' }, to: { partInstanceId: 'r_1', pinId: 'a' }, color: '#f97316' },
      { id: 'w_r_col', from: { partInstanceId: 'r_1', pinId: 'b' }, to: { partInstanceId: 'bb_1', pinId: 'a10' }, color: '#f59e0b' },
      { id: 'w_col_led', from: { partInstanceId: 'bb_1', pinId: 'e10' }, to: { partInstanceId: 'led_1', pinId: 'anode' }, color: '#eab308', label: 'LED_NODE' },
      { id: 'w_led_tn', from: { partInstanceId: 'led_1', pinId: 'cathode' }, to: { partInstanceId: 'bb_1', pinId: 'tn5' }, color: '#14b8a6' },
      { id: 'w_tn_gnd', from: { partInstanceId: 'bb_1', pinId: 'tn1' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#334155', label: 'GND_RET' },
      { id: 'w_bat_gnd', from: { partInstanceId: 'bat_1', pinId: 'neg' }, to: { partInstanceId: 'gnd_1', pinId: 'gnd' }, color: '#334155' },
    ];

    const parts = [bat, bb, res, led, gnd];
    const layout = buildCircuit3DLayout(parts, wires, getPartDefinition);
    const snapshot = solveCircuitDC(parts, wires, 0, true);

    const wVccLayout = layout.wireLayouts.find((w) => w.wire.id === 'w_vcc')!;
    const bb3d = layout.partLayoutMap.get('bb_1')!;
    expect(wVccLayout.toPluggedBoard).toBe(true);
    expect(wVccLayout.toPos.x).toBeCloseTo(bb3d.pins.tp1.worldPos.x, 4);
    expect(wVccLayout.toPos.y).toBeCloseTo(BREADBOARD_DECK_Y + 0.03, 4);
    expect(wVccLayout.toPos.z).toBeCloseTo(bb3d.pins.tp1.worldPos.z, 4);

    // Live telemetry propagates across internal breadboard rail/column buses (a10 == c10 == e10)
    const tp1Tel = resolvePinLiveTelemetry3D(snapshot, 'bb_1', 'tp1', 'breadboard');
    const c10Tel = resolvePinLiveTelemetry3D(snapshot, 'bb_1', 'c10', 'breadboard');
    const tn5Tel = resolvePinLiveTelemetry3D(snapshot, 'bb_1', 'tn5', 'breadboard');
    expect(tp1Tel.voltage).toBeGreaterThan(8.5);
    expect(c10Tel.voltage).toBeGreaterThan(1.7);
    expect(c10Tel.voltage).toBeLessThan(2.4);
    expect(tn5Tel.voltage).toBeCloseTo(0, 2);

    // Wire inspection formats custom label, breadboard hole name, live voltage & current
    const vccWire = wires.find((w) => w.id === 'w_vcc')!;
    const vccInfo = describeWireInspection3D(vccWire, parts, snapshot, getPartDefinition);
    expect(vccInfo.name).toBe('VCC_FEED');
    expect(vccInfo.endpoints).toContain('top + rail, hole 1');
    expect(vccInfo.voltage).toBeGreaterThan(8.5);
    expect(Math.abs(vccInfo.current) * 1000).toBeGreaterThan(18);
    expect(Math.abs(vccInfo.current) * 1000).toBeLessThan(24);
  });

  it('gives all 20 common parts explicit model3d descriptors, specialized 3D meshes, exact pin counts & true proportions', () => {
    const commonIds = [
      'breadboard',
      'breadboard-full',
      'resistor',
      'led',
      'battery',
      'battery-holder',
      'push-button',
      'toggle-switch',
      'slide-switch',
      'potentiometer',
      'capacitor',
      'ceramic-capacitor',
      'npn-transistor',
      'timer-555',
      'l293d',
      'lm358',
      'hc595',
      'arduino-uno',
      'arduino-nano',
      'esp32-devkit',
      'servo',
      'dc-motor',
      'buzzer',
      'oled-ssd1306',
      'lcd-16x2',
      'ultrasonic-hcsr04',
    ];

    const instances = commonIds.map((id, idx) => mk(`p_${idx}`, id, idx * 140, 100));
    const layout = buildCircuit3DLayout(instances, [], getPartDefinition);

    for (const pLayout of layout.partLayouts) {
      expect(pLayout.def.model3d?.kind, `missing model3d.kind on ${pLayout.def.id}`).toBeTruthy();
      expect(isSpecialized3DPart(pLayout.def), `${pLayout.def.id} should use specialized 3D model`).toBe(true);
      const built = buildPartMesh3D(THREE, pLayout, { lite: false });
      expect(built.group.children.length).toBeGreaterThan(2);
      const expectedPins = pLayout.def.id.startsWith('breadboard') ? 0 : pLayout.def.pins.length;
      expect(built.pinMeshes.length, `pin mesh mismatch for ${pLayout.def.id}`).toBe(expectedPins);
    }

    const wOf = (id: string) => layout.partLayouts.find((p) => p.def.id === id)!.width3D;
    expect(wOf('breadboard-full')).toBeGreaterThan(wOf('arduino-uno'));
    expect(wOf('arduino-uno')).toBeGreaterThan(wOf('lcd-16x2'));
    expect(wOf('lcd-16x2')).toBeGreaterThan(wOf('ultrasonic-hcsr04'));
    expect(wOf('ultrasonic-hcsr04')).toBeGreaterThan(wOf('resistor'));
    expect(wOf('resistor')).toBeGreaterThan(wOf('led'));
  });

  it('updates dynamic 3D geometry for resistor bands, slide switch throw, and custom model3d.build hooks', () => {
    const r4 = mk('r4', 'resistor', 0, 0, 0, { resistance: 330, bandCount: 4, tolerancePct: 5 });
    const r5 = mk('r5', 'resistor', 200, 0, 0, { resistance: 4700, bandCount: 5, tolerancePct: 1 });
    const swL = mk('swL', 'slide-switch', 0, 120, 0, { position: 'left' });
    const swR = mk('swR', 'slide-switch', 200, 120, 0, { position: 'right' });

    const layout = buildCircuit3DLayout([r4, r5, swL, swR], [], getPartDefinition);
    const b4 = buildPartMesh3D(THREE, layout.partLayoutMap.get('r4')!, { lite: false });
    const b5 = buildPartMesh3D(THREE, layout.partLayoutMap.get('r5')!, { lite: false });
    const countBands = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse((o) => { if (o.userData?.isResistorBand) n += 1; });
      return n;
    };
    expect(countBands(b4.group)).toBe(4);
    expect(countBands(b5.group)).toBe(5);

    const findKnobX = (g: THREE.Object3D) => {
      let x = 0;
      g.traverse((o) => { if (o.userData?.isSlideKnob) x = o.position.x; });
      return x;
    };
    const bSwL = buildPartMesh3D(THREE, layout.partLayoutMap.get('swL')!, { lite: false });
    const bSwR = buildPartMesh3D(THREE, layout.partLayoutMap.get('swR')!, { lite: false });
    expect(findKnobX(bSwL.group)).toBeLessThan(0);
    expect(findKnobX(bSwR.group)).toBeGreaterThan(0);

    const customBuild = vi.fn(({ THREE: T }) => {
      const g = new T.Group();
      g.name = 'custom_3d_plugin';
      return g;
    });
    const customDef: PartDefinition = {
      ...getPartDefinition('resistor')!,
      model3d: { kind: 'custom', build: customBuild },
    };
    const cLayout = buildCircuit3DLayout([mk('c1', 'resistor', 0, 0)], [], () => customDef);
    const cBuilt = buildPartMesh3D(THREE, cLayout.partLayouts[0], { lite: false });
    expect(customBuild).toHaveBeenCalledTimes(1);
    expect(cBuilt.group.getObjectByName('custom_3d_plugin')).toBeTruthy();
  });
});
