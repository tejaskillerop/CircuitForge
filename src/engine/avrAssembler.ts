/**
 * Minimal, exact ATmega328P AVR instruction encoder verified against avr8js instruction.js.
 * Produces a Uint16Array suitable for `new CPU(progMem)`.
 */
export class AvrAssembler {
  private words: number[] = [];
  private labels = new Map<string, number>();
  private fixups: Array<
    | { wordIndex: number; kind: 'jmp_call'; label: string }
    | { wordIndex: number; kind: 'rjmp'; label: string }
    | { wordIndex: number; kind: 'branch'; cond: number; invert: boolean; label: string }
    | { wordIndex: number; kind: 'load_z_byte'; label: string; isHigh: boolean }
  > = [];
  private dataBytes: number[] = [];
  private dataLabels: Array<{ label: string; byteOffset: number }> = [];

  get pc(): number {
    return this.words.length;
  }

  label(name: string): void {
    this.labels.set(name, this.words.length);
  }

  /** Appends a null-terminated ASCII string in program flash after code */
  addString(label: string, text: string): void {
    const byteOffset = this.dataBytes.length;
    this.dataLabels.push({ label, byteOffset });
    for (let i = 0; i < text.length; i++) {
      this.dataBytes.push(text.charCodeAt(i) & 0xff);
    }
    this.dataBytes.push(0);
  }

  private emit(word: number): number {
    const idx = this.words.length;
    this.words.push(word & 0xffff);
    return idx;
  }

  nop(): void {
    this.emit(0x0000);
  }

  ret(): void {
    this.emit(0x9508);
  }

  reti(): void {
    this.emit(0x9518);
  }

  /** LDI Rd (16..31), K (0..255): 1110 KKKK dddd KKKK */
  ldi(rd: number, k: number): void {
    if (rd < 16 || rd > 31) throw new Error(`LDI requires r16..r31, got r${rd}`);
    const d = rd - 16;
    const val = k & 0xff;
    this.emit(0xe000 | ((val & 0xf0) << 4) | (d << 4) | (val & 0x0f));
  }

