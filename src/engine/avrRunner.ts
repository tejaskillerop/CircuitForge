import {
  AVRADC,
  AVRIOPort,
  AVRTimer,
  AVRUSART,
  CPU,
  PinState,
  adcConfig,
  avrInstruction,
  portBConfig,
  portCConfig,
  portDConfig,
  timer0Config,
  timer1Config,
  timer2Config,
  usart0Config,
} from 'avr8js';

export const UNO_CLOCK_HZ = 16_000_000;

export interface UnoPinMapping {
  port: 'B' | 'C' | 'D';
  bit: number;
  adcChannel?: number;
}

export const ARDUINO_PIN_MAP: Record<string, UnoPinMapping> = {
  D2: { port: 'D', bit: 2 },
  D3: { port: 'D', bit: 3 },
  D5: { port: 'D', bit: 5 },
  D6: { port: 'D', bit: 6 },
  D9: { port: 'B', bit: 1 },
  D10: { port: 'B', bit: 2 },
  D11: { port: 'B', bit: 3 },
  D13: { port: 'B', bit: 5 },
  A0: { port: 'C', bit: 0, adcChannel: 0 },
  A1: { port: 'C', bit: 1, adcChannel: 1 },
  A2: { port: 'C', bit: 2, adcChannel: 2 },
};

export interface UnoPinElectricalState {
  isOutput: boolean;
  isPullup: boolean;
  voltage: number;
  pwmDuty: number | null;
}

export class AvrRunner {
  readonly cpu: CPU;
  readonly portB: AVRIOPort;
  readonly portC: AVRIOPort;
  readonly portD: AVRIOPort;
  readonly timer0: AVRTimer;
  readonly timer1: AVRTimer;
  readonly timer2: AVRTimer;
  readonly adc: AVRADC;
  readonly usart: AVRUSART;

  private serialBuffer = '';
  private onSerialCallback: ((text: string) => void) | null = null;
  private externalVoltages: Record<string, number> = {};

  constructor(progMem: Uint16Array) {
    this.cpu = new CPU(progMem);
    this.portB = new AVRIOPort(this.cpu, portBConfig);
    this.portC = new AVRIOPort(this.cpu, portCConfig);
    this.portD = new AVRIOPort(this.cpu, portDConfig);
    this.timer0 = new AVRTimer(this.cpu, timer0Config);
    this.timer1 = new AVRTimer(this.cpu, timer1Config);
    this.timer2 = new AVRTimer(this.cpu, timer2Config);
    this.adc = new AVRADC(this.cpu, adcConfig);
    this.usart = new AVRUSART(this.cpu, usart0Config, UNO_CLOCK_HZ);

    // Expose live millis() at SRAM 0x0104..0x0107
    for (let b = 0; b < 4; b++) {
      this.cpu.readHooks[0x0104 + b] = () => {
        const ms = Math.floor(this.cpu.cycles / (UNO_CLOCK_HZ / 1000)) >>> 0;
        return (ms >>> (b * 8)) & 0xff;
      };
    }

    this.usart.onByteTransmit = (byte) => {
      const ch = String.fromCharCode(byte);
      this.serialBuffer += ch;
      if (this.serialBuffer.length > 16_000) {
        this.serialBuffer = this.serialBuffer.slice(-12_000);
      }
      this.onSerialCallback?.(this.serialBuffer);
    };
  }

  onSerialUpdate(cb: ((text: string) => void) | null): void {
    this.onSerialCallback = cb;
  }

  getSerialOutput(): string {
    return this.serialBuffer;
  }

  clearSerial(): void {
    this.serialBuffer = '';
    this.onSerialCallback?.('');
  }

  setExternalPinVoltage(pinId: string, volts: number): void {
    this.externalVoltages[pinId] = volts;
    const mapping = ARDUINO_PIN_MAP[pinId];
    if (!mapping) return;
    const port = mapping.port === 'B' ? this.portB : mapping.port === 'C' ? this.portC : this.portD;
    const state = port.pinState(mapping.bit);

    // Only feed external voltage back when pin is configured as input
    if (state === PinState.Input) {
      port.setPin(mapping.bit, volts >= 2.5);
    } else if (state === PinState.InputPullUp) {
      // Pullup holds pin HIGH unless strongly pulled below ~1.5V externally
      port.setPin(mapping.bit, volts >= 1.5);
    }

    if (mapping.adcChannel !== undefined) {
      this.adc.channelValues[mapping.adcChannel] = Math.max(0, Math.min(5, volts));
    }
  }

  /** Reads hardware PWM duty cycle (0..1) if Timer0/1/2 COM bits are active on this pin */
  private getHardwarePwmDuty(pinId: string): number | null {
    const d = this.cpu.data;
    switch (pinId) {
      case 'D6':
        return (d[0x44] & 0xc0) !== 0 ? d[0x47] / 255 : null; // TCCR0A COM0A1, OCR0A
      case 'D5':
        return (d[0x44] & 0x30) !== 0 ? d[0x48] / 255 : null; // TCCR0A COM0B1, OCR0B
      case 'D9':
        return (d[0x80] & 0xc0) !== 0 ? d[0x88] / 255 : null; // TCCR1A COM1A1, OCR1AL
      case 'D10':
        return (d[0x80] & 0x30) !== 0 ? d[0x8a] / 255 : null; // TCCR1A COM1B1, OCR1BL
      case 'D11':
        return (d[0xb0] & 0xc0) !== 0 ? d[0xb3] / 255 : null; // TCCR2A COM2A1, OCR2A
      case 'D3':
        return (d[0xb0] & 0x30) !== 0 ? d[0xb4] / 255 : null; // TCCR2A COM2B1, OCR2B
      default:
        return null;
    }
  }

  getPinState(pinId: string): UnoPinElectricalState {
    const mapping = ARDUINO_PIN_MAP[pinId];
    if (!mapping) {
      return { isOutput: false, isPullup: false, voltage: 0, pwmDuty: null };
    }
    const port = mapping.port === 'B' ? this.portB : mapping.port === 'C' ? this.portC : this.portD;
    const state = port.pinState(mapping.bit);
    const pwmDuty = state === PinState.High || state === PinState.Low ? this.getHardwarePwmDuty(pinId) : null;

    if (pwmDuty !== null) {
      return {
        isOutput: true,
        isPullup: false,
        voltage: pwmDuty * 5.0,
        pwmDuty,
      };
    }

    if (state === PinState.High) {
      return { isOutput: true, isPullup: false, voltage: 5.0, pwmDuty: null };
    }
    if (state === PinState.Low) {
      return { isOutput: true, isPullup: false, voltage: 0.0, pwmDuty: null };
    }
    if (state === PinState.InputPullUp) {
      return { isOutput: false, isPullup: true, voltage: 5.0, pwmDuty: null };
    }
    return {
      isOutput: false,
      isPullup: false,
      voltage: this.externalVoltages[pinId] ?? 0,
      pwmDuty: null,
    };
  }

  stepCycles(cycles: number): void {
    const target = this.cpu.cycles + cycles;
    while (this.cpu.cycles < target) {
      avrInstruction(this.cpu);
      this.cpu.tick();
    }
  }

  stepMs(ms: number): void {
    this.stepCycles(Math.round((UNO_CLOCK_HZ / 1000) * ms));
  }
}
