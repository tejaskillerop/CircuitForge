import React from 'react';

export type PartCategory = 'power' | 'passive' | 'output' | 'input' | 'ic' | 'brain';

export type PartModelQuality = 'full' | 'simplified' | 'visual';

export type PinSide = 'left' | 'right' | 'top' | 'bottom';

export type PinElectricalType =
  | 'power'
  | 'ground'
  | 'digital'
  | 'analog'
  | 'pwm'
  | 'passive'
  | 'output';

export interface PinDefinition {
  id: string;
  name: string;
  shortLabel?: string;
  x: number;
  y: number;
  side: PinSide;
  electricalType: PinElectricalType;
  maxVoltage?: number;
  maxCurrentMa?: number;
  requiresSeriesResistor?: boolean;
  isInductiveLoad?: boolean;
  optional?: boolean;
}

export type PropertyFieldType = 'number' | 'select' | 'boolean' | 'text' | 'color';

export interface PropertyField {
  key: string;
  label: string;
  type: PropertyFieldType;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: Array<{ label: string; value: string | number }>;
  helpText?: string;
}

export interface PartInstance<TProps extends Record<string, unknown> = Record<string, unknown>> {
  instanceId: string;
  partId: string;
  x: number;
  y: number;
  rotation: 0 | 90 | 180 | 270;
  label?: string;
  props: TProps;
}

export interface WireEndpoint {
  partInstanceId: string;
  pinId: string;
}

export type WireStyle = 'curved' | 'right-angle' | 'classic' | 'straight' | 'octilinear';

export interface WireSettings {
  style: WireStyle;
  thickness: number;
  showCurrentDots: boolean;
  colorByMeaning: boolean;
  highlightNetOnClick: boolean;
}

export const DEFAULT_WIRE_SETTINGS: WireSettings = {
  style: 'curved',
  thickness: 3.6,
  showCurrentDots: true,
  colorByMeaning: false,
  highlightNetOnClick: true,
};

export interface WireInstance {
  id: string;
  from: WireEndpoint;
  to: WireEndpoint;
  color: string;
  label?: string;
  routeOffset?: number;
}

export interface PartRuntimeState {
  pinVoltages: Record<string, number>;
  pinCurrents: Record<string, number>;
  powerWatts: number;
  simTimeSec: number;
  internalState?: Record<string, unknown>;
}

export interface PartLiveReading {
  label: string;
  status?: 'normal' | 'warning' | 'danger';
  burnedOut?: boolean;
}

export interface PartRenderContext<TProps extends Record<string, unknown> = Record<string, unknown>> {
  instance: PartInstance<TProps>;
  isSelected: boolean;
  isRunning: boolean;
  isDarkTheme: boolean;
  runtime: PartRuntimeState;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  id: string;
  severity: DiagnosticSeverity;
  title: string;
  message: string;
  fixHint: string;
  partInstanceIds: string[];
  pinRefs: WireEndpoint[];
  wireIds: string[];
}

export type MnaElement =
  | {
      kind: 'voltage_source';
      id: string;
      posNode: string;
      negNode: string;
      voltage: number;
      seriesResistance?: number;
      posPinId?: string;
      negPinId?: string;
    }
  | {
      kind: 'resistor';
      id: string;
      nodeA: string;
      nodeB: string;
      resistance: number;
      pinAId?: string;
      pinBId?: string;
    }
  | {
      kind: 'diode';
      id: string;
      anodeNode: string;
      cathodeNode: string;
      forwardVoltage: number;
      onResistance: number;
      anodePinId?: string;
      cathodePinId?: string;
    }
  | {
      kind: 'capacitor';
      id: string;
      nodeA: string;
      nodeB: string;
      capacitance: number;
      pinAId?: string;
      pinBId?: string;
    }
  | {
      kind: 'inductor';
      id: string;
      nodeA: string;
      nodeB: string;
      inductance: number;
      dcResistance?: number;
      pinAId?: string;
      pinBId?: string;
    }
  | {
      kind: 'npn_transistor';
      id: string;
      baseNode: string;
      collectorNode: string;
      emitterNode: string;
      beta?: number;
      vbeOn?: number;
      basePinId?: string;
      collectorPinId?: string;
      emitterPinId?: string;
    };

export interface ElectricalBuildContext<TProps extends Record<string, unknown> = Record<string, unknown>> {
  instance: PartInstance<TProps>;
  /** Maps local pinId -> resolved net ID in the circuit netlist */
  pinNetMap: Record<string, string>;
  /** Helper to create a unique internal node for multi-stage models */
  internalNode: (suffix: string) => string;
  runtime: PartRuntimeState;
  isRunning: boolean;
}

export interface BreadboardSeatLink {
  from: WireEndpoint;
  to: WireEndpoint;
}

