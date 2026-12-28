import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { SparkyMood } from '@/state/useSparkyLiveStore';
import {
  drawSparkyScreenCanvas,
  resolveSparkyFace,
  type SparkyFaceId,
} from '@/components/sparky/sparkyFaces';

interface Sparky3DCanvasProps {
  mood: SparkyMood;
  faceOverride?: SparkyFaceId | null;
  sizePx: number;
  reducedMotion: boolean;
  sparkyCenter?: { x: number; y: number };
  onWebglUnavailable: () => void;
  onLowFpsDetected: () => void;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function normalizeShapeUvs(geo: THREE.BufferGeometry, width: number, height: number): void {
  const posAttr = geo.getAttribute('position');
  const uvAttr = geo.getAttribute('uv');
  if (!posAttr || !uvAttr) return;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvAttr.setXY(i, (px + width / 2) / width, (py + height / 2) / height);
  }
  uvAttr.needsUpdate = true;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

/**
 * Lightweight procedural Three.js Sparky matching Reference Picture 1 & Picture 2:
 * rounded squarish charcoal-gray matte helmet, lighter gray inner screen rim,
 * glossy black screen with glowing yellow line-art CanvasTexture, round ear-cups,
 * two tiny angled antenna nubs, and a short chunky dark body with stubby limbs.
 */
export const Sparky3DCanvas: React.FC<Sparky3DCanvasProps> = ({
  mood,
  faceOverride = null,
  sizePx,
  reducedMotion,
  sparkyCenter,
  onWebglUnavailable,
  onLowFpsDetected,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const moodRef = useRef<SparkyMood>(mood);
  const targetFaceRef = useRef<SparkyFaceId>(resolveSparkyFace(mood, faceOverride));
  const reducedMotionRef = useRef(reducedMotion);
  const centerRef = useRef(sparkyCenter);
  const renderNowRef = useRef<(() => void) | null>(null);

  moodRef.current = mood;
  targetFaceRef.current = resolveSparkyFace(mood, faceOverride);
  reducedMotionRef.current = reducedMotion;
  centerRef.current = sparkyCenter;

  useEffect(() => {
    if (reducedMotion) {
      renderNowRef.current?.();
    }
  }, [mood, faceOverride, reducedMotion]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      onWebglUnavailable();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(sizePx, sizePx);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.pointerEvents = 'none';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(0, -0.22, 4.75);
    camera.lookAt(0, -0.26, 0);

    // Soft studio lighting matching matte plastic reference render
    scene.add(new THREE.AmbientLight(0xffffff, 0.92));
    scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x181c24, 0.72));

    const keyLight = new THREE.DirectionalLight(0xfff8eb, 1.65);
    keyLight.position.set(2.8, 4.2, 4.6);
    scene.add(keyLight);

    const fillRimLight = new THREE.DirectionalLight(0x9ec5ff, 0.65);
    fillRimLight.position.set(-3.2, 1.8, -2.6);
    scene.add(fillRimLight);

    // Shared matte dark charcoal & light bezel materials
    const matteDarkMat = new THREE.MeshStandardMaterial({
      color: 0x2d3138,
      roughness: 0.76,
      metalness: 0.08,
    });
    const antennaTipMat = new THREE.MeshStandardMaterial({
      color: 0x3b4049,
      roughness: 0.65,
      metalness: 0.1,
    });
    const rimGrayMat = new THREE.MeshStandardMaterial({
      color: 0x6b727d,
      roughness: 0.48,
      metalness: 0.22,
    });
    const earInnerMat = new THREE.MeshStandardMaterial({
      color: 0x171a20,
      roughness: 0.55,
      metalness: 0.15,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
    });

    // Screen CanvasTexture (512x352 crisp vector yellow face art)
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 352;
    const screenCtx = screenCanvas.getContext('2d');
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.minFilter = THREE.LinearFilter;
    screenTex.magFilter = THREE.LinearFilter;

    if (screenCtx) {
      drawSparkyScreenCanvas(screenCtx, 512, 352, {
        faceId: targetFaceRef.current,
        blinkFactor: 0,
        mouthOpen: 0.4,
        lookX: 0,
        lookY: 0,
      });
      screenTex.needsUpdate = true;
    }

    const screenMat = new THREE.MeshPhysicalMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    // Assemble Sparky hierarchy
    const root = new THREE.Group();
    scene.add(root);

    const shadowGeo = new THREE.CircleGeometry(0.6, 28);
    const groundShadow = new THREE.Mesh(shadowGeo, shadowMat);
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.set(0, -1.32, 0);
    groundShadow.scale.set(1.05, 0.48, 1);
    root.add(groundShadow);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Chunky squat torso
    const torsoGeo = new THREE.SphereGeometry(0.41, 24, 18);
    const torsoMesh = new THREE.Mesh(torsoGeo, matteDarkMat);
    torsoMesh.scale.set(1.06, 0.86, 0.92);
    torsoMesh.position.set(0, -0.78, 0);
    bodyPivot.add(torsoMesh);

    // Stubby arm & leg capsules
    const armGeo = new THREE.CapsuleGeometry(0.115, 0.16, 6, 12);
    const legGeo = new THREE.CapsuleGeometry(0.132, 0.14, 6, 12);

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.42, -0.68, 0.02);
    const leftArmMesh = new THREE.Mesh(armGeo, matteDarkMat);
    leftArmMesh.position.set(0, -0.12, 0);
    leftArmPivot.add(leftArmMesh);
    bodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.42, -0.68, 0.02);
    const rightArmMesh = new THREE.Mesh(armGeo, matteDarkMat);
    rightArmMesh.position.set(0, -0.12, 0);
    rightArmPivot.add(rightArmMesh);
    bodyPivot.add(rightArmPivot);

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.20, -1.03, 0.02);
    const leftLegMesh = new THREE.Mesh(legGeo, matteDarkMat);
    leftLegMesh.position.set(0, -0.12, 0);
    leftLegPivot.add(leftLegMesh);
    bodyPivot.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.20, -1.03, 0.02);
    const rightLegMesh = new THREE.Mesh(legGeo, matteDarkMat);
    rightLegMesh.position.set(0, -0.12, 0);
    rightLegPivot.add(rightLegMesh);
    bodyPivot.add(rightLegPivot);

    // Head Group (squircle matte helmet + rim + black OLED screen + ear-cups + tiny antennas)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, -0.04, 0.02);
    bodyPivot.add(headGroup);

    const helmetShape = createRoundedRectShape(1.22, 0.82, 0.24);
    const helmetGeo = new THREE.ExtrudeGeometry(helmetShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.21,
      bevelSize: 0.19,
      bevelSegments: 7,
      curveSegments: 18,
    });
    helmetGeo.translate(0, 0, -0.22);
    const helmetMesh = new THREE.Mesh(helmetGeo, matteDarkMat);
    headGroup.add(helmetMesh);

    // Lighter gray bezel rim framing the front screen
    const rimOuterShape = createRoundedRectShape(1.26, 0.86, 0.22);
    const rimHolePath = createRoundedRectShape(1.14, 0.75, 0.18);
    rimOuterShape.holes.push(rimHolePath);
    const rimGeo = new THREE.ExtrudeGeometry(rimOuterShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 16,
    });
    rimGeo.translate(0, 0, 0.422);
    const rimMesh = new THREE.Mesh(rimGeo, rimGrayMat);
    headGroup.add(rimMesh);

    // Glossy black screen with normalized UV mapping
    const screenW = 1.15;
    const screenH = 0.76;
    const screenGeo = new THREE.ShapeGeometry(createRoundedRectShape(screenW, screenH, 0.18), 16);
    normalizeShapeUvs(screenGeo, screenW, screenH);
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0, 0.447);
    headGroup.add(screenMesh);

    // Subtle warm screen light bounce onto bezel & hands
    const screenGlow = new THREE.PointLight(0xfde047, 0.48, 1.9);
    screenGlow.position.set(0, -0.02, 0.82);
    headGroup.add(screenGlow);

    // Two round headphone ear-pieces on sides
    const earOuterGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.11, 24);
    const earInnerGeo = new THREE.CylinderGeometry(0.145, 0.155, 0.13, 20);
    const disposables: Array<{ dispose: () => void }> = [
      shadowGeo,
      torsoGeo,
      armGeo,
      legGeo,
      helmetGeo,
      rimGeo,
      screenGeo,
      earOuterGeo,
      earInnerGeo,
      matteDarkMat,
      antennaTipMat,
      rimGrayMat,
      earInnerMat,
      shadowMat,
      screenMat,
      screenTex,
    ];

    for (const side of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.79, 0.0, -0.01);
      earPivot.rotation.z = Math.PI / 2;

      const outerCup = new THREE.Mesh(earOuterGeo, rimGrayMat);
      const innerCup = new THREE.Mesh(earInnerGeo, earInnerMat);
      innerCup.position.y = side * -0.015;
      earPivot.add(outerCup);
      earPivot.add(innerCup);
      headGroup.add(earPivot);
    }

    // Two tiny stubby antenna nubs angled slightly outward on top of helmet
    const antStemGeo = new THREE.CapsuleGeometry(0.052, 0.075, 6, 12);
    const antCapGeo = new THREE.SphereGeometry(0.058, 12, 10);
    disposables.push(antStemGeo, antCapGeo);

    for (const side of [-1, 1]) {
      const antPivot = new THREE.Group();
      antPivot.position.set(side * 0.44, 0.59, -0.02);
      antPivot.rotation.z = side * -0.28;
      const stem = new THREE.Mesh(antStemGeo, matteDarkMat);
      stem.position.y = 0.06;
      const cap = new THREE.Mesh(antCapGeo, antennaTipMat);
      cap.position.y = 0.115;
      antPivot.add(stem, cap);
      headGroup.add(antPivot);
    }

    // Pointer cursor proximity tracking for subtle gaze & head follow
    const lookTarget = { x: 0, y: 0 };
    const lookCurrent = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      const center = centerRef.current;
      if (!center) return;
      const dx = e.clientX - center.x;
      const dy = e.clientY - center.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 320) {
        lookTarget.x = 0;
        lookTarget.y = 0;
        return;
      }
      const weight = 1 - dist / 320;
      lookTarget.x = THREE.MathUtils.clamp((dx / 150) * weight, -1, 1);
      lookTarget.y = THREE.MathUtils.clamp((dy / 150) * weight, -1, 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Blink transition state & FPS monitor
    let displayedFace: SparkyFaceId = targetFaceRef.current;
    let blinkTimer = 0;
    let nextIdleBlink = 3.2;
    let faceSwapBlink = 0;
    let lastDrawKey = '';

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let slowFrames = 0;
    let lowFpsTriggered = false;

    const renderSingleFrame = (dtSec: number) => {
      const currentMood = moodRef.current;
      const desiredFace = targetFaceRef.current;
      const isReduced = reducedMotionRef.current;

      // Trigger quick smooth blink when facial expression switches
      if (desiredFace !== displayedFace && faceSwapBlink <= 0) {
        if (isReduced) {
          displayedFace = desiredFace;
        } else {
          faceSwapBlink = 0.001;
        }
      }

      let blinkFactor = 0;
      if (!isReduced && faceSwapBlink > 0) {
        faceSwapBlink += dtSec * 6.5; // ~150ms close + 150ms open
        if (faceSwapBlink >= 1 && displayedFace !== desiredFace) {
          displayedFace = desiredFace;
        }
        blinkFactor = faceSwapBlink <= 1 ? faceSwapBlink : Math.max(0, 2 - faceSwapBlink);
        if (faceSwapBlink >= 2) {
          faceSwapBlink = 0;
          blinkFactor = 0;
        }
      } else if (!isReduced && displayedFace !== 'sleepy' && displayedFace !== 'low_battery') {
        blinkTimer += dtSec;
        if (blinkTimer >= nextIdleBlink) {
          const phase = (blinkTimer - nextIdleBlink) * 6.8;
          if (phase < 1) {
            blinkFactor = Math.sin(phase * Math.PI);
          } else {
            blinkTimer = 0;
            nextIdleBlink = 2.6 + Math.random() * 2.4;
          }
        }
      }

      const lookAlpha = isReduced ? 1 : Math.min(1, dtSec * 8);
      lookCurrent.x = lerpAngle(lookCurrent.x, lookTarget.x, lookAlpha);
      lookCurrent.y = lerpAngle(lookCurrent.y, lookTarget.y, lookAlpha);

      const mouthOpen =
        currentMood === 'talking'
          ? isReduced
            ? 0.55
            : 0.25 + 0.65 * Math.abs(Math.sin(elapsed * 11.5))
          : 0;

      // Only redraw screen CanvasTexture when face parameters visibly change
      const quantizedKey = `${displayedFace}|${Math.round(blinkFactor * 16)}|${Math.round(mouthOpen * 12)}|${Math.round(lookCurrent.x * 14)}|${Math.round(lookCurrent.y * 14)}`;
      if (screenCtx && quantizedKey !== lastDrawKey) {
        lastDrawKey = quantizedKey;
        drawSparkyScreenCanvas(screenCtx, 512, 352, {
          faceId: displayedFace,
          blinkFactor,
          mouthOpen,
          lookX: lookCurrent.x,
          lookY: lookCurrent.y,
        });
        screenTex.needsUpdate = true;
      }

      // Compute pose targets matching Reference Picture 1 & extra reactions
      let bodyY = 0;
      let bodyRotZ = 0;
      let headRotX = lookCurrent.y * 0.08;
      let headRotY = lookCurrent.x * 0.16;
      let headRotZ = 0;
      let leftArmRotX = -0.15;
      let leftArmRotZ = -0.22;
      let rightArmRotX = -0.15;
      let rightArmRotZ = 0.22;
      let leftLegRotX = 0;
      let leftLegRotZ = 0;
      let rightLegRotX = 0;
      let rightLegRotZ = 0;

      const t = isReduced ? 0 : elapsed;

      switch (currentMood) {
        case 'sitting':
        case 'idle':
          bodyY = -0.11 + Math.sin(t * 2.1) * 0.025;
          headRotZ = Math.sin(t * 1.1) * 0.035;
          leftArmRotX = -0.45;
          leftArmRotZ = -0.26;
          rightArmRotX = -0.45;
          rightArmRotZ = 0.26;
          leftLegRotX = -1.08;
          leftLegRotZ = -0.3;
          rightLegRotX = -1.08;
          rightLegRotZ = 0.3;
          break;
        case 'low_battery':
          bodyY = -0.13;
          headRotX = 0.08 + lookCurrent.y * 0.04;
          leftArmRotX = -0.42;
          leftArmRotZ = -0.22;
          rightArmRotX = -0.42;
          rightArmRotZ = 0.22;
          leftLegRotX = -1.08;
          leftLegRotZ = -0.28;
          rightLegRotX = -1.08;
          rightLegRotZ = 0.28;
          break;
        case 'walking': {
          const wt = t + 0.24;
          bodyY = Math.abs(Math.sin(wt * 7.2)) * 0.09;
          bodyRotZ = Math.sin(wt * 7.2) * 0.06;
          leftLegRotX = Math.sin(wt * 7.2) * 0.72;
          rightLegRotX = -Math.sin(wt * 7.2) * 0.72;
          leftArmRotX = -Math.sin(wt * 7.2) * 0.72;
          rightArmRotX = Math.sin(wt * 7.2) * 0.72;
          leftArmRotZ = -0.34;
          rightArmRotZ = 0.34;
          break;
        }
        case 'playing':
          bodyY = Math.abs(Math.sin(t * 5.2)) * 0.14;
          bodyRotZ = -0.1 + Math.sin(t * 3.4) * 0.05;
          headRotZ = -0.14;
          leftArmRotZ = -1.55 - Math.sin(t * 6) * 0.22;
          rightArmRotZ = 0.58;
          leftLegRotX = -0.68 + Math.sin(t * 5.2) * 0.22;
          rightLegRotX = 0.24;
          break;
        case 'sad':
          bodyY = -0.04;
          headRotX = 0.27;
          headRotY = 0.18;
          headRotZ = -0.1;
          leftArmRotX = -0.32;
          leftArmRotZ = -0.14;
          rightArmRotX = -0.32;
          rightArmRotZ = 0.14;
          break;
        case 'happy':
          bodyY = Math.abs(Math.sin(t * 4.2)) * 0.08;
          headRotZ = Math.sin(t * 2.5) * 0.05;
          leftArmRotX = -0.45;
          leftArmRotZ = -0.58 - Math.sin(t * 4.2) * 0.12;
          rightArmRotX = -0.45;
          rightArmRotZ = 0.58 + Math.sin(t * 4.2) * 0.12;
          leftLegRotX = -0.25;
          rightLegRotX = 0.12;
          break;
        case 'bored':
          bodyY = -0.03 + Math.sin(t * 1.1) * 0.015;
          headRotZ = Math.sin(t * 0.7) * 0.03;
          leftArmRotZ = -0.14;
          rightArmRotZ = 0.14;
          leftArmRotX = 0;
          rightArmRotX = 0;
          break;
        case 'doubtful':
        case 'curious':
          headRotZ = 0.15;
          headRotY = -0.14;
          leftArmRotZ = -0.18;
          rightArmRotX = -1.08;
          rightArmRotZ = 0.45;
          break;
        case 'waving':
          bodyY = Math.sin(t * 3.8) * 0.04;
          headRotZ = -0.06;
          leftArmRotZ = -2.15 - Math.sin(t * 8.2) * 0.36;
          leftArmRotX = -0.25;
          rightArmRotZ = 0.24;
          break;
        case 'jumping':
          bodyY = 0.14 + Math.abs(Math.sin(t * 6.0)) * 0.16;
          leftArmRotZ = -2.25;
          rightArmRotZ = 2.25;
          leftArmRotX = -0.2;
          rightArmRotX = -0.2;
          leftLegRotX = -0.34;
          rightLegRotX = -0.34;
          break;
        case 'thinking':
          headRotZ = -0.15 + Math.sin(t * 1.6) * 0.04;
          headRotY = 0.12;
          rightArmRotX = -1.15;
          rightArmRotZ = 0.45;
          leftArmRotZ = -0.18;
          break;
        case 'celebrating':
          bodyY = 0.08 + Math.abs(Math.sin(t * 7.5)) * 0.16;
          bodyRotZ = Math.sin(t * 7.5) * 0.08;
          headRotZ = Math.sin(t * 7.5) * 0.06;
          leftArmRotZ = -2.3 - Math.sin(t * 9) * 0.24;
          rightArmRotZ = 2.3 + Math.sin(t * 9) * 0.24;
          break;
        case 'worried':
          bodyRotZ = Math.sin(t * 14) * 0.025;
          headRotX = 0.14;
          leftArmRotX = -0.68;
          leftArmRotZ = -0.35;
          rightArmRotX = -0.35;
          rightArmRotZ = 0.26;
          break;
        case 'fanning': {
          const ft = t + 0.11;
          headRotZ = -0.07;
          rightArmRotX = -1.3;
          rightArmRotZ = 0.72 + Math.sin(ft * 15) * 0.52;
          leftArmRotZ = -0.26;
          break;
        }
        case 'sleeping':
          bodyY = -0.12 + Math.sin(t * 1.4) * 0.018;
          headRotX = 0.2 + Math.sin(t * 1.4) * 0.02;
          headRotZ = 0.07;
          leftArmRotX = -0.42;
          leftArmRotZ = -0.22;
          rightArmRotX = -0.42;
          rightArmRotZ = 0.22;
          leftLegRotX = -1.08;
          leftLegRotZ = -0.28;
          rightLegRotX = -1.08;
          rightLegRotZ = 0.28;
          break;
        case 'talking':
          bodyY = Math.sin(t * 4.4) * 0.035;
          headRotY = lookCurrent.x * 0.16 + Math.sin(t * 3.1) * 0.08;
          leftArmRotX = -0.55 + Math.sin(t * 6.2) * 0.22;
          leftArmRotZ = -0.42;
          rightArmRotX = -0.55 - Math.sin(t * 5.8) * 0.22;
          rightArmRotZ = 0.42;
          break;
      }

      const poseAlpha = isReduced ? 1 : Math.min(1, dtSec * 9.5);
      bodyPivot.position.y = lerpAngle(bodyPivot.position.y, bodyY, poseAlpha);
      bodyPivot.rotation.z = lerpAngle(bodyPivot.rotation.z, bodyRotZ, poseAlpha);
      headGroup.rotation.x = lerpAngle(headGroup.rotation.x, headRotX, poseAlpha);
      headGroup.rotation.y = lerpAngle(headGroup.rotation.y, headRotY, poseAlpha);
      headGroup.rotation.z = lerpAngle(headGroup.rotation.z, headRotZ, poseAlpha);
      leftArmPivot.rotation.x = lerpAngle(leftArmPivot.rotation.x, leftArmRotX, poseAlpha);
      leftArmPivot.rotation.z = lerpAngle(leftArmPivot.rotation.z, leftArmRotZ, poseAlpha);
      rightArmPivot.rotation.x = lerpAngle(rightArmPivot.rotation.x, rightArmRotX, poseAlpha);
      rightArmPivot.rotation.z = lerpAngle(rightArmPivot.rotation.z, rightArmRotZ, poseAlpha);
      leftLegPivot.rotation.x = lerpAngle(leftLegPivot.rotation.x, leftLegRotX, poseAlpha);
      leftLegPivot.rotation.z = lerpAngle(leftLegPivot.rotation.z, leftLegRotZ, poseAlpha);
      rightLegPivot.rotation.x = lerpAngle(rightLegPivot.rotation.x, rightLegRotX, poseAlpha);
      rightLegPivot.rotation.z = lerpAngle(rightLegPivot.rotation.z, rightLegRotZ, poseAlpha);

      const shadowScale = Math.max(0.7, 1.05 - Math.max(0, bodyPivot.position.y) * 0.75);
      groundShadow.scale.set(shadowScale, shadowScale * 0.46, 1);
      shadowMat.opacity = Math.max(0.14, 0.3 - Math.max(0, bodyPivot.position.y) * 0.4);

      renderer.render(scene, camera);
    };

    let lastRenderTs = performance.now();
    const ACTIVE_MOODS = new Set(['talking', 'walking', 'playing', 'waving', 'jumping', 'celebrating', 'fanning']);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const rawDt = now - lastTs;
      lastTs = now;
      const dtSec = Math.min(rawDt / 1000, 0.08);

      // Faster performance watchdog -> switch to flat 2D Lite sooner when slow
      if (rawDt > 30 && rawDt < 400) {
        slowFrames += 1;
        if (slowFrames >= 4 && !lowFpsTriggered) {
          lowFpsTriggered = true;
          onLowFpsDetected();
        }
      } else {
        slowFrames = Math.max(0, slowFrames - 1);
      }

      // Throttle resting Three.js redraws (~24fps) to preserve main-thread headroom
      const isStaticRest = !ACTIVE_MOODS.has(moodRef.current) && faceSwapBlink <= 0;
      if (isStaticRest && now - lastRenderTs < 40) {
        elapsed += dtSec;
        return;
      }
      lastRenderTs = now;

      elapsed += dtSec;
      renderSingleFrame(dtSec);
    };

    // Draw initial frame immediately cleanly for static/reduced motion views
    renderNowRef.current = () => {
      displayedFace = targetFaceRef.current;
      renderSingleFrame(0.016);
    };
    renderSingleFrame(0.016);
    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        lastTs = performance.now();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      renderNowRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
    };
  }, [sizePx, reducedMotion, onWebglUnavailable, onLowFpsDetected]);

  return (
    <div
      ref={hostRef}
      data-sparky-3d="true"
      data-sparky-mood={mood}
      data-sparky-face={resolveSparkyFace(mood, faceOverride)}
      className="pointer-events-none select-none"
      style={{ width: sizePx, height: sizePx }}
    />
  );
};

export default Sparky3DCanvas;
