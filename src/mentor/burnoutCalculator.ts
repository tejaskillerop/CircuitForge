import { MentorCircuitSnapshot, MentorPartState } from './mentorHook';

const LED_VF: Record<string, number> = {
  red: 2.0,
  amber: 2.1,
  green: 2.2,
  blue: 3.0,
  white: 3.0,
};

export interface LedBurnoutCalculation {
  ledName: string;
  ledInstanceId: string;
  ledColor: string;
  vf: number;
  safeMaxMa: number;
  burnoutMa: number;
  currentMa: number;
  supplyVoltageV: number;
  seriesResistanceOhms: number;
  burnoutSupplyVoltageV: number;
  minSafeResistanceOhms: number;
  burnoutResistanceOhms: number;
  explanation: string;
}

/**
 * Calculates exact burnout thresholds from the actual LED, resistor, and supply in the snapshot.
 * Returns null if there is no LED or supply/resistor data to compute from.
 */
export function calculateLedBurnout(
  snapshot: Readonly<MentorCircuitSnapshot>
): LedBurnoutCalculation | null {
  const led = snapshot.parts.find((p) => p.partId === 'led');
  if (!led) return null;

  const color = String(led.props.color ?? 'red');
  const vf = LED_VF[color] ?? 2.0;
  const safeMaxMa = 20;
  const burnoutMa = 30;
  const currentMa = Number(
    Math.abs(led.pins.find((p) => p.id === 'anode')?.currentMa ?? 0).toFixed(2)
  );

  // Find connected series resistor if present
  const ledAnodeWire = snapshot.wires.find(
    (w) =>
      (w.to.partInstanceId === led.instanceId && w.to.pinId === 'anode') ||
      (w.from.partInstanceId === led.instanceId && w.from.pinId === 'anode')
  );
  let resistor: MentorPartState | undefined;
  if (ledAnodeWire) {
    const otherId =
      ledAnodeWire.from.partInstanceId === led.instanceId
        ? ledAnodeWire.to.partInstanceId
        : ledAnodeWire.from.partInstanceId;
    resistor = snapshot.parts.find((p) => p.instanceId === otherId && p.partId === 'resistor');
  }
  if (!resistor) {
    resistor = snapshot.parts.find((p) => p.partId === 'resistor');
  }

  // Determine supply voltage from battery, USB, or Arduino Uno
  const battery = snapshot.parts.find((p) => p.partId === 'battery');
  const usb = snapshot.parts.find((p) => p.partId === 'usb-power');
  const uno = snapshot.parts.find((p) => p.partId === 'arduino-uno');

  let supplyVoltageV = 5.0;
  let internalOhms = 0;
  if (battery) {
    supplyVoltageV = Number(battery.props.voltage ?? 9);
    internalOhms = Number(battery.props.internalResistance ?? 1.5);
  } else if (usb) {
    supplyVoltageV = Number(usb.props.voltage ?? 5);
  } else if (uno) {
    supplyVoltageV = 5.0;
    internalOhms = 1.0;
  } else {
    // No supply placed yet — use live pin voltage if available
    const maxV = Math.max(0, ...snapshot.parts.flatMap((p) => p.pins.map((pin) => pin.voltageV)));
    supplyVoltageV = maxV > 0 ? maxV : 5.0;
  }

  const seriesResistanceOhms = resistor ? Number(resistor.props.resistance ?? 330) : 0;
  const totalOhms = seriesResistanceOhms + internalOhms;

  const burnoutSupplyVoltageV = Number((vf + (burnoutMa / 1000) * Math.max(0.5, totalOhms)).toFixed(2));
  const minSafeResistanceOhms = Number(
    Math.max(0, (supplyVoltageV - vf) / (safeMaxMa / 1000)).toFixed(0)
  );
  const burnoutResistanceOhms = Number(
    Math.max(0, (supplyVoltageV - vf) / (burnoutMa / 1000)).toFixed(1)
  );

  const statusLine = !snapshot.isRunning
    ? 'Simulation is in Standby — press RUN to verify live current.'
    : currentMa > burnoutMa
    ? `Right now it's getting **${currentMa} mA** — already past the **30 mA** burnout limit!`
    : `Right now it's getting **${currentMa} mA** (safe limit is **20 mA**, burnout starts above **30 mA**).`;

  const resistorLine = resistor
    ? `With your **${seriesResistanceOhms}Ω** resistor and **${color.toUpperCase()} LED (Vf = ${vf.toFixed(
        1
      )}V)**:\n• **Voltage threshold:** Supply must exceed **${burnoutSupplyVoltageV}V** (${vf.toFixed(
        1
      )}V + 0.03A × ${totalOhms}Ω) to push past 30 mA.\n• **Resistor threshold at ${supplyVoltageV}V:** Dropping the resistor below **${burnoutResistanceOhms}Ω** will burn it out (keep it at **≥ ${minSafeResistanceOhms}Ω** for ≤ 20 mA).`
    : `You don't have a series resistor protecting this **${color.toUpperCase()} LED (Vf = ${vf.toFixed(
        1
      )}V)**! At **${supplyVoltageV}V**, add at least a **${minSafeResistanceOhms}Ω** resistor to stay at or below 20 mA (anything below **${burnoutResistanceOhms}Ω** exceeds 30 mA).`;

  return {
    ledName: led.name,
    ledInstanceId: led.instanceId,
    ledColor: color,
    vf,
    safeMaxMa,
    burnoutMa,
    currentMa,
    supplyVoltageV,
    seriesResistanceOhms,
    burnoutSupplyVoltageV,
    minSafeResistanceOhms,
    burnoutResistanceOhms,
    explanation: `**LED Burnout Math (${color.toUpperCase()} LED)**\n\n${statusLine}\n\n${resistorLine}`,
  };
}
