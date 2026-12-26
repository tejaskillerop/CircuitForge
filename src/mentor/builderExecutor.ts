import { runSmartChecker } from '@/checker/runner';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { getPartDefinition } from '@/parts/registry';
import { Diagnostic, PartInstance, WireInstance } from '@/parts/types';
import { CircuitSnapshot, useCircuitStore, WIRE_COLORS } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { snapToGrid } from '@/utils/geometry';
import { computeTidyLayout } from '@/utils/tidyLayout';
import { MAX_BUILD_PARTS, validateBuildPlan } from './builderTools';
import { getCircuitMentorSnapshot } from './mentorHook';
import {
  BuilderExecutionReport,
  BuilderPlan,
  BuilderProgressEvent,
} from './builderTypes';

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeRuntimeId(prefix: string, idx: number): string {
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}_${idx + 1}_${rand}`;
}

function pickWireColor(pinFrom: string, pinTo: string, explicit?: string): string {
  if (explicit) return explicit;
  const combo = `${pinFrom} ${pinTo}`.toLowerCase();
  if (combo.includes('gnd') || combo.includes('neg') || combo.includes('cathode')) {
    return '#14b8a6'; // teal ground
  }
  if (combo.includes('5v') || combo.includes('3v3') || combo.includes('vcc') || combo.includes('pos')) {
    return '#f43f5e'; // VCC red
  }
  return WIRE_COLORS[0].hex;
}

const MCU_PART_IDS = new Set([
  'arduino-uno',
  'arduino-nano',
  'arduino-mega',
  'arduino-leonardo',
  'arduino-pro-mini',
  'arduino-nano-every',
  'esp32-devkit',
  'esp32-s3',
  'esp32-c3',
  'esp8266-nodemcu',
  'raspberry-pi-pico',
  'pi-pico-w',
]);

function attemptDiagnosticAutoRepair(
  parts: PartInstance[],
  wires: WireInstance[],
  diagnostics: Diagnostic[]
): { parts: PartInstance[]; wires: WireInstance[]; repairs: string[] } {
  let nextParts = parts.map((p) => ({ ...p, props: { ...p.props } }));
  let nextWires = wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } }));
  const repairs: string[] = [];

  for (const diag of diagnostics) {
    if (diag.severity === 'info') continue;
    const lowerId = diag.id.toLowerCase();
    const lowerTitle = `${diag.title} ${diag.message}`.toLowerCase();

    // 1. Missing ground reference
    if (
      (lowerId.includes('ground') || lowerTitle.includes('missing ground')) &&
      nextParts.length < MAX_BUILD_PARTS
    ) {
      let gndPart = nextParts.find((p) => p.partId === 'ground');
      if (!gndPart) {
        gndPart = {
          instanceId: makeRuntimeId('ground', nextParts.length),
          partId: 'ground',
          x: 240,
          y: 380,
          rotation: 0,
          props: {},
        };
        nextParts.push(gndPart);
      }
      const negSource = nextParts.find(
        (p) => p.partId === 'battery' || p.partId === 'usb-power' || MCU_PART_IDS.has(p.partId)
      );
      if (negSource) {
        const refPin =
          negSource.partId === 'battery'
            ? 'neg'
            : negSource.partId === 'usb-power'
            ? 'gnd'
            : 'GND';
        const already = nextWires.some(
          (w) =>
            (w.from.partInstanceId === negSource.instanceId &&
              w.to.partInstanceId === gndPart!.instanceId) ||
            (w.to.partInstanceId === negSource.instanceId &&
              w.from.partInstanceId === gndPart!.instanceId)
        );
        if (!already) {
          nextWires.push({
            id: makeRuntimeId('wire', nextWires.length),
            from: { partInstanceId: negSource.instanceId, pinId: refPin },
            to: { partInstanceId: gndPart.instanceId, pinId: 'gnd' },
            color: '#14b8a6',
          });
          repairs.push(`Self-check added a 0V Ground reference connected to ${negSource.partId}.${refPin}.`);
        }
      }
      continue;
    }

    // 2. LED without resistor or LED overcurrent -> fix resistance or splice resistor cleanly
    if (
      lowerId.includes('led_no_res') ||
      lowerId.includes('led_high_ma') ||
      lowerTitle.includes('resistor') ||
      lowerTitle.includes('too much current') ||
      lowerTitle.includes('burn out')
    ) {
      const targetLed =
        nextParts.find((p) => p.partId === 'led' && diag.partInstanceIds.includes(p.instanceId)) ??
        nextParts.find((p) => p.partId === 'led');
      if (!targetLed) continue;

      const bat = nextParts.find((p) => p.partId === 'battery');
      const vSupply = bat ? Number(bat.props.voltage ?? 9) : 5;
      const ledColor = String(targetLed.props.color ?? 'red');
      const vf = ledColor === 'blue' || ledColor === 'white' ? 3.0 : 2.0;
      const safeRes = Math.max(220, Math.ceil(((vSupply - vf) / 0.015) / 10) * 10);

      // Try increasing an existing resistor connected to this LED's anode/cathode first
      const ledWires = nextWires.filter(
        (w) => w.from.partInstanceId === targetLed.instanceId || w.to.partInstanceId === targetLed.instanceId
      );
      let adjustedExisting = false;
      for (const lw of ledWires) {
        const otherId =
          lw.from.partInstanceId === targetLed.instanceId
            ? lw.to.partInstanceId
            : lw.from.partInstanceId;
        const resistor = nextParts.find((p) => p.instanceId === otherId && p.partId === 'resistor');
        if (resistor) {
          const oldR = Number(resistor.props.resistance ?? 100);
          if (oldR < safeRes) {
            resistor.props.resistance = safeRes;
            repairs.push(
              `Self-check raised ${resistor.instanceId} from ${oldR}Ω to ${safeRes}Ω so the ${ledColor} LED stays safely near 15 mA.`
            );
            adjustedExisting = true;
            break;
          }
        }
      }

      // Otherwise splice a new current-limiting resistor in front of the LED anode
      if (!adjustedExisting && nextParts.length < MAX_BUILD_PARTS) {
        const anodeWireIdx = nextWires.findIndex(
          (w) =>
            (w.to.partInstanceId === targetLed.instanceId && w.to.pinId === 'anode') ||
            (w.from.partInstanceId === targetLed.instanceId && w.from.pinId === 'anode')
        );
        if (anodeWireIdx >= 0) {
          const origWire = nextWires[anodeWireIdx];
          const sourceEndpoint =
            origWire.to.partInstanceId === targetLed.instanceId
              ? origWire.from
              : origWire.to;
          const resId = makeRuntimeId('resistor', nextParts.length);
          nextParts.push({
            instanceId: resId,
            partId: 'resistor',
            x: snapToGrid(targetLed.x - 130, true),
            y: snapToGrid(targetLed.y, true),
            rotation: 0,
            props: { resistance: safeRes, powerRating: 0.25 },
          });
          nextWires.splice(
            anodeWireIdx,
            1,
            {
              id: makeRuntimeId('wire', nextWires.length),
              from: sourceEndpoint,
              to: { partInstanceId: resId, pinId: 'a' },
              color: '#ff6b3d',
            },
            {
              id: makeRuntimeId('wire', nextWires.length + 1),
              from: { partInstanceId: resId, pinId: 'b' },
              to: { partInstanceId: targetLed.instanceId, pinId: 'anode' },
              color: '#f59e0b',
            }
          );
          repairs.push(
            `Self-check inserted a ${safeRes}Ω current-limiting resistor before the ${ledColor} LED to protect it from overcurrent.`
          );
        }
      }
      continue;
    }

    // 3. Wrong / excessive supply voltage warning -> lower battery voltage to safe level
    if (lowerId.includes('overvolt') || lowerTitle.includes('exceeds') || lowerTitle.includes('max')) {
      const bat = nextParts.find((p) => p.partId === 'battery');
      if (bat && Number(bat.props.voltage ?? 9) > 5) {
        const prevV = Number(bat.props.voltage);
        bat.props.voltage = 5;
        repairs.push(`Self-check reduced battery voltage from ${prevV}V to 5V to protect 5V logic/sensors.`);
      }
    }
  }

  return { parts: nextParts, wires: nextWires, repairs };
}

export interface ExecuteBuilderPlanOptions {
  /** Delay in ms between steps for smooth canvas animation (use 0 in tests / reduced motion) */
  stepDelayMs?: number;
  onProgress?: (ev: BuilderProgressEvent) => void;
}

/**
 * Validates and executes a Sparky Builder plan cleanly as ONE single undo step,
 * applying Tidy layout, uploading Arduino code if present, and running self-check + auto-repair.
 */
export async function executeBuilderPlan(
  plan: BuilderPlan,
  options: ExecuteBuilderPlanOptions = {}
): Promise<BuilderExecutionReport> {
  const validation = validateBuildPlan(plan);
  if (!validation.ok) {
    return {
      success: false,
      projectName: plan.projectName,
      partsPlacedCount: 0,
      wiresConnectedCount: 0,
      repairedChanges: [],
      measuredReadings: [],
      errorCount: validation.issues.length,
      warningCount: 0,
      arduinoLoaded: false,
      teachingNotes: validation.issues.map(
        (i) => `${i.message}${i.suggestion ? ` ${i.suggestion}` : ''}`
      ),
      followUps: [],
      summary: `Blocked unsafe or unvalidated plan: ${validation.issues[0]?.message ?? 'Invalid plan'}`,
    };
  }

  const circuitStore = useCircuitStore.getState();
  const simStore = useSimulationStore.getState();
  const stepDelayMs = options.stepDelayMs ?? 120;

  // Capture ONE complete snapshot so a single Ctrl+Z / Undo restores everything
  const preBuildSnapshot: CircuitSnapshot = {
    parts: circuitStore.parts.map((p) => ({ ...p, props: { ...p.props } })),
    wires: circuitStore.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
    arduinoCode: circuitStore.arduinoCode,
    projectName: circuitStore.projectName,
  };

  const totalSteps = plan.parts.length + plan.wires.length + 3;
  let stepCursor = 0;

  const placedParts: PartInstance[] = [];
  const refToInstance = new Map<string, PartInstance>();

  // Step 1: Place every part smoothly on grid
  for (let i = 0; i < plan.parts.length; i++) {
    const spec = plan.parts[i];
    const def = getPartDefinition(spec.partId)!;
    const instance: PartInstance = {
      instanceId: makeRuntimeId(spec.partId, i),
      partId: spec.partId,
      label: spec.label,
      x: snapToGrid(spec.x, true),
      y: snapToGrid(spec.y, true),
      rotation: spec.rotation ?? 0,
      props: { ...def.defaultProps, ...(spec.props ?? {}) },
    };
    placedParts.push(instance);
    refToInstance.set(spec.refId, instance);

    circuitStore.setBuilderFrame(placedParts, [], plan.projectName, plan.arduinoCode);
    simStore.setMentorHighlight({
      partInstanceIds: [instance.instanceId],
      pinRefs: [],
    });

    stepCursor += 1;
    options.onProgress?.({
      phase: 'placing',
      stepLabel: `Placed ${def.name}: ${spec.why}`,
      currentStep: stepCursor,
      totalSteps,
    });
    await sleep(stepDelayMs);
  }

  // Step 2: Connect pins in current active wire style
  const builtWires: WireInstance[] = [];
  for (let i = 0; i < plan.wires.length; i++) {
    const w = plan.wires[i];
    const fromPart = refToInstance.get(w.fromRef)!;
    const toPart = refToInstance.get(w.toRef)!;
    const wireObj: WireInstance = {
      id: makeRuntimeId('wire', i),
      from: { partInstanceId: fromPart.instanceId, pinId: w.fromPinId },
      to: { partInstanceId: toPart.instanceId, pinId: w.toPinId },
      color: pickWireColor(w.fromPinId, w.toPinId, w.color),
      label: w.label,
    };
    builtWires.push(wireObj);

    circuitStore.setBuilderFrame(placedParts, builtWires, plan.projectName, plan.arduinoCode);
    simStore.setMentorHighlight({
      partInstanceIds: [fromPart.instanceId, toPart.instanceId],
      pinRefs: [wireObj.from, wireObj.to],
      wireIds: [wireObj.id],
    });

    stepCursor += 1;
    options.onProgress?.({
      phase: 'wiring',
      stepLabel: w.why || `Wired ${fromPart.partId}.${w.fromPinId} → ${toPart.partId}.${w.toPinId}`,
      currentStep: stepCursor,
      totalSteps,
    });
    await sleep(Math.round(stepDelayMs * 0.65));
  }

  // Step 3: Tidy layout cleanly (zero overlaps, aligned rows & lanes)
  stepCursor += 1;
  options.onProgress?.({
    phase: 'tidying',
    stepLabel: 'Tidying circuit layout and wire lanes...',
    currentStep: stepCursor,
    totalSteps,
  });

  const tidyResult = computeTidyLayout({
    parts: placedParts,
    wires: builtWires,
    selectedPartIds: [],
    selectedWireIds: [],
    getDef: getPartDefinition,
    gridSnap: true,
  });
  let finalParts = tidyResult.nextParts;
  let finalWires = tidyResult.nextWires;

  circuitStore.setBuilderFrame(finalParts, finalWires, plan.projectName, plan.arduinoCode);
  await sleep(Math.round(stepDelayMs * 0.5));

  // Step 4: Load Arduino/ESP32 sketch & compile/run
  const hasMcu = finalParts.some((p) => MCU_PART_IDS.has(p.partId));
  let arduinoLoaded = false;
  if (plan.arduinoCode && hasMcu) {
    stepCursor += 1;
    options.onProgress?.({
      phase: 'coding',
      stepLabel: 'Loading sketch into Code Editor and starting simulation...',
      currentStep: stepCursor,
      totalSteps,
    });
    circuitStore.setArduinoCode(plan.arduinoCode);
    simStore.compileAndUpload(true);
    arduinoLoaded = true;
  } else {
    circuitStore.toggleRunning(true);
  }

  // Step 5: Self-check with live DC solver + Smart Checker (and auto-repair if needed)
  stepCursor += 1;
  options.onProgress?.({
    phase: 'checking',
    stepLabel: 'Running self-check & Smart Checker verification...',
    currentStep: stepCursor,
    totalSteps,
  });

  let checkSnapshot = solveCircuitDC(finalParts, finalWires, 0.05, true);
  let checkDiags = runSmartChecker(finalParts, finalWires, checkSnapshot);
  let repairedChanges: string[] = [];

  if (checkDiags.some((d) => d.severity === 'error')) {
    options.onProgress?.({
      phase: 'repairing',
      stepLabel: 'Auto-fixing circuit issue detected by Smart Checker...',
      currentStep: stepCursor,
      totalSteps,
    });

    const repairRes = attemptDiagnosticAutoRepair(finalParts, finalWires, checkDiags);
    if (repairRes.repairs.length > 0) {
      repairedChanges = repairRes.repairs;
      const reTidied = computeTidyLayout({
        parts: repairRes.parts,
        wires: repairRes.wires,
        selectedPartIds: [],
        selectedWireIds: [],
        getDef: getPartDefinition,
        gridSnap: true,
      });
      finalParts = reTidied.nextParts;
      finalWires = reTidied.nextWires;
      circuitStore.setBuilderFrame(finalParts, finalWires, plan.projectName, plan.arduinoCode);
      checkSnapshot = solveCircuitDC(finalParts, finalWires, 0.05, true);
      checkDiags = runSmartChecker(finalParts, finalWires, checkSnapshot);
    }
  }

  // Commit final state cleanly into ONE single undo step & update simulation store
  circuitStore.finalizeBuilderHistory(preBuildSnapshot);
  useSimulationStore.setState({
    snapshot: checkSnapshot,
    diagnostics: checkDiags,
    mentorHighlight: null,
  });
  if (arduinoLoaded) {
    simStore.compileAndUpload(true);
  } else {
    simStore.recompute();
  }

  // Extract real simulated telemetry numbers for the report
  const mentorSnap = getCircuitMentorSnapshot();
  const measuredReadings = mentorSnap.parts
    .filter((p) => p.partId !== 'ground')
    .slice(0, 6)
    .map((p) => {
      const maxMa = p.pins.reduce((acc, pin) => Math.max(acc, Math.abs(pin.currentMa)), 0);
      const maxV = p.pins.reduce((acc, pin) => Math.max(acc, pin.voltageV), 0);
      return `${p.name}: ${maxV.toFixed(2)} V, ${maxMa.toFixed(1)} mA${p.liveReading ? ` (${p.liveReading})` : ''}`;
    });

  const errorCount = checkDiags.filter((d) => d.severity === 'error').length;
  const warningCount = checkDiags.filter((d) => d.severity === 'warning').length;

  options.onProgress?.({
    phase: 'done',
    stepLabel: 'Build complete!',
    currentStep: totalSteps,
    totalSteps,
  });

  const repairSuffix =
    repairedChanges.length > 0 ? ` Self-check fixed ${repairedChanges.length} issue(s) automatically.` : '';

  return {
    success: true,
    projectName: plan.projectName,
    partsPlacedCount: finalParts.length,
    wiresConnectedCount: finalWires.length,
    repairedChanges,
    measuredReadings,
    errorCount,
    warningCount,
    arduinoLoaded,
    compileMessage: useSimulationStore.getState().compileStatus?.message ?? null,
    codeExplanation: plan.codeExplanation,
    teachingNotes: plan.circuitLaws,
    followUps: plan.followUps,
    summary: `Built **${plan.projectName}** (${finalParts.length} parts, ${finalWires.length} wires) and ran live simulation — **${errorCount} errors, ${warningCount} warnings**.${repairSuffix}`,
  };
}
