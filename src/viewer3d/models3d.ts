import { getResistorBandDetails } from '@/parts/definitions/resistor';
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
  servoArm?: import('three').Object3D;
  buzzerRing?: import('three').Mesh;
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
): import('three').CanvasTexture {
  const w = opts.width ?? 256;
  const h = opts.height ?? 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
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
): import('three').CanvasTexture {
  const isFull = def.id === 'breadboard-full';
  const w = lite ? 640 : isFull ? 1536 : 1024;
  const h = lite ? 240 : 460;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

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
    const leadLen = isSeatedOnBreadboard ? 0.18 : Math.max(0.08, pinYLocal);
    const lead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, leadLen, 6),
      metalMat
    );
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
  group.add(selRing);
  anim.selectionRing = selRing;

  const errRing = makeOutline(0xf43f5e, 0.04);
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

  const kind = def.model3d?.kind ?? def.id;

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

  // 2. Axial Resistor with live 4-band / 5-band IEC Color Code
  if (kind === 'resistor') {
    const ohms = Number(part.props.resistance ?? 330);
    const tol = Number(part.props.tolerancePct ?? 5);
    const bandCount = Number(part.props.bandCount ?? 4) === 5 ? 5 : 4;
    const bands = getResistorBandDetails(ohms, tol, bandCount);

    const span = Math.max(2.0, width3D - 0.5);
    const bodyLen = span * 0.56;
    const bodyY = 0.42;

    const beigeMat = new THREE.MeshStandardMaterial({
      color: bandCount === 5 ? 0x60a5fa : 0xdcb98a,
      roughness: 0.52,
      metalness: 0.08,
    });

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, bodyLen, lite ? 8 : 14),
      beigeMat
    );
    core.rotation.z = Math.PI / 2;
    core.position.y = bodyY;
    group.add(core);

    // Bulbous end caps
    for (const s of [-1, 1]) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.275, lite ? 8 : 12, lite ? 6 : 10),
        beigeMat
      );
      bulb.position.set(s * (bodyLen / 2 - 0.12), bodyY, 0);
      group.add(bulb);
    }

    // Color bands across resistor body
    bands.forEach((b, idx) => {
      const t = bands.length === 5 ? -0.36 + idx * 0.175 : -0.32 + idx * 0.21;
      const bandMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.248, 0.248, 0.11, lite ? 8 : 14),
        new THREE.MeshStandardMaterial({ color: b.hex, roughness: 0.42, metalness: 0.1 })
      );
      bandMesh.rotation.z = Math.PI / 2;
      bandMesh.position.set(t * bodyLen, bodyY, 0);
      group.add(bandMesh);
    });

    // Horizontal lead wire & vertical legs
    const leadBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, width3D * 0.9, 6),
      metalMat
    );
    leadBar.rotation.z = Math.PI / 2;
    leadBar.position.y = bodyY;
    group.add(leadBar);

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, bodyY, 6), metalMat);
      leg.position.set(s * (width3D * 0.45), bodyY / 2, 0);
      group.add(leg);
    }
  }
  // 3. LED (plus RGB LED / UV LED) with translucent dome, real color & glow + smoke emitter
  else if (kind === 'led' || kind === 'rgb-led' || kind === 'rgb-led-ca' || kind === 'uv-led-395nm') {
    const colorKey = ((part.props.color as LedProps['color']) ?? (kind === 'uv-led-395nm' ? 'blue' : 'red'));
    const spec = LED_SPECS[colorKey] ?? LED_SPECS.red;
    const baseHex = new THREE.Color(spec.core).getHex();
    anim.ledBaseColorHex = baseHex;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.56, 0.16, lite ? 10 : 18),
      new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.3, transparent: true, opacity: 0.82 })
    );
    rim.position.y = 0.36;
    group.add(rim);

    const domeMat = new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: new THREE.Color(baseHex),
      emissiveIntensity: 0.1,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
    });
    anim.ledDomeMat = domeMat;

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.55, lite ? 10 : 18), domeMat);
    cyl.position.y = 0.68;
    group.add(cyl);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, lite ? 10 : 16, lite ? 8 : 12, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat
    );
    cap.position.y = 0.95;
    group.add(cap);

    const haloMat = new THREE.MeshBasicMaterial({
      color: baseHex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), haloMat);
    halo.position.y = 0.88;
    halo.visible = false;
    group.add(halo);
    anim.ledHalo = halo;
    anim.ledHaloMat = haloMat;

    // Two internal leads
    for (const s of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 6), metalMat);
      leg.position.set(s, 0.18, 0);
      group.add(leg);
    }

    // Smoke puffs (visible only when burned out!)
    const smokeGroup = new THREE.Group();
    smokeGroup.position.y = 1.2;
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
  // 4. Battery, AA Battery Holders, 18650, Coin Cell & USB Power
  else if (
    kind === 'battery' ||
    kind === 'battery-holder' ||
    kind === 'aa-battery-pack' ||
    kind === 'cell18650' ||
    kind === 'coin-cell' ||
    kind === 'usb-power'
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
    } else {
      const h = kind === 'usb-power' ? 0.52 : 1.05;
      const bodyColor = kind === 'battery' ? 0x1e2430 : kind === 'usb-power' ? 0x0f172a : 0x111827;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(width3D * 0.9, h, depth3D * 0.86),
        new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.62, metalness: 0.18 })
      );
      box.position.y = h / 2;
      group.add(box);

      if (kind === 'battery') {
        // Amber stripe + voltage label on 9V top
        const labelTex = makeLabelTexture(THREE, [`${part.props.voltage ?? 9}V CELL`, 'CircuitForge'], {
          bg: '#181c24',
          fg: '#fb923c',
          accent: '#f8fafc',
        });
        const cap = new THREE.Mesh(
          new THREE.PlaneGeometry(width3D * 0.84, depth3D * 0.78),
          new THREE.MeshBasicMaterial({ map: labelTex })
        );
        cap.rotation.x = -Math.PI / 2;
        cap.position.y = h + 0.01;
        group.add(cap);

        const posSnap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 6), goldPinMat);
        posSnap.position.set(width3D * 0.38, h + 0.1, -0.45);
        group.add(posSnap);
        const negSnap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 8), metalMat);
        negSnap.position.set(width3D * 0.38, h + 0.1, 0.45);
        group.add(negSnap);
      } else if (kind === 'usb-power') {
        const usbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 1.15), metalMat);
        usbPlug.position.set(-width3D * 0.45, 0.26, 0);
        group.add(usbPlug);
      } else {
        // Visible AA cylinders inside holder
        const cellCount = Number(part.props.cellCount ?? (kind === 'aa-battery-pack' ? 4 : 2));
        const rows = Math.min(4, Math.max(2, cellCount));
        for (let r = 0; r < rows; r++) {
          const zOff = ((r + 0.5) / rows - 0.5) * (depth3D * 0.72);
          const aa = new THREE.Mesh(
            new THREE.CylinderGeometry(0.26, 0.26, width3D * 0.8, 10),
            new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45 })
          );
          aa.rotation.z = Math.PI / 2;
          aa.position.set(0, h + 0.02, zOff);
          group.add(aa);
        }
      }
    }
  }
  // 5. Push Button
  else if (kind === 'push-button') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.76, 0.34, depth3D * 0.76),
      darkPlasticMat
    );
    base.position.y = 0.18;
    group.add(base);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.78, 0.06, depth3D * 0.78), metalMat);
    bezel.position.y = 0.36;
    group.add(bezel);
    const pressed = Boolean(part.props.pressed);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.58, pressed ? 0.16 : 0.28, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
    );
    cap.position.y = pressed ? 0.44 : 0.52;
    group.add(cap);
  }
  // 6. Slide, Toggle & DIP Switches
  else if (kind === 'slide-switch' || kind === 'toggle-switch' || kind === 'dip-switch') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.82, 0.38, depth3D * 0.75),
      kind === 'dip-switch'
        ? new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
        : darkPlasticMat
    );
    base.position.y = 0.2;
    group.add(base);

    const on =
      part.props.closed !== undefined
        ? Boolean(part.props.closed)
        : part.props.position !== undefined
          ? part.props.position === 'A'
          : true;
    if (kind === 'toggle-switch') {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.15, 6), metalMat);
      nut.position.y = 0.44;
      group.add(nut);
      const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 10), metalMat);
      bat.position.set(on ? 0.16 : -0.16, 0.75, 0);
      bat.rotation.z = on ? -0.35 : 0.35;
      group.add(bat);
    } else if (kind === 'slide-switch') {
      const knob = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.55), darkPlasticMat);
      knob.position.set(on ? 0.35 : -0.35, 0.5, 0);
      group.add(knob);
    } else {
      for (let i = 0; i < 4; i++) {
        const rocker = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.12, 0.38),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        rocker.position.set((-1.5 + i) * 0.5, 0.43, -0.12);
        group.add(rocker);
      }
    }
  }
  // 7. Potentiometer & Trimmer Pot
  else if (kind === 'potentiometer' || kind === 'trimmer-pot') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.75, 0.45, depth3D * 0.75),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 })
    );
    base.position.y = 0.24;
    group.add(base);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.22, 6), metalMat);
    collar.position.y = 0.56;
    group.add(collar);
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.72, 0.65, lite ? 12 : 20),
      darkPlasticMat
    );
    const posPct = Math.max(0, Math.min(100, Number(part.props.position ?? 50)));
    knob.rotation.y = ((posPct / 100) * 270 - 135) * (Math.PI / 180);
    knob.position.y = 0.98;
    const pointer = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.06, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
    );
    pointer.position.set(0, 0.34, -0.14);
    knob.add(pointer);
    group.add(knob);
  }
  // 8. Capacitors (Electrolytic & Ceramic Disc)
  else if (kind === 'capacitor' || kind === 'ceramic-capacitor' || kind === 'supercapacitor') {
    if (kind === 'ceramic-capacitor') {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 0.28, 16),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38 })
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.y = 0.68;
      group.add(disc);
    } else {
      const canMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.36, metalness: 0.25 });
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.35, lite ? 12 : 20), canMat);
      can.position.y = 0.78;
      group.add(can);
      // Aluminum vent top
      const topAl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.04, 16), metalMat);
      topAl.position.y = 1.46;
      group.add(topAl);
      // Negative polarity stripe band
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 1.24, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
      );
      stripe.position.set(0.64, 0.78, 0);
      group.add(stripe);
    }
  }
  // 9. Transistors (TO-92 D-shape)
  else if (
    kind === 'npn-transistor' ||
    kind === 'bc547' ||
    kind === 'transistor-2n2222' ||
    kind === 'transistor-2n3904' ||
    kind === 'transistor-2n3906'
  ) {
    const pkg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.65, 12, 1, false, 0, Math.PI),
      darkPlasticMat
    );
    pkg.position.y = 0.62;
    group.add(pkg);
    const flatBack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.65, 0.12), darkPlasticMat);
    flatBack.position.set(0, 0.62, 0);
    group.add(flatBack);
  }
  // 10. DIP ICs (555 Timer, L293D & standard DIPs)
  else if (kind === 'timer-555' || kind === 'l293d' || kind.startsWith('ic-')) {
    const icW = width3D * 0.74;
    const icD = depth3D * 0.76;
    const tex = makeLabelTexture(THREE, [def.name.split(' ')[0], part.partId.toUpperCase()], {
      bg: '#161b22',
      fg: '#e2e8f0',
      accent: '#fb923c',
      fontPx: 28,
    });
    const chip = new THREE.Mesh(new THREE.BoxGeometry(icW, 0.42, icD), darkPlasticMat);
    chip.position.y = 0.34;
    group.add(chip);
    const topPrint = new THREE.Mesh(
      new THREE.PlaneGeometry(icW * 0.9, icD * 0.8),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    topPrint.rotation.x = -Math.PI / 2;
    topPrint.position.y = 0.56;
    group.add(topPrint);
  }
  // 11. Arduino Uno R3
  else if (kind === 'arduino-uno') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D, 0.24, depth3D),
      new THREE.MeshStandardMaterial({ color: 0x0f4c5c, roughness: 0.55, metalness: 0.15 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);

    // Silver USB-B port & Black DC Barrel Jack on left edge
    const usb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 1.75), metalMat);
    usb.position.set(-width3D * 0.44, 0.78, -depth3D * 0.22);
    group.add(usb);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 1.35), darkPlasticMat);
    barrel.position.set(-width3D * 0.43, 0.72, depth3D * 0.28);
    group.add(barrel);

    // Black ATmega328P DIP-28 chip
    const mcuTex = makeLabelTexture(THREE, ['ATMEGA328P-PU', 'UNO R3'], {
      bg: '#111827',
      fg: '#e2e8f0',
      accent: '#fb923c',
      fontPx: 20,
    });
    const dip28 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 1.3), darkPlasticMat);
    dip28.position.set(1.8, 0.42, 1.1);
    group.add(dip28);
    const mcuTop = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 1.15),
      new THREE.MeshBasicMaterial({ map: mcuTex })
    );
    mcuTop.rotation.x = -Math.PI / 2;
    mcuTop.position.set(1.8, 0.61, 1.1);
    group.add(mcuTop);

    // Female header strips along top and bottom borders
    const headerTop = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.68, 0.42, 0.55), darkPlasticMat);
    headerTop.position.set(1.4, 0.44, -depth3D * 0.44);
    group.add(headerTop);
    const headerBot = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.62, 0.42, 0.55), darkPlasticMat);
    headerBot.position.set(1.8, 0.44, depth3D * 0.44);
    group.add(headerBot);

    // Built-in ON (green) & L / D13 (amber) SMD LEDs
    const onLedMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 0.1,
    });
    const onLed = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.25), onLedMat);
    onLed.position.set(3.4, 0.32, -1.6);
    group.add(onLed);
    anim.unoOnLedMat = onLedMat;

    const lLedMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0.05,
    });
    const lLed = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.25), lLedMat);
    lLed.position.set(-2.2, 0.32, -2.1);
    group.add(lLed);
    anim.unoD13LedMat = lLedMat;
  }
  // 12. Arduino Nano
  else if (kind === 'arduino-nano') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.86, 0.22, depth3D * 0.96),
      new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.5 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);
    const usb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.3), metalMat);
    usb.position.set(0, 0.46, -depth3D * 0.44);
    group.add(usb);
    const qfp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 1.6), darkPlasticMat);
    qfp.rotation.y = Math.PI / 4;
    qfp.position.set(0, 0.34, 0.4);
    group.add(qfp);
  }
  // 13. ESP32 DevKit
  else if (kind === 'esp32-devkit') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.88, 0.24, depth3D * 0.96),
      new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.58 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);
    const canTex = makeLabelTexture(THREE, ['ESP-WROOM-32', 'WiFi + BLE'], {
      bg: '#cbd5e1',
      fg: '#0f172a',
      accent: '#334155',
      fontPx: 20,
    });
    const rfCan = new THREE.Mesh(new THREE.BoxGeometry(width3D * 0.52, 0.52, 3.6), metalMat);
    rfCan.position.set(0, 0.48, -depth3D * 0.22);
    group.add(rfCan);
    const canTop = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.48, 3.4),
      new THREE.MeshBasicMaterial({ map: canTex })
    );
    canTop.rotation.x = -Math.PI / 2;
    canTop.position.set(0, 0.75, -depth3D * 0.22);
    group.add(canTop);
    const microUsb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.9), metalMat);
    microUsb.position.set(0, 0.38, depth3D * 0.45);
    group.add(microUsb);
  }
  // 14. Servo Motor (SG90 / MG996R) with animated rotating horn
  else if (kind === 'servo' || kind === 'servo-mg996r') {
    const isHeavy = kind === 'servo-mg996r';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.72, 1.45, depth3D * 0.72),
      new THREE.MeshStandardMaterial({
        color: isHeavy ? 0x1e293b : 0x0284c7,
        roughness: 0.38,
        transparent: !isHeavy,
        opacity: isHeavy ? 1 : 0.88,
      })
    );
    body.position.y = 0.74;
    group.add(body);
    const flange = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.92, 0.14, depth3D * 0.72),
      new THREE.MeshStandardMaterial({ color: isHeavy ? 0x111827 : 0x0369a1 })
    );
    flange.position.y = 1.05;
    group.add(flange);
    const gearbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 0.48, 16),
      new THREE.MeshStandardMaterial({ color: isHeavy ? 0x334155 : 0x0284c7 })
    );
    gearbox.position.set(0.65, 1.65, 0);
    group.add(gearbox);

    const hornPivot = new THREE.Group();
    hornPivot.position.set(0.65, 1.98, 0);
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
  // 15. DC Motor (with spinning propeller/rotor)
  else if (kind === 'dc-motor' || kind === 'hobby-gear-motor' || kind === 'vibration-motor') {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, width3D * 0.65, lite ? 12 : 20),
      metalMat
    );
    can.rotation.z = Math.PI / 2;
    can.position.y = 1.08;
    group.add(can);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.02, 0.55, 14),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(-width3D * 0.32, 1.08, 0);
    group.add(cap);

    const rotor = new THREE.Group();
    rotor.position.set(width3D * 0.38, 1.08, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 8), metalMat);
    shaft.rotation.z = Math.PI / 2;
    rotor.add(shaft);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.2, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.35 })
    );
    blade.position.x = 0.32;
    rotor.add(blade);
    group.add(rotor);
    anim.motorRotor = rotor;
  }
  // 16. Buzzer
  else if (kind === 'buzzer' || kind === 'passive-buzzer') {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(width3D * 0.44, width3D * 0.44, 0.95, lite ? 14 : 24),
      darkPlasticMat
    );
    can.position.y = 0.5;
    group.add(can);
    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0x090d16 })
    );
    hole.position.y = 0.98;
    group.add(hole);
    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(width3D * 0.48, width3D * 0.56, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
    );
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 1.02;
    pulseRing.visible = false;
    group.add(pulseRing);
    anim.buzzerRing = pulseRing;
  }
  // 17. OLED SSD1306 (with live text canvas!)
  else if (kind === 'oled-ssd1306' || kind === 'oled-ssd1306-128x32') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.92, 0.2, depth3D * 0.92),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);

    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 256;
    screenCanvas.height = 144;
    const screenCtx = screenCanvas.getContext('2d')!;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    anim.oledCtx = screenCtx;
    anim.oledTex = screenTex;

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.84, 0.16, depth3D * 0.65),
      darkPlasticMat
    );
    glass.position.set(0, 0.3, 0.45);
    group.add(glass);

    const displayFace = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.78, depth3D * 0.56),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    displayFace.rotation.x = -Math.PI / 2;
    displayFace.position.set(0, 0.39, 0.45);
    group.add(displayFace);
  }
  // 18. LCD 16x2 (with backlit 2-row live text!)
  else if (kind === 'lcd-16x2' || kind === 'lcd-16x2-i2c') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.96, 0.22, depth3D * 0.96),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
    );
    pcb.position.y = 0.14;
    group.add(pcb);

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.86, 0.48, depth3D * 0.66),
      darkPlasticMat
    );
    bezel.position.set(0, 0.44, 0.35);
    group.add(bezel);

    const lcdCanvas = document.createElement('canvas');
    lcdCanvas.width = 512;
    lcdCanvas.height = 192;
    const lcdCtx = lcdCanvas.getContext('2d')!;
    const lcdTex = new THREE.CanvasTexture(lcdCanvas);
    lcdTex.colorSpace = THREE.SRGBColorSpace;
    anim.lcdCtx = lcdCtx;
    anim.lcdTex = lcdTex;

    const lcdPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D * 0.76, depth3D * 0.5),
      new THREE.MeshBasicMaterial({ map: lcdTex })
    );
    lcdPlane.rotation.x = -Math.PI / 2;
    lcdPlane.position.set(0, 0.7, 0.35);
    group.add(lcdPlane);
  }
  // 19. HC-SR04 Ultrasonic Sensor (dual silver cylindrical cans!)
  else if (kind === 'ultrasonic-hcsr04' || kind === 'ultrasonic-jsn-sr04t') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(width3D * 0.94, 0.22, depth3D * 0.76),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 })
    );
    pcb.position.y = 0.18;
    group.add(pcb);

    for (const sx of [-1.75, 1.75]) {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 1.1, lite ? 12 : 22),
        metalMat
      );
      can.position.set(sx, 0.78, -0.2);
      group.add(can);

      const innerMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, 0.08, 16),
        darkPlasticMat
      );
      innerMesh.position.set(sx, 1.32, -0.2);
      group.add(innerMesh);
    }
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

  tagPickBody(group, part.instanceId);
  const pinMeshes = attachPartPins(THREE, group, layout, metalMat, goldPinMat, lite);
  return { group, anim, pinMeshes };
}