  /** MOV Rd, Rr: 0010 11rd dddd rrrr */
  mov(rd: number, rr: number): void {
    this.emit(0x2c00 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** ADD Rd, Rr: 0000 11rd dddd rrrr */
  add(rd: number, rr: number): void {
    this.emit(0x0c00 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** ADC Rd, Rr: 0001 11rd dddd rrrr */
  adc(rd: number, rr: number): void {
    this.emit(0x1c00 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** SUB Rd, Rr: 0001 10rd dddd rrrr */
  sub(rd: number, rr: number): void {
    this.emit(0x1800 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** SBC Rd, Rr: 0000 10rd dddd rrrr */
  sbc(rd: number, rr: number): void {
    this.emit(0x0800 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** SUBI Rd (16..31), K: 0101 KKKK dddd KKKK */
  subi(rd: number, k: number): void {
    const d = rd - 16;
    const val = k & 0xff;
    this.emit(0x5000 | ((val & 0xf0) << 4) | (d << 4) | (val & 0x0f));
  }

  /** SBCI Rd (16..31), K: 0100 KKKK dddd KKKK */
  sbci(rd: number, k: number): void {
    const d = rd - 16;
    const val = k & 0xff;
    this.emit(0x4000 | ((val & 0xf0) << 4) | (d << 4) | (val & 0x0f));
  }

  /** AND Rd, Rr: 0010 00rd dddd rrrr */
  and(rd: number, rr: number): void {
    this.emit(0x2000 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** ANDI Rd (16..31), K: 0111 KKKK dddd KKKK */
  andi(rd: number, k: number): void {
    const d = rd - 16;
    const val = k & 0xff;
    this.emit(0x7000 | ((val & 0xf0) << 4) | (d << 4) | (val & 0x0f));
  }

  /** OR Rd, Rr: 0010 10rd dddd rrrr */
  or(rd: number, rr: number): void {
    this.emit(0x2800 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** ORI Rd (16..31), K: 0110 KKKK dddd KKKK */
  ori(rd: number, k: number): void {
    const d = rd - 16;
    const val = k & 0xff;
    this.emit(0x6000 | ((val & 0xf0) << 4) | (d << 4) | (val & 0x0f));
  }

  /** EOR Rd, Rr: 0010 01rd dddd rrrr */
  eor(rd: number, rr: number): void {
    this.emit(0x2400 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** COM Rd: 1001 010d dddd 0000 */
  com(rd: number): void {
    this.emit(0x9400 | ((rd & 0x1f) << 4));
  }

  /** NEG Rd: 1001 010d dddd 0001 */
  neg(rd: number): void {
    this.emit(0x9401 | ((rd & 0x1f) << 4));
  }

  /** INC Rd: 1001 010d dddd 0011 */
  inc(rd: number): void {
    this.emit(0x9403 | ((rd & 0x1f) << 4));
  }

  /** DEC Rd: 1001 010d dddd 1010 */
  dec(rd: number): void {
    this.emit(0x940a | ((rd & 0x1f) << 4));
  }

  /** LSL Rd (= ADD Rd, Rd) */
  lsl(rd: number): void {
    this.add(rd, rd);
  }

  /** LSR Rd: 1001 010d dddd 0110 */
  lsr(rd: number): void {
    this.emit(0x9406 | ((rd & 0x1f) << 4));
  }

  /** ASR Rd: 1001 010d dddd 0101 */
  asr(rd: number): void {
    this.emit(0x9405 | ((rd & 0x1f) << 4));
  }

  /** ROL Rd (= ADC Rd, Rd) */
  rol(rd: number): void {
    this.adc(rd, rd);
  }

  /** ROR Rd: 1001 010d dddd 0111 */
  ror(rd: number): void {
    this.emit(0x9407 | ((rd & 0x1f) << 4));
  }

  /** MUL Rd, Rr: 1001 11rd dddd rrrr (result in r0:r1) */
  mul(rd: number, rr: number): void {
    this.emit(0x9c00 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** CP Rd, Rr: 0001 01rd dddd rrrr */
  cp(rd: number, rr: number): void {
    this.emit(0x1400 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** CPC Rd, Rr: 0000 01rd dddd rrrr */
  cpc(rd: number, rr: number): void {
    this.emit(0x0400 | ((rr & 0x10) << 5) | ((rd & 0x1f) << 4) | (rr & 0x0f));
  }

  /** CPI Rd (16..31), K: 0011 KKKK dddd KKKK */
  cpi(rd: number, k: number): void {
    const d = rd - 16;
    const val = k & 0xff;
    this.emit(0x3000 | ((val & 0xf0) << 4) | (d << 4) | (val & 0x0f));
  }

  /** ADIW Rdl (24,26,28,30), K (0..63): 1001 0110 KKdd KKKK */
  adiw(rd: 24 | 26 | 28 | 30, k: number): void {
    const d = (rd - 24) / 2;
    const val = k & 0x3f;
    this.emit(0x9600 | ((val & 0x30) << 2) | (d << 4) | (val & 0x0f));
  }

  /** SBIW Rdl (24,26,28,30), K (0..63): 1001 0111 KKdd KKKK */
  sbiw(rd: 24 | 26 | 28 | 30, k: number): void {
    const d = (rd - 24) / 2;
    const val = k & 0x3f;
    this.emit(0x9700 | ((val & 0x30) << 2) | (d << 4) | (val & 0x0f));
  }

  /** LDS Rd, addr16: 1001 000d dddd 0000 + addr16 */
  lds(rd: number, addr: number): void {
    this.emit(0x9000 | ((rd & 0x1f) << 4));
    this.emit(addr & 0xffff);
  }

  /** STS addr16, Rr: 1001 001d dddd 0000 + addr16 */
  sts(addr: number, rr: number): void {
    this.emit(0x9200 | ((rr & 0x1f) << 4));
    this.emit(addr & 0xffff);
  }

  /** LD Rd, Y+: 1001 000d dddd 1001 */
  ldYInc(rd: number): void {
    this.emit(0x9009 | ((rd & 0x1f) << 4));
  }

  /** LD Rd, -Y: 1001 000d dddd 1010 */
  ldYDec(rd: number): void {
    this.emit(0x900a | ((rd & 0x1f) << 4));
  }

  /** ST Y+, Rr: 1001 001r rrrr 1001 */
  stYInc(rr: number): void {
    this.emit(0x9209 | ((rr & 0x1f) << 4));
  }

  /** LD Rd, Z: 1000 000d dddd 0000 */
  ldZ(rd: number): void {
    this.emit(0x8000 | ((rd & 0x1f) << 4));
  }

  /** ST Z, Rr: 1000 001r rrrr 0000 */
  stZ(rr: number): void {
    this.emit(0x8200 | ((rr & 0x1f) << 4));
  }

  /** LPM Rd, Z+: 1001 000d dddd 0101 */
  lpmZInc(rd: number): void {
    this.emit(0x9005 | ((rd & 0x1f) << 4));
  }

  /** SBRC Rr, b: 1111 110r rrrr 0bbb */
  sbrc(rr: number, bit: number): void {
    this.emit(0xfc00 | ((rr & 0x1f) << 4) | (bit & 7));
  }

  /** SBRS Rr, b: 1111 111r rrrr 0bbb */
  sbrs(rr: number, bit: number): void {
    this.emit(0xfe00 | ((rr & 0x1f) << 4) | (bit & 7));
  }

  /** JMP targetLabel (2 words) */
  jmp(label: string): void {
    const idx = this.emit(0x940c);
    this.emit(0);
    this.fixups.push({ wordIndex: idx, kind: 'jmp_call', label });
  }

  /** CALL targetLabel (2 words) */
  call(label: string): void {
    const idx = this.emit(0x940e);
    this.emit(0);
    this.fixups.push({ wordIndex: idx, kind: 'jmp_call', label });
  }

  /** RJMP targetLabel */
  rjmp(label: string): void {
    const idx = this.emit(0xc000);
    this.fixups.push({ wordIndex: idx, kind: 'rjmp', label });
  }

  /** Branch if SREG bit set (BRBS) or clear (BRBC). SREG bits: C=0, Z=1, N=2, V=3, S=4 */
  private branch(cond: number, invert: boolean, label: string): void {
    const idx = this.emit(invert ? 0xf400 : 0xf000);
    this.fixups.push({ wordIndex: idx, kind: 'branch', cond, invert, label });
  }

  breq(label: string): void { this.branch(1, false, label); }
  brne(label: string): void { this.branch(1, true, label); }
  brcs(label: string): void { this.branch(0, false, label); }
  brcc(label: string): void { this.branch(0, true, label); }
  brlt(label: string): void { this.branch(4, false, label); }
  brge(label: string): void { this.branch(4, true, label); }

  /** Loads Z (r30:r31) with the byte address of a flash string label */
  loadStringPtrZ(label: string): void {
    const idxLo = this.emit(0xe0e0); // LDI r30, 0
    this.fixups.push({ wordIndex: idxLo, kind: 'load_z_byte', label, isHigh: false });
    const idxHi = this.emit(0xe0f0); // LDI r31, 0
    this.fixups.push({ wordIndex: idxHi, kind: 'load_z_byte', label, isHigh: true });
  }

  /** Loads a 32-bit immediate into r22:r23:r24:r25 (little endian: r22=LSB..r25=MSB) */
  loadImm32(val: number): void {
    const v = val | 0;
    this.ldi(22, v & 0xff);
    this.ldi(23, (v >>> 8) & 0xff);
    this.ldi(24, (v >>> 16) & 0xff);
    this.ldi(25, (v >>> 24) & 0xff);
  }

  /** Pushes r22..r25 onto Y data stack */
  push32(): void {
    this.stYInc(22);
    this.stYInc(23);
    this.stYInc(24);
    this.stYInc(25);
  }

  /** Pops Y data stack into r22..r25 */
  pop32(): void {
    this.ldYDec(25);
    this.ldYDec(24);
    this.ldYDec(23);
    this.ldYDec(22);
  }

  /** Pops Y data stack into r18..r21 */
  pop32B(): void {
    this.ldYDec(21);
    this.ldYDec(20);
    this.ldYDec(19);
    this.ldYDec(18);
  }

  build(): Uint16Array {
    const dataStartWord = this.words.length;
    const dataStartByte = dataStartWord * 2;

    // Pack string data bytes into 16-bit flash words (little endian)
    for (let i = 0; i < this.dataBytes.length; i += 2) {
      const lo = this.dataBytes[i] ?? 0;
      const hi = this.dataBytes[i + 1] ?? 0;
      this.words.push(lo | (hi << 8));
    }

    const dataLabelMap = new Map<string, number>();
    for (const d of this.dataLabels) {
      dataLabelMap.set(d.label, dataStartByte + d.byteOffset);
    }

    for (const f of this.fixups) {
      if (f.kind === 'jmp_call') {
        const target = this.labels.get(f.label);
        if (target === undefined) throw new Error(`Unknown AVR label: ${f.label}`);
        const op = this.words[f.wordIndex] & 0xfe0e;
        this.words[f.wordIndex] = op | ((target >> 13) & 0x1f0) | ((target >> 16) & 1);
        this.words[f.wordIndex + 1] = target & 0xffff;
      } else if (f.kind === 'rjmp') {
        const target = this.labels.get(f.label);
        if (target === undefined) throw new Error(`Unknown AVR label: ${f.label}`);
        const offset = target - (f.wordIndex + 1);
        if (offset < -2048 || offset > 2047) {
          throw new Error(`RJMP out of range to ${f.label} (${offset})`);
        }
        this.words[f.wordIndex] = 0xc000 | (offset & 0x0fff);
      } else if (f.kind === 'branch') {
        const target = this.labels.get(f.label);
        if (target === undefined) throw new Error(`Unknown AVR label: ${f.label}`);
        const offset = target - (f.wordIndex + 1);
        if (offset < -64 || offset > 63) {
          throw new Error(`Branch out of range to ${f.label} (${offset})`);
        }
        const base = f.invert ? 0xf400 : 0xf000;
        this.words[f.wordIndex] = base | ((offset & 0x7f) << 3) | (f.cond & 7);
      } else if (f.kind === 'load_z_byte') {
        const addr = dataLabelMap.get(f.label);
        if (addr === undefined) throw new Error(`Unknown string label: ${f.label}`);
        const rd = f.isHigh ? 31 : 30;
        const val = f.isHigh ? (addr >> 8) & 0xff : addr & 0xff;
        const d = rd - 16;
        this.words[f.wordIndex] = 0xe000 | ((val & 0xf0) << 4) | (d << 4) | (val & 0x0f);
      }
    }

    return new Uint16Array(this.words);
  }
}
