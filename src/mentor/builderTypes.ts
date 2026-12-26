import { PartCategory } from '@/parts/types';

export type BuilderFollowUpId =
  | 'make-brighter'
  | 'add-buzzer'
  | 'add-switch'
  | 'explain-circuit';

export interface BuilderFollowUpOption {
  id: BuilderFollowUpId;
  label: string;
  description: string;
}

export interface BuilderQuestion {
  id: string;
  question: string;
  options: string[];
}

export interface BuilderPartSpec {
  /** Local reference key within the plan (e.g. "bat_1", "r_led", "uno_1") */
  refId: string;
  /** Exact registered part ID from getAllParts() */
  partId: string;
  label?: string;
  x: number;
  y: number;
  rotation?: 0 | 90 | 180 | 270;
  props?: Record<string, unknown>;
  /** Why this component is included in plain language */
  why: string;
  /** Supporting circuit law / engineering rule */
  lawNote: string;
}

export interface BuilderWireSpec {
  fromRef: string;
  fromPinId: string;
  toRef: string;
  toPinId: string;
  color?: string;
  label?: string;
  why?: string;
}

export interface BuilderPlan {
  id: string;
  projectName: string;
  powerSummary: string;
  boardSummary: string;
  summary: string;
  parts: BuilderPartSpec[];
  wires: BuilderWireSpec[];
  arduinoCode?: string;
  codeExplanation?: string;
  circuitLaws: string[];
  followUps: BuilderFollowUpOption[];
  source: 'cloud' | 'offline';
  fallbackNotice?: string;
}

export type BuilderPlannerOutcome =
  | {
      status: 'refuse';
      reason: string;
      lawNote: string;
    }
  | {
      status: 'clarify';
      intro: string;
      questions: BuilderQuestion[];
      fallbackPlan?: BuilderPlan;
    }
  | {
      status: 'plan';
      plan: BuilderPlan;
    };

export interface BuilderCatalogEntry {
  id: string;
  name: string;
  category: PartCategory;
  pinIds: string[];
  defaultProps: Record<string, unknown>;
}

export interface BuilderValidationIssue {
  code:
    | 'MAINS_VOLTAGE'
    | 'TOO_MANY_PARTS'
    | 'EMPTY_PLAN'
    | 'UNKNOWN_PART'
    | 'UNKNOWN_REF'
    | 'UNKNOWN_PIN'
    | 'INVALID_PROP'
    | 'UNSAFE_VOLTAGE';
  message: string;
  suggestion?: string;
}

export interface BuilderValidationResult {
  ok: boolean;
  issues: BuilderValidationIssue[];
}

export interface BuilderProgressEvent {
  phase: 'placing' | 'wiring' | 'tidying' | 'coding' | 'checking' | 'repairing' | 'done';
  stepLabel: string;
  currentStep: number;
  totalSteps: number;
}

export interface BuilderExecutionReport {
  success: boolean;
  projectName: string;
  partsPlacedCount: number;
  wiresConnectedCount: number;
  repairedChanges: string[];
  measuredReadings: string[];
  errorCount: number;
  warningCount: number;
  arduinoLoaded: boolean;
  compileMessage?: string | null;
  codeExplanation?: string;
  teachingNotes: string[];
  followUps: BuilderFollowUpOption[];
  summary: string;
}
