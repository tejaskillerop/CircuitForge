import { getAllParts, getPartDefinition, searchParts } from '@/parts/registry';
import { PartCategory, WireEndpoint } from '@/parts/types';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { snapToGrid } from '@/utils/geometry';
import { analyzeMentorContext, MentorContextAnalysis } from './contextReader';
import {
  BuilderCatalogEntry,
  BuilderPlan,
  BuilderValidationIssue,
  BuilderValidationResult,
} from './builderTypes';

export const MAX_BUILD_PARTS = 12;
export const MAX_SAFE_SUPPLY_VOLTAGE = 24;

export interface BuilderToolResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  suggestion?: string;
}

const MAINS_PATTERNS: RegExp[] = [
  /\b(110|115|120|220|230|240|380|400|415|440)\s*v(olt|olts|ac)?\b/i,
  /\bmains\b/i,
  /\bwall\s*(outlet|socket|plug|power)\b/i,
  /\bac\s*(line|mains|outlet|socket|supply|grid|appliance)\b/i,
  /\bline\s*voltage\b/i,
  /\bhigh\s*voltage\b/i,
  /\b(toaster|microwave|geyser|water\s*heater|space\s*heater|induction\s*stove|ceiling\s*fan|refrigerator|washing\s*machine)\b/i,
];

/**
 * Enforces CircuitForge's low-voltage student lab boundary (battery / 3.3V-5V USB / <=24V DC only).
 */
export function isMainsVoltageIdea(idea: string): { isMains: boolean; reason: string } {
  const clean = idea.trim();
  for (const rx of MAINS_PATTERNS) {
    if (rx.test(clean)) {
      return {
        isMains: true,
        reason:
          'CircuitForge only designs safe, low-voltage DC projects powered by USB (5V), logic rails (3.3V), or lab batteries (1.5V–12V, max 24V). Mains AC voltage (110V–240V) carries lethal shock and arc-flash hazards and is outside this simulator.',
      };
    }
  }
  return { isMains: false, reason: '' };
}

/**
 * Tool 1: Search the registered parts library (~169 datasheet parts).
 */
export function searchPartsLibraryTool(
  query: string,
  category: PartCategory | 'all' = 'all',
  limit = 15
): BuilderCatalogEntry[] {
  const matches = searchParts(query, category).slice(0, limit);
  return matches.map((def) => ({
    id: def.id,
    name: def.name,
    category: def.category,
    pinIds: def.pins.map((p) => p.id),
    defaultProps: { ...def.defaultProps },
  }));
}

/**
 * Finds the closest real registered part if a requested part ID does not exist.
 */
export function findClosestPartMatch(
  rawPartIdOrName: string
): { id: string; name: string; pinIds: string[] } | null {
  const q = rawPartIdOrName.trim().toLowerCase().replace(/[_\s]+/g, '-');
  const all = getAllParts();
  if (all.length === 0 || !q) return null;

  const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  let best: { score: number; id: string; name: string; pinIds: string[] } | null = null;

  for (const def of all) {
    const hay = `${def.id} ${def.name} ${def.tags.join(' ')} ${def.description}`.toLowerCase();
    let score = 0;
    if (def.id === q) score += 100;
    if (def.id.includes(q) || q.includes(def.id)) score += 35;
    if (def.name.toLowerCase().includes(q)) score += 25;
    for (const tok of tokens) {
      if (def.id.includes(tok)) score += 12;
      if (def.name.toLowerCase().includes(tok)) score += 10;
      if (hay.includes(tok)) score += 4;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = {
        score,
        id: def.id,
        name: def.name,
        pinIds: def.pins.map((p) => p.id),
      };
    }
  }

  return best ? { id: best.id, name: best.name, pinIds: best.pinIds } : null;
}

/**
 * Validates that a partId exists in the registered library before use.
 */
export function validatePartId(partId: string): BuilderValidationIssue | null {
  const def = getPartDefinition(partId);
  if (def) return null;
  const closest = findClosestPartMatch(partId);
  return {
    code: 'UNKNOWN_PART',
    message: `Part "${partId}" does not exist in the CircuitForge library.`,
    suggestion: closest
      ? `Closest available part: ${closest.name} (id: "${closest.id}").`
      : 'Use searchPartsLibrary to pick a registered part ID.',
  };
}

/**
 * Validates that a pinId belongs to the real pinout of a registered part.
 */
