import { drawSparkyScreenCanvas, SparkyFaceId } from '@/components/sparky/sparkyFaces';
import type { ThreeModule } from './models3d';

export interface Sparky3DGuideHandle {
  group: import('three').Group;
  pointerBeam: import('three').Line;
  update: (opts: {
    simTimeSec: number;
    face: SparkyFaceId;
    anchorPos: { x: number; z: number };
    targetPos: { x: number; y: number; z: number } | null;
    isError: boolean;
  }) => void;
  dispose: () => void;
}

/**
 * Creates a lightweight 3D Sparky workbench companion standing on the cutting mat
 * beside the circuit, glancing and pointing smoothly at a selected or warning part.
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
  for (const sx of [-0.3, 0.3]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 10), bodyMat);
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

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 256;
  faceCanvas.height = 176;
  const faceCtx = faceCanvas.getContext('2d')!;
  drawSparkyScreenCanvas(faceCtx, 256, 176, { faceId: 'happy' });
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;

  const visor = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.92),
    new THREE.MeshBasicMaterial({ map: faceTex })
  );
  visor.position.z = 0.64;
  headPivot.add(visor);

  // Two tiny antenna nubs + ear cups
  for (const sx of [-0.52, 0.52]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 8), rimMat);
    ant.position.set(sx, 0.76, 0);
    headPivot.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), orangeMat);
    tip.position.set(sx, 0.94, 0);
    headPivot.add(tip);
  }
  for (const sx of [-0.95, 0.95]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10), rimMat);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(sx, 0, 0);
    headPivot.add(ear);
  }
  group.add(headPivot);

  // Pointing arm pivot
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.26), bodyMat);
  rightArm.position.set(0.95, 0.88, 0.16);
  group.add(rightArm);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.26), bodyMat);
  leftArm.position.set(-0.95, 0.82, 0);
  group.add(leftArm);

  // Subtle pointing laser/arc indicator to highlighted part (only when targeting)
  const beamGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 1.5, 0),
    new THREE.Vector3(1, 0.6, 0),
  ]);
  const beamMat = new THREE.LineBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.75 });
  const pointerBeam = new THREE.Line(beamGeo, beamMat);
  pointerBeam.visible = false;

  let lastFace: SparkyFaceId | null = null;

  return {
    group,
    pointerBeam,
    update: ({ simTimeSec, face, anchorPos, targetPos, isError }) => {
      group.position.set(anchorPos.x, 0, anchorPos.z);

      if (face !== lastFace) {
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

        beamMat.color.setHex(isError ? 0xf43f5e : 0xff7a3d);
        pointerBeam.geometry.setFromPoints([
          new THREE.Vector3(anchorPos.x, 1.35, anchorPos.z),
          new THREE.Vector3(targetPos.x, targetPos.y + 0.55, targetPos.z),
        ]);
        pointerBeam.visible = true;
      } else {
        group.rotation.y = -0.35 + Math.sin(simTimeSec * 0.7) * 0.14;
        rightArm.rotation.x = Math.sin(simTimeSec * 2.2) * 0.18;
        rightArm.rotation.z = 0;
        pointerBeam.visible = false;
      }

      headPivot.position.y = 1.88 + Math.sin(simTimeSec * 2.0) * 0.04;
    },
    dispose: () => {
      faceTex.dispose();
      beamGeo.dispose();
      beamMat.dispose();
    },
  };
}
