import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/parts';
import { getPartDefinition } from '@/parts/registry';
import {
  formatBreadboardHoleLabel,
  formatBreadboardHoverLabel,
  getBreadboardBusHoles,
} from '@/parts/definitions/breadboard';
import { buildCircuitNetlist, makePinKey } from '@/engine/netlist';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { parseProjectJson } from '@/state/storage';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useUiStore } from '@/state/useUiStore';
import { handleWorkspaceKeyDown, isTextEditingElement } from '@/utils/keyboard';
import { PartInstance, WireInstance } from '@/parts/types';

function makePart(
  instanceId: string,
  partId: string,
  props: Record<string, unknown> = {},
  x = 0,
  y = 0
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

describe('Real Physical Breadboards (400-pt Half & 830-pt Full)', () => {
  it('defines half-size 400-pt breadboard with 30 cols (a-e / f-j) + 4x25 power rails and correct bus connectivity', () => {
    const def = getPartDefinition('breadboard')!;
    expect(def.pins.length).toBe(400);

    const bb = makePart('bb1', 'breadboard');
    const netInfo = buildCircuitNetlist([bb], []);

    // Within column 12: a12..e12 connected; f12..j12 connected; gap separates e12 and f12; col 12 != col 13
    expect(netInfo.pinKeyToNet[makePinKey('bb1', 'a12')]).toBe(
      netInfo.pinKeyToNet[makePinKey('bb1', 'e12')]
    );
    expect(netInfo.pinKeyToNet[makePinKey('bb1', 'f12')]).toBe(
      netInfo.pinKeyToNet[makePinKey('bb1', 'j12')]
    );
    expect(netInfo.pinKeyToNet[makePinKey('bb1', 'e12')]).not.toBe(
      netInfo.pinKeyToNet[makePinKey('bb1', 'f12')]
    );
    expect(netInfo.pinKeyToNet[makePinKey('bb1', 'a12')]).not.toBe(
      netInfo.pinKeyToNet[makePinKey('bb1', 'a13')]
    );

    // Top + rail spans 1..25 horizontally and is isolated from top - rail and bottom + rail
    expect(netInfo.pinKeyToNet[makePinKey('bb1', 'tp1')]).toBe(
      netInfo.pinKeyToNet[makePinKey('bb1', 'tp25')]
    );
    expect(netInfo.pinKeyToNet[makePinKey('bb1', 'tp1')]).not.toBe(
      netInfo.pinKeyToNet[makePinKey('bb1', 'tn1')]
    );
    expect(netInfo.pinKeyToNet[makePinKey('bb1', 'tp1')]).not.toBe(
      netInfo.pinKeyToNet[makePinKey('bb1', 'bp1')]
    );

    // Bus hole helpers & human-readable labels
    expect(getBreadboardBusHoles(bb, 'a12')).toEqual(['a12', 'b12', 'c12', 'd12', 'e12']);
    expect(getBreadboardBusHoles(bb, 'tp1').length).toBe(25);
    expect(formatBreadboardHoleLabel(bb, 'a12')).toBe('a12');
    expect(formatBreadboardHoleLabel(bb, 'tp4')).toBe('top + rail');
    expect(formatBreadboardHoverLabel(bb, 'tn5')).toBe('top − rail, hole 5');
    expect(formatBreadboardHoverLabel(bb, 'tp5')).toBe('top + rail, hole 5');
    expect(formatBreadboardHoverLabel(bb, 'bp12')).toBe('bottom + rail, hole 12');
    expect(formatBreadboardHoverLabel(bb, 'a12')).toBe('a12');

    // "Show connections" UI toggle defaults to OFF
    expect(useUiStore.getState().showBreadboardConnections).toBe(false);
    useUiStore.getState().toggleShowBreadboardConnections();
    expect(useUiStore.getState().showBreadboardConnections).toBe(true);
    useUiStore.getState().setShowBreadboardConnections(false);
    expect(useUiStore.getState().showBreadboardConnections).toBe(false);
  });

  it('defines full-size 830-pt breadboard (63 cols + 4x50 rails) and supports optional split rails in middle', () => {
    const def = getPartDefinition('breadboard-full')!;
    expect(def.pins.length).toBe(830);

    // Default continuous rails: hole 1..50 connected
    const continuousBoard = makePart('bb_full', 'breadboard-full', { splitRails: false });
    const contNet = buildCircuitNetlist([continuousBoard], []);
    expect(contNet.pinKeyToNet[makePinKey('bb_full', 'tp1')]).toBe(
      contNet.pinKeyToNet[makePinKey('bb_full', 'tp50')]
    );
    expect(contNet.pinKeyToNet[makePinKey('bb_full', 'a63')]).toBe(
      contNet.pinKeyToNet[makePinKey('bb_full', 'e63')]
    );
    expect(contNet.pinKeyToNet[makePinKey('bb_full', 'e63')]).not.toBe(
      contNet.pinKeyToNet[makePinKey('bb_full', 'f63')]
    );

    // Split rails enabled: holes 1..25 isolated from holes 26..50
    const splitBoard = makePart('bb_split', 'breadboard-full', { splitRails: true });
    const splitNet = buildCircuitNetlist([splitBoard], []);
    expect(splitNet.pinKeyToNet[makePinKey('bb_split', 'tp1')]).toBe(
      splitNet.pinKeyToNet[makePinKey('bb_split', 'tp25')]
    );
    expect(splitNet.pinKeyToNet[makePinKey('bb_split', 'tp26')]).toBe(
      splitNet.pinKeyToNet[makePinKey('bb_split', 'tp50')]
    );
    expect(splitNet.pinKeyToNet[makePinKey('bb_split', 'tp25')]).not.toBe(
      splitNet.pinKeyToNet[makePinKey('bb_split', 'tp26')]
    );
  });

  it('plugs components directly into breadboard holes (resistor + LED) and solves ~21mA accurately', () => {
    // Breadboard at (0,0): col 10 e = (120, 100), col 20 e = (220, 100), col 20 c = (220, 80), col 22 c = (240, 80)
    const bb = makePart('bb1', 'breadboard', {}, 0, 0);
    // Resistor pin a=(0,20), b=(100,20) placed at (120, 80) => world pins (120, 100)=e10 and (220, 100)=e20
    const res = makePart('r1', 'resistor', { resistance: 330 }, 120, 80);
    // LED anode=(22,76), cathode=(44,76) placed at (198, 4) => world anode=(220,80)=c20 and cathode=(242,80)->seats c22
    const led = makePart('led1', 'led', { color: 'red' }, 198, 4);
    const bat = makePart('bat1', 'battery', { voltage: 9 }, 0, 300);

    // Battery wired to col 10 (a10) and col 22 (a22); resistor + LED are plugged straight into holes
    const wires = [
      wire('w1', 'bat1', 'pos', 'bb1', 'a10'),
      wire('w2', 'bat1', 'neg', 'bb1', 'a22'),
    ];

    const parts = [bb, res, led, bat];
    const snap = solveCircuitDC(parts, wires);
    expect(snap.converged).toBe(true);
    expect(snap.netInfo.seatedLinks?.length).toBe(4);

    const ledMa = Math.abs(snap.partStates.led1.pinCurrents.anode) * 1000;
    expect(ledMa).toBeGreaterThan(20.5);
    expect(ledMa).toBeLessThan(21.8);

    // Seated component pins must not trigger floating pin warnings
    const diags = runSmartChecker(parts, wires, snap);
    expect(diags.some((d) => d.id.startsWith('global_floating_'))).toBe(false);
  });

  it('keeps legacy 6-column saved breadboard projects working via transparent hole migration', () => {
    const legacyJson = JSON.stringify({
      version: 1,
      projectName: 'Old Breadboard Build',
      backdrop: 'sunset-clouds',
      arduinoCode: '',
      savedAt: '2026-01-01T00:00:00.000Z',
      parts: [
        makePart('bb1', 'breadboard'),
        makePart('u1', 'usb-power', { voltage: 5 }),
        makePart('r1', 'resistor', { resistance: 1000 }),
        makePart('g1', 'ground'),
      ],
      wires: [
        wire('w1', 'u1', 'vcc', 'bb1', 'tp1'),
        wire('w2', 'bb1', 'tp6', 'bb1', 'c2a'),
        wire('w3', 'bb1', 'c2b', 'r1', 'a'),
        wire('w4', 'r1', 'b', 'g1', 'gnd'),
        wire('w5', 'u1', 'gnd', 'g1', 'gnd'),
      ],
    });

    const parsed = parseProjectJson(legacyJson);
    expect(parsed.wires[1].to.pinId).toBe('d2');
    expect(parsed.wires[2].from.pinId).toBe('e2');

    const snap = solveCircuitDC(parsed.parts, parsed.wires);
    expect(snap.partStates.bb1.pinVoltages.e2).toBeGreaterThan(4.9);
  });
});

describe('Canvas Ctrl+A / Cmd+A Selection, Group Move, Delete, Esc & Ctrl+Z', () => {
  beforeEach(() => {
    useCircuitStore.setState({
      parts: [
        makePart('p1', 'resistor', {}, 100, 100),
        makePart('p2', 'led', {}, 240, 120),
      ],
      wires: [wire('w1', 'p1', 'b', 'p2', 'anode')],
      selectedPartIds: [],
      selectedWireId: null,
      selectedWireIds: [],
      past: [],
      future: [],
    });
  });

  it('Ctrl+A (and Cmd+A) selects all parts and wires on the canvas and prevents browser page selection', () => {
    const preventDefault = vi.fn();
    const handled = handleWorkspaceKeyDown({
      key: 'a',
      ctrlKey: true,
      target: { tagName: 'DIV' } as unknown as EventTarget,
      preventDefault,
    });
    expect(handled).toBe(true);
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(useCircuitStore.getState().selectedPartIds).toEqual(['p1', 'p2']);
    expect(useCircuitStore.getState().selectedWireIds).toEqual(['w1']);

    // Clear and verify Cmd+A on Mac
    handleWorkspaceKeyDown({
      key: 'Escape',
      target: { tagName: 'DIV' } as unknown as EventTarget,
      preventDefault: vi.fn(),
    });
    expect(useCircuitStore.getState().selectedPartIds).toEqual([]);
    expect(useCircuitStore.getState().selectedWireIds).toEqual([]);

    const preventMeta = vi.fn();
    handleWorkspaceKeyDown({
      key: 'A',
      metaKey: true,
      target: { tagName: 'BODY' } as unknown as EventTarget,
      preventDefault: preventMeta,
    });
    expect(preventMeta).toHaveBeenCalledTimes(1);
    expect(useCircuitStore.getState().selectedPartIds).toEqual(['p1', 'p2']);
    expect(useCircuitStore.getState().selectedWireIds).toEqual(['w1']);
  });

  it('Delete removes Ctrl+A selection, Ctrl+Z restores everything, and dragging moves selected parts together', () => {
    // Select all and move group together
    useCircuitStore.getState().selectAll();
    useCircuitStore.getState().moveParts(
      [
        { instanceId: 'p1', x: 150, y: 140 },
        { instanceId: 'p2', x: 290, y: 160 },
      ],
      true,
      true
    );
    expect(useCircuitStore.getState().parts.map((p) => [p.x, p.y])).toEqual([
      [150, 140],
      [290, 160],
    ]);

    // Delete everything selected via Delete key
    const delPrevent = vi.fn();
    handleWorkspaceKeyDown({
      key: 'Delete',
      target: { tagName: 'SVG' } as unknown as EventTarget,
      preventDefault: delPrevent,
    });
    expect(delPrevent).toHaveBeenCalled();
    expect(useCircuitStore.getState().parts).toHaveLength(0);
    expect(useCircuitStore.getState().wires).toHaveLength(0);

    // Ctrl+Z restores both parts and the wire
    handleWorkspaceKeyDown({
      key: 'z',
      ctrlKey: true,
      target: { tagName: 'SVG' } as unknown as EventTarget,
      preventDefault: vi.fn(),
    });
    expect(useCircuitStore.getState().parts).toHaveLength(2);
    expect(useCircuitStore.getState().wires).toHaveLength(1);
  });

  it('does NOT intercept Ctrl+A inside code editor, chat box, or text inputs', () => {
    const monacoTarget = {
      tagName: 'TEXTAREA',
      closest: () => ({}),
    } as unknown as EventTarget;
    const chatInputTarget = {
      tagName: 'INPUT',
      closest: () => null,
    } as unknown as EventTarget;
    const divInsideMonaco = {
      tagName: 'DIV',
      closest: (sel: string) => (sel.includes('.monaco-editor') ? {} : null),
    } as unknown as EventTarget;

    expect(isTextEditingElement(monacoTarget)).toBe(true);
    expect(isTextEditingElement(chatInputTarget)).toBe(true);
    expect(isTextEditingElement(divInsideMonaco)).toBe(true);

    const preventDefault = vi.fn();
    expect(
      handleWorkspaceKeyDown({
        key: 'a',
        ctrlKey: true,
        target: divInsideMonaco,
        preventDefault,
      })
    ).toBe(false);
    expect(
      handleWorkspaceKeyDown({
        key: 'a',
        ctrlKey: true,
        target: chatInputTarget,
        preventDefault,
      })
    ).toBe(false);
    expect(preventDefault).not.toHaveBeenCalled();
    expect(useCircuitStore.getState().selectedPartIds).toEqual([]);
  });
});