export function validatePinId(partId: string, pinId: string): BuilderValidationIssue | null {
  const def = getPartDefinition(partId);
  if (!def) return validatePartId(partId);
  const exists = def.pins.some((p) => p.id === pinId);
  if (exists) return null;
  const validPins = def.pins.slice(0, 12).map((p) => p.id).join(', ');
  return {
    code: 'UNKNOWN_PIN',
    message: `Pin "${pinId}" does not exist on ${def.name} ("${partId}").`,
    suggestion: `Valid pins include: ${validPins}`,
  };
}

/**
 * Validates an entire BuilderPlan strictly BEFORE any canvas state is touched.
 */
export function validateBuildPlan(plan: BuilderPlan): BuilderValidationResult {
  const issues: BuilderValidationIssue[] = [];

  const mainsCheck = isMainsVoltageIdea(`${plan.projectName} ${plan.summary} ${plan.powerSummary}`);
  if (mainsCheck.isMains) {
    issues.push({
      code: 'MAINS_VOLTAGE',
      message: mainsCheck.reason,
    });
  }

  if (!plan.parts || plan.parts.length === 0) {
    issues.push({
      code: 'EMPTY_PLAN',
      message: 'Build plan must include at least one component.',
    });
    return { ok: false, issues };
  }

  if (plan.parts.length > MAX_BUILD_PARTS) {
    issues.push({
      code: 'TOO_MANY_PARTS',
      message: `Build plans are capped at ${MAX_BUILD_PARTS} parts (plan requested ${plan.parts.length}).`,
      suggestion: 'Split large builds into a focused prototype or remove extra passive stages.',
    });
  }

  const refToPartId = new Map<string, string>();
  for (const part of plan.parts) {
    const partIssue = validatePartId(part.partId);
    if (partIssue) {
      issues.push(partIssue);
      continue;
    }
    refToPartId.set(part.refId, part.partId);

    const def = getPartDefinition(part.partId)!;
    if (part.props) {
      const allowedPropKeys = new Set<string>([
        ...Object.keys(def.defaultProps ?? {}),
        ...def.propertySchema.map((f) => f.key),
      ]);
      for (const [k, v] of Object.entries(part.props)) {
        if (!allowedPropKeys.has(k)) {
          issues.push({
            code: 'INVALID_PROP',
            message: `Property "${k}" does not exist on ${def.name} ("${part.partId}").`,
          });
        }
        if (k === 'voltage' && typeof v === 'number' && v > MAX_SAFE_SUPPLY_VOLTAGE) {
          issues.push({
            code: 'UNSAFE_VOLTAGE',
            message: `Supply voltage ${v}V exceeds safe student lab limit (${MAX_SAFE_SUPPLY_VOLTAGE}V DC max).`,
            suggestion: 'Use 5V USB or a 9V/12V battery instead.',
          });
        }
      }
    }
  }

  for (const wire of plan.wires) {
    const fromPartId = refToPartId.get(wire.fromRef);
    const toPartId = refToPartId.get(wire.toRef);
    if (!fromPartId) {
      issues.push({
        code: 'UNKNOWN_REF',
        message: `Wire source ref "${wire.fromRef}" does not match any planned part.`,
      });
    } else {
      const fromPinIssue = validatePinId(fromPartId, wire.fromPinId);
      if (fromPinIssue) issues.push(fromPinIssue);
    }

    if (!toPartId) {
      issues.push({
        code: 'UNKNOWN_REF',
        message: `Wire target ref "${wire.toRef}" does not match any planned part.`,
      });
    } else {
      const toPinIssue = validatePinId(toPartId, wire.toPinId);
      if (toPinIssue) issues.push(toPinIssue);
    }
  }

  return {
    ok: issues.length === 0,
    issues,
  };
}

/**
 * Tool 2: Add a verified part to the canvas.
 */
export function addPartTool(
  partId: string,
  x: number,
  y: number,
  props?: Record<string, unknown>
): BuilderToolResult<{ instanceId: string }> {
  const partIssue = validatePartId(partId);
  if (partIssue) {
    return { ok: false, error: partIssue.message, suggestion: partIssue.suggestion };
  }
  const store = useCircuitStore.getState();
  if (store.parts.length >= MAX_BUILD_PARTS) {
    return {
      ok: false,
      error: `Reached the ${MAX_BUILD_PARTS}-part build limit for one Sparky Builder circuit.`,
    };
  }
  const instanceId = store.addPart(partId, x, y);
  if (!instanceId) {
    return { ok: false, error: `Could not add part "${partId}".` };
  }
  if (props && Object.keys(props).length > 0) {
    const propRes = setPartValueTool(instanceId, props);
    if (!propRes.ok) {
      return { ok: false, error: propRes.error, suggestion: propRes.suggestion };
    }
  }
  return { ok: true, data: { instanceId } };
}

