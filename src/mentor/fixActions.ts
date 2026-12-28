import { Diagnostic } from '@/parts/types';
import { getPartDefinition } from '@/parts/registry';
import { useCircuitStore } from '@/state/useCircuitStore';
import { computeTidyLayout } from '@/utils/tidyLayout';
import { MentorCircuitSnapshot } from './mentorHook';

export interface MentorQuickFix {
  id: string;
  label: string;
  description: string;
  apply: () => boolean;
}

const STANDARD_RESISTORS = [220, 330, 470, 680, 1000, 2200];

function pickSafeLedResistor(supplyV: number, ledVf = 2.0): number {
  const targetOhms = Math.max(100, (supplyV - ledVf) / 0.018);
  return STANDARD_RESISTORS.find((r) => r >= targetOhms) ?? 330;
}

function cloneCircuitSnapshot(store: ReturnType<typeof useCircuitStore.getState>) {
  return {
    parts: store.parts.map((p) => ({ ...p, props: { ...p.props } })),
    wires: store.wires.map((w) => ({
      ...w,
      from: { ...w.from },
      to: { ...w.to },
    })),
  };
}

/**
 * Ensures any multi-step repair collapses onto the undo stack as ONE single Ctrl+Z step.
 */
export function runAtomicFixTransaction(mutator: () => boolean): boolean {
  const before = useCircuitStore.getState();
  const prevPast = before.past;
  const preFixSnapshot = cloneCircuitSnapshot(before);
  const changed = mutator();
  if (!changed) return false;
  useCircuitStore.setState({
    past: [...prevPast.slice(-49), preFixSnapshot],
    future: [],
  });
  return true;
}

/**
 * Generates a deterministic, one-click Apply Fix action for simple checker diagnostics.
 */
