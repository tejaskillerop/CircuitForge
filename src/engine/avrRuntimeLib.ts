import { AvrAssembler } from './avrAssembler';

/**
 * Emits reusable ATmega328P runtime subroutines into program flash.
 * Calling convention: 32-bit values passed/returned on the Y data stack (r22..r25 = top).
 */
export function emitAvrRuntimeLibrary(asm: AvrAssembler): void {
  // =========================================================================
  // rt_resolvePin: input r22 = pin (0..19)
  // outputs: Z (r30:r31) = PINx address (Z+1 = DDRx, Z+2 = PORTx), r17 = bitmask
  // =========================================================================
  asm.label('rt_resolvePin');
  asm.ldi(31, 0); // ZH = 0
  asm.cpi(22, 8);
  asm.brcc('rp_not_d');
  asm.ldi(30, 0x29); // PIND
  asm.mov(16, 22);
  asm.rjmp('rp_make_mask');

  asm.label('rp_not_d');
  asm.cpi(22, 14);
  asm.brcc('rp_port_c');
  asm.ldi(30, 0x23); // PINB
  asm.mov(16, 22);
  asm.subi(16, 8);
  asm.rjmp('rp_make_mask');

  asm.label('rp_port_c');
  asm.ldi(30, 0x26); // PINC
  asm.mov(16, 22);
  asm.subi(16, 14);

  asm.label('rp_make_mask');
  asm.ldi(17, 1);
  asm.label('rp_mask_loop');
  asm.cpi(16, 0);
  asm.breq('rp_done');
  asm.lsl(17);
  asm.dec(16);
  asm.rjmp('rp_mask_loop');
  asm.label('rp_done');
  asm.ret();

  // =========================================================================
  // rt_pinMode: pops mode (r18..r21), pops pin (r22..r25)
  // mode: 0=INPUT, 1=OUTPUT, 2=INPUT_PULLUP
  // =========================================================================
  asm.label('rt_pinMode');
  asm.pop32B(); // r18 = mode
  asm.pop32(); // r22 = pin
  asm.call('rt_resolvePin');
  // Z = PINx; advance to DDRx
  asm.adiw(30, 1);
  asm.ldZ(16); // current DDR
  asm.cpi(18, 1);
  asm.breq('pm_output');
  // INPUT or INPUT_PULLUP: clear DDR bit
  asm.mov(19, 17);
  asm.com(19);
  asm.and(16, 19);
  asm.stZ(16);
  // Advance to PORTx
  asm.adiw(30, 1);
  asm.ldZ(16);
  asm.cpi(18, 2);
  asm.breq('pm_pullup');
  // INPUT: clear PORT bit
  asm.and(16, 19);
  asm.stZ(16);
  asm.ret();

  asm.label('pm_pullup');
  asm.or(16, 17);
  asm.stZ(16);
  asm.ret();

  asm.label('pm_output');
  asm.or(16, 17);
  asm.stZ(16);
  asm.ret();

  // =========================================================================
  // rt_digitalWrite: pops val (r18..r21), pops pin (r22..r25)
  // =========================================================================
  asm.label('rt_digitalWrite');
  asm.pop32B(); // r18 = val
  asm.pop32(); // r22 = pin
  asm.call('rt_resolvePin');
  asm.adiw(30, 2); // Z = PORTx
  asm.ldZ(16);
  asm.cpi(18, 0);
  asm.breq('dw_low');
  asm.or(16, 17);
  asm.stZ(16);
  asm.ret();
  asm.label('dw_low');
  asm.com(17);
  asm.and(16, 17);
  asm.stZ(16);
  asm.ret();

  // =========================================================================
  // rt_digitalRead: pops pin (r22), pushes 0 or 1
  // =========================================================================
  asm.label('rt_digitalRead');
  asm.pop32();
  asm.call('rt_resolvePin'); // Z = PINx
  asm.ldZ(16);
  asm.and(16, 17);
  asm.loadImm32(0);
  asm.cpi(16, 0);
  asm.breq('dr_push');
  asm.ldi(22, 1);
  asm.label('dr_push');
  asm.push32();
  asm.ret();

  // =========================================================================
  // rt_analogRead: pops pin (r22: 0..5 or 14..19), pushes 0..1023
  // =========================================================================
  asm.label('rt_analogRead');
  asm.pop32();
  asm.cpi(22, 14);
  asm.brcc('ar_sub14');
  asm.rjmp('ar_ch_ready');
  asm.label('ar_sub14');
  asm.subi(22, 14);
  asm.label('ar_ch_ready');
  asm.andi(22, 0x07);
  asm.ori(22, 0x40); // AVCC reference
  asm.sts(0x7c, 22); // ADMUX
  asm.ldi(16, 0xc7); // ADEN | ADSC | prescaler 128
  asm.sts(0x7a, 16); // ADCSRA
  asm.label('ar_wait');
  asm.lds(16, 0x7a);
  asm.sbrc(16, 6); // wait while ADSC (bit 6) is set
  asm.rjmp('ar_wait');
  asm.loadImm32(0);
  asm.lds(22, 0x78); // ADCL first
  asm.lds(23, 0x79); // ADCH
  asm.push32();
  asm.ret();

  // =========================================================================
  // rt_analogWrite: pops val (r18..r21), pops pin (r22..r25)
  // Configures Timer0/1/2 OCR registers + DDR output for pins 3,5,6,9,10,11
  // =========================================================================
  asm.label('rt_analogWrite');
  asm.pop32B(); // r18 = duty (0..255)
  asm.pop32(); // r22 = pin
  // Clamp duty 0..255 if > 255 or < 0
  asm.cpi(19, 0);
  asm.breq('aw_clamped');
  asm.sbrc(19, 7);
  asm.ldi(18, 0);
  asm.sbrs(19, 7);
  asm.ldi(18, 255);
  asm.label('aw_clamped');
  // Save duty (r18) and pin (r22) BEFORE loadImm32 overwrites r22
  asm.mov(2, 18);
  asm.mov(3, 22);
  // Set pin as output in DDR
  asm.push32();
  asm.loadImm32(1);
  asm.push32();
  asm.call('rt_pinMode');
  asm.mov(18, 2);
  asm.mov(22, 3);

  // Dispatch PWM pins: 3, 5, 6, 9, 10, 11
  asm.cpi(22, 6);
  asm.brne('aw_not6');
  asm.ldi(16, 0x83); // Fast PWM COM0A1
  asm.sts(0x44, 16); // TCCR0A
  asm.sts(0x47, 18); // OCR0A
  asm.ret();

  asm.label('aw_not6');
  asm.cpi(22, 5);
  asm.brne('aw_not5');
  asm.ldi(16, 0x23); // Fast PWM COM0B1
  asm.sts(0x44, 16); // TCCR0A
  asm.sts(0x48, 18); // OCR0B
  asm.ret();

  asm.label('aw_not5');
  asm.cpi(22, 9);
  asm.brne('aw_not9');
  asm.ldi(16, 0x81); // 8-bit Fast PWM COM1A1
  asm.sts(0x80, 16); // TCCR1A
  asm.ldi(16, 0x0b);
  asm.sts(0x81, 16); // TCCR1B
  asm.ldi(16, 0);
  asm.sts(0x89, 16); // OCR1AH
  asm.sts(0x88, 18); // OCR1AL
  asm.ret();

  asm.label('aw_not9');
  asm.cpi(22, 10);
  asm.brne('aw_not10');
  asm.ldi(16, 0x21); // COM1B1
  asm.sts(0x80, 16); // TCCR1A
  asm.ldi(16, 0x0b);
  asm.sts(0x81, 16); // TCCR1B
  asm.ldi(16, 0);
  asm.sts(0x8b, 16); // OCR1BH
  asm.sts(0x8a, 18); // OCR1BL
  asm.ret();

  asm.label('aw_not10');
  asm.cpi(22, 11);
  asm.brne('aw_not11');
  asm.ldi(16, 0x83); // COM2A1
  asm.sts(0xb0, 16); // TCCR2A
  asm.ldi(16, 0x04);
  asm.sts(0xb1, 16); // TCCR2B
  asm.sts(0xb3, 18); // OCR2A
  asm.ret();

  asm.label('aw_not11');
  asm.cpi(22, 3);
  asm.brne('aw_fallback');
  asm.ldi(16, 0x23); // COM2B1
  asm.sts(0xb0, 16); // TCCR2A
  asm.ldi(16, 0x04);
  asm.sts(0xb1, 16); // TCCR2B
  asm.sts(0xb4, 18); // OCR2B
  asm.ret();

  asm.label('aw_fallback');
  // Non-PWM pin: >=128 -> HIGH else LOW
  asm.push32();
  asm.loadImm32(0);
  asm.cpi(18, 128);
  asm.brcs('aw_fb_low');
  asm.ldi(22, 1);
  asm.label('aw_fb_low');
  asm.push32();
  asm.call('rt_digitalWrite');
  asm.ret();

  // =========================================================================
  // rt_serialBegin: pops baud (ignored beyond setting UBRR0 for 9600/115200)
  // =========================================================================
  asm.label('rt_serialBegin');
  asm.pop32(); // baud in r22..r25
  // Default UBRR0 = 103 (9600 baud @ 16MHz); if baud >= 57600 use 16 (115200/57600 fast)
  asm.ldi(16, 103);
  asm.ldi(17, 0);
  asm.cpi(24, 0); // check >= 65536
  asm.brne('sb_fast');
  asm.rjmp('sb_write');
  asm.label('sb_fast');
  asm.ldi(16, 8); // 115200 baud
  asm.label('sb_write');
  asm.sts(0xc5, 17); // UBRR0H
  asm.sts(0xc4, 16); // UBRR0L
  asm.ldi(16, 0x06);
  asm.sts(0xc2, 16); // UCSR0C (8N1)
  asm.ldi(16, 0x18);
  asm.sts(0xc1, 16); // UCSR0B (RXEN0 | TXEN0)
  asm.ret();

  // =========================================================================
  // rt_txByte: sends byte in r16 to UDR0 (polling UDRE0 in UCSR0A)
  // =========================================================================
  asm.label('rt_txByte');
  asm.label('tx_wait');
  asm.lds(17, 0xc0); // UCSR0A
  asm.sbrs(17, 5); // UDRE0 = bit 5
  asm.rjmp('tx_wait');
  asm.sts(0xc6, 16); // UDR0
  asm.ret();

  // =========================================================================
  // rt_serialPrintStr: Z = flash byte pointer to null-terminated ASCII string
  // =========================================================================
  asm.label('rt_serialPrintStr');
  asm.label('sps_loop');
  asm.lpmZInc(16);
  asm.cpi(16, 0);
  asm.breq('sps_done');
  asm.call('rt_txByte');
  asm.rjmp('sps_loop');
  asm.label('sps_done');
  asm.ret();

  // =========================================================================
  // rt_serialNewline: prints "\r\n"
  // =========================================================================
  asm.label('rt_serialNewline');
  asm.ldi(16, 13);
  asm.call('rt_txByte');
  asm.ldi(16, 10);
  asm.call('rt_txByte');
  asm.ret();

  // =========================================================================
  // rt_delayMs: pops 32-bit ms, busy-waits ~16,000 CPU cycles per ms
  // =========================================================================
  asm.label('rt_delayMs');
  asm.pop32();
  asm.label('dly_outer');
  asm.cpi(22, 0);
  asm.brne('dly_tick');
  asm.cpi(23, 0);
  asm.brne('dly_tick');
  asm.cpi(24, 0);
  asm.brne('dly_tick');
  asm.cpi(25, 0);
  asm.brne('dly_tick');
  asm.ret();

  asm.label('dly_tick');
  asm.subi(22, 1);
  asm.sbci(23, 0);
  asm.sbci(24, 0);
  asm.sbci(25, 0);
  // Inner loop: 3998 * 4 cycles = 15992 cycles (~1 ms at 16 MHz)
  asm.ldi(26, 3998 & 0xff);
  asm.ldi(27, (3998 >> 8) & 0xff);
  asm.label('dly_inner');
  asm.sbiw(26, 1);
  asm.brne('dly_inner');
  asm.rjmp('dly_outer');

  // =========================================================================
  // 32-bit Signed Math Helpers: pops B (r18..r21) and A (r22..r25), pushes result
  // =========================================================================
  asm.label('rt_add32');
  asm.pop32B();
  asm.pop32();
  asm.add(22, 18);
  asm.adc(23, 19);
  asm.adc(24, 20);
  asm.adc(25, 21);
  asm.push32();
  asm.ret();

  asm.label('rt_sub32');
  asm.pop32B();
  asm.pop32();
  asm.sub(22, 18);
  asm.sbc(23, 19);
  asm.sbc(24, 20);
  asm.sbc(25, 21);
  asm.push32();
  asm.ret();

  // rt_mul32: pops B (r18..r21), pops A (r22..r25), pushes low 32-bit product
  // Shift-and-add 32x32->32 in r12..r15 (accum)
  asm.label('rt_mul32');
  asm.pop32B(); // B in r18..r21
  asm.pop32(); // A in r22..r25
  asm.ldi(16, 0);
  asm.mov(12, 16);
  asm.mov(13, 16);
  asm.mov(14, 16);
  asm.mov(15, 16);
  asm.ldi(17, 32); // bit count
  asm.label('mul_loop');
  asm.sbrs(22, 0);
  asm.rjmp('mul_skip_add');
  asm.add(12, 18);
  asm.adc(13, 19);
  asm.adc(14, 20);
  asm.adc(15, 21);
  asm.label('mul_skip_add');
  // Shift A right (r25..r22)
  asm.lsr(25);
  asm.ror(24);
  asm.ror(23);
  asm.ror(22);
  // Shift B left (r18..r21)
  asm.lsl(18);
  asm.rol(19);
  asm.rol(20);
  asm.rol(21);
  asm.dec(17);
  asm.brne('mul_loop');
  asm.mov(22, 12);
  asm.mov(23, 13);
  asm.mov(24, 14);
  asm.mov(25, 15);
  asm.push32();
  asm.ret();

  // rt_neg32_r22: negates r22..r25 in place
  asm.label('rt_neg32_r22');
  asm.com(22);
  asm.com(23);
  asm.com(24);
  asm.com(25);
  asm.ldi(16, 1);
  asm.add(22, 16);
  asm.ldi(16, 0);
  asm.adc(23, 16);
  asm.adc(24, 16);
  asm.adc(25, 16);
  asm.ret();

  // rt_neg32_r18: negates r18..r21 in place
  asm.label('rt_neg32_r18');
  asm.com(18);
  asm.com(19);
  asm.com(20);
  asm.com(21);
  asm.ldi(16, 1);
  asm.add(18, 16);
  asm.ldi(16, 0);
  asm.adc(19, 16);
  asm.adc(20, 16);
  asm.adc(21, 16);
  asm.ret();

  // rt_divmod32: divides signed A (r22..r25) by signed B (r18..r21)
  // returns quotient in r22..r25, remainder in r12..r15
  asm.label('rt_divmod32');
  // Check B == 0 -> return 0
  asm.mov(16, 18);
  asm.or(16, 19);
  asm.or(16, 20);
  asm.or(16, 21);
  asm.brne('div_nonzero');
  asm.loadImm32(0);
  asm.mov(12, 22);
  asm.mov(13, 22);
  asm.mov(14, 22);
  asm.mov(15, 22);
  asm.ret();

  asm.label('div_nonzero');
  // Save signs in r10 (sign of A) and r11 (sign A ^ sign B)
  asm.mov(10, 25);
  asm.mov(11, 25);
  asm.eor(11, 21);
  asm.sbrs(25, 7);
  asm.rjmp('div_a_pos');
  asm.call('rt_neg32_r22');
  asm.label('div_a_pos');
  asm.sbrs(21, 7);
  asm.rjmp('div_b_pos');
  asm.call('rt_neg32_r18');
  asm.label('div_b_pos');
  // Unsigned 32/32 restoring division: rem in r12..r15, dividend/quotient in r22..r25
  asm.ldi(16, 0);
  asm.mov(12, 16);
  asm.mov(13, 16);
  asm.mov(14, 16);
  asm.mov(15, 16);
  asm.ldi(17, 32);
  asm.label('div_loop');
  // Shift A left into rem (r12..r15)
  asm.lsl(22);
  asm.rol(23);
  asm.rol(24);
  asm.rol(25);
  asm.rol(12);
  asm.rol(13);
  asm.rol(14);
  asm.rol(15);
  // Compare rem >= B
  asm.cp(12, 18);
  asm.cpc(13, 19);
  asm.cpc(14, 20);
  asm.cpc(15, 21);
  asm.brcs('div_no_sub');
  asm.sub(12, 18);
  asm.sbc(13, 19);
  asm.sbc(14, 20);
  asm.sbc(15, 21);
  asm.ori(22, 1);
  asm.label('div_no_sub');
  asm.dec(17);
  asm.brne('div_loop');
  // Apply signs
  asm.sbrs(11, 7);
  asm.rjmp('div_q_done');
  asm.call('rt_neg32_r22');
  asm.label('div_q_done');
  asm.sbrs(10, 7);
  asm.rjmp('div_r_done');
  // Negate r12..r15
  asm.com(12);
  asm.com(13);
  asm.com(14);
  asm.com(15);
  asm.ldi(16, 1);
  asm.add(12, 16);
  asm.ldi(16, 0);
  asm.adc(13, 16);
  asm.adc(14, 16);
  asm.adc(15, 16);
  asm.label('div_r_done');
  asm.ret();

  asm.label('rt_div32');
  asm.pop32B();
  asm.pop32();
  asm.call('rt_divmod32');
  asm.push32();
  asm.ret();

  asm.label('rt_mod32');
  asm.pop32B();
  asm.pop32();
  asm.call('rt_divmod32');
  asm.mov(22, 12);
  asm.mov(23, 13);
  asm.mov(24, 14);
  asm.mov(25, 15);
  asm.push32();
  asm.ret();

  // =========================================================================
  // rt_serialPrintNum: pops 32-bit signed number, transmits ASCII digits to UDR0
  // Uses SRAM 0x0110..0x011C as temporary digit buffer
  // =========================================================================
  asm.label('rt_serialPrintNum');
  asm.pop32();
  asm.sbrs(25, 7);
  asm.rjmp('spn_pos');
  asm.ldi(16, 45); // '-'
  asm.call('rt_txByte');
  asm.call('rt_neg32_r22');
  asm.label('spn_pos');
  // Check 0
  asm.mov(16, 22);
  asm.or(16, 23);
  asm.or(16, 24);
  asm.or(16, 25);
  asm.brne('spn_nonzero');
  asm.ldi(16, 48); // '0'
  asm.call('rt_txByte');
  asm.ret();

  asm.label('spn_nonzero');
  asm.eor(2, 2); // digit count in r2 = 0
  asm.label('spn_div_loop');
  asm.ldi(18, 10);
  asm.ldi(19, 0);
  asm.ldi(20, 0);
  asm.ldi(21, 0);
  asm.call('rt_divmod32');
  // Remainder in r12 is 0..9
  asm.ldi(16, 48);
  asm.add(16, 12);
  asm.stYInc(16);
  asm.inc(2);
  // Check quotient == 0
  asm.mov(16, 22);
  asm.or(16, 23);
  asm.or(16, 24);
  asm.or(16, 25);
  asm.brne('spn_div_loop');

  asm.label('spn_emit_loop');
  asm.ldYDec(16);
  asm.call('rt_txByte');
  asm.dec(2);
  asm.brne('spn_emit_loop');
  asm.ret();

  // =========================================================================
  // rt_millis: reads 32-bit millis from SRAM 0x0104..0x0107, pushes onto Y
  // =========================================================================
  asm.label('rt_millis');
  asm.lds(22, 0x0104);
  asm.lds(23, 0x0105);
  asm.lds(24, 0x0106);
  asm.lds(25, 0x0107);
  asm.push32();
  asm.ret();

  // =========================================================================
  // rt_compare32: pops B (r18..r21), pops A (r22..r25), sets SREG for A - B
  // =========================================================================
  asm.label('rt_cmp32');
  asm.cp(22, 18);
  asm.cpc(23, 19);
  asm.cpc(24, 20);
  asm.cpc(25, 21);
  asm.ret();
}