/**
 * Tool 3: Update validated properties on a placed part.
 */
export function setPartValueTool(
  instanceId: string,
  patch: Record<string, unknown>
): BuilderToolResult {
  const store = useCircuitStore.getState();
  const part = store.parts.find((p) => p.instanceId === instanceId);
  if (!part) {
    return { ok: false, error: `Part instance "${instanceId}" not found on canvas.` };
  }
  const def = getPartDefinition(part.partId);
  if (!def) {
    return { ok: false, error: `Missing part definition for "${part.partId}".` };
  }
  const allowedPropKeys = new Set<string>([
    ...Object.keys(def.defaultProps ?? {}),
    ...def.propertySchema.map((f) => f.key),
  ]);
  for (const [key, val] of Object.entries(patch)) {
    if (!allowedPropKeys.has(key)) {
      return {
        ok: false,
        error: `Property "${key}" is invalid for ${def.name}.`,
        suggestion: `Allowed properties: ${Array.from(allowedPropKeys).join(', ') || 'none'}`,
      };
    }
    if (key === 'voltage' && typeof val === 'number' && val > MAX_SAFE_SUPPLY_VOLTAGE) {
      return {
        ok: false,
        error: `Voltage ${val}V exceeds the ${MAX_SAFE_SUPPLY_VOLTAGE}V DC low-voltage lab cap.`,
      };
    }
  }
  store.updatePartProps(instanceId, patch, true);
  return { ok: true };
}

/**
 * Tool 4: Move an existing part to exact grid-snapped coordinates.
 */
export function placePartAtTool(
  instanceId: string,
  x: number,
  y: number
): BuilderToolResult {
  const store = useCircuitStore.getState();
  const exists = store.parts.some((p) => p.instanceId === instanceId);
  if (!exists) {
    return { ok: false, error: `Part instance "${instanceId}" not found on canvas.` };
  }
  const snappedX = snapToGrid(x, true);
  const snappedY = snapToGrid(y, true);
  store.movePart(instanceId, snappedX, snappedY, true, false);
  return { ok: true };
}

/**
 * Tool 5: Connect two verified pins on placed parts.
 */
export function connectPinsTool(
  from: WireEndpoint,
  to: WireEndpoint,
  color?: string
): BuilderToolResult<{ wireId: string }> {
  const store = useCircuitStore.getState();
  const fromPart = store.parts.find((p) => p.instanceId === from.partInstanceId);
  const toPart = store.parts.find((p) => p.instanceId === to.partInstanceId);
  if (!fromPart || !toPart) {
    return { ok: false, error: 'Cannot connect wire: one or both part instances do not exist.' };
  }
  const fromIssue = validatePinId(fromPart.partId, from.pinId);
  if (fromPinOrIssue(fromIssue)) {
    return { ok: false, error: fromIssue!.message, suggestion: fromIssue!.suggestion };
  }
  const toIssue = validatePinId(toPart.partId, to.pinId);
  if (toIssue) {
    return { ok: false, error: toIssue.message, suggestion: toIssue.suggestion };
  }
  const wireId = store.addWire(from, to, color);
  if (!wireId) {
    return { ok: false, error: 'Cannot create duplicate or self-loop wire.' };
  }
  return { ok: true, data: { wireId } };
}

function fromPinOrIssue(issue: BuilderValidationIssue | null): boolean {
  return issue !== null;
}

/**
 * Tool 6: Remove a part (and its attached wires).
 */
export function removePartTool(instanceId: string): BuilderToolResult {
  const store = useCircuitStore.getState();
  const exists = store.parts.some((p) => p.instanceId === instanceId);
  if (!exists) {
    return { ok: false, error: `Part instance "${instanceId}" not found on canvas.` };
  }
  store.selectPart(instanceId, false);
  store.deleteSelected();
  return { ok: true };
}

/**
 * Tool 7: Undo the most recent canvas step / complete Sparky build.
 */
export function undoBuildTool(): BuilderToolResult {
  const store = useCircuitStore.getState();
  if (store.past.length === 0) {
    return { ok: false, error: 'Nothing to undo.' };
  }
  store.undo();
  useSimulationStore.getState().recompute();
  return { ok: true };
}

/**
 * Tool 8: Read live verified circuit telemetry, diagnostics, and Arduino state.
 */
export function readCircuitStateTool(): MentorContextAnalysis {
  return analyzeMentorContext();
}