export interface CircuitNetInfo {
  /** Maps "partInstanceId:pinId" -> netId */
  pinKeyToNet: Record<string, string>;
  /** Maps netId -> array of connected endpoints */
  netToEndpoints: Record<string, WireEndpoint[]>;
  /** The chosen reference ground netId (or null if none) */
  groundNetId: string | null;
  /** Whether an explicit Ground component or ground rail exists */
  hasExplicitGround: boolean;
  /** Component pins directly plugged/seated into breadboard holes */
  seatedLinks?: BreadboardSeatLink[];
}

export interface PartCheckerContext<TProps extends Record<string, unknown> = Record<string, unknown>> {
  instance: PartInstance<TProps>;
  definition: PartDefinition<TProps>;
  pinNetMap: Record<string, string>;
  connectedPins: Record<string, boolean>;
  runtime: PartRuntimeState;
  allParts: PartInstance[];
  allWires: WireInstance[];
  netInfo: CircuitNetInfo;
  getPartDefinitionById: (partId: string) => PartDefinition | undefined;
}

export type PartCheckerRule<TProps extends Record<string, unknown> = Record<string, unknown>> = (
  ctx: PartCheckerContext<TProps>
) => Diagnostic[];

export interface BomSpec {
  partName: string;
  partNumber?: string;
  valueLabel: string;
  category: string;
  approxCostUsd?: number;
}

export interface Part3DModelSpec {
  /** Built-in procedural 3D builder key (optional; defaults to part.id mapping or generic box). */
  kind?: string;
  /** Optional physical height override in Three.js scene units. */
  height?: number;
  /** Optional primary body color hex override. */
  bodyColor?: string;
  /** Optional custom procedural builder invoked lazily inside the 3D viewer. */
  build?: (ctx: {
    part: PartInstance;
    def: PartDefinition;
    THREE: typeof import('three');
    lite: boolean;
  }) => import('three').Group;
}

export interface PartDefinition<TProps extends Record<string, unknown> = Record<string, unknown>> {
  id: string;
  name: string;
  category: PartCategory;
  subcategory?: string;
  modelQuality?: PartModelQuality;
  datasheetUrl?: string;
  researchNoteSlug?: string;
  description: string;
  pinoutNote?: string;
  tags: string[];
  width: number;
  height: number;
  defaultProps: TProps;
  propertySchema: PropertyField[];
  pins: PinDefinition[];
  bomSpec: (props: TProps) => BomSpec;
  renderSvg: (ctx: PartRenderContext<TProps>) => React.ReactNode;
  /** Optional 3D preview model descriptor or builder hook (loaded lazily only in 3D view). */
  model3d?: Part3DModelSpec;
  getLiveReading?: (runtime: PartRuntimeState, props: TProps) => PartLiveReading | null;
  onCanvasInteract?: (
    instance: PartInstance<TProps>,
    action: { type: 'press' | 'release' | 'toggle' | 'set'; value?: unknown }
  ) => Partial<TProps> | void;
  getElectricalElements?: (ctx: ElectricalBuildContext<TProps>) => MnaElement[];
  checkerRules?: PartCheckerRule<TProps>[];
}

export const CATEGORY_META: Record<
  PartCategory,
  { label: string; badgeClass: string }
> = {
  power: {
    label: 'Power',
    badgeClass:
      'bg-orange-500/25 text-orange-950 border border-orange-600/25 dark:bg-orange-500/25 dark:text-orange-200 dark:border-orange-400/25',
  },
  passive: {
    label: 'Passive',
    badgeClass:
      'bg-amber-500/25 text-amber-950 border border-amber-700/25 dark:bg-amber-500/25 dark:text-amber-200 dark:border-amber-400/25',
  },
  output: {
    label: 'Output',
    badgeClass:
      'bg-rose-500/25 text-rose-950 border border-rose-700/25 dark:bg-rose-500/25 dark:text-rose-200 dark:border-rose-400/25',
  },
  input: {
    label: 'Input',
    badgeClass:
      'bg-teal-500/25 text-teal-950 border border-teal-700/25 dark:bg-teal-500/25 dark:text-teal-200 dark:border-teal-400/25',
  },
  ic: {
    label: 'Drivers & ICs',
    badgeClass:
      'bg-indigo-500/25 text-indigo-950 border border-indigo-700/25 dark:bg-indigo-500/25 dark:text-indigo-200 dark:border-indigo-400/25',
  },
  brain: {
    label: 'Brains',
    badgeClass:
      'bg-cyan-500/25 text-cyan-950 border border-cyan-700/25 dark:bg-cyan-500/25 dark:text-cyan-200 dark:border-cyan-400/25',
  },
};
