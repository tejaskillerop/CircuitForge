import { SimulationSnapshot } from '@/engine/types';
import { getPartDefinition } from '@/parts/registry';
import { Diagnostic, PartInstance, WireEndpoint, WireInstance } from '@/parts/types';
import { makePinKey } from '@/engine/netlist';
import { analyzeWiringLayout } from '@/utils/wireRouter';

/**
 * Topology-only Smart Checker rules (zero hardcoded part IDs).
 * All part-specific rules live inside each part plugin's `checkerRules`.
 */
export function runGlobalCheckerRules(
  parts: PartInstance[],
  wires: WireInstance[],
  snapshot: SimulationSnapshot
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (parts.length === 0) return diagnostics;

  const { netInfo, singularMatrix, errorReason, partStates } = snapshot;

  // 1. Singular matrix / dead short voltage loop
  if (singularMatrix) {
    diagnostics.push({
      id: 'global_singular_loop',
      severity: 'error',
      title: 'Short Circuit or Unsolvable Loop',
      message:
        errorReason ??
        'Two power rails or voltage sources are tied together directly with zero resistance.',
      fixHint: 'Check your power wires and remove any direct wire shorting + to - or connecting two sources directly.',
      partInstanceIds: [],
      pinRefs: [],
      wireIds: [],
    });
  }

  // Track which pins are connected by at least one wire or seated into a breadboard hole
  const connectedPinKeys = new Set<string>();
  for (const w of wires) {
    connectedPinKeys.add(makePinKey(w.from.partInstanceId, w.from.pinId));
    connectedPinKeys.add(makePinKey(w.to.partInstanceId, w.to.pinId));
  }
  for (const link of netInfo.seatedLinks ?? []) {
    connectedPinKeys.add(makePinKey(link.from.partInstanceId, link.from.pinId));
    connectedPinKeys.add(makePinKey(link.to.partInstanceId, link.to.pinId));
  }

  // 2. Missing explicit Ground check when powered multi-component or IC/Brain circuits exist
  const hasPowerOrBrain = parts.some((p) => {
    const def = getPartDefinition(p.partId);
    return def?.category === 'power' || def?.category === 'brain' || def?.category === 'ic';
  });
  const hasAnyGroundSymbolOrPin = parts.some((p) => {
    const def = getPartDefinition(p.partId);
    if (!def) return false;
    return def.id === 'ground';
  });
  const hasAnyConnectivity = wires.length > 0 || (netInfo.seatedLinks?.length ?? 0) > 0;
  const needsGroundWarning =
    hasPowerOrBrain &&
    hasAnyConnectivity &&
    !hasAnyGroundSymbolOrPin &&
    parts.some((p) => {
      const def = getPartDefinition(p.partId);
      return def?.category === 'brain' || def?.category === 'ic';
    });

  if (needsGroundWarning) {
    diagnostics.push({
      id: 'global_missing_ground',
      severity: 'warning',
      title: 'Missing Ground (GND) Reference',
      message:
        'Your circuit uses ICs or a microcontroller, but no Ground (0V) reference block is wired into the common rail.',
      fixHint: 'Add a Ground (GND) part and connect all negative/GND pins to it so voltages share a common 0V reference.',
      partInstanceIds: [],
      pinRefs: [],
      wireIds: [],
    });
  }

  // 3. Floating required pins (when at least 1 wire or seated link exists in the project)
  if (hasAnyConnectivity) {
    for (const part of parts) {
      const def = getPartDefinition(part.partId);
      if (!def) continue;

      const missingPins = def.pins.filter(
        (pin) => !pin.optional && !connectedPinKeys.has(makePinKey(part.instanceId, pin.id))
      );

      if (missingPins.length > 0) {
        diagnostics.push({
          id: `global_floating_${part.instanceId}`,
          severity: 'warning',
          title: `${def.name} has floating pin${missingPins.length > 1 ? 's' : ''}`,
          message: `${missingPins.map((p) => p.name).join(', ')} ${
            missingPins.length > 1 ? 'are' : 'is'
          } not connected to anything yet.`,
          fixHint: `Wire ${missingPins.map((p) => p.shortLabel ?? p.name).join(' and ')} to complete the circuit path.`,
          partInstanceIds: [part.instanceId],
          pinRefs: missingPins.map((p) => ({
            partInstanceId: part.instanceId,
            pinId: p.id,
          })),
          wireIds: [],
        });
      }
    }
  }

  // 4. Generic Inductive Load Driven Directly from Microcontroller Pin
  // Uses pin metadata (`electricalType === 'digital' | 'pwm'` & `isInductiveLoad === true`) — zero part IDs!
  const mcuPins: Array<{ part: PartInstance; pinId: string; pinName: string; netId: string }> = [];
  const inductivePins: Array<{ part: PartInstance; pinId: string; pinName: string; netId: string }> = [];

  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def) continue;
    for (const pin of def.pins) {
      const key = makePinKey(part.instanceId, pin.id);
      if (!connectedPinKeys.has(key)) continue;
      const netId = netInfo.pinKeyToNet[key];
      if (!netId) continue;

      if (def.category === 'brain' && (pin.electricalType === 'digital' || pin.electricalType === 'pwm')) {
        mcuPins.push({ part, pinId: pin.id, pinName: pin.name, netId });
      }
      if (pin.isInductiveLoad) {
        inductivePins.push({ part, pinId: pin.id, pinName: pin.name, netId });
      }
    }
  }

  for (const mcu of mcuPins) {
    for (const load of inductivePins) {
      if (mcu.netId === load.netId) {
        const loadDef = getPartDefinition(load.part.partId);
        const relatedWires = wires
          .filter((w) => {
            const net = netInfo.pinKeyToNet[makePinKey(w.from.partInstanceId, w.from.pinId)];
            return net === mcu.netId;
          })
          .map((w) => w.id);

        diagnostics.push({
          id: `global_mcu_inductive_${mcu.part.instanceId}_${mcu.pinId}_${load.part.instanceId}`,
          severity: 'error',
          title: 'Motor / Coil Driven Straight from MCU Pin!',
          message: `Pin ${mcu.pinName} is wired directly to ${loadDef?.name ?? 'an inductive load'} (${load.pinName}). Microcontroller pins can only supply ~20–40 mA and voltage spikes from coils can damage the chip.`,
          fixHint:
            'Place an NPN Transistor (with a flyback diode) or an L293D Motor Driver between the microcontroller pin and the motor.',
          partInstanceIds: [mcu.part.instanceId, load.part.instanceId],
          pinRefs: [
            { partInstanceId: mcu.part.instanceId, pinId: mcu.pinId },
            { partInstanceId: load.part.instanceId, pinId: load.pinId },
          ],
          wireIds: relatedWires,
        });
      }
    }
  }

  // 5. Generic pin voltage / current rating checks from pin metadata
  for (const part of parts) {
    const def = getPartDefinition(part.partId);
    if (!def) continue;
    const state = partStates[part.instanceId];
    if (!state) continue;

    for (const pin of def.pins) {
      const v = Math.abs(state.pinVoltages[pin.id] ?? 0);
      if (pin.maxVoltage !== undefined && v > pin.maxVoltage + 0.25) {
        const ep: WireEndpoint = { partInstanceId: part.instanceId, pinId: pin.id };
        diagnostics.push({
          id: `global_pin_v_${part.instanceId}_${pin.id}`,
          severity: 'error',
          title: `Wrong Voltage on ${def.name} (${pin.shortLabel ?? pin.name})`,
          message: `Pin ${pin.name} is seeing ${v.toFixed(2)}V, above its ${pin.maxVoltage}V limit.`,
          fixHint: `Use a lower voltage supply (≤ ${pin.maxVoltage}V) or a voltage regulator.`,
          partInstanceIds: [part.instanceId],
          pinRefs: [ep],
          wireIds: [],
        });
      }
    }
  }

  // 6. Messy or overlapping wiring layout suggestion -> offers 1-click "Fix wiring" (Tidy)
  if (wires.length >= 2 && wires.length <= 120) {
    const layoutCheck = analyzeWiringLayout({
      parts,
      wires,
      getDef: getPartDefinition,
    });
    if (layoutCheck.messy) {
      diagnostics.push({
        id: 'global_messy_wiring',
        severity: 'warning',
        title: 'Messy or Overlapping Wiring Layout',
        message: `Your layout has ${layoutCheck.summary}, making it harder to follow signals.`,
        fixHint: 'Click Fix wiring to space overlapping parts cleanly and route wires around components without changing any connections.',
        partInstanceIds: layoutCheck.affectedPartIds,
        pinRefs: [],
        wireIds: layoutCheck.affectedWireIds,
      });
    }
  }

  return diagnostics;
}
