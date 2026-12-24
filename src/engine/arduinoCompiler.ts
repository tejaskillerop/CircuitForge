import { AvrAssembler } from './avrAssembler';
import { emitAvrRuntimeLibrary } from './avrRuntimeLib';

export interface CompileResult {
  ok: boolean;
  progMem?: Uint16Array;
  error?: string;
  errorLine?: number;
  warnings: string[];
  programSizeWords?: number;
}

class CompileError extends Error {
  line: number;
  constructor(line: number, message: string) {
    super(`Line ${line}: ${message}`);
    this.line = line;
  }
}

type TokenType = 'ident' | 'number' | 'string' | 'op' | 'punct' | 'eof';

interface Token {
  type: TokenType;
  value: string;
  line: number;
}

const ARDUINO_CONSTANTS: Record<string, number> = {
  LOW: 0,
  HIGH: 1,
  INPUT: 0,
  OUTPUT: 1,
  INPUT_PULLUP: 2,
  LED_BUILTIN: 13,
  true: 1,
  false: 0,
  A0: 14,
  A1: 15,
  A2: 16,
  A3: 17,
  A4: 18,
  A5: 19,
};

const TYPE_KEYWORDS = new Set([
  'void',
  'int',
  'long',
  'float',
  'double',
  'bool',
  'boolean',
  'byte',
  'char',
  'unsigned',
  'signed',
  'short',
  'const',
  'static',
  'uint8_t',
  'int16_t',
  'uint16_t',
  'int32_t',
]);

function tokenize(source: string): { tokens: Token[]; defines: Map<string, number> } {
  const tokens: Token[] = [];
  const defines = new Map<string, number>();
  let i = 0;
  let line = 1;
  const n = source.length;

  while (i < n) {
    const ch = source[i];
    if (ch === '\n') {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    // Line comment
    if (ch === '/' && source[i + 1] === '/') {
      while (i < n && source[i] !== '\n') i++;
      continue;
    }
    // Block comment
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }
    // Preprocessor (#define / #include)
    if (ch === '#') {
      let directive = '';
      while (i < n && source[i] !== '\n') {
        directive += source[i];
        i++;
      }
      const defMatch = directive.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(-?\d+|0x[0-9a-fA-F]+)/);
      if (defMatch) {
        defines.set(defMatch[1], Number(defMatch[2]));
      }
      continue;
    }
    // String literal
    if (ch === '"') {
      const startLine = line;
      i++;
      let str = '';
      while (i < n && source[i] !== '"') {
        if (source[i] === '\n') throw new CompileError(startLine, 'Unterminated string literal (missing closing ").');
        if (source[i] === '\\' && i + 1 < n) {
          const esc = source[i + 1];
          if (esc === 'n') str += '\n';
          else if (esc === 'r') str += '\r';
          else if (esc === 't') str += '\t';
          else str += esc;
          i += 2;
        } else {
          str += source[i++];
        }
      }
      if (i >= n) throw new CompileError(startLine, 'Unterminated string literal (missing closing ").');
      i++;
      tokens.push({ type: 'string', value: str, line: startLine });
      continue;
    }
    // Char literal
    if (ch === "'") {
      const startLine = line;
      i++;
      let code = 0;
      if (source[i] === '\\' && i + 1 < n) {
        code = source.charCodeAt(i + 1);
        i += 2;
      } else if (i < n) {
        code = source.charCodeAt(i++);
      }
      if (source[i] !== "'") throw new CompileError(startLine, "Invalid character literal (missing closing ').");
      i++;
      tokens.push({ type: 'number', value: String(code), line: startLine });
      continue;
    }
    // Number (hex or decimal/float)
    if (/[0-9]/.test(ch)) {
      let num = '';
      if (ch === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X')) {
        num = source.slice(i, i + 2);
        i += 2;
        while (i < n && /[0-9a-fA-F]/.test(source[i])) num += source[i++];
        tokens.push({ type: 'number', value: String(parseInt(num, 16)), line });
      } else {
        while (i < n && /[0-9.]/.test(source[i])) num += source[i++];
        // Ignore trailing L/UL/f suffixes
        while (i < n && /[uUlLfF]/.test(source[i])) i++;
        tokens.push({ type: 'number', value: String(Math.round(Number(num))), line });
      }
      continue;
    }
    // Identifier
    if (/[A-Za-z_]/.test(ch)) {
      let id = '';
      while (i < n && /[A-Za-z0-9_]/.test(source[i])) id += source[i++];
      if (defines.has(id)) {
        tokens.push({ type: 'number', value: String(defines.get(id)!), line });
      } else {
        tokens.push({ type: 'ident', value: id, line });
      }
      continue;
    }
    // Two-character operators
    const two = source.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/='].includes(two)) {
      tokens.push({ type: 'op', value: two, line });
      i += 2;
      continue;
    }
    if ('+-*/%<>=!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch, line });
      i++;
      continue;
    }
    if ('(){}[];,.'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch, line });
      i++;
      continue;
    }

    throw new CompileError(line, `Unexpected character '${ch}'.`);
  }

  tokens.push({ type: 'eof', value: '', line });
  return { tokens, defines };
}

