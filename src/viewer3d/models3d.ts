import { formatResistanceLabel, getResistorBandDetails } from '@/parts/definitions/resistor';
import { formatCapacitorEiaCode } from '@/parts/definitions/capacitor';
import { LED_SPECS, LedProps } from '@/parts/definitions/led';
import { isBreadboardPartId } from '@/parts/definitions/breadboard';
import { PartDefinition } from '@/parts/types';
import { BREADBOARD_DECK_Y, PartLayout3D, SCENE_SCALE } from './circuit3dLayout';

export type ThreeModule = typeof import('three');

export interface Part3DAnimationTargets {
  ledDomeMat?: import('three').MeshStandardMaterial;
  ledHalo?: import('three').Mesh;
  ledHaloMat?: import('three').MeshBasicMaterial;
  ledBaseColorHex?: number;
  smokeGroup?: import('three').Group;
  motorRotor?: import('three').Object3D;
  fanRotor?: import('three').Object3D;
  servoArm?: import('three').Object3D;
  buzzerRing?: import('three').Mesh;
  resistorBodyMat?: import('three').MeshStandardMaterial;
  resistorBaseColorHex?: number;
  sevenSegMats?: Record<string, import('three').MeshStandardMaterial>;
  sevenSegBaseHex?: number;
  oledCtx?: CanvasRenderingContext2D;
  oledTex?: import('three').CanvasTexture;
  lastOledKey?: string;
  lcdCtx?: CanvasRenderingContext2D;
  lcdTex?: import('three').CanvasTexture;
  lastLcdKey?: string;
  unoD13LedMat?: import('three').MeshStandardMaterial;
  unoOnLedMat?: import('three').MeshStandardMaterial;
  selectionRing?: import('three').Object3D;
  errorRing?: import('three').Object3D;
}

export interface BuiltPart3D {
  group: import('three').Group;
  anim: Part3DAnimationTargets;
  pinMeshes: import('three').Object3D[];
}

const DIP_IC_IDS = new Set([
  'timer-555',
  'l293d',
  'lm358',
  'lm324',
  'lm393',
  'tl072',
  'hc595',
  'cd4017',
  'cd4511',
  'cd4051',
  'uln2003',
  'mcp3008',
  'pc817',
  'attiny85',
  'atmega328p-bare',
]);

const TO92_IDS = new Set([
  'npn-transistor',
  'bc547',
  'bc557',
  'transistor-2n2222',
  'transistor-2n3904',
  'transistor-2n3906',
  'mosfet-2n7000',
  'lm35',
  'tmp36',
  'ds18b20',
]);

const TO220_IDS = new Set([
  'irf540',
  'irfz44n',
  'irlz44n',
  'tip120',
  'lm7805',
  'lm7812',
  'lm317',
]);

const SPECIALIZED_3D_KINDS = new Set([
  'breadboard',
  'breadboard-full',
  'resistor',
  'led',
  'rgb-led',
  'rgb-led-ca',
  'uv-led-395nm',
  'battery',
  'battery-holder',
  'aa-battery-pack',
  'cell18650',
  'coin-cell',
  'usb-power',
  'usb-a-power',
  'usb-c-breakout',
  'push-button',
  'slide-switch',
  'toggle-switch',
  'dip-switch',
  'potentiometer',
  'trimmer-pot',
  'capacitor',
  'ceramic-capacitor',
  'supercapacitor',
  'to92',
  'to220',
  'dip-ic',
  'arduino-uno',
  'arduino-nano',
  'esp32-devkit',
  'servo',
  'servo-mg996r',
  'dc-motor',
  'hobby-gear-motor',
  'vibration-motor',
  'fan-12v-pwm',
  'buzzer',
  'passive-buzzer',
  'seven-segment',
  'oled-ssd1306',
  'oled-ssd1306-128x32',
  'lcd-16x2',
  'lcd-16x2-i2c',
  'ultrasonic-hcsr04',
  'ultrasonic-jsn-sr04t',
]);

/**
 * Resolves the canonical 3D builder kind for any part definition.
 * Honors `def.model3d.kind` first, then maps package families (`dip-ic`, `to92`, `to220`) or exact part ID.
 */
export function resolvePart3DModelKind(def: PartDefinition): string {
  const raw = def.model3d?.kind ?? def.id;
  if (raw === 'npn-transistor' || TO92_IDS.has(raw)) return 'to92';
  if (TO220_IDS.has(raw)) return 'to220';
  if (raw === 'oled-sh1106') return 'oled-ssd1306';
  if (raw === 'lcd-20x4-i2c' || raw === 'lcd-20x4-parallel') return 'lcd-16x2-i2c';
  if (raw === 'timer-555' || raw === 'l293d' || DIP_IC_IDS.has(raw) || raw.startsWith('ic-')) {
    return 'dip-ic';
  }
  return raw;
}

/**
 * Returns true if the part renders a dedicated procedural 3D model (or custom `model3d.build`)
 * instead of the clean generic labeled PCB box fallback.
 */
export function isSpecialized3DPart(def: PartDefinition): boolean {
  if (def.model3d?.build) return true;
  return SPECIALIZED_3D_KINDS.has(resolvePart3DModelKind(def));
}