export function buildQuickFixForDiagnostic(
  diag: Diagnostic,
  snapshot: Readonly<MentorCircuitSnapshot>
): MentorQuickFix | null {
  // 1. Direct Battery Short Circuit -> remove shorting wire(s)
  if (diag.id.startsWith('bat_short_')) {
    const batId = diag.partInstanceIds[0];
    return {
      id: `fix_${diag.id}`,
      label: 'Apply Fix: Remove Shorting Wire',
      description: 'Removes the direct wire connecting Battery (+) and (-).',
      apply: () => {
        const store = useCircuitStore.getState();
        const shortWire = store.wires.find(
          (w) =>
            (w.from.partInstanceId === batId && w.to.partInstanceId === batId) ||
            (w.from.partInstanceId === batId &&
              w.from.pinId === 'pos' &&
              w.to.partInstanceId === batId &&
              w.to.pinId === 'neg')
        );
        if (shortWire) {
          store.deleteWire(shortWire.id);
          return true;
        }
        return false;
      },
    };
  }

  // 2. LED without resistor or current too high -> upgrade existing series resistor OR insert 330Ω resistor
  if (diag.id.startsWith('led_no_res_') || diag.id.startsWith('led_high_ma_')) {
    const ledId = diag.partInstanceIds[0];
    const ledPart = snapshot.parts.find((p) => p.instanceId === ledId);
    if (!ledPart) return null;

    // Check if there's an existing resistor connected directly to the LED anode
    const anodeWire = snapshot.wires.find(
      (w) =>
        (w.to.partInstanceId === ledId && w.to.pinId === 'anode') ||
        (w.from.partInstanceId === ledId && w.from.pinId === 'anode')
    );

    if (anodeWire) {
      const otherEnd =
        anodeWire.from.partInstanceId === ledId ? anodeWire.to : anodeWire.from;
      const otherPart = snapshot.parts.find((p) => p.instanceId === otherEnd.partInstanceId);

      if (otherPart?.partId === 'resistor') {
        const srcBat = snapshot.parts.find(
          (p) => p.partId === 'battery' || p.partId === 'usb-power' || p.partId === 'arduino-uno'
        );
        const supplyV =
          srcBat?.partId === 'battery'
            ? Number(srcBat.props.voltage ?? 9)
            : 5;
        const recommended = pickSafeLedResistor(supplyV, ledPart.props.color === 'blue' || ledPart.props.color === 'white' ? 3.0 : 2.0);
        return {
          id: `fix_${diag.id}`,
          label: `Apply Fix: Set Resistor to ${recommended}Ω`,
          description: `Updates the series resistor to ${recommended}Ω so LED current stays safely near 15–20 mA.`,
          apply: () => {
            useCircuitStore.getState().updatePartProps(otherPart.instanceId, { resistance: recommended });
            return true;
          },
        };
      }

      // Direct wire from power/source to LED anode -> insert a 330Ω resistor cleanly!
      if (otherPart) {
        const supplyV =
          otherPart.partId === 'battery'
            ? Number(otherPart.props.voltage ?? 9)
            : 5;
        const recommended = pickSafeLedResistor(supplyV, 2.0);
        return {
          id: `fix_${diag.id}`,
          label: `Apply Fix: Insert ${recommended}Ω Resistor`,
          description: `Places a ${recommended}Ω resistor in series before the LED Anode (+) to limit current safely.`,
          apply: () =>
            runAtomicFixTransaction(() => {
              const store = useCircuitStore.getState();
              const midX = Math.round(((otherPart.x + ledPart.x) / 2) / 10) * 10;
              const midY = Math.round(((otherPart.y + ledPart.y) / 2 - 40) / 10) * 10;
              const resId = store.addPart('resistor', midX, midY);
              if (!resId) return false;
              store.updatePartProps(resId, { resistance: recommended }, false);
              store.deleteWire(anodeWire.id);
              store.addWire(otherEnd, { partInstanceId: resId, pinId: 'a' }, '#ff6b3d');
              store.addWire({ partInstanceId: resId, pinId: 'b' }, { partInstanceId: ledId, pinId: 'anode' }, '#f59e0b');
              return true;
            }),
        };
      }
    }
  }

  // 2b. Arduino GPIO Pin Overcurrent into a series resistor -> raise resistor to safe 220Ω/330Ω
  if (diag.id.startsWith('uno_pin_oc_') && diag.pinRefs[0]) {
    const { partInstanceId: unoId, pinId } = diag.pinRefs[0];
    const pinWire = snapshot.wires.find(
      (w) =>
        (w.from.partInstanceId === unoId && w.from.pinId === pinId) ||
        (w.to.partInstanceId === unoId && w.to.pinId === pinId)
    );
    if (pinWire) {
      const otherEnd =
        pinWire.from.partInstanceId === unoId ? pinWire.to : pinWire.from;
      const otherPart = snapshot.parts.find((p) => p.instanceId === otherEnd.partInstanceId);
      if (otherPart?.partId === 'resistor') {
        return {
          id: `fix_${diag.id}`,
          label: 'Apply Fix: Set Resistor to 220Ω',
          description: 'Raises the series resistor to 220Ω so pin current drops safely below 20 mA.',
          apply: () => {
            useCircuitStore.getState().updatePartProps(otherPart.instanceId, { resistance: 220 });
            return true;
          },
        };
      }
    }
  }

  // 3. LED wired backwards -> swap anode/cathode wires
  if (diag.id.startsWith('led_rev_')) {
    const ledId = diag.partInstanceIds[0];
    return {
      id: `fix_${diag.id}`,
      label: 'Apply Fix: Flip LED Polarity',
      description: 'Swaps the Anode (+) and Cathode (-) connections on the LED.',
      apply: () =>
        runAtomicFixTransaction(() => {
          const store = useCircuitStore.getState();
          const aWire = store.wires.find(
            (w) =>
              (w.from.partInstanceId === ledId && w.from.pinId === 'anode') ||
              (w.to.partInstanceId === ledId && w.to.pinId === 'anode')
          );
          const cWire = store.wires.find(
            (w) =>
              (w.from.partInstanceId === ledId && w.from.pinId === 'cathode') ||
              (w.to.partInstanceId === ledId && w.to.pinId === 'cathode')
          );
          if (!aWire || !cWire) return false;
          const aOther = aWire.from.partInstanceId === ledId ? aWire.to : aWire.from;
          const cOther = cWire.from.partInstanceId === ledId ? cWire.to : cWire.from;
          store.deleteWire(aWire.id);
          store.deleteWire(cWire.id);
          store.addWire(aOther, { partInstanceId: ledId, pinId: 'cathode' }, aWire.color);
          store.addWire(cOther, { partInstanceId: ledId, pinId: 'anode' }, cWire.color);
          return true;
        }),
    };
  }

  // 4. Resistor overheating -> upgrade power rating to 1W
  if (diag.id.startsWith('res_overpower_')) {
    const resId = diag.partInstanceIds[0];
    return {
      id: `fix_${diag.id}`,
      label: 'Apply Fix: Upgrade to 1W Resistor',
      description: 'Upgrades the resistor power rating to 1W (or increase ohms if LED current is high).',
      apply: () => {
        useCircuitStore.getState().updatePartProps(resId, { powerRating: 1 });
        return true;
      },
    };
  }

  // 5. Capacitor overvoltage -> upgrade rating to 25V
  if (diag.id.startsWith('cap_ov_')) {
    const capId = diag.partInstanceIds[0];
    return {
      id: `fix_${diag.id}`,
      label: 'Apply Fix: Upgrade Capacitor to 25V',
      description: 'Updates capacitor voltage rating to 25V.',
      apply: () => {
        useCircuitStore.getState().updatePartProps(capId, { ratedVoltage: 25 });
        return true;
      },
    };
  }

  // 6. Missing Ground -> add Ground block and connect to first GND pin
  if (diag.id === 'global_missing_ground') {
    const gndPinOwner = snapshot.parts.find((p) =>
      p.pins.some((pin) => pin.electricalType === 'ground')
    );
    const gndPin = gndPinOwner?.pins.find((pin) => pin.electricalType === 'ground');
    if (gndPinOwner && gndPin) {
      return {
        id: `fix_${diag.id}`,
        label: 'Apply Fix: Add Ground (GND)',
        description: `Adds a Ground (0V) reference block and wires it to ${gndPinOwner.name}.`,
        apply: () =>
          runAtomicFixTransaction(() => {
            const store = useCircuitStore.getState();
            const gndId = store.addPart('ground', gndPinOwner.x + 60, gndPinOwner.y + 190);
            if (!gndId) return false;
            store.addWire(
              { partInstanceId: gndPinOwner.instanceId, pinId: gndPin.id },
              { partInstanceId: gndId, pinId: 'gnd' },
              '#14b8a6'
            );
            return true;
          }),
      };
    }
  }

  // 7. Messy or overlapping wiring layout -> apply Tidy layout cleanly in 1 undo step
  if (diag.id === 'global_messy_wiring') {
    return {
      id: 'fix_global_messy_wiring',
      label: 'Apply Fix: Fix wiring',
      description: 'Spaces overlapping parts cleanly and routes wires around components without changing any connections.',
      apply: () => {
        const store = useCircuitStore.getState();
        const plan = computeTidyLayout({
          parts: store.parts,
          wires: store.wires,
          selectedPartIds: [],
          selectedWireIds: [],
          getDef: getPartDefinition,
          gridSnap: store.gridSnap,
        });
        if (plan.movedPartsCount === 0 && plan.routedWiresCount === 0) return false;
        store.applyTidySnapshot(plan.nextParts, plan.nextWires);
        return true;
      },
    };
  }

  return null;
}
