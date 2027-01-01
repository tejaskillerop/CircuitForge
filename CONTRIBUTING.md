# Contributing to CircuitForge — Add a Part in 10 Minutes

CircuitForge uses a strict **plugin architecture** for electronic components. The core canvas, simulation engine, inspector, and Smart Checker contain **zero part-specific code**. Every component lives in a single self-contained file under `src/parts/definitions/` and declares:

1. **Metadata & Category** (`id`, `name`, `category`, `description`, `pinoutNote`, `tags`)
2. **Properties Schema** (`defaultProps`, `propertySchema`) — automatically rendered in the Inspector
3. **Pins** (`pins`) — exact datasheet pin count, pin names, local SVG coordinates (on a 10px grid), side (`left` | `right` | `top` | `bottom`), electrical type, and ratings (`maxVoltage`, `maxCurrentMa`, `isInductiveLoad`)
4. **Glossy 3D SVG Artwork** (`renderSvg`) — responds dynamically to `isRunning` and `runtime` (`pinVoltages`, `pinCurrents`)
5. **Electrical Model** (`getElectricalElements`) — emits solver primitives (`resistor`, `voltage_source`, `diode`, `capacitor`, `inductor`, `npn_transistor`)
6. **Live Reading & BOM** (`getLiveReading`, `bomSpec` including manufacturer `partNumber`)
7. **Smart Checker Rules** (`checkerRules`) — plain-language diagnostics pointing to exact parts & pins

---

## Step 1: Create `src/parts/definitions/myPart.tsx`

```tsx
import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface MyPartProps extends Record<string, unknown> {
  resistance: number;
}

export const myPart: PartDefinition<MyPartProps> = {
  id: 'my-part',
  name: 'My Custom Load',
  category: 'output',
  description: 'A custom resistive load that glows when current flows.',
  pinoutNote: '2-pin non-polarized load — add real datasheet caveats here if breakout variants differ.',
  tags: ['custom', 'load'],
  width: 80,
  height: 50,
  defaultProps: { resistance: 470 },
  propertySchema: [
    { key: 'resistance', label: 'Resistance', type: 'number', unit: 'Ω', min: 10, max: 100000, step: 10 },
  ],
  pins: [
    { id: 'in', name: 'Input (+)', x: 0, y: 25, side: 'left', electricalType: 'passive', maxCurrentMa: 100 },
    { id: 'out', name: 'Output (-)', x: 80, y: 25, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: `Custom Load (${props.resistance}Ω)`,
    partNumber: `CUSTOM-${props.resistance}`,
    valueLabel: `${props.resistance}Ω`,
    category: 'Output',
    approxCostUsd: 0.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'resistor',
      id: `my_${instance.instanceId}`,
      nodeA: pinNetMap.in,
      nodeB: pinNetMap.out,
      resistance: Number(instance.props.resistance ?? 470),
      pinAId: 'in',
      pinBId: 'out',
    },
  ],
  getLiveReading: (runtime) => {
    const i = Math.abs(runtime.pinCurrents.in ?? 0);
    const v = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.out ?? 0);
    return { label: `${formatVoltage(v)} • ${formatCurrent(i)}`, status: i > 0.1 ? 'danger' : 'normal' };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const ma = Math.abs(runtime.pinCurrents.in ?? 0) * 1000;
      if (ma > 100) {
        diagnostics.push({
          id: `mypart_oc_${instance.instanceId}`,
          severity: 'error',
          title: 'Custom Load Overcurrent',
          message: `Current is ${ma.toFixed(1)} mA (max 100 mA).`,
          fixHint: 'Increase resistance or lower your supply voltage.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'in' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ isRunning, runtime }) => {
    const ma = Math.abs(runtime.pinCurrents.in ?? 0) * 1000;
    const active = isRunning && ma > 1;
    return (
      <g>
        <line x1="0" y1="25" x2="18" y2="25" stroke="#cbd5e1" strokeWidth="3" />
        <line x1="62" y1="25" x2="80" y2="25" stroke="#cbd5e1" strokeWidth="3" />
        <rect x="16" y="10" width="48" height="30" rx="8" fill={active ? '#ff7a3d' : '#334155'} stroke="rgba(255,255,255,0.5)" />
      </g>
    );
  },
};
```

## Step 2: Register It in `src/parts/index.ts`

```ts
import { myPart } from './definitions/myPart';
// Inside registerAllParts():
registerPart(myPart);
```

## Step 3: Verify

Run typecheck, unit tests, and build:

```bash
npm run typecheck
npm test
npm run build
```

Your new part immediately appears in the searchable **Parts Shelf**, wires on the **SVG Canvas**, solves in **MNA DC simulation**, reports live **V/mA/W**, and participates in the **Smart Checker** and **Parts List**.

## Optional: Add a 3D Preview Model (`model3d`)

Every part works automatically in the lazy-loaded **3D Preview** with a labeled proportional box fallback. To give your part a dedicated 3D model, add the optional `model3d` field directly in the same part definition file:

```ts
model3d: {
  // Reuse a built-in builder ('dip-ic', 'to92', 'to220', 'resistor', 'led', etc.)
  kind: 'dip-ic',
  // Optional overrides for the generic box fallback:
  height: 0.48,
  bodyColor: '#1e3a8a',
  // Optional custom Three.js procedural builder (invoked lazily only in 3D view):
  // build: ({ part, def, THREE, lite }) => new THREE.Group(),
},
```