function makeFallbackTexture(THREE: ThreeModule, hex = '#182230'): import('three').Texture {
  const c = new THREE.Color(hex);
  const data = new Uint8Array([
    Math.round(c.r * 255),
    Math.round(c.g * 255),
    Math.round(c.b * 255),
    255,
  ]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCanvas2D(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    return { canvas, ctx };
  } catch {
    return null;
  }
}

function makeLabelTexture(
  THREE: ThreeModule,
  lines: string[],
  opts: {
    width?: number;
    height?: number;
    bg?: string;
    fg?: string;
    accent?: string;
    fontPx?: number;
    border?: string;
  } = {}
): import('three').Texture {
  const w = opts.width ?? 256;
  const h = opts.height ?? 128;
  const surface = createCanvas2D(w, h);
  if (!surface) return makeFallbackTexture(THREE, opts.bg ?? '#182230');
  const { canvas, ctx } = surface;
  ctx.fillStyle = opts.bg ?? '#182230';
  ctx.fillRect(0, 0, w, h);
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  }
  ctx.fillStyle = opts.fg ?? '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontPx = opts.fontPx ?? 24;
  lines.forEach((line, idx) => {
    ctx.font =
      idx === 0
        ? `700 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`
        : `600 ${Math.max(14, Math.round(fontPx * 0.72))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    if (idx > 0 && opts.accent) ctx.fillStyle = opts.accent;
    const y = ((idx + 1) / (lines.length + 1)) * h;
    ctx.fillText(line.slice(0, 26), w / 2, y, w - 16);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBreadboardTopTexture(
  THREE: ThreeModule,
  def: PartDefinition,
  splitRails: boolean,
  lite: boolean
): import('three').Texture {
  const isFull = def.id === 'breadboard-full';
  const w = lite ? 640 : isFull ? 1536 : 1024;
  const h = lite ? 240 : 460;
  const surface = createCanvas2D(w, h);
  if (!surface) return makeFallbackTexture(THREE, '#f5f6f8');
  const { canvas, ctx } = surface;

  // Molded off-white ABS top face
  ctx.fillStyle = '#f5f6f8';
  ctx.fillRect(0, 0, w, h);

  const sx = w / def.width;
  const sy = h / def.height;

  // Outer chamfer frame border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(2, 3 * sx * 0.5);
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Subtle rail divider grooves separating power buses from terminal strips
  ctx.strokeStyle = '#d8dee8';
  ctx.lineWidth = Math.max(1.5, 2 * sy);
  for (const grooveY of [47, 183]) {
    ctx.beginPath();
    ctx.moveTo(10 * sx, grooveY * sy);
    ctx.lineTo((def.width - 10) * sx, grooveY * sy);
    ctx.stroke();
  }

  // Power rail stripes (+ red, - blue)
  const stripeStart = (isFull ? 34 : 28) * sx;
  const stripeEnd = (isFull ? 646 : 322) * sx;
  const mid = (def.width / 2) * sx;
  const splitGapHalf = 16 * sx;

  const drawStripe = (yPx: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, 2.2 * sy);
    ctx.beginPath();
    if (splitRails && isFull) {
      ctx.moveTo(stripeStart, yPx * sy);
      ctx.lineTo(mid - splitGapHalf, yPx * sy);
      ctx.moveTo(mid + splitGapHalf, yPx * sy);
      ctx.lineTo(stripeEnd, yPx * sy);
    } else {
      ctx.moveTo(stripeStart, yPx * sy);
      ctx.lineTo(stripeEnd, yPx * sy);
    }
    ctx.stroke();
  };

  drawStripe(12, '#dc2626');
  drawStripe(38, '#2563eb');
  drawStripe(192, '#dc2626');
  drawStripe(218, '#2563eb');

  // Crisp '+' and '−' polarity markers at rail ends (and center split on full split-rail boards)
  const markerFont = `700 ${Math.max(10, Math.round(9 * sy))}px ui-sans-serif, system-ui, sans-serif`;
  ctx.font = markerFont;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawPolarity = (yPx: number, symbol: string, color: string) => {
    ctx.fillStyle = color;
    ctx.fillText(symbol, (isFull ? 24 : 18) * sx, yPx * sy);
    ctx.fillText(symbol, (def.width - (isFull ? 24 : 18)) * sx, yPx * sy);
    if (splitRails && isFull) {
      ctx.fillText(symbol, mid - 8 * sx, yPx * sy);
      ctx.fillText(symbol, mid + 8 * sx, yPx * sy);
    }
  };

  drawPolarity(20, '+', '#dc2626');
  drawPolarity(30, '−', '#2563eb');
  drawPolarity(200, '+', '#dc2626');
  drawPolarity(210, '−', '#2563eb');

  // Center DIP divider ravine shading with top shadow & bottom highlight
  const gapX = 16 * sx;
  const gapW = (def.width - 32) * sx;
  const gapY = 107 * sy;
  const gapH = 16 * sy;
  ctx.fillStyle = '#dce2ea';
  ctx.fillRect(gapX, gapY, gapW, gapH);
  ctx.fillStyle = '#b6c0ce';
  ctx.fillRect(gapX, gapY, gapW, Math.max(2, 2.2 * sy));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(gapX, gapY + gapH - Math.max(1.5, 1.5 * sy), gapW, Math.max(1.5, 1.5 * sy));

  // Silkscreen row letters (a..e and f..j) on left & right margins
  const cols = isFull ? 63 : 30;
  const rowFontPx = Math.max(8, Math.round(7.4 * sy));
  ctx.font = `700 ${rowFontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillStyle = '#475569';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const topLetters = ['a', 'b', 'c', 'd', 'e'];
  const botLetters = ['f', 'g', 'h', 'i', 'j'];
  topLetters.forEach((ch, idx) => {
    const py = (60 + idx * 10) * sy;
    ctx.fillText(ch, 16 * sx, py);
    ctx.fillText(ch, (def.width - 16) * sx, py);
  });
  botLetters.forEach((ch, idx) => {
    const py = (130 + idx * 10) * sy;
    ctx.fillText(ch, 16 * sx, py);
    ctx.fillText(ch, (def.width - 16) * sx, py);
  });

  // Silkscreen column numbers (1, 5, 10, 15, ... plus final column)
  const colFontPx = Math.max(7, Math.round(6.2 * sy));
  ctx.font = `700 ${colFontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillStyle = '#64748b';
  for (let col = 1; col <= cols; col++) {
    if (col === 1 || col % 5 === 0 || col === cols) {
      const px = (30 + (col - 1) * 10) * sx;
      ctx.fillText(String(col), px, 51 * sy);
      ctx.fillText(String(col), px, 179.5 * sy);
    }
  }

  // Render exact chamfered square socket holes with metallic spring-clip rim + dark aperture
  const outerR = Math.max(2.1, 3.0 * Math.min(sx, sy));
  const clipR = Math.max(1.6, 2.2 * Math.min(sx, sy));
  const holeR = Math.max(1.2, 1.65 * Math.min(sx, sy));
  for (const pin of def.pins) {
    const px = pin.x * sx;
    const py = pin.y * sy;
    if (!lite) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px - outerR, py - outerR, outerR * 2, outerR * 2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px - clipR, py - clipR, clipR * 2, clipR * 2);
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px - holeR, py - holeR, holeR * 2, holeR * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = lite ? 1 : 4;
  tex.needsUpdate = true;
  return tex;
}

function attachPartPins(
  THREE: ThreeModule,
  group: import('three').Group,
  layout: PartLayout3D,
  metalMat: import('three').Material,
  pinRingMat: import('three').Material,
  isLite: boolean
): import('three').Object3D[] {
  const { part, def, isSeatedOnBreadboard } = layout;
  const cx2d = def.width / 2;
  const cy2d = def.height / 2;
  const pinMeshes: import('three').Object3D[] = [];
  const isBoard = isBreadboardPartId(part.partId);

  // For massive 400/830 breadboards, omit 830 individual picking meshes to keep 60fps; expose corner/bus proxy markers
  if (isBoard) {
    return pinMeshes;
  }

  const pinYLocal = isSeatedOnBreadboard ? 0.08 : layout.pins[def.pins[0]?.id ?? '']?.worldPos.y ?? 0.22;
  const geo = isLite
    ? new THREE.CylinderGeometry(0.11, 0.11, 0.08, 6)
    : new THREE.CylinderGeometry(0.12, 0.12, 0.09, 10);
  // Shared unit-height lead geometry scaled per pin cuts GPU BufferGeometry allocations by ~95%
  const leadGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 6);
  const leadLen = isSeatedOnBreadboard ? 0.18 : Math.max(0.08, pinYLocal);

  for (const pin of def.pins) {
    const lx = (pin.x - cx2d) * SCENE_SCALE;
    const lz = (pin.y - cy2d) * SCENE_SCALE;

    const mesh = new THREE.Mesh(geo, pin.electricalType === 'power' || pin.electricalType === 'ground' ? metalMat : pinRingMat);
    mesh.position.set(lx, pinYLocal, lz);
    mesh.userData = {
      pickKind: 'pin',
      partInstanceId: part.instanceId,
      pinId: pin.id,
      pinName: pin.name,
      electricalType: pin.electricalType,
    };
    group.add(mesh);
    pinMeshes.push(mesh);

    // Metallic lead going down to board hole or cutting mat
    const lead = new THREE.Mesh(leadGeo, metalMat);
    lead.scale.y = leadLen;
    lead.position.set(lx, pinYLocal - leadLen / 2, lz);
    group.add(lead);
  }

  return pinMeshes;
}

function tagPickBody(root: import('three').Object3D, partInstanceId: string): void {
  root.traverse((obj) => {
    if (!obj.userData?.pickKind) {
      obj.userData = {
        ...obj.userData,
        pickKind: 'part',
        partInstanceId,
      };
    }
  });
}

/**
 * Builds the procedural Three.js 3D representation for any CircuitForge component,
 * honoring custom `def.model3d.build` hooks first, then 20+ specialized part models,
 * then a crisp proportional PCB fallback so every one of 193+ parts renders accurately.
 */
export function buildPartMesh3D(
  THREE: ThreeModule,
  layout: PartLayout3D,
  opts: { lite: boolean }
): BuiltPart3D {
  const { part, def, width3D, depth3D, baseY, rotationYRad } = layout;
  const lite = opts.lite;

  const group = new THREE.Group();
  group.name = `part_${part.instanceId}`;
  group.position.set(layout.center.x, baseY, layout.center.z);
  group.rotation.y = rotationYRad;

  const anim: Part3DAnimationTargets = {};

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.28,
    metalness: 0.85,
  });
  const goldPinMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.32,
    metalness: 0.78,
  });
  const darkPlasticMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.68,
    metalness: 0.12,
  });

  // Selection / checker outlines around part base on the mat/board.
  // Rectangular perimeter frame for breadboards so it never overlaps adjacent parts/boards.
  const isBoardPart = isBreadboardPartId(part.partId);
  const makeOutline = (colorHex: number, yPos: number): import('three').Object3D => {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide });
    if (isBoardPart) {
      const frame = new THREE.Group();
      const pad = 0.22;
      const thick = 0.14;
      const hw = width3D / 2 + pad;
      const hd = depth3D / 2 + pad;
      const topBar = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 + thick, thick), mat);
      topBar.rotation.x = -Math.PI / 2;
      topBar.position.set(0, yPos, -hd);
      const botBar = topBar.clone();
      botBar.position.set(0, yPos, hd);
      const leftBar = new THREE.Mesh(new THREE.PlaneGeometry(thick, hd * 2 - thick), mat);
      leftBar.rotation.x = -Math.PI / 2;
      leftBar.position.set(-hw, yPos, 0);
      const rightBar = leftBar.clone();
      rightBar.position.set(hw, yPos, 0);
      frame.add(topBar, botBar, leftBar, rightBar);
      frame.visible = false;
      return frame;
    }
    const r = Math.max(width3D, depth3D) * 0.56;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.16, lite ? 16 : 32),
      mat
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = yPos;
    ring.visible = false;
    return ring;
  };

  const selRing = makeOutline(0xff7a3d, 0.03);
  selRing.traverse((o) => { o.userData.pickKind = 'fx'; });
  group.add(selRing);
  anim.selectionRing = selRing;

  const errRing = makeOutline(0xf43f5e, 0.04);
  errRing.traverse((o) => { o.userData.pickKind = 'fx'; });
  group.add(errRing);
  anim.errorRing = errRing;

  // Custom plugin 3D hook if provided directly in part definition
  if (def.model3d?.build) {
    const customGroup = def.model3d.build({ part, def, THREE, lite });
    group.add(customGroup);
    tagPickBody(group, part.instanceId);
    const pinMeshes = attachPartPins(THREE, group, layout, metalMat, goldPinMat, lite);
    return { group, anim, pinMeshes };
  }

  const kind = resolvePart3DModelKind(def);

  // 1. Half (400-pt) & Full (830-pt) Breadboards
  if (kind === 'breadboard' || kind === 'breadboard-full') {
    const split = Boolean(part.props?.splitRails);
    const tex = makeBreadboardTopTexture(THREE, def, split, lite);
    const backingH = 0.06;
    const bodyH = BREADBOARD_DECK_Y - backingH;

    // Classic yellow peel-off adhesive backing base
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.995, backingH, depth3D * 0.995),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72, metalness: 0.02 })
    );
    backing.position.y = backingH / 2;
    group.add(backing);

    // Molded ABS white chassis
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.62, metalness: 0.04 });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width3D, bodyH, depth3D),
      bodyMat
    );
    body.position.y = backingH + bodyH / 2;
    group.add(body);

    // Molded dovetail interlock tabs on right & top edges
    if (!lite) {
      const sideTabGeo = new THREE.BoxGeometry(0.18, 0.28, 0.45);
      for (const tz of [-depth3D * 0.26, depth3D * 0.26]) {
        const tab = new THREE.Mesh(sideTabGeo, bodyMat);
        tab.position.set(width3D / 2 + 0.08, backingH + bodyH * 0.48, tz);
        group.add(tab);
      }
      const topTabGeo = new THREE.BoxGeometry(0.45, 0.28, 0.18);
      for (const tx of [-width3D * 0.28, width3D * 0.28]) {
        const tab = new THREE.Mesh(topTabGeo, bodyMat);
        tab.position.set(tx, backingH + bodyH * 0.48, -depth3D / 2 - 0.08);
        group.add(tab);
      }
    }

    // Lit top deck plate with crisp socket holes, rails, polarity & silkscreen
    const topPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.998, depth3D * 0.998),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.04 })
    );
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.y = BREADBOARD_DECK_Y + 0.01;
    group.add(topPlate);

    tagPickBody(group, part.instanceId);
    return { group, anim, pinMeshes: [] };
  }

  // Helper for crisp PCB mounting holes (copper/white pad ring + dark drill hole)
  const addMountingHole = (hx: number, hy: number, hz: number, r = 0.28, ringColor = 0xe2e8f0) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.65, r, lite ? 8 : 14),
      new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(hx, hy, hz);
    group.add(ring);
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.62, lite ? 8 : 14),
      new THREE.MeshBasicMaterial({ color: 0x091319, side: THREE.DoubleSide })
    );
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(hx, hy + 0.002, hz);
    group.add(hole);
  };

  // 2. Axial Resistor with live 4-band / 5-band IEC 60062 Color Code & tolerance gap
  if (kind === 'resistor') {
    const ohms = Number(part.props.resistance ?? 330);
    const tol = Number(part.props.tolerancePct ?? 5);
    const bandCount = Number(part.props.bandCount ?? 4) === 5 ? 5 : 4;
    const bands = getResistorBandDetails(ohms, tol, bandCount);

    const bodyLen = Math.max(1.9, width3D * 0.56);
    const bodyY = 0.44;
    const baseHex = bandCount === 5 ? 0x60a5fa : 0xdcb98a;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: baseHex,
      roughness: 0.5,
      metalness: 0.06,
    });
    anim.resistorBodyMat = bodyMat;
    anim.resistorBaseColorHex = baseHex;

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, bodyLen, lite ? 8 : 16),
      bodyMat
    );
    core.rotation.z = Math.PI / 2;
    core.position.y = bodyY;
    group.add(core);

    // Bulbous dog-bone end caps
    for (const s of [-1, 1]) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, lite ? 8 : 14, lite ? 6 : 10),
        bodyMat
      );
      bulb.scale.set(0.85, 1, 1);
      bulb.position.set(s * (bodyLen / 2 - 0.06), bodyY, 0);
      group.add(bulb);
    }

    // Authentic IEC band spacing with wider tolerance gap on the right
    const positions = bandCount === 5
      ? [-0.36, -0.20, -0.04, 0.12, 0.32]
      : [-0.34, -0.16, 0.02, 0.30];
    bands.forEach((b, idx) => {
      const isMetallic = b.colorName === 'Gold' || b.colorName === 'Silver';
      const bandMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.249, 0.249, 0.105, lite ? 8 : 16),
        new THREE.MeshStandardMaterial({
          color: b.hex,
          roughness: isMetallic ? 0.26 : 0.42,
          metalness: isMetallic ? 0.68 : 0.08,
        })
      );
      bandMesh.rotation.z = Math.PI / 2;
      bandMesh.position.set((positions[idx] ?? 0) * bodyLen, bodyY, 0);
      bandMesh.userData.isResistorBand = true;
      group.add(bandMesh);
    });

    // Horizontal tinned wire & formed vertical leads reaching exact pins (±width3D/2)
    const leadBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, width3D, 6),
      metalMat
    );
    leadBar.rotation.z = Math.PI / 2;
    leadBar.position.y = bodyY;
    group.add(leadBar);

    for (const pin of def.pins) {
      const lx = (pin.x - def.width / 2) * SCENE_SCALE;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, bodyY, 6), metalMat);
      leg.position.set(lx, bodyY / 2, 0);
      group.add(leg);
    }
  }
  // 3. LED (plus RGB / UV LED) with translucent T-1¾ dome, cathode flat rim, internal leads & burnout smoke
  else if (kind === 'led' || kind === 'rgb-led' || kind === 'rgb-led-ca' || kind === 'uv-led-395nm') {
    const colorKey = ((part.props.color as LedProps['color']) ?? (kind === 'uv-led-395nm' ? 'blue' : 'red'));
    const spec = LED_SPECS[colorKey] ?? LED_SPECS.red;
    const baseHex = new THREE.Color(spec.core).getHex();
    anim.ledBaseColorHex = baseHex;

    const rimMat = new THREE.MeshStandardMaterial({
      color: baseHex,
      roughness: 0.28,
      transparent: true,
      opacity: 0.84,
    });
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.58, 0.16, lite ? 10 : 20),
      rimMat
    );
    rim.position.y = 0.36;
    group.add(rim);

    // Cathode (-) flat side notch marker on right (+X) flange edge
    const flatMark = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.17, 0.54),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 })
    );
    flatMark.position.set(0.53, 0.36, 0);
    group.add(flatMark);

    const domeMat = new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: new THREE.Color(baseHex),
      emissiveIntensity: 0.1,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
    });
    anim.ledDomeMat = domeMat;

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.56, lite ? 10 : 20), domeMat);
    cyl.position.y = 0.70;
    group.add(cyl);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, lite ? 10 : 18, lite ? 8 : 12, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat
    );
    cap.position.y = 0.98;
    group.add(cap);

    // Internal anode post & cathode reflector cup silhouettes visible through the translucent lens
    const anodePost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.06), metalMat);
    anodePost.position.set(-0.22, 0.62, 0);
    group.add(anodePost);
    const cathodeCup = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.08), metalMat);
    cathodeCup.position.set(0.16, 0.62, 0);
    group.add(cathodeCup);

    const haloMat = new THREE.MeshBasicMaterial({
      color: baseHex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.98, 12, 10), haloMat);
    halo.position.y = 0.90;
    halo.visible = false;
    halo.userData.pickKind = 'fx';
    group.add(halo);
    anim.ledHalo = halo;
    anim.ledHaloMat = haloMat;

    // Formed leads down to exact pin positions
    for (const pin of def.pins) {
      const lx = (pin.x - def.width / 2) * SCENE_SCALE;
      const lz = (pin.y - def.height / 2) * SCENE_SCALE;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 6), metalMat);
      leg.position.set(lx, 0.18, lz * 0.15);
      group.add(leg);
    }

    // Smoke puffs (visible only when burned out!)
    const smokeGroup = new THREE.Group();
    smokeGroup.position.y = 1.24;
    smokeGroup.visible = false;
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.24 + i * 0.07, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.48 - i * 0.1 })
      );
      puff.position.set((i - 1) * 0.16, i * 0.36, 0);
      smokeGroup.add(puff);
    }
    group.add(smokeGroup);
    anim.smokeGroup = smokeGroup;
  }
  // 4. Battery (9V PP3), AA Holders, 18650, Coin Cell & USB Power
  else if (
    kind === 'battery' ||
    kind === 'battery-holder' ||
    kind === 'aa-battery-pack' ||
    kind === 'cell18650' ||
    kind === 'coin-cell' ||
    kind === 'usb-power' ||
    kind === 'usb-a-power' ||
    kind === 'usb-c-breakout'
  ) {
    if (kind === 'cell18650') {
      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, width3D * 0.85, lite ? 12 : 20),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42 })
      );
      cell.rotation.z = Math.PI / 2;
      cell.position.y = 0.58;
      group.add(cell);
    } else if (kind === 'coin-cell') {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(width3D * 0.34, width3D * 0.34, 0.32, 18),
        metalMat
      );
      coin.position.y = 0.18;
      group.add(coin);
    } else if (kind === 'battery') {
      const h = 1.18;
      const bodyLen = width3D * 0.84;
      const bodyDep = depth3D * 0.84;

      // Gunmetal main body + warm copper positive cap band on right (+X)
      const mainBox = new THREE.Mesh(
        new THREE.BoxGeometry(bodyLen * 0.72, h, bodyDep),
        new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.58, metalness: 0.22 })
      );
      mainBox.position.set(-bodyLen * 0.18, h / 2, 0);
      group.add(mainBox);

      const copperBand = new THREE.Mesh(
        new THREE.BoxGeometry(bodyLen * 0.28, h, bodyDep),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.36, metalness: 0.55 })
      );
      copperBand.position.set(bodyLen * 0.32, h / 2, 0);
      group.add(copperBand);

      const labelTex = makeLabelTexture(THREE, [`${part.props.voltage ?? 9}V ALKALINE`, '+ / −'], {
        bg: '#181c24',
        fg: '#fb923c',
        accent: '#f8fafc',
        fontPx: 26,
      });
      const cap = new THREE.Mesh(
        new THREE.PlaneGeometry(bodyLen * 0.66, bodyDep * 0.82),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      cap.rotation.x = -Math.PI / 2;
      cap.position.set(-bodyLen * 0.18, h + 0.01, 0);
      group.add(cap);

      // Horizontal snap terminals protruding right (+X) aligned with pins (pos y=22, neg y=54)
      const posStud = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 6), goldPinMat);
      posStud.rotation.z = Math.PI / 2;
      posStud.position.set(bodyLen * 0.5 + 0.08, h * 0.52, -0.8);
      group.add(posStud);
      const negSnap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.34, 8), metalMat);
      negSnap.rotation.z = Math.PI / 2;
      negSnap.position.set(bodyLen * 0.5 + 0.06, h * 0.52, 0.8);
      group.add(negSnap);
    } else if (kind === 'usb-power' || kind === 'usb-a-power' || kind === 'usb-c-breakout') {
      const h = 0.52;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(width3D * 0.84, h, depth3D * 0.84),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.58, metalness: 0.16 })
      );
      box.position.y = h / 2;
      group.add(box);
      const usbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.44, 1.2), metalMat);
      usbPlug.position.set(-width3D * 0.42, 0.28, 0);
      group.add(usbPlug);
      const lbl = makeLabelTexture(THREE, ['USB 5V', 'POWER'], { bg: '#0f172a', fg: '#38bdf8', accent: '#f8fafc' });
      const top = new THREE.Mesh(new THREE.PlaneGeometry(width3D * 0.62, depth3D * 0.66), new THREE.MeshBasicMaterial({ map: lbl }));
      top.rotation.x = -Math.PI / 2;
      top.position.set(0.2, h + 0.01, 0);
      group.add(top);
    } else {
      // Open-top AA Battery Holder with side rails, cells & coil springs
      const cellCount = Number(part.props.cellCount ?? (kind === 'aa-battery-pack' ? 4 : 2));
      const rows = Math.min(4, Math.max(2, cellCount));
      const trayW = width3D * 0.86;
      const trayD = depth3D * 0.84;
      const floor = new THREE.Mesh(new THREE.BoxGeometry(trayW, 0.18, trayD), darkPlasticMat);
      floor.position.y = 0.09;
      group.add(floor);
      for (const sz of [-trayD / 2 + 0.08, trayD / 2 - 0.08]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(trayW, 0.78, 0.14), darkPlasticMat);
        wall.position.set(0, 0.39, sz);
        group.add(wall);
      }
      for (const sx of [-trayW / 2 + 0.08, trayW / 2 - 0.08]) {
        const end = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, trayD), darkPlasticMat);
        end.position.set(sx, 0.39, 0);
        group.add(end);
      }
      const aaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.42, metalness: 0.35 });
      const cellR = Math.min(0.32, (trayD - 0.45) / (rows * 2.2));
      for (let r = 0; r < rows; r++) {
        const zOff = ((r + 0.5) / rows - 0.5) * (trayD - 0.48);
        const aa = new THREE.Mesh(new THREE.CylinderGeometry(cellR, cellR, trayW - 0.55, 12), aaMat);
        aa.rotation.z = Math.PI / 2;
        aa.position.set(0, 0.18 + cellR, zOff);
        group.add(aa);
        const dir = r % 2 === 0 ? 1 : -1;
        const nub = new THREE.Mesh(new THREE.CylinderGeometry(cellR * 0.38, cellR * 0.38, 0.16, 8), metalMat);
        nub.rotation.z = Math.PI / 2;
        nub.position.set(dir * ((trayW - 0.46) / 2), 0.18 + cellR, zOff);
        group.add(nub);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(cellR + 0.008, cellR + 0.008, (trayW - 0.6) * 0.65, 12), darkPlasticMat);
        sleeve.rotation.z = Math.PI / 2;
        sleeve.position.set(-dir * 0.35, 0.18 + cellR, zOff);
        group.add(sleeve);
      }
      const redLead = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      redLead.rotation.z = Math.PI / 2;
      redLead.position.set(trayW / 2 + 0.25, 0.28, -0.65);
      group.add(redLead);
      const blkLead = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6), darkPlasticMat);
      blkLead.rotation.z = Math.PI / 2;
      blkLead.position.set(trayW / 2 + 0.25, 0.28, 0.65);
      group.add(blkLead);
    }
  }
  // 5. Push Button (6×6mm Omron B3F Tactile Switch)
  else if (kind === 'push-button') {
    const bw = width3D * 0.72;
    const bd = depth3D * 0.72;
    const base = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.36, bd), darkPlasticMat);
    base.position.y = 0.19;
    group.add(base);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(bw * 1.02, 0.06, bd * 1.02), metalMat);
    plate.position.y = 0.38;
    group.add(plate);
    // 4 corner stake rivets
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8), darkPlasticMat);
        rivet.position.set(sx * bw * 0.39, 0.40, sz * bd * 0.39);
        group.add(rivet);
      }
    }
    const pressed = Boolean(part.props.pressed);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.60, pressed ? 0.15 : 0.30, 18),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38 })
    );
    cap.position.y = pressed ? 0.45 : 0.54;
    group.add(cap);
    // 4 formed gull-wing pins extending left/right
    for (const pin of def.pins) {
      const px = (pin.x - def.width / 2) * SCENE_SCALE;
      const pz = (pin.y - def.height / 2) * SCENE_SCALE;
      const sideSign = pin.x < def.width / 2 ? -1 : 1;
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.22), metalMat);
      tab.position.set(px - sideSign * 0.24, 0.16, pz);
      group.add(tab);
    }
  }
  // 6. Slide, Toggle & DIP Switches
  else if (kind === 'slide-switch' || kind === 'toggle-switch' || kind === 'dip-switch') {
    const bw = width3D * 0.78;
    const bd = depth3D * 0.62;
    const shellColor = kind === 'dip-switch' ? 0xdc2626 : kind === 'slide-switch' ? 0x334155 : 0x1e2430;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.42, bd),
      new THREE.MeshStandardMaterial({ color: shellColor, roughness: 0.48, metalness: 0.16 })
    );
    base.position.set(0, 0.24, -0.18);
    group.add(base);

    if (kind === 'toggle-switch') {
      const closed = Boolean(part.props.closed ?? true);
      const plateTex = makeLabelTexture(THREE, ['NO  COM  NC'], {
        bg: '#1e2430',
        fg: '#fb923c',
        fontPx: 22,
      });
      const topLbl = new THREE.Mesh(
        new THREE.PlaneGeometry(bw * 0.88, bd * 0.76),
        new THREE.MeshBasicMaterial({ map: plateTex })
      );
      topLbl.rotation.x = -Math.PI / 2;
      topLbl.position.set(0, 0.46, -0.18);
      group.add(topLbl);
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 6), metalMat);
      nut.position.set(0, 0.50, -0.18);
      group.add(nut);
      const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.82, 12), metalMat);
      // closed=true throws toward left NO pin (-X), closed=false toward right NC pin (+X)
      bat.position.set(closed ? -0.22 : 0.22, 0.88, -0.18);
      bat.rotation.z = closed ? 0.38 : -0.38;
      group.add(bat);
    } else if (kind === 'slide-switch') {
      const isRight = part.props.position === 'right';
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(bw * 0.76, 0.08, bd * 0.46),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
      );
      slot.position.set(0, 0.45, -0.18);
      group.add(slot);
      const knob = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.38, bd * 0.62),
        new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.36 })
      );
      knob.position.set(isRight ? 0.52 : -0.52, 0.58, -0.18);
      knob.userData.isSlideKnob = true;
      group.add(knob);
    } else {
      for (let i = 0; i < 4; i++) {
        const rocker = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.12, 0.38),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        rocker.position.set((-1.5 + i) * 0.5, 0.47, -0.18);
        group.add(rocker);
      }
    }
    // Bottom solder lugs aligned to pins
    for (const pin of def.pins) {
      const lx = (pin.x - def.width / 2) * SCENE_SCALE;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.62), metalMat);
      lug.position.set(lx, 0.16, depth3D * 0.32);
      group.add(lug);
    }
  }
  // 7. Potentiometer (WH148) & Trimmer Pot
  else if (kind === 'potentiometer' || kind === 'trimmer-pot') {
    const potBase = new THREE.Mesh(
      new THREE.CylinderGeometry(width3D * 0.40, width3D * 0.40, 0.46, lite ? 12 : 20),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.46, metalness: 0.18 })
    );
    potBase.position.set(0, 0.25, -0.2);
    group.add(potBase);
    const wafer = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.66, 0.24, depth3D * 0.42),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62 })
    );
    wafer.position.set(0, 0.16, depth3D * 0.24);
    group.add(wafer);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.24, 6), metalMat);
    collar.position.set(0, 0.56, -0.2);
    group.add(collar);
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.70, 0.74, 0.68, lite ? 12 : 22),
      darkPlasticMat
    );
    const posPct = Math.max(0, Math.min(100, Number(part.props.position ?? 50)));
    knob.rotation.y = -((posPct / 100) * 270 - 135) * (Math.PI / 180);
    knob.position.set(0, 1.0, -0.2);
    const pointer = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.08, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
    );
    pointer.position.set(0, 0.35, -0.15);
    knob.add(pointer);
    group.add(knob);
    const valTex = makeLabelTexture(THREE, [formatResistanceLabel(Number(part.props.totalResistance ?? 10000))], {
      bg: '#92400e',
      fg: '#fef3c7',
      fontPx: 26,
    });
    const valPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.52, 0.55),
      new THREE.MeshBasicMaterial({ map: valTex })
    );
    valPlate.rotation.x = -Math.PI / 2;
    valPlate.position.set(0, 0.29, depth3D * 0.30);
    group.add(valPlate);
  }
  // 8. Capacitors (Electrolytic Can & Ochre Ceramic Disc with live EIA Code)
  else if (kind === 'capacitor' || kind === 'ceramic-capacitor' || kind === 'supercapacitor') {
    if (kind === 'ceramic-capacitor') {
      const nf = Number(part.props.capacitanceNf ?? 100);
      const rv = Number(part.props.ratedVoltage ?? 50);
      const eiaCode = formatCapacitorEiaCode(nf * 1000);
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.86, 0.86, 0.30, lite ? 12 : 20),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38 })
      );
      disc.rotation.x = -Math.PI / 2 + 0.32;
      disc.position.y = 0.88;
      group.add(disc);
      const codeTex = makeLabelTexture(THREE, [eiaCode, `${rv}V`], {
        bg: '#f59e0b',
        fg: '#0f172a',
        accent: '#451a03',
        fontPx: 44,
      });
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(0.68, lite ? 12 : 20),
        new THREE.MeshBasicMaterial({ map: codeTex })
      );
      face.rotation.x = -Math.PI / 2 + 0.32;
      face.position.set(0, 0.94, 0.16);
      group.add(face);
      for (const pin of def.pins) {
        const lx = (pin.x - def.width / 2) * SCENE_SCALE;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, Math.abs(lx) - 0.55, 6), metalMat);
        bar.rotation.z = Math.PI / 2;
        bar.position.set(Math.sign(lx) * (0.55 + (Math.abs(lx) - 0.55) / 2), 0.36, 0);
        group.add(bar);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 6), metalMat);
        leg.position.set(lx, 0.18, 0);
        group.add(leg);
      }
    } else {
      const capUf = Number(part.props.capacitanceUf ?? 100);
      const rv = Number(part.props.ratedVoltage ?? 16);
      const canMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.34, metalness: 0.28 });
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.48, lite ? 12 : 22), canMat);
      can.position.y = 0.84;
      group.add(can);
      const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 16), darkPlasticMat);
      bung.position.y = 0.14;
      group.add(bung);
      const topAl = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.70, 0.05, 18), metalMat);
      topAl.position.y = 1.60;
      group.add(topAl);
      // Stamped K-vent cross score lines on aluminum top
      for (const ang of [0, Math.PI / 2]) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.06), darkPlasticMat);
        vent.rotation.y = ang;
        vent.position.y = 1.63;
        group.add(vent);
      }
      // Negative (−) light-gray stripe along +X matching pin 'neg' (x=50)
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 1.38, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 })
      );
      stripe.position.set(0.68, 0.84, 0);
      group.add(stripe);
      const lbl = makeLabelTexture(THREE, [`${capUf}µF`, `${rv}V`], {
        bg: '#1e3a8a',
        fg: '#f8fafc',
        accent: '#cbd5e1',
        fontPx: 36,
      });
      const frontPrint = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.72),
        new THREE.MeshBasicMaterial({ map: lbl })
      );
      frontPrint.position.set(-0.08, 0.86, 0.77);
      group.add(frontPrint);
    }
  }
  // 9. Transistors — TO-92 D-shape & TO-220 heatsink tab
  else if (kind === 'to92') {
    const pkg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.82, lite ? 10 : 18, 1, false, Math.PI / 2, Math.PI),
      darkPlasticMat
    );
    pkg.position.y = 0.68;
    group.add(pkg);
    const flatFace = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.82, 0.22), darkPlasticMat);
    flatFace.position.set(0, 0.68, 0.06);
    group.add(flatFace);
    const shortName = def.id === 'npn-transistor' ? 'PN2222A' : def.name.split(' ')[0].toUpperCase();
    const faceTex = makeLabelTexture(THREE, [shortName, 'E  B  C'], {
      bg: '#181c24',
      fg: '#e2e8f0',
      accent: '#fb923c',
      fontPx: 26,
    });
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 0.68),
      new THREE.MeshBasicMaterial({ map: faceTex })
    );
    print.position.set(0, 0.68, 0.18);
    group.add(print);
    for (const pin of def.pins) {
      const lx = (pin.x - def.width / 2) * SCENE_SCALE;
      const lz = (pin.y - def.height / 2) * SCENE_SCALE;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), metalMat);
      leg.position.set(lx, 0.21, lz * 0.2);
      group.add(leg);
    }
  } else if (kind === 'to220') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.35, 0.62), darkPlasticMat);
    body.position.set(0, 0.88, 0);
    group.add(body);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.92, 0.14), metalMat);
    tab.position.set(0, 1.85, -0.24);
    group.add(tab);
    const tabHole = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 14),
      new THREE.MeshBasicMaterial({ color: 0x091319, side: THREE.DoubleSide })
    );
    tabHole.position.set(0, 1.94, -0.16);
    group.add(tabHole);
    const lbl = makeLabelTexture(THREE, [def.name.split(' ')[0].toUpperCase()], {
      bg: '#1e2430',
      fg: '#f8fafc',
      fontPx: 30,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.95), new THREE.MeshBasicMaterial({ map: lbl }));
    face.position.set(0, 0.9, 0.32);
    group.add(face);
  }
  // 10. DIP ICs (555 Timer, L293D, LM358, LM393, 74HC595, CD4017, ULN2003, etc.)
  else if (kind === 'dip-ic') {
    const icW = width3D * 0.72;
    const icD = depth3D * 0.82;
    const chipH = 0.44;
    const chip = new THREE.Mesh(new THREE.BoxGeometry(icW, chipH, icD), darkPlasticMat);
    chip.position.y = 0.34;
    group.add(chip);

    // Pin-1 half-moon orientation notch at top (-Z) edge
    const notch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 })
    );
    notch.position.set(0, 0.54, -icD / 2 + 0.06);
    group.add(notch);

    // Pin-1 dimple dot (top-left)
    const dot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    dot.position.set(-icW / 2 + 0.42, 0.57, -icD / 2 + 0.46);
    group.add(dot);

    const shortPart = def.bomSpec(part.props).partNumber?.split(' ')[0] ?? part.partId.toUpperCase();
    const tex = makeLabelTexture(THREE, [shortPart, def.name.split(' ')[0]], {
      width: icW >= icD ? 256 : 192,
      height: icW >= icD ? 128 : 256,
      bg: '#161b22',
      fg: '#e2e8f0',
      accent: '#fb923c',
      fontPx: 28,
    });
    const topPrint = new THREE.Mesh(
      new THREE.PlaneGeometry(icW * 0.88, icD * 0.72),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    topPrint.rotation.x = -Math.PI / 2;
    topPrint.position.set(0, 0.568, 0.12);
    group.add(topPrint);

    // Bent metallic DIP gull-wing leads connecting chip shoulders to every exact pin
    for (const pin of def.pins) {
      const px = (pin.x - def.width / 2) * SCENE_SCALE;
      const pz = (pin.y - def.height / 2) * SCENE_SCALE;
      if (pin.side === 'left' || pin.side === 'right') {
        const sign = pin.side === 'left' ? -1 : 1;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.2, Math.abs(px) - icW / 2 + 0.08), 0.08, 0.18), metalMat);
        arm.position.set(sign * (icW / 2 + (Math.abs(px) - icW / 2) / 2), 0.28, pz);
        group.add(arm);
      }
    }
  }
  // 11. Arduino Uno R3 (A000066 — exact 350×196 layout)
  else if (kind === 'arduino-uno') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D, 0.24, depth3D),
      new THREE.MeshStandardMaterial({ color: 0x0f4c5c, roughness: 0.52, metalness: 0.15 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);

    // 4 white-ringed corner mounting holes
    for (const [mx, mz] of [
      [-width3D * 0.44, -depth3D * 0.40],
      [width3D * 0.44, -depth3D * 0.40],
      [-width3D * 0.44, depth3D * 0.40],
      [width3D * 0.44, depth3D * 0.40],
    ]) {
      addMountingHole(mx, 0.268, mz, 0.28);
    }

    // Silkscreen badge
    const boardTex = makeLabelTexture(THREE, ['ARDUINO UNO R3', 'ATMEGA328P · 5V'], {
      bg: '#0f4c5c',
      fg: '#f8fafc',
      accent: '#fb923c',
      fontPx: 26,
    });
    const silk = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.2), new THREE.MeshBasicMaterial({ map: boardTex }));
    silk.rotation.x = -Math.PI / 2;
    silk.position.set(0.6, 0.265, -1.6);
    group.add(silk);

    // Left-edge USB-B port, DC barrel jack & red RESET button
    const usb = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 1.9), metalMat);
    usb.position.set(-width3D * 0.45, 0.82, -depth3D * 0.21);
    group.add(usb);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, 1.45), darkPlasticMat);
    barrel.position.set(-width3D * 0.44, 0.74, depth3D * 0.27);
    group.add(barrel);
    const rstBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.30, 0.95), metalMat);
    rstBase.position.set(-width3D * 0.39, 0.39, -depth3D * 0.42);
    group.add(rstBase);
    const rstBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.20, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    rstBtn.position.set(-width3D * 0.39, 0.56, -depth3D * 0.42);
    group.add(rstBtn);

    // 16U2 USB-serial QFN & 16MHz silver crystal
    const u16 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.1), darkPlasticMat);
    u16.position.set(-4.0, 0.33, -1.5);
    group.add(u16);
    const xtal = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.85, 10), metalMat);
    xtal.rotation.z = Math.PI / 2;
    xtal.position.set(-1.6, 0.36, 0.9);
    group.add(xtal);

    // Socketed ATMEGA328P-PU DIP-28 chip
    const socket = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 1.55), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 }));
    socket.position.set(1.9, 0.34, 1.25);
    group.add(socket);
    const mcuTex = makeLabelTexture(THREE, ['ATMEGA328P-PU', 'UNO R3 DIP-28'], {
      bg: '#111827',
      fg: '#e2e8f0',
      accent: '#fb923c',
      fontPx: 20,
    });
    const dip28 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 1.22), darkPlasticMat);
    dip28.position.set(1.9, 0.54, 1.25);
    group.add(dip28);
    const mcuTop = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 1.08), new THREE.MeshBasicMaterial({ map: mcuTex }));
    mcuTop.rotation.x = -Math.PI / 2;
    mcuTop.position.set(1.9, 0.71, 1.25);
    group.add(mcuTop);

    // Split top digital headers (SCL..D8 | D7..D0) & bottom headers (IOREF..VIN | A0..A5)
    for (const [cx, len, cz] of [
      [-2.2, 6.8, -depth3D * 0.46],
      [4.8, 5.4, -depth3D * 0.46],
      [-1.35, 4.9, depth3D * 0.46],
      [5.5, 4.1, depth3D * 0.46],
    ]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.44, 0.52), darkPlasticMat);
      strip.position.set(cx, 0.44, cz);
      group.add(strip);
    }

    // Right-edge 2×3 ICSP header block
    const icsp = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.40, 3.8), darkPlasticMat);
    icsp.position.set(width3D * 0.47, 0.42, 0.55);
    group.add(icsp);

    // Built-in ON (green) & L / D13 (amber) SMD LEDs
    const onLedMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 0.1,
    });
    const onLed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.26), onLedMat);
    onLed.position.set(4.5, 0.32, -2.5);
    group.add(onLed);
    anim.unoOnLedMat = onLedMat;

    const lLedMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0.05,
    });
    const lLed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.26), lLedMat);
    lLed.position.set(-2.3, 0.32, -2.6);
    group.add(lLed);
    anim.unoD13LedMat = lLedMat;
  }
  // 12. Arduino Nano V3 (exact 148×288 DIP-30 layout)
  else if (kind === 'arduino-nano') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.88, 0.22, depth3D * 0.96),
      new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.5 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);
    // Mini-USB at top (-Z)
    const usb = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.60, 1.45), metalMat);
    usb.position.set(0, 0.48, -depth3D * 0.44);
    group.add(usb);
    // 45° TQFP-32 ATmega328P MCU
    const qfp = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.26, 1.75), darkPlasticMat);
    qfp.rotation.y = Math.PI / 4;
    qfp.position.set(0, 0.34, 0.2);
    group.add(qfp);
    // Center reset switch
    const rst = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.65), metalMat);
    rst.position.set(0, 0.34, -2.5);
    group.add(rst);
    const rstDot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    rstDot.position.set(0, 0.48, -2.5);
    group.add(rstDot);
    // Dual 15-pin header rails & bottom 2×3 ICSP
    for (const sx of [-width3D * 0.41, width3D * 0.41]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.30, depth3D * 0.82), darkPlasticMat);
      rail.position.set(sx, 0.32, 0.2);
      group.add(rail);
    }
    const icsp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 1.0), darkPlasticMat);
    icsp.position.set(0, 0.38, depth3D * 0.40);
    group.add(icsp);
    const lbl = makeLabelTexture(THREE, ['NANO V3', 'ATMEGA328P'], {
      bg: '#164e63',
      fg: '#f8fafc',
      accent: '#fb923c',
      fontPx: 26,
    });
    const silk = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.3), new THREE.MeshBasicMaterial({ map: lbl }));
    silk.rotation.x = -Math.PI / 2;
    silk.position.set(0, 0.265, 2.8);
    group.add(silk);
  }
  // 13. ESP32 DevKit V1 (30-pin ESP-WROOM-32, exact 170×288)
  else if (kind === 'esp32-devkit') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.88, 0.24, depth3D * 0.96),
      new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.56 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);
    // PCB meander Wi-Fi antenna carrier at top (-Z)
    const antPad = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.54, 0.26, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 })
    );
    antPad.position.set(0, 0.32, -depth3D * 0.40);
    group.add(antPad);
    // Brushed RF Shield Can
    const canTex = makeLabelTexture(THREE, ['ESP-WROOM-32', 'Wi-Fi + BLE'], {
      bg: '#cbd5e1',
      fg: '#0f172a',
      accent: '#334155',
      fontPx: 20,
    });
    const rfCan = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.54, 0.54, 4.1), metalMat);
    rfCan.position.set(0, 0.50, -depth3D * 0.16);
    group.add(rfCan);
    const canTop = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.50, 3.8),
      new THREE.MeshBasicMaterial({ map: canTex })
    );
    canTop.rotation.x = -Math.PI / 2;
    canTop.position.set(0, 0.78, -depth3D * 0.16);
    group.add(canTop);
    // CP2102 USB-UART chip & AMS1117 regulator
    const cp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.20, 1.1), darkPlasticMat);
    cp.position.set(0, 0.33, 2.5);
    group.add(cp);
    const reg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.75), darkPlasticMat);
    reg.position.set(-1.3, 0.36, 4.1);
    group.add(reg);
    // Micro-USB port flanked by EN & BOOT micro switches
    const microUsb = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.44, 0.95), metalMat);
    microUsb.position.set(0, 0.40, depth3D * 0.45);
    group.add(microUsb);
    for (const bx of [-1.85, 1.85]) {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, 0.65), metalMat);
      btn.position.set(bx, 0.34, depth3D * 0.40);
      group.add(btn);
    }
    // Dual 15-pin header rails + red PWR LED
    for (const sx of [-width3D * 0.41, width3D * 0.41]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.30, depth3D * 0.82), darkPlasticMat);
      rail.position.set(sx, 0.32, 0.2);
      group.add(rail);
    }
    const pwrLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: new THREE.Color(0xef4444), emissiveIntensity: 0.6 })
    );
    pwrLed.position.set(1.35, 0.32, 3.8);
    group.add(pwrLed);
  }
  // 14. Servo Motor (SG90 / MG996R) with JR 3-wire ribbon & animated horn
  else if (kind === 'servo' || kind === 'servo-mg996r') {
    const isHeavy = kind === 'servo-mg996r';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.72, 1.48, depth3D * 0.72),
      new THREE.MeshStandardMaterial({
        color: isHeavy ? 0x1e293b : 0x0284c7,
        roughness: 0.38,
        transparent: !isHeavy,
        opacity: isHeavy ? 1 : 0.88,
      })
    );
    body.position.set(0.2, 0.75, 0);
    group.add(body);
    const flange = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.92, 0.16, depth3D * 0.72),
      new THREE.MeshStandardMaterial({ color: isHeavy ? 0x111827 : 0x0369a1 })
    );
    flange.position.set(0.2, 1.08, 0);
    group.add(flange);
    const gearbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.66, 0.48, 16),
      new THREE.MeshStandardMaterial({ color: isHeavy ? 0x334155 : 0x0284c7 })
    );
    gearbox.position.set(0.85, 1.66, 0);
    group.add(gearbox);

    // 3-wire flat JR/Futaba cable (Orange SIG, Red VCC, Brown GND) exiting left (-X)
    const wireSpecs = [
      { z: -0.75, color: 0xf97316 },
      { z: 0.25, color: 0xef4444 },
      { z: 1.25, color: 0x78350f },
    ];
    for (const ws of wireSpecs) {
      const lead = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.16, 0.22),
        new THREE.MeshStandardMaterial({ color: ws.color, roughness: 0.5 })
      );
      lead.position.set(-width3D * 0.36, 0.26, ws.z * 0.65);
      group.add(lead);
    }

    const hornPivot = new THREE.Group();
    hornPivot.position.set(0.85, 2.00, 0);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.14, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    arm.position.set(0.65, 0, 0);
    hornPivot.add(arm);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12), metalMat);
    hornPivot.add(screw);
    group.add(hornPivot);
    anim.servoArm = hornPivot;
  }
  // 15. DC Motor (FA-130RA brushed hobby motor with copper tabs & spinning rotor)
  else if (kind === 'dc-motor' || kind === 'hobby-gear-motor' || kind === 'vibration-motor') {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 1.08, width3D * 0.64, lite ? 12 : 20),
      metalMat
    );
    can.rotation.z = Math.PI / 2;
    can.position.y = 1.12;
    group.add(can);
    const endbell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.04, 1.04, 0.56, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.48 })
    );
    endbell.rotation.z = Math.PI / 2;
    endbell.position.set(-width3D * 0.33, 1.12, 0);
    group.add(endbell);
    // Two copper solder tab terminals exiting left toward M+ / M-
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.78 });
    for (const tz of [-0.6, 0.6]) {
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.28), copperMat);
      tab.position.set(-width3D * 0.44, 0.75, tz);
      group.add(tab);
    }

    const rotor = new THREE.Group();
    rotor.position.set(width3D * 0.36, 1.12, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 8), metalMat);
    shaft.rotation.z = Math.PI / 2;
    rotor.add(shaft);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.25, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.34 })
    );
    blade.position.x = 0.34;
    rotor.add(blade);
    group.add(rotor);
    anim.motorRotor = rotor;
  }
  // 16. Buzzer (TMB12A05 active piezo transducer)
  else if (kind === 'buzzer' || kind === 'passive-buzzer') {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(width3D * 0.44, width3D * 0.44, 0.98, lite ? 14 : 24),
      darkPlasticMat
    );
    can.position.y = 0.50;
    group.add(can);
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(0.32, width3D * 0.42, lite ? 14 : 24),
      new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 1.00;
    group.add(rim);
    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.30, 0.06, 14),
      new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.35, metalness: 0.65 })
    );
    hole.position.y = 0.98;
    group.add(hole);
    // Polarity (+) badge above left positive lead
    const plusTex = makeLabelTexture(THREE, ['+'], { bg: '#1e2430', fg: '#fb923c', fontPx: 72 });
    const plus = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({ map: plusTex }));
    plus.rotation.x = -Math.PI / 2;
    plus.position.set(-0.78, 1.01, -0.15);
    group.add(plus);

    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(width3D * 0.48, width3D * 0.56, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
    );
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 1.03;
    pulseRing.visible = false;
    pulseRing.userData.pickKind = 'fx';
    group.add(pulseRing);
    anim.buzzerRing = pulseRing;
  }
  // 16b. 12V 4-Pin PWM Brushless Cooling Fan with 7-blade spinning turbine rotor
  else if (kind === 'fan-12v-pwm') {
    const fw = width3D * 0.90;
    const fd = depth3D * 0.88;
    const shroud = new THREE.Mesh(
      new THREE.BoxGeometry(fw, 0.52, fd),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58, metalness: 0.14 })
    );
    shroud.position.y = 0.28;
    group.add(shroud);

    const cavityR = Math.min(fw, fd) * 0.41;
    const cavity = new THREE.Mesh(
      new THREE.CylinderGeometry(cavityR, cavityR, 0.54, lite ? 14 : 24),
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 })
    );
    cavity.position.y = 0.29;
    group.add(cavity);

    for (const [mx, mz] of [
      [-fw * 0.40, -fd * 0.38],
      [fw * 0.40, -fd * 0.38],
      [-fw * 0.40, fd * 0.38],
      [fw * 0.40, fd * 0.38],
    ]) {
      addMountingHole(mx, 0.548, mz, 0.22, 0x94a3b8);
    }

    const fanRotor = new THREE.Group();
    fanRotor.position.y = 0.48;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(cavityR * 0.30, cavityR * 0.30, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.25 })
    );
    fanRotor.add(hub);
    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(cavityR * 0.16, cavityR * 0.16, 0.25, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38 })
    );
    fanRotor.add(hubCap);

    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.18 });
    const bladeCount = 7;
    for (let i = 0; i < bladeCount; i++) {
      const holder = new THREE.Group();
      holder.rotation.y = (i / bladeCount) * Math.PI * 2;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(cavityR * 0.64, 0.05, 0.36),
        bladeMat
      );
      blade.position.set(cavityR * 0.58, 0.02, 0);
      blade.rotation.x = 0.42;
      holder.add(blade);
      fanRotor.add(holder);
    }
    group.add(fanRotor);
    anim.fanRotor = fanRotor;
  }
  // 16c. 7-Segment LED Display (5161AS Common-Cathode 10-pin DIP with live segments a..g + dp)
  else if (kind === 'seven-segment') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.72, 0.58, depth3D * 0.88),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.52 })
    );
    body.position.y = 0.32;
    group.add(body);

    const colorStr = String(part.props.color ?? 'red');
    const segHex = colorStr === 'green' ? 0x22c55e : colorStr === 'amber' ? 0xf59e0b : 0xef4444;
    anim.sevenSegBaseHex = segHex;
    const mats: Record<string, import('three').MeshStandardMaterial> = {};

    const makeBar = (id: string, x: number, z: number, w: number, d: number) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x2a1e24,
        emissive: new THREE.Color(segHex),
        emissiveIntensity: 0.03,
        roughness: 0.35,
      });
      mats[id] = mat;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat);
      mesh.position.set(x, 0.625, z);
      group.add(mesh);
    };

    // Classic 7-segment figure-8 geometry centered on top face
    const ox = -0.18;
    makeBar('a', ox, -1.65, 1.35, 0.28);
    makeBar('b', ox + 0.72, -0.88, 0.28, 1.25);
    makeBar('c', ox + 0.72, 0.72, 0.28, 1.25);
    makeBar('d', ox, 1.50, 1.35, 0.28);
    makeBar('e', ox - 0.72, 0.72, 0.28, 1.25);
    makeBar('f', ox - 0.72, -0.88, 0.28, 1.25);
    makeBar('g', ox, -0.08, 1.35, 0.28);

    const dpMat = new THREE.MeshStandardMaterial({
      color: 0x2a1e24,
      emissive: new THREE.Color(segHex),
      emissiveIntensity: 0.03,
      roughness: 0.35,
    });
    mats.dp = dpMat;
    const dpMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), dpMat);
    dpMesh.position.set(ox + 1.38, 0.625, 1.52);
    group.add(dpMesh);
    anim.sevenSegMats = mats;
  }
  // 17. OLED SSD1306 (0.96" I2C with mounting holes, flex ribbon & live text canvas)
  else if (kind === 'oled-ssd1306' || kind === 'oled-ssd1306-128x32') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.94, 0.22, depth3D * 0.94),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.44 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);

    for (const [mx, mz] of [
      [-width3D * 0.41, -depth3D * 0.39],
      [width3D * 0.41, -depth3D * 0.39],
      [-width3D * 0.41, depth3D * 0.39],
      [width3D * 0.41, depth3D * 0.39],
    ]) {
      addMountingHole(mx, 0.258, mz, 0.24, 0xfbbf24);
    }

    const header = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 0.50), darkPlasticMat);
    header.position.set(0, 0.40, -depth3D * 0.42);
    group.add(header);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.86, 0.18, depth3D * 0.62), darkPlasticMat);
    glass.position.set(0, 0.32, 0.32);
    group.add(glass);

    // Amber polyimide flex cable exiting bottom edge
    const flex = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.42, 0.08, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })
    );
    flex.position.set(0, 0.28, depth3D * 0.34);
    group.add(flex);

    const surface = createCanvas2D(256, 144);
    const screenTex = surface
      ? new THREE.CanvasTexture(surface.canvas)
      : makeFallbackTexture(THREE, '#050b16');
    screenTex.colorSpace = THREE.SRGBColorSpace;
    if (surface && screenTex instanceof THREE.CanvasTexture) {
      anim.oledCtx = surface.ctx;
      anim.oledTex = screenTex;
    }

    const displayFace = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.78, depth3D * 0.54),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    displayFace.rotation.x = -Math.PI / 2;
    displayFace.position.set(0, 0.42, 0.32);
    group.add(displayFace);
  }
  // 18. LCD 16x2 (HD44780 with 16-pin header, mounting holes & backlit 2-row live text)
  else if (kind === 'lcd-16x2' || kind === 'lcd-16x2-i2c') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.96, 0.24, depth3D * 0.96),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.48 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);

    for (const [mx, mz] of [
      [-width3D * 0.44, -depth3D * 0.40],
      [width3D * 0.44, -depth3D * 0.40],
      [-width3D * 0.44, depth3D * 0.40],
      [width3D * 0.44, depth3D * 0.40],
    ]) {
      addMountingHole(mx, 0.268, mz, 0.26, 0xfbbf24);
    }

    const header16 = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.84, 0.38, 0.48), darkPlasticMat);
    header16.position.set(0, 0.40, -depth3D * 0.43);
    group.add(header16);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.86, 0.52, depth3D * 0.66), darkPlasticMat);
    bezel.position.set(0, 0.46, 0.35);
    group.add(bezel);

    const surface = createCanvas2D(512, 192);
    const lcdTex = surface
      ? new THREE.CanvasTexture(surface.canvas)
      : makeFallbackTexture(THREE, '#7bc634');
    lcdTex.colorSpace = THREE.SRGBColorSpace;
    if (surface && lcdTex instanceof THREE.CanvasTexture) {
      anim.lcdCtx = surface.ctx;
      anim.lcdTex = lcdTex;
    }

    const lcdPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.78, depth3D * 0.50),
      new THREE.MeshBasicMaterial({ map: lcdTex })
    );
    lcdPlane.rotation.x = -Math.PI / 2;
    lcdPlane.position.set(0, 0.73, 0.35);
    group.add(lcdPlane);
  }
  // 19. HC-SR04 Ultrasonic Sensor (dual spun-aluminum T/R cans, crystal & 4-pin header)
  else if (kind === 'ultrasonic-hcsr04' || kind === 'ultrasonic-jsn-sr04t') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.94, 0.22, depth3D * 0.78),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.46 })
    );
    pcb.position.y = 0.18;
    group.add(pcb);

    for (const [mx, mz] of [
      [-width3D * 0.42, -depth3D * 0.30],
      [width3D * 0.42, -depth3D * 0.30],
      [-width3D * 0.42, depth3D * 0.30],
      [width3D * 0.42, depth3D * 0.30],
    ]) {
      addMountingHole(mx, 0.298, mz, 0.22, 0xe2e8f0);
    }

    // Dual ultrasonic transducer cans (T & R) with chamfer rim & dark acoustic mesh
    for (const sx of [-1.72, 1.72]) {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(1.06, 1.06, 1.12, lite ? 12 : 24),
        metalMat
      );
      can.position.set(sx, 0.80, -0.22);
      group.add(can);

      const innerMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.78, 0.78, 0.08, 18),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 })
      );
      innerMesh.position.set(sx, 1.34, -0.22);
      group.add(innerMesh);
    }

    // Center 4.000 MHz silver oval crystal between cans + T/R/HC-SR04 silkscreen
    const xtal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.86, 10), metalMat);
    xtal.rotation.z = Math.PI / 2;
    xtal.position.set(0, 0.36, 0.65);
    group.add(xtal);
    const lbl = makeLabelTexture(THREE, ['T   HC-SR04   R'], {
      bg: '#1d4ed8',
      fg: '#f8fafc',
      fontPx: 28,
    });
    const silk = new THREE.Mesh(new THREE.PlaneGeometry(width3D * 0.76, 0.56), new THREE.MeshBasicMaterial({ map: lbl }));
    silk.rotation.x = -Math.PI / 2;
    silk.position.set(0, 0.296, 1.18);
    group.add(silk);

    const header4 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 0.50), darkPlasticMat);
    header4.position.set(0, 0.36, depth3D * 0.42);
    group.add(header4);
  }
  // 20. Generic Clean Fallback for All Remaining Parts
  else {
    const h = def.model3d?.height ?? (def.category === 'brain' ? 0.32 : 0.42);
    const bodyHex =
      def.model3d?.bodyColor ??
      (def.category === 'brain'
        ? '#172542'
        : def.category === 'input'
        ? '#1e3a5f'
        : def.category === 'output'
        ? '#3b1c2a'
        : def.category === 'ic'
        ? '#1e2430'
        : def.category === 'power'
        ? '#33291a'
        : '#273244');
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.88, h, depth3D * 0.86),
      new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.56, metalness: 0.16 })
    );
    body.position.y = h / 2 + 0.04;
    group.add(body);

    const tex = makeLabelTexture(THREE, [def.name, def.id.toUpperCase()], {
      bg: bodyHex,
      fg: '#f8fafc',
      accent: '#fb923c',
      border: '#0f172a',
      fontPx: 22,
    });
    const topLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.82, depth3D * 0.78),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    topLabel.rotation.x = -Math.PI / 2;
    topLabel.position.y = h + 0.05;
    group.add(topLabel);
  }

  // Attach a universal burnout/overheat smoke emitter to every non-breadboard component
  if (!anim.smokeGroup) {
    const smokeGroup = new THREE.Group();
    smokeGroup.position.y = def.category === 'brain' ? 0.95 : 1.05;
    smokeGroup.visible = false;
    smokeGroup.userData.pickKind = 'fx';
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.26 + i * 0.08, 8, 6),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0x64748b : 0x475569,
          transparent: true,
          opacity: 0.50 - i * 0.11,
        })
      );
      puff.position.set((i - 1) * 0.18, i * 0.36, 0);
      puff.userData.pickKind = 'fx';
      smokeGroup.add(puff);
    }
    group.add(smokeGroup);
    anim.smokeGroup = smokeGroup;
  } else {
    anim.smokeGroup.traverse((o) => { o.userData.pickKind = 'fx'; });
  }

  tagPickBody(group, part.instanceId);
  const pinMeshes = attachPartPins(THREE, group, layout, metalMat, goldPinMat, lite);
  return { group, anim, pinMeshes };
}
