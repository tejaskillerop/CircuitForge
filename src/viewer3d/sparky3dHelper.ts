import { drawSparkyScreenCanvas, SparkyFaceId } from '@/components/sparky/sparkyFaces';
import type { ThreeModule } from './models3d';

export interface Sparky3DGuideHandle {
  group: import('three').Group;
  pointerBeam: import('three').Line;
  pointerTip: import('three').Mesh;
  update: (opts: {
    simTimeSec: number;
    face: SparkyFaceId;
    anchorPos: { x: number; z: number };
    targetPos: { x: number; y: number; z: number } | null;
    isError: boolean;
    reducedMotion?: boolean;
  }) => void;
  dispose: () => void;
}

const BEAM_SEGMENTS = 18;

function createFaceTexture(THREE: ThreeModule): {
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  tex: import('three').Texture;
} {
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 176;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        drawSparkyScreenCanvas(ctx, 256, 176, { faceId: 'happy' });
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return { canvas, ctx, tex };
      }
    } catch {
      // Fallback below for headless/SSR test environments
    }
  }
  const data = new Uint8Array([18, 22, 28, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return { canvas: null, ctx: null, tex };
}

/**
 * Creates a lightweight 3D Sparky workbench companion standing on the cutting mat
 * beside the circuit, glancing and pointing smoothly at a selected or warning part
 * with zero per-frame allocations and full click-passthrough (`pickKind: 'fx'`).
 */
export function createSparky3DGuide(THREE: ThreeModule): Sparky3DGuideHandle {
  const group = new THREE.Group();
  group.name = 'sparky_3d_guide';

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2d3138, roughness: 0.76, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x6b727d, roughness: 0.55, metalness: 0.15 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xff7a3d, roughness: 0.4 });

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 1.05, 14), bodyMat);
  torso.position.y = 0.72;
  group.add(torso);

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.42, 10);
  for (const sx of [-0.3, 0.3]) {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(sx, 0.22, 0);
    group.add(leg);
  }

  // Head squircle & black visor screen with crisp glowing yellow Sparky face texture
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.88;
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.32, 1.15), bodyMat);
  headPivot.add(helmet);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.04, 0.14), rimMat);
  bezel.position.z = 0.56;
  headPivot.add(bezel);

  const { ctx: faceCtx, tex: faceTex } = createFaceTexture(THREE);
  const visorMat = new THREE.MeshBasicMaterial({ map: faceTex });
  const visor = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.92), visorMat);
  visor.position.z = 0.64;
  headPivot.add(visor);

  // Two tiny antenna nubs + ear cups (shared geometries)
  const antGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.32, 8);
  const tipGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const earGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10);
  for (const sx of [-0.52, 0.52]) {
    const ant = new THREE.Mesh(antGeo, rimMat);
    ant.position.set(sx, 0.76, 0);
    headPivot.add(ant);
    const tip = new THREE.Mesh(tipGeo, orangeMat);
    tip.position.set(sx, 0.94, 0);
    headPivot.add(tip);
  }
  for (const sx of [-0.95, 0.95]) {
    const ear = new THREE.Mesh(earGeo, rimMat);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(sx, 0, 0);
    headPivot.add(ear);
  }
  group.add(headPivot);

  // Pointing arm pivots
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.26), bodyMat);
  rightArm.position.set(0.95, 0.88, 0.16);
  group.add(rightArm);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.26), bodyMat);
  leftArm.position.set(-0.95, 0.82, 0);
  group.add(leftArm);

  // Pre-allocated parabolic pointer beam (zero per-frame BufferAttribute allocations)
  const beamPositions = new Float32Array(BEAM_SEGMENTS * 3);
  const beamGeo = new THREE.BufferGeometry();
  const beamAttr = new THREE.BufferAttribute(beamPositions, 3);
  beamGeo.setAttribute('position', beamAttr);
  const beamMat = new THREE.LineBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.82 });
  const pointerBeam = new THREE.Line(beamGeo, beamMat);
  pointerBeam.name = 'sparky_3d_pointer_beam';
  pointerBeam.visible = false;

  // Floating glowing inverted cone marker hovering over the targeted part or pin
  const pointerTipGeo = new THREE.ConeGeometry(0.20, 0.40, 8);
  const pointerTipMat = new THREE.MeshBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.9 });
  const pointerTip = new THREE.Mesh(pointerTipGeo, pointerTipMat);
  pointerTip.name = 'sparky_3d_pointer_tip';
  pointerTip.rotation.x = Math.PI; // point downward toward target
  pointerTip.visible = false;

  // Guarantee Sparky and all pointer FX never intercept clicks on pins, wires, or parts
  group.traverse((o) => {
    o.userData.pickKind = 'fx';
  });
  pointerBeam.userData.pickKind = 'fx';
  pointerTip.userData.pickKind = 'fx';

  let lastFace: SparkyFaceId | null = null;

  return {
    group,
    pointerBeam,
    pointerTip,
    update: ({ simTimeSec, face, anchorPos, targetPos, isError, reducedMotion = false }) => {
      group.position.set(anchorPos.x, 0, anchorPos.z);

      if (faceCtx && face !== lastFace) {
        drawSparkyScreenCanvas(faceCtx, 256, 176, { faceId: face });
        faceTex.needsUpdate = true;
        lastFace = face;
      }

      if (targetPos) {
        const dx = targetPos.x - anchorPos.x;
        const dz = targetPos.z - anchorPos.z;
        group.rotation.y = Math.atan2(dx, dz);
        rightArm.rotation.x = -1.1;
        rightArm.rotation.z = -0.2;

        const accentHex = isError ? 0xf43f5e : 0xff7a3d;
        beamMat.color.setHex(accentHex);
        pointerTipMat.color.setHex(accentHex);

        const startX = anchorPos.x;
        const startY = 1.38;
        const startZ = anchorPos.z;
        const endX = targetPos.x;
        const endY = targetPos.y + 0.72;
        const endZ = targetPos.z;
        const dist = Math.hypot(endX - startX, endZ - startZ);
        const arcHeight = Math.min(4.2, Math.max(1.1, dist * 0.16));

        for (let i = 0; i < BEAM_SEGMENTS; i++) {
          const t = i / (BEAM_SEGMENTS - 1);
          const idx = i * 3;
          beamPositions[idx] = startX + (endX - startX) * t;
          beamPositions[idx + 1] =
            startY + (endY - startY) * t + Math.sin(t * Math.PI) * arcHeight;
          beamPositions[idx + 2] = startZ + (endZ - startZ) * t;
        }
        beamAttr.needsUpdate = true;
        beamGeo.computeBoundingSphere();
        pointerBeam.visible = true;

        const hoverOffset = reducedMotion ? 0 : Math.sin(simTimeSec * 4.5) * 0.12;
        pointerTip.position.set(endX, endY + 0.34 + hoverOffset, endZ);
        pointerTip.visible = true;
      } else {
        group.rotation.y = reducedMotion ? -0.35 : -0.35 + Math.sin(simTimeSec * 0.7) * 0.14;
        rightArm.rotation.x = reducedMotion ? 0 : Math.sin(simTimeSec * 2.2) * 0.18;
        rightArm.rotation.z = 0;
        pointerBeam.visible = false;
        pointerTip.visible = false;
      }

      headPivot.position.y = reducedMotion ? 1.88 : 1.88 + Math.sin(simTimeSec * 2.0) * 0.04;
    },
    dispose: () => {
      const geometries = new Set<import('three').BufferGeometry>();
      const materials = new Set<import('three').Material>();
      group.traverse((obj) => {
        const mesh = obj as import('three').Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (mesh.material) {
          const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          list.forEach((m) => materials.add(m));
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      faceTex.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      pointerTipGeo.dispose();
      pointerTipMat.dispose();
    },
  };
}
