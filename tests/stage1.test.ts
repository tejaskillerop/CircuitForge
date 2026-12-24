import { describe, expect, it } from 'vitest';
import { buildWirePath, getPinWorldPosition, snapToGrid } from '@/utils/geometry';
import { parseProjectJson } from '@/state/storage';
import '@/parts';
import { getPartDefinition } from '@/parts/registry';

describe('Stage 1 Geometry & Storage', () => {
  it('snaps coordinates to 10px grid when enabled', () => {
    expect(snapToGrid(14, true)).toBe(10);
    expect(snapToGrid(16, true)).toBe(20);
    expect(snapToGrid(14, false)).toBe(14);
  });

  it('computes rotated pin world coordinates accurately', () => {
    const def = getPartDefinition('resistor')!;
    const baseInstance = {
      instanceId: 'r1',
      partId: 'resistor',
      x: 100,
      y: 100,
      rotation: 0 as const,
      props: { resistance: 220 },
    };

    const pinA0 = getPinWorldPosition(baseInstance, def, def.pins[0]);
    expect(pinA0).toEqual({ x: 100, y: 120, side: 'left' });

    const pinA90 = getPinWorldPosition({ ...baseInstance, rotation: 90 }, def, def.pins[0]);
    expect(pinA90).toEqual({ x: 150, y: 70, side: 'top' });

    const pinA180 = getPinWorldPosition({ ...baseInstance, rotation: 180 }, def, def.pins[0]);
    expect(pinA180).toEqual({ x: 200, y: 120, side: 'right' });
  });

  it('builds valid cubic Bezier SVG wire paths', () => {
    const d = buildWirePath(
      { x: 100, y: 120, side: 'right' },
      { x: 260, y: 180, side: 'left' }
    );
    expect(d.startsWith('M 100 120 C ')).toBe(true);
    expect(d.endsWith('260 180')).toBe(true);
  });

  it('parses and validates serialized project JSON', () => {
    const project = parseProjectJson(
      JSON.stringify({
        version: 1,
        projectName: 'LED Test',
        backdrop: 'calm-graphite',
        parts: [],
        wires: [],
      })
    );
    expect(project.projectName).toBe('LED Test');
    expect(project.backdrop).toBe('calm-graphite');
    expect(() => parseProjectJson('{}')).toThrow();
  });
});