type ExprNode =
  | { kind: 'num'; value: number; line: number }
  | { kind: 'str'; value: string; line: number }
  | { kind: 'var'; name: string; line: number }
  | { kind: 'unary'; op: string; expr: ExprNode; line: number }
  | { kind: 'binary'; op: string; left: ExprNode; right: ExprNode; line: number }
  | { kind: 'assign'; name: string; op: string; expr: ExprNode; line: number }
  | { kind: 'call'; callee: string; args: ExprNode[]; line: number };

type StmtNode =
  | { kind: 'block'; body: StmtNode[] }
  | { kind: 'varDecl'; name: string; init: ExprNode | null; isConst: boolean; line: number }
  | { kind: 'expr'; expr: ExprNode; line: number }
  | { kind: 'if'; cond: ExprNode; thenBranch: StmtNode; elseBranch: StmtNode | null; line: number }
  | { kind: 'while'; cond: ExprNode; body: StmtNode; line: number }
  | { kind: 'for'; init: StmtNode | null; cond: ExprNode | null; step: ExprNode | null; body: StmtNode; line: number }
  | { kind: 'return'; expr: ExprNode | null; line: number };

interface FunctionDef {
  name: string;
  params: string[];
  body: StmtNode[];
  line: number;
}

class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private next(): Token {
    const t = this.peek();
    if (t.type !== 'eof') this.pos++;
    return t;
  }

  private expect(type: TokenType, value?: string, hint?: string): Token {
    const t = this.peek();
    if (t.type !== type || (value !== undefined && t.value !== value)) {
      throw new CompileError(
        t.line,
        hint ?? `Expected '${value ?? type}' but found '${t.value || 'end of file'}'.`
      );
    }
    return this.next();
  }

  private isTypeStart(): boolean {
    const t = this.peek();
    return t.type === 'ident' && TYPE_KEYWORDS.has(t.value);
  }

  private consumeTypePrefix(): { isConst: boolean } {
    let isConst = false;
    while (this.isTypeStart()) {
      const tok = this.next();
      if (tok.value === 'const') isConst = true;
    }
    return { isConst };
  }

  parseProgram(): { globals: StmtNode[]; functions: Map<string, FunctionDef> } {
    const globals: StmtNode[] = [];
    const functions = new Map<string, FunctionDef>();

    while (this.peek().type !== 'eof') {
      if (!this.isTypeStart()) {
        const t = this.peek();
        throw new CompileError(
          t.line,
          `Unexpected '${t.value}' at top level. Expected a variable or function like 'void setup()'.`
        );
      }
      const { isConst } = this.consumeTypePrefix();
      const nameTok = this.expect('ident', undefined, 'Expected variable or function name.');

      if (this.peek().value === '(') {
        this.next();
        const params: string[] = [];
        while (this.peek().value !== ')' && this.peek().type !== 'eof') {
          this.consumeTypePrefix();
          if (this.peek().type === 'ident') {
            params.push(this.next().value);
          }
          if (this.peek().value === ',') this.next();
          else break;
        }
        this.expect('punct', ')', "Missing ')' in function parameter list.");
        const block = this.parseBlock();
        functions.set(nameTok.value, {
          name: nameTok.value,
          params,
          body: block.kind === 'block' ? block.body : [],
          line: nameTok.line,
        });
      } else {
        let init: ExprNode | null = null;
        if (this.peek().value === '=') {
          this.next();
          init = this.parseExpr();
        }
        this.expect('punct', ';', `Missing ';' after declaration of '${nameTok.value}'.`);
        globals.push({ kind: 'varDecl', name: nameTok.value, init, isConst, line: nameTok.line });
      }
    }

    return { globals, functions };
  }

  private parseBlock(): StmtNode {
    this.expect('punct', '{', "Expected '{' to start a code block.");
    const body: StmtNode[] = [];
    while (this.peek().value !== '}' && this.peek().type !== 'eof') {
      body.push(this.parseStmt());
    }
    this.expect('punct', '}', "Missing closing '}' for code block.");
    return { kind: 'block', body };
  }

  private parseStmt(): StmtNode {
    const t = this.peek();
    if (t.value === '{') return this.parseBlock();
    if (t.value === ';') {
      this.next();
      return { kind: 'block', body: [] };
    }
    if (t.type === 'ident' && t.value === 'if') {
      this.next();
      this.expect('punct', '(', "Expected '(' after 'if'.");
      const cond = this.parseExpr();
      this.expect('punct', ')', "Missing ')' after 'if' condition.");
      const thenBranch = this.parseStmt();
      let elseBranch: StmtNode | null = null;
      if (this.peek().type === 'ident' && this.peek().value === 'else') {
        this.next();
        elseBranch = this.parseStmt();
      }
      return { kind: 'if', cond, thenBranch, elseBranch, line: t.line };
    }
    if (t.type === 'ident' && t.value === 'while') {
      this.next();
      this.expect('punct', '(', "Expected '(' after 'while'.");
      const cond = this.parseExpr();
      this.expect('punct', ')', "Missing ')' after 'while' condition.");
      const body = this.parseStmt();
      return { kind: 'while', cond, body, line: t.line };
    }
    if (t.type === 'ident' && t.value === 'for') {
      this.next();
      this.expect('punct', '(', "Expected '(' after 'for'.");
      let init: StmtNode | null = null;
      if (this.peek().value !== ';') {
        if (this.isTypeStart()) {
          const { isConst } = this.consumeTypePrefix();
          const nameTok = this.expect('ident');
          let initExpr: ExprNode | null = null;
          if (this.peek().value === '=') {
            this.next();
            initExpr = this.parseExpr();
          }
          init = { kind: 'varDecl', name: nameTok.value, init: initExpr, isConst, line: nameTok.line };
        } else {
          init = { kind: 'expr', expr: this.parseExpr(), line: this.peek().line };
        }
      }
      this.expect('punct', ';', "Expected ';' after 'for' initializer.");
      const cond = this.peek().value !== ';' ? this.parseExpr() : null;
      this.expect('punct', ';', "Expected ';' after 'for' condition.");
      const step = this.peek().value !== ')' ? this.parseExpr() : null;
      this.expect('punct', ')', "Missing ')' in 'for' loop.");
      const body = this.parseStmt();
      return { kind: 'for', init, cond, step, body, line: t.line };
    }
    if (t.type === 'ident' && t.value === 'return') {
      this.next();
      const expr = this.peek().value !== ';' ? this.parseExpr() : null;
      this.expect('punct', ';', "Missing ';' after 'return'.");
      return { kind: 'return', expr, line: t.line };
    }
    if (this.isTypeStart()) {
      const { isConst } = this.consumeTypePrefix();
      const nameTok = this.expect('ident', undefined, 'Expected variable name.');
      let init: ExprNode | null = null;
      if (this.peek().value === '=') {
        this.next();
        init = this.parseExpr();
      }
      this.expect('punct', ';', `Missing ';' after variable '${nameTok.value}'.`);
      return { kind: 'varDecl', name: nameTok.value, init, isConst, line: nameTok.line };
    }

    const expr = this.parseExpr();
    if (this.peek().type !== 'punct' || this.peek().value !== ';') {
      const prevLine = this.tokens[Math.max(0, this.pos - 1)]?.line ?? t.line;
      throw new CompileError(prevLine, `Missing ';' at end of statement.`);
    }
    this.next();
    return { kind: 'expr', expr, line: t.line };
  }

  private parseExpr(): ExprNode {
    return this.parseAssign();
  }

  private parseAssign(): ExprNode {
    const left = this.parseOr();
    const op = this.peek();
    if (op.type === 'op' && ['=', '+=', '-=', '*=', '/='].includes(op.value)) {
      this.next();
      const right = this.parseAssign();
      if (left.kind !== 'var') {
        throw new CompileError(op.line, 'Left side of assignment must be a variable name.');
      }
      return { kind: 'assign', name: left.name, op: op.value, expr: right, line: op.line };
    }
    return left;
  }

  private parseOr(): ExprNode {
    let left = this.parseAnd();
    while (this.peek().value === '||') {
      const op = this.next();
      left = { kind: 'binary', op: op.value, left, right: this.parseAnd(), line: op.line };
    }
    return left;
  }

  private parseAnd(): ExprNode {
    let left = this.parseEq();
    while (this.peek().value === '&&') {
      const op = this.next();
      left = { kind: 'binary', op: op.value, left, right: this.parseEq(), line: op.line };
    }
    return left;
  }

  private parseEq(): ExprNode {
    let left = this.parseRel();
    while (this.peek().value === '==' || this.peek().value === '!=') {
      const op = this.next();
      left = { kind: 'binary', op: op.value, left, right: this.parseRel(), line: op.line };
    }
    return left;
  }

  private parseRel(): ExprNode {
    let left = this.parseAdd();
    while (['<', '<=', '>', '>='].includes(this.peek().value)) {
      const op = this.next();
      left = { kind: 'binary', op: op.value, left, right: this.parseAdd(), line: op.line };
    }
    return left;
  }

  private parseAdd(): ExprNode {
    let left = this.parseMul();
    while (this.peek().value === '+' || this.peek().value === '-') {
      const op = this.next();
      left = { kind: 'binary', op: op.value, left, right: this.parseMul(), line: op.line };
    }
    return left;
  }

  private parseMul(): ExprNode {
    let left = this.parseUnary();
    while (['*', '/', '%'].includes(this.peek().value)) {
      const op = this.next();
      left = { kind: 'binary', op: op.value, left, right: this.parseUnary(), line: op.line };
    }
    return left;
  }

  private parseUnary(): ExprNode {
    const t = this.peek();
    if (t.type === 'op' && (t.value === '-' || t.value === '!')) {
      this.next();
      return { kind: 'unary', op: t.value, expr: this.parseUnary(), line: t.line };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): ExprNode {
    const expr = this.parsePrimary();
    const t = this.peek();
    if (t.type === 'op' && (t.value === '++' || t.value === '--')) {
      this.next();
      if (expr.kind !== 'var') throw new CompileError(t.line, `'${t.value}' must apply to a variable.`);
      return {
        kind: 'assign',
        name: expr.name,
        op: t.value === '++' ? '+=' : '-=',
        expr: { kind: 'num', value: 1, line: t.line },
        line: t.line,
      };
    }
    return expr;
  }

  private parsePrimary(): ExprNode {
    const t = this.peek();
    if (t.type === 'number') {
      this.next();
      return { kind: 'num', value: Number(t.value), line: t.line };
    }
    if (t.type === 'string') {
      this.next();
      return { kind: 'str', value: t.value, line: t.line };
    }
    if (t.value === '(') {
      this.next();
      const expr = this.parseExpr();
      this.expect('punct', ')', "Missing closing ')'.");
      return expr;
    }
    if (t.type === 'ident') {
      this.next();
      let name = t.value;
      // Handle Serial.begin / Serial.print / Serial.println
      if (this.peek().value === '.') {
        this.next();
        const method = this.expect('ident', undefined, `Expected method name after '${name}.'`).value;
        name = `${name}.${method}`;
      }
      if (this.peek().value === '(') {
        this.next();
        const args: ExprNode[] = [];
        while (this.peek().value !== ')' && this.peek().type !== 'eof') {
          args.push(this.parseExpr());
          if (this.peek().value === ',') this.next();
          else break;
        }
        this.expect('punct', ')', `Missing ')' after arguments to '${name}'.`);
        return { kind: 'call', callee: name, args, line: t.line };
      }
      return { kind: 'var', name, line: t.line };
    }

    throw new CompileError(t.line, `Unexpected '${t.value || 'end of file'}' in expression.`);
  }
}

