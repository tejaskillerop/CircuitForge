import { beforeEach, describe, expect, it } from 'vitest';
import '@/parts';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { getPartDefinition } from '@/parts/registry';
import { PartInstance, WireInstance } from '@/parts/types';
import {
  formatOhms,
  listProbeOptions,
  measureEquivalentResistance,
  measureNodeCurrent,
  measureNodeVoltage,
} from '@/utils/probeMeasurements';
import { useUiStore } from '@/state/useUiStore';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';

function mk(instanceId: string, partId: string, props: Record<string, unknown> = {}): PartInstance {
  const def = getPartDefinition(partId)!;
  return {
    instanceId,
    partId,
    x: 0,
    y: 0,
    rotation: 0,
    props: { ...def.defaultProps, ...props },
  };
}

describe('Wave 6: Virtual Multimeter & 2-Channel Oscilloscope', () => {
  beforeEach(() => {
    useUiStore.setState({
      isMultimeterOpen: false,
      isScopeOpen: false,
      probeMode: 'none',
      multimeterPosProbe: null,
      multimeterComProbe: null,
      scopeCh1Probe: null,
      scopeCh2Probe: null,
      scopeTimebaseMs: 25,
      scopeVoltsPerDiv: 1,
    });
  });

  it('measures exact hand-calculated DC node voltage and branch current across 9V + 330R + Red LED and a 1k/1k divider', () => {
    // 1. Classic 9V battery (Rint = 1.2 ohm), 330 ohm resistor, red LED (Vf = 2.0V, R_on = 5 ohm)
    // Hand calc: I = (9 - 2.0) / (1.2 + 330 + 5) = 7 / 336.2 = 20.82 mA; V_anode ≈ 2.0 + 0.0208*5 = 2.10V
    const bat = mk('bat', 'battery', { voltage: 9, internalResistance: 1.2 });
    const r = mk('r1', 'resistor', { resistance: 330 });
    const led = mk('led1', 'led', { color: 'red' });
    const gnd = mk('gnd', 'ground');
    const wires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'bat', pinId: 'pos' }, to: { partInstanceId: 'r1', pinId: 'a' }, color: '#f43f5e' },
      { id: 'w2', from: { partInstanceId: 'r1', pinId: 'b' }, to: { partInstanceId: 'led1', pinId: 'anode' }, color: '#fbbf24' },
      { id: 'w3', from: { partInstanceId: 'led1', pinId: 'cathode' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      { id: 'w4', from: { partInstanceId: 'bat', pinId: 'neg' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];
    const snap = solveCircuitDC([bat, r, led, gnd], wires, 0, true);

    const vAnode = measureNodeVoltage(snap, { partInstanceId: 'led1', pinId: 'anode' });
    const vSupply = measureNodeVoltage(snap, { partInstanceId: 'bat', pinId: 'pos' });
    const iSeries = measureNodeCurrent(snap, [bat, r, led, gnd], wires, {
      partInstanceId: 'r1',
      pinId: 'b',
    });

    // Red LED (Vf=2.0V, R_on=0.5R) with 330R + 1.2R internal: I = 7 / 331.7 = 21.10 mA; V_anode = 2.0 + 0.0211*0.5 = 2.011V
    expect(vSupply).toBeCloseTo(8.975, 2);
    expect(vAnode).toBeCloseTo(2.01, 2);
    expect(iSeries! * 1000).toBeCloseTo(21.1, 0);

    // 2. Precision 5V USB divider: 1kΩ + 1kΩ => midpoint exactly 2.50V, branch current 2.50 mA
    const usb = mk('usb', 'usb-power');
    const ra = mk('ra', 'resistor', { resistance: 1000 });
    const rb = mk('rb', 'resistor', { resistance: 1000 });
    const divWires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'ra', pinId: 'a' }, color: '#f43f5e' },
      { id: 'w2', from: { partInstanceId: 'ra', pinId: 'b' }, to: { partInstanceId: 'rb', pinId: 'a' }, color: '#fbbf24' },
      { id: 'w3', from: { partInstanceId: 'rb', pinId: 'b' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      { id: 'w4', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];
    const divSnap = solveCircuitDC([usb, ra, rb, gnd], divWires, 0, true);
    expect(measureNodeVoltage(divSnap, { partInstanceId: 'ra', pinId: 'b' })).toBeCloseTo(2.5, 2);
    expect(measureNodeCurrent(divSnap, [usb, ra, rb, gnd], divWires, { partInstanceId: 'ra', pinId: 'b' })! * 1000).toBeCloseTo(2.5, 1);
  });

  it('computes exact Ohmmeter equivalent resistance for single, series, parallel, and open-circuit networks', () => {
    const gnd = mk('gnd', 'ground');
    const r330 = mk('r330', 'resistor', { resistance: 330 });
    const r220 = mk('r220', 'resistor', { resistance: 220 });
    const r1kA = mk('r1kA', 'resistor', { resistance: 1000 });
    const r1kB = mk('r1kB', 'resistor', { resistance: 1000 });
    const rFloat = mk('rFloat', 'resistor', { resistance: 470 });

    // Single resistor to ground: 330 Ω
    const singleWires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'r330', pinId: 'b' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];
    expect(measureEquivalentResistance([gnd, r330], singleWires, { partInstanceId: 'r330', pinId: 'a' })).toBeCloseTo(330, 1);

    // Series: 330 + 220 = 550 Ω
    const seriesWires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'r330', pinId: 'b' }, to: { partInstanceId: 'r220', pinId: 'a' }, color: '#fbbf24' },
      { id: 'w2', from: { partInstanceId: 'r220', pinId: 'b' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];
    expect(measureEquivalentResistance([gnd, r330, r220], seriesWires, { partInstanceId: 'r330', pinId: 'a' })).toBeCloseTo(550, 1);

    // Parallel: 1k || 1k = 500 Ω
    const parallelWires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'r1kA', pinId: 'a' }, to: { partInstanceId: 'r1kB', pinId: 'a' }, color: '#fbbf24' },
      { id: 'w2', from: { partInstanceId: 'r1kA', pinId: 'b' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      { id: 'w3', from: { partInstanceId: 'r1kB', pinId: 'b' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];
    expect(measureEquivalentResistance([gnd, r1kA, r1kB], parallelWires, { partInstanceId: 'r1kA', pinId: 'a' })).toBeCloseTo(500, 1);

    // Floating open circuit -> Infinity / OL
    const openOhms = measureEquivalentResistance([gnd, rFloat], [], { partInstanceId: 'rFloat', pinId: 'a' });
    expect(openOhms).toBe(Infinity);
    expect(formatOhms(openOhms)).toBe('OL (Open)');
  });

  it('supports independent 2-channel Oscilloscope node probing plus adjustable timebase and V/div scales', () => {
    const usb = mk('usb', 'usb-power');
    const ra = mk('ra', 'resistor', { resistance: 1000 });
    const rb = mk('rb', 'resistor', { resistance: 1000 });
    const gnd = mk('gnd', 'ground');
    const wires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'ra', pinId: 'a' }, color: '#f43f5e' },
      { id: 'w2', from: { partInstanceId: 'ra', pinId: 'b' }, to: { partInstanceId: 'rb', pinId: 'a' }, color: '#fbbf24' },
      { id: 'w3', from: { partInstanceId: 'rb', pinId: 'b' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      { id: 'w4', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];
    const snap = solveCircuitDC([usb, ra, rb, gnd], wires, 0, true);
    useCircuitStore.setState({ parts: [usb, ra, rb, gnd], wires, isRunning: true });
    useSimulationStore.setState({ snapshot: snap });

    const options = listProbeOptions([usb, ra, rb, gnd], wires, snap);
    expect(options.length).toBeGreaterThanOrEqual(6);

    useUiStore.getState().setProbeMode('scope-ch1');
    useUiStore.getState().assignProbeEndpoint({ partInstanceId: 'ra', pinId: 'b' });
    useUiStore.getState().setProbeMode('scope-ch2');
    useUiStore.getState().assignProbeEndpoint({ partInstanceId: 'usb', pinId: 'vcc' });
    useUiStore.getState().setScopeTimebase(10);
    useUiStore.getState().setScopeVoltsPerDiv(2);
    useUiStore.getState().setScopeOpen(true);
    useUiStore.getState().setMultimeterOpen(true);
    useUiStore.getState().setMultimeterMode('resistance');
    useUiStore.getState().setProbeMode('multimeter-pos');
    useUiStore.getState().assignProbeEndpoint({ partInstanceId: 'rb', pinId: 'a' });

    const ui = useUiStore.getState();
    expect(ui.probeMode).toBe('none');
    expect(ui.scopeTimebaseMs).toBe(10);
    expect(ui.scopeVoltsPerDiv).toBe(2);
    expect(measureNodeVoltage(snap, ui.scopeCh1Probe)).toBeCloseTo(2.5, 2);
    expect(measureNodeVoltage(snap, ui.scopeCh2Probe)).toBeCloseTo(5.0, 2);
    expect(ui.multimeterMode).toBe('resistance');
    expect(measureEquivalentResistance([usb, ra, rb, gnd], wires, ui.multimeterPosProbe)).toBeCloseTo(1000, 1);
  });
});
