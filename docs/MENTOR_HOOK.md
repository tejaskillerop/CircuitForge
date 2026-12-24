# CircuitForge Mentor Hook (`src/mentor/mentorHook.ts`)

CircuitForge exposes the entire circuit, simulation telemetry, Smart Checker diagnostics, Arduino sketch, and Serial Monitor output through a single, stable, **read-only** API designed for future AI mentor or automated grading agents.

## Module Location

- TypeScript module: `src/mentor/mentorHook.ts`
- Exports:
  - `getCircuitMentorSnapshot(): Readonly<MentorCircuitSnapshot>` — returns a deeply frozen snapshot of the current circuit and simulation state.
  - `subscribeMentorSnapshot(listener: (snapshot: Readonly<MentorCircuitSnapshot>) => void): () => void` — subscribes to reactive state updates.
- Browser global (optional convenience): `window.__CIRCUITFORGE_MENTOR__.getSnapshot()`

## Stable Snapshot Shape (`schemaVersion: "1.0"`)

```ts
export interface MentorCircuitSnapshot {
  readonly schemaVersion: '1.0';
  readonly capturedAt: string;
  readonly projectName: string;
  readonly isRunning: boolean;
  readonly simTimeMs: number;
  readonly parts: readonly MentorPartState[];
  readonly wires: readonly MentorWireState[];
  readonly checker: {
    readonly errorCount: number;
    readonly warningCount: number;
    readonly diagnostics: readonly Diagnostic[];
  };
  readonly arduino: {
    readonly hasUno: boolean;
    readonly code: string;
    readonly compiledOk: boolean;
    readonly compileMessage: string | null;
    readonly baudRate: number;
    readonly serialOutput: string;
    readonly serialLines: readonly string[];
  };
}
```

Each entry in `parts` includes:
- Identity & placement: `instanceId`, `partId`, `name`, `category`, `x`, `y`, `rotation`
- Editable properties: `props` (e.g., `resistance`, `voltage`, `color`, `position`)
- Live telemetry: `powerMw`, `liveReading`, `pins[]` (each pin's `id`, `name`, `electricalType`, `voltageV`, `currentMa`)

Each entry in `wires` includes `id`, `from`, `to`, `color`, `voltageV`, and `currentMa`.

All returned objects and arrays are recursively frozen with `Object.freeze(...)` so consumers can inspect everything safely without mutating simulator state.