/** Parses Intel HEX firmware (.hex) into Uint16Array flash program memory */
export function parseIntelHex(hex: string): Uint16Array {
  const bytes = new Map<number, number>();
  let maxAddr = 0;
  for (const rawLine of hex.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.startsWith(':')) continue;
    const len = parseInt(line.slice(1, 3), 16);
    const addr = parseInt(line.slice(3, 7), 16);
    const type = parseInt(line.slice(7, 9), 16);
    if (type === 0x01) break;
    if (type === 0x00) {
      for (let i = 0; i < len; i++) {
        const b = parseInt(line.slice(9 + i * 2, 11 + i * 2), 16);
        bytes.set(addr + i, b);
        if (addr + i + 1 > maxAddr) maxAddr = addr + i + 1;
      }
    }
  }
  const words = new Uint16Array(Math.ceil(maxAddr / 2));
  for (let i = 0; i < words.length; i++) {
    const lo = bytes.get(i * 2) ?? 0xff;
    const hi = bytes.get(i * 2 + 1) ?? 0xff;
    words[i] = lo | (hi << 8);
  }
  return words;
}

export function compileArduinoSketch(source: string): CompileResult {
  const trimmed = source.trim();
  if (!trimmed) {
    return { ok: false, error: 'Write an Arduino sketch with setup() and loop() first.', warnings: [] };
  }
  if (trimmed.startsWith(':')) {
    try {
      const progMem = parseIntelHex(trimmed);
      return { ok: true, progMem, warnings: [], programSizeWords: progMem.length };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Invalid Intel HEX format.', warnings: [] };
    }
  }

  try {
    const { tokens } = tokenize(source);
    const parser = new Parser(tokens);
    const { globals, functions } = parser.parseProgram();

    if (!functions.has('setup')) {
      return { ok: false, error: 'Missing void setup() { ... } function.', warnings: [] };
    }
    if (!functions.has('loop')) {
      return { ok: false, error: 'Missing void loop() { ... } function.', warnings: [] };
    }

    const asm = new AvrAssembler();
    const vars = new Map<string, number>();
    let nextVarAddr = 0x0120;
    let labelSeq = 0;
    const nextLbl = (prefix: string) => `${prefix}_${labelSeq++}`;

    const allocVar = (name: string): number => {
      const existing = vars.get(name);
      if (existing !== undefined) return existing;
      const addr = nextVarAddr;
      nextVarAddr += 4;
      vars.set(name, addr);
      return addr;
    };

    const loadVarToStack = (addr: number) => {
      asm.lds(22, addr);
      asm.lds(23, addr + 1);
      asm.lds(24, addr + 2);
      asm.lds(25, addr + 3);
      asm.push32();
    };

    const storeStackTopToVar = (addr: number) => {
      asm.pop32();
      asm.sts(addr, 22);
      asm.sts(addr + 1, 23);
      asm.sts(addr + 2, 24);
      asm.sts(addr + 3, 25);
    };

    const emitJumpIfZero = (targetLabel: string) => {
      asm.pop32();
      asm.mov(16, 22);
      asm.or(16, 23);
      asm.or(16, 24);
      asm.or(16, 25);
      const cont = nextLbl('nz');
      asm.brne(cont);
      asm.jmp(targetLabel);
      asm.label(cont);
    };

    const compileExpr = (expr: ExprNode): void => {
      switch (expr.kind) {
        case 'num':
          asm.loadImm32(expr.value);
          asm.push32();
          return;
        case 'str':
          throw new CompileError(expr.line, 'Text strings can only be passed to Serial.print / Serial.println.');
        case 'var': {
          if (expr.name in ARDUINO_CONSTANTS) {
            asm.loadImm32(ARDUINO_CONSTANTS[expr.name]);
            asm.push32();
            return;
          }
          const addr = vars.get(expr.name);
          if (addr === undefined) {
            throw new CompileError(
              expr.line,
              `Variable '${expr.name}' is not declared yet. Add 'int ${expr.name} = 0;' before using it.`
            );
          }
          loadVarToStack(addr);
          return;
        }
        case 'unary': {
          compileExpr(expr.expr);
          asm.pop32();
          if (expr.op === '-') {
            asm.call('rt_neg32_r22');
            asm.push32();
          } else if (expr.op === '!') {
            asm.mov(16, 22);
            asm.or(16, 23);
            asm.or(16, 24);
            asm.or(16, 25);
            const setTrue = nextLbl('not_t');
            const done = nextLbl('not_d');
            asm.breq(setTrue);
            asm.loadImm32(0);
            asm.rjmp(done);
            asm.label(setTrue);
            asm.loadImm32(1);
            asm.label(done);
            asm.push32();
          }
          return;
        }
        case 'binary': {
          compileExpr(expr.left);
          compileExpr(expr.right);
          switch (expr.op) {
            case '+': asm.call('rt_add32'); return;
            case '-': asm.call('rt_sub32'); return;
            case '*': asm.call('rt_mul32'); return;
            case '/': asm.call('rt_div32'); return;
            case '%': asm.call('rt_mod32'); return;
            case '&&': {
              asm.pop32B();
              asm.pop32();
              const isFalse = nextLbl('and_f');
              const done = nextLbl('and_d');
              asm.mov(16, 22); asm.or(16, 23); asm.or(16, 24); asm.or(16, 25);
              asm.breq(isFalse);
              asm.mov(16, 18); asm.or(16, 19); asm.or(16, 20); asm.or(16, 21);
              asm.breq(isFalse);
              asm.loadImm32(1);
              asm.rjmp(done);
              asm.label(isFalse);
              asm.loadImm32(0);
              asm.label(done);
              asm.push32();
              return;
            }
            case '||': {
              asm.pop32B();
              asm.pop32();
              const isTrue = nextLbl('or_t');
              const done = nextLbl('or_d');
              asm.mov(16, 22); asm.or(16, 23); asm.or(16, 24); asm.or(16, 25);
              asm.brne(isTrue);
              asm.mov(16, 18); asm.or(16, 19); asm.or(16, 20); asm.or(16, 21);
              asm.brne(isTrue);
              asm.loadImm32(0);
              asm.rjmp(done);
              asm.label(isTrue);
              asm.loadImm32(1);
              asm.label(done);
              asm.push32();
              return;
            }
            case '==':
            case '!=':
            case '<':
            case '<=':
            case '>':
            case '>=': {
              asm.pop32B();
              asm.pop32();
              // Compute A vs B
              const tLbl = nextLbl('cmp_t');
              const dLbl = nextLbl('cmp_d');
              if (expr.op === '<' || expr.op === '>=') {
                asm.call('rt_cmp32');
                if (expr.op === '<') asm.brlt(tLbl);
                else asm.brge(tLbl);
              } else if (expr.op === '>' || expr.op === '<=') {
                // Swap A and B: compare B < A
                asm.cp(18, 22); asm.cpc(19, 23); asm.cpc(20, 24); asm.cpc(21, 25);
                if (expr.op === '>') asm.brlt(tLbl);
                else asm.brge(tLbl);
              } else {
                asm.call('rt_cmp32');
                if (expr.op === '==') asm.breq(tLbl);
                else asm.brne(tLbl);
              }
              asm.loadImm32(0);
              asm.rjmp(dLbl);
              asm.label(tLbl);
              asm.loadImm32(1);
              asm.label(dLbl);
              asm.push32();
              return;
            }
          }
          throw new CompileError(expr.line, `Unsupported operator '${expr.op}'.`);
        }
        case 'assign': {
          const addr = vars.get(expr.name);
          if (addr === undefined) {
            throw new CompileError(expr.line, `Variable '${expr.name}' is not declared yet.`);
          }
          if (expr.op === '=') {
            compileExpr(expr.expr);
          } else {
            loadVarToStack(addr);
            compileExpr(expr.expr);
            if (expr.op === '+=') asm.call('rt_add32');
            else if (expr.op === '-=') asm.call('rt_sub32');
            else if (expr.op === '*=') asm.call('rt_mul32');
            else if (expr.op === '/=') asm.call('rt_div32');
          }
          storeStackTopToVar(addr);
          asm.push32();
          return;
        }
        case 'call': {
          const { callee, args, line } = expr;
          if (callee === 'pinMode') {
            if (args.length !== 2) throw new CompileError(line, 'pinMode(pin, mode) expects 2 arguments.');
            compileExpr(args[0]);
            compileExpr(args[1]);
            asm.call('rt_pinMode');
            asm.loadImm32(0); asm.push32();
            return;
          }
          if (callee === 'digitalWrite') {
            if (args.length !== 2) throw new CompileError(line, 'digitalWrite(pin, value) expects 2 arguments.');
            compileExpr(args[0]);
            compileExpr(args[1]);
            asm.call('rt_digitalWrite');
            asm.loadImm32(0); asm.push32();
            return;
          }
          if (callee === 'digitalRead') {
            if (args.length !== 1) throw new CompileError(line, 'digitalRead(pin) expects 1 argument.');
            compileExpr(args[0]);
            asm.call('rt_digitalRead');
            return;
          }
          if (callee === 'analogRead') {
            if (args.length !== 1) throw new CompileError(line, 'analogRead(pin) expects 1 argument.');
            compileExpr(args[0]);
            asm.call('rt_analogRead');
            return;
          }
          if (callee === 'analogWrite') {
            if (args.length !== 2) throw new CompileError(line, 'analogWrite(pin, value) expects 2 arguments.');
            compileExpr(args[0]);
            compileExpr(args[1]);
            asm.call('rt_analogWrite');
            asm.loadImm32(0); asm.push32();
            return;
          }
          if (callee === 'delay') {
            if (args.length !== 1) throw new CompileError(line, 'delay(ms) expects 1 argument.');
            compileExpr(args[0]);
            asm.call('rt_delayMs');
            asm.loadImm32(0); asm.push32();
            return;
          }
          if (callee === 'delayMicroseconds') {
            asm.loadImm32(1); asm.push32(); asm.call('rt_delayMs');
            asm.loadImm32(0); asm.push32();
            return;
          }
          if (callee === 'millis') {
            asm.call('rt_millis');
            return;
          }
          if (callee === 'Serial.begin') {
            compileExpr(args[0] ?? { kind: 'num', value: 9600, line });
            asm.call('rt_serialBegin');
            asm.loadImm32(0); asm.push32();
            return;
          }
          if (callee === 'Serial.print' || callee === 'Serial.println') {
            if (args.length > 1) {
              // e.g. Serial.println(val, DEC) -> print first arg
            }
            if (args.length >= 1) {
              const arg = args[0];
              if (arg.kind === 'str') {
                const sLbl = nextLbl('str');
                asm.addString(sLbl, arg.value);
                asm.loadStringPtrZ(sLbl);
                asm.call('rt_serialPrintStr');
              } else {
                compileExpr(arg);
                asm.call('rt_serialPrintNum');
              }
            }
            if (callee === 'Serial.println') {
              asm.call('rt_serialNewline');
            }
            asm.loadImm32(0); asm.push32();
            return;
          }
          if (callee === 'map') {
            if (args.length !== 5) throw new CompileError(line, 'map(val, inMin, inMax, outMin, outMax) expects 5 arguments.');
            // (x - inMin) * (outMax - outMin) / (inMax - inMin) + outMin
            compileExpr(args[0]); // x
            compileExpr(args[1]); // inMin
            asm.call('rt_sub32'); // x - inMin
            compileExpr(args[4]); // outMax
            compileExpr(args[3]); // outMin
            asm.call('rt_sub32'); // outMax - outMin
            asm.call('rt_mul32'); // (x - inMin) * (outMax - outMin)
            compileExpr(args[2]); // inMax
            compileExpr(args[1]); // inMin
            asm.call('rt_sub32'); // inMax - inMin
            asm.call('rt_div32');
            compileExpr(args[3]); // outMin
            asm.call('rt_add32');
            return;
          }
          if (callee === 'constrain') {
            if (args.length !== 3) throw new CompileError(line, 'constrain(x, low, high) expects 3 arguments.');
            const cVal = allocVar(`__con_x_${labelSeq}`);
            const cLo = allocVar(`__con_lo_${labelSeq}`);
            const cHi = allocVar(`__con_hi_${labelSeq}`);
            compileExpr(args[0]); storeStackTopToVar(cVal);
            compileExpr(args[1]); storeStackTopToVar(cLo);
            compileExpr(args[2]); storeStackTopToVar(cHi);
            const okLo = nextLbl('con_oklo');
            const okHi = nextLbl('con_okhi');
            loadVarToStack(cVal); loadVarToStack(cLo); asm.pop32B(); asm.pop32(); asm.call('rt_cmp32');
            asm.brge(okLo);
            loadVarToStack(cLo); storeStackTopToVar(cVal);
            asm.label(okLo);
            loadVarToStack(cVal); loadVarToStack(cHi); asm.pop32B(); asm.pop32(); asm.call('rt_cmp32');
            asm.brlt(okHi);
            loadVarToStack(cHi); storeStackTopToVar(cVal);
            asm.label(okHi);
            loadVarToStack(cVal);
            return;
          }
          if (callee === 'abs') {
            if (args.length !== 1) throw new CompileError(line, 'abs(x) expects 1 argument.');
            compileExpr(args[0]);
            asm.pop32();
            const posLbl = nextLbl('abs_p');
            asm.sbrs(25, 7);
            asm.rjmp(posLbl);
            asm.call('rt_neg32_r22');
            asm.label(posLbl);
            asm.push32();
            return;
          }
          const userFn = functions.get(callee);
          if (userFn) {
            if (args.length !== userFn.params.length) {
              throw new CompileError(line, `Function '${callee}' expects ${userFn.params.length} argument(s).`);
            }
            for (let p = 0; p < userFn.params.length; p++) {
              const pAddr = allocVar(userFn.params[p]);
              compileExpr(args[p]);
              storeStackTopToVar(pAddr);
            }
            asm.call(`fn_${callee}`);
            asm.loadImm32(0); asm.push32();
            return;
          }
          throw new CompileError(line, `Unknown function '${callee}()'. Supported: pinMode, digitalWrite, digitalRead, analogRead, analogWrite, delay, millis, map, constrain, Serial.begin/print/println.`);
        }
      }
    };

    const compileStmt = (stmt: StmtNode, returnLabel: string): void => {
      switch (stmt.kind) {
        case 'block':
          for (const s of stmt.body) compileStmt(s, returnLabel);
          return;
        case 'varDecl': {
          const addr = allocVar(stmt.name);
          if (stmt.init) {
            compileExpr(stmt.init);
            storeStackTopToVar(addr);
          } else {
            asm.loadImm32(0);
            asm.sts(addr, 22);
            asm.sts(addr + 1, 23);
            asm.sts(addr + 2, 24);
            asm.sts(addr + 3, 25);
          }
          return;
        }
        case 'expr':
          compileExpr(stmt.expr);
          asm.pop32(); // discard unused expression value
          return;
        case 'if': {
          const elseLbl = nextLbl('else');
          const endLbl = nextLbl('endif');
          compileExpr(stmt.cond);
          emitJumpIfZero(stmt.elseBranch ? elseLbl : endLbl);
          compileStmt(stmt.thenBranch, returnLabel);
          if (stmt.elseBranch) {
            asm.jmp(endLbl);
            asm.label(elseLbl);
            compileStmt(stmt.elseBranch, returnLabel);
          }
          asm.label(endLbl);
          return;
        }
        case 'while': {
          const startLbl = nextLbl('while_s');
          const endLbl = nextLbl('while_e');
          asm.label(startLbl);
          compileExpr(stmt.cond);
          emitJumpIfZero(endLbl);
          compileStmt(stmt.body, returnLabel);
          asm.jmp(startLbl);
          asm.label(endLbl);
          return;
        }
        case 'for': {
          const startLbl = nextLbl('for_s');
          const endLbl = nextLbl('for_e');
          if (stmt.init) compileStmt(stmt.init, returnLabel);
          asm.label(startLbl);
          if (stmt.cond) {
            compileExpr(stmt.cond);
            emitJumpIfZero(endLbl);
          }
          compileStmt(stmt.body, returnLabel);
          if (stmt.step) {
            compileExpr(stmt.step);
            asm.pop32();
          }
          asm.jmp(startLbl);
          asm.label(endLbl);
          return;
        }
        case 'return':
          if (stmt.expr) {
            compileExpr(stmt.expr);
            asm.pop32();
          }
          asm.jmp(returnLabel);
          return;
      }
    };

    // Reset vector & main entry
    asm.jmp('__start');
    asm.label('__start');
    // Set SP = 0x08FF (ATmega328P RAMEND)
    asm.ldi(16, 0xff);
    asm.sts(0x5d, 16);
    asm.ldi(16, 0x08);
    asm.sts(0x5e, 16);
    // Set Y = 0x0300 (data stack base)
    asm.ldi(28, 0x00);
    asm.ldi(29, 0x03);

    // Initialize globals
    for (const g of globals) compileStmt(g, '__after_globals');
    asm.label('__after_globals');

    // Run setup()
    asm.call('fn_setup');

    // Loop forever calling loop()
    asm.label('__main_loop');
    asm.call('fn_loop');
    asm.jmp('__main_loop');

    // Emit all functions
    for (const fn of functions.values()) {
      const retLbl = `fn_ret_${fn.name}`;
      asm.label(`fn_${fn.name}`);
      for (const s of fn.body) compileStmt(s, retLbl);
      asm.label(retLbl);
      asm.ret();
    }

    // Emit AVR runtime library
    emitAvrRuntimeLibrary(asm);

    const progMem = asm.build();
    return {
      ok: true,
      progMem,
      warnings: [],
      programSizeWords: progMem.length,
    };
  } catch (err) {
    if (err instanceof CompileError) {
      return { ok: false, error: err.message, errorLine: err.line, warnings: [] };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Sketch compilation failed.',
      warnings: [],
    };
  }
}
