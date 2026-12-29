import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Bot,
  Box,
  Camera,
  Eye,
  EyeOff,
  Gauge,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { getPartDefinition } from '@/parts/registry';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import {
  buildCircuit3DLayout,
  CameraPresetAngle,
  computeCameraPreset3D,
  PartLayout3D,
} from '@/viewer3d/circuit3dLayout';
import {
  buildPartMesh3D,
  BuiltPart3D,
  Part3DAnimationTargets,
} from '@/viewer3d/models3d';
import { createSparky3DGuide, Sparky3DGuideHandle } from '@/viewer3d/sparky3dHelper';

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function createCuttingMatTexture(sizeX: number, sizeZ: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f2529';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle self-healing cutting mat minor & major grid lines
  const stepMinor = 16;
  ctx.strokeStyle = 'rgba(148, 210, 210, 0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += stepMinor) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(148, 210, 210, 0.24)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= 512; i += stepMinor * 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Border frame & scale markings
  ctx.strokeStyle = 'rgba(255, 138, 92, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 492);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`CIRCUITFORGE 3D WORKBENCH · ${Math.round(sizeX)}x${Math.round(sizeZ)}u`, 22, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawOledLiveTexture(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  powered: boolean,
  line: string
): void {
  ctx.fillStyle = powered ? '#050b16' : '#090d14';
  ctx.fillRect(0, 0, 256, 144);
  if (powered) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 240, 128);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 20px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(line.slice(0, 18), 128, 74, 220);
  } else {
    ctx.fillStyle = '#334155';
    ctx.font = '600 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('OLED OFF', 128, 74);
  }
  tex.needsUpdate = true;
}

function drawLcdLiveTexture(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  powered: boolean,
  line1: string,
  line2: string
): void {
  ctx.fillStyle = powered ? '#7bc634' : '#263824';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = powered ? '#4d8718' : '#1b2619';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 184);

  if (powered) {
    ctx.fillStyle = '#0d2605';
    ctx.font = '700 32px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(line1.slice(0, 16), 28, 62, 456);
    ctx.fillText(line2.slice(0, 16), 28, 130, 456);
  }
  tex.needsUpdate = true;
}

interface PinInspectBadge {
  partInstanceId: string;
  partName: string;
  pinId: string;
  pinName: string;
  electricalType: string;
}

/**
 * Lazy-loaded Three.js 3D hardware circuit preview synchronized directly from
 * the single 2D `useCircuitStore` & `useSimulationStore` state.
 */
export const Circuit3DViewer: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const isRunning = useCircuitStore((s) => s.isRunning);
  const selectedPartIds = useCircuitStore((s) => s.selectedPartIds);
  const wireSettings = useCircuitStore((s) => s.wireSettings);
  const selectPart = useCircuitStore((s) => s.selectPart);

  const snapshot = useSimulationStore((s) => s.snapshot);
  const diagnostics = useSimulationStore((s) => s.diagnostics);
  const highlightedDiagnosticId = useSimulationStore((s) => s.highlightedDiagnosticId);

  const viewMode = useUiStore((s) => s.viewMode);
  const setViewMode = useUiStore((s) => s.setViewMode);
  const setInspectorOpen = useUiStore((s) => s.setInspectorOpen);
  const liteModePref = useUiStore((s) => s.liteMode);
  const autoLiteActive = useUiStore((s) => s.autoLiteActive);

  const [webglSupported, setWebglSupported] = useState<boolean>(() => isWebGLAvailable());
  const [autoRotate, setAutoRotate] = useState(false);
  const [showCurrentDots, setShowCurrentDots] = useState(true);
  const [showSparky3D, setShowSparky3D] = useState(true);
  const [manualLite3D, setManualLite3D] = useState(false);
  const [autoLite3D, setAutoLite3D] = useState(false);
  const [fpsReadout, setFpsReadout] = useState<number>(60);
  const [pinBadge, setPinBadge] = useState<PinInspectBadge | null>(null);

  const isLite3D =
    manualLite3D ||
    autoLite3D ||
    liteModePref === 'on' ||
    (liteModePref === 'auto' && autoLiteActive);

  const layout = useMemo(
    () => buildCircuit3DLayout(parts, wires, getPartDefinition),
    [parts, wires]
  );

  // Refs shared cleanly with the rAF animation loop without triggering Three teardown
  const liveStateRef = useRef({
    layout,
    parts,
    wires,
    isRunning,
    snapshot,
    diagnostics,
    highlightedDiagnosticId,
    selectedPartIds,
    wireSettings,
    autoRotate,
    showCurrentDots,
    showSparky3D,
    isLite3D,
    viewMode,
  });
  liveStateRef.current = {
    layout,
    parts,
    wires,
    isRunning,
    snapshot,
    diagnostics,
    highlightedDiagnosticId,
    selectedPartIds,
    wireSettings,
    autoRotate,
    showCurrentDots,
    showSparky3D,
    isLite3D,
    viewMode,
  };

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const circuitGroupRef = useRef<THREE.Group | null>(null);
  const sparkyRef = useRef<Sparky3DGuideHandle | null>(null);
  const partVisualsRef = useRef<Map<string, BuiltPart3D>>(new Map());
  const pickTargetsRef = useRef<THREE.Object3D[]>([]);
  const wireDotsRef = useRef<
    Array<{
      wireId: string;
      curve: THREE.CatmullRomCurve3;
      meshes: THREE.Mesh[];
    }>
  >([]);
  const cameraLerpRef = useRef<{
    active: boolean;
    toPos: THREE.Vector3;
    toTarget: THREE.Vector3;
  } | null>(null);
  const needsStaticFrameRef = useRef<boolean>(true);
  const motorAnglesRef = useRef<Map<string, number>>(new Map());
  const servoAnglesRef = useRef<Map<string, number>>(new Map());

  const applyCameraPreset = useCallback(
    (preset: CameraPresetAngle, immediate = false) => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;
      const next = computeCameraPreset3D(preset, liveStateRef.current.layout.bounds);
      if (immediate) {
        cam.position.set(next.position.x, next.position.y, next.position.z);
        ctrl.target.set(next.target.x, next.target.y, next.target.z);
        ctrl.update();
        cameraLerpRef.current = null;
      } else {
        cameraLerpRef.current = {
          active: true,
          toPos: new THREE.Vector3(next.position.x, next.position.y, next.position.z),
          toTarget: new THREE.Vector3(next.target.x, next.target.y, next.target.z),
        };
      }
      needsStaticFrameRef.current = true;
    },
    []
  );

  const handleScreenshot = useCallback(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    const slug =
      useCircuitStore
        .getState()
        .projectName.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'circuitforge';
    a.download = `${slug}-3d.png`;
    a.click();
  }, []);

  // Initialize Three.js Scene, Renderer, OrbitControls & Main Loop once on mount
  useEffect(() => {
    const container = hostRef.current;
    if (!container || !webglSupported) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !liveStateRef.current.isLite3D,
        alpha: true,
        powerPreference: 'default',
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, liveStateRef.current.isLite3D ? 1 : 1.5));
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#091319');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 400);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.minDistance = 4;
    controls.maxDistance = 140;
    controls.screenSpacePanning = true;
    controlsRef.current = controls;

    // Efficient 2-light setup + subtle fill (no shadows for old-laptop friendliness)
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 1.05));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(18, 28, 20);
    scene.add(keyLight);

    const circuitGroup = new THREE.Group();
    circuitGroup.name = 'circuit_3d_root';
    scene.add(circuitGroup);
    circuitGroupRef.current = circuitGroup;

    const sparkyGuide = createSparky3DGuide(THREE);
    scene.add(sparkyGuide.group);
    scene.add(sparkyGuide.pointerBeam);
    sparkyRef.current = sparkyGuide;

    applyCameraPreset('reset', true);

    // Resize observer
    const onResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const nw = Math.max(320, container.clientWidth);
      const nh = Math.max(240, container.clientHeight);
      cameraRef.current.aspect = nw / nh;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(nw, nh);
      needsStaticFrameRef.current = true;
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Raycast click picking (distinguishing click vs orbit drag)
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(pickTargetsRef.current, true);
      if (hits.length === 0) {
        setPinBadge(null);
        return;
      }

      // Prioritize exact pin ring hits before part body hits
      const pinHit = hits.find((h) => h.object.userData?.pickKind === 'pin');
      const targetHit = pinHit ?? hits.find((h) => h.object.userData?.partInstanceId);
      if (!targetHit) return;

      const ud = targetHit.object.userData;
      const partId = String(ud.partInstanceId);
      selectPart(partId, false);
      setInspectorOpen(true);

      if (ud.pickKind === 'pin') {
        const partObj = liveStateRef.current.parts.find((p) => p.instanceId === partId);
        const def = partObj ? getPartDefinition(partObj.partId) : undefined;
        setPinBadge({
          partInstanceId: partId,
          partName: def?.name ?? 'Part',
          pinId: String(ud.pinId),
          pinName: String(ud.pinName ?? ud.pinId),
          electricalType: String(ud.electricalType ?? 'passive'),
        });
      } else {
        setPinBadge(null);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Animation loop (pauses completely when hidden/2D mode, detects low FPS for auto-Lite 3D)
    let rafId = 0;
    let lastNow = performance.now();
    let fpsAccumMs = 0;
    let fpsFrames = 0;
    let slowCount = 0;
    let simAnimSec = 0;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const live = liveStateRef.current;
      if (live.viewMode !== '3d' || document.hidden) {
        lastNow = now;
        return;
      }

      const dt = Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      simAnimSec += dt;

      // Track FPS every ~600ms
      fpsFrames += 1;
      fpsAccumMs += dt * 1000;
      if (fpsAccumMs >= 600) {
        const currentFps = Math.round((fpsFrames * 1000) / fpsAccumMs);
        setFpsReadout(currentFps);
        if (currentFps < 26 && !live.isLite3D) {
          slowCount += 1;
          if (slowCount >= 2) {
            setAutoLite3D(true);
            setShowSparky3D(false);
          }
        } else {
          slowCount = 0;
        }
        fpsFrames = 0;
        fpsAccumMs = 0;
      }

      // Smooth preset camera transitions
      if (cameraLerpRef.current?.active) {
        camera.position.lerp(cameraLerpRef.current.toPos, Math.min(1, dt * 8));
        controls.target.lerp(cameraLerpRef.current.toTarget, Math.min(1, dt * 8));
        if (
          camera.position.distanceTo(cameraLerpRef.current.toPos) < 0.08 &&
          controls.target.distanceTo(cameraLerpRef.current.toTarget) < 0.08
        ) {
          camera.position.copy(cameraLerpRef.current.toPos);
          controls.target.copy(cameraLerpRef.current.toTarget);
          cameraLerpRef.current = null;
        }
      }

      controls.autoRotate = live.autoRotate;
      controls.autoRotateSpeed = 1.4;
      controls.update();

      // Update live part simulation visuals cleanly in-place
      const selectedSet = new Set(live.selectedPartIds);
      const activeDiag = live.diagnostics.find((d) => d.id === live.highlightedDiagnosticId);
      const errSet = new Set([
        ...live.diagnostics.filter((d) => d.severity === 'error').flatMap((d) => d.partInstanceIds),
        ...(activeDiag?.partInstanceIds ?? []),
      ]);

      for (const pLayout of live.layout.partLayouts) {
        const built = partVisualsRef.current.get(pLayout.part.instanceId);
        if (!built) continue;
        const anim: Part3DAnimationTargets = built.anim;
        const rt = live.snapshot?.partStates[pLayout.part.instanceId];

        if (anim.selectionRing) {
          anim.selectionRing.visible = selectedSet.has(pLayout.part.instanceId);
        }
        if (anim.errorRing) {
          anim.errorRing.visible = errSet.has(pLayout.part.instanceId);
        }

        // LED glow & burnout smoke
        if (anim.ledDomeMat) {
          const amps = Math.abs(rt?.pinCurrents.anode ?? 0);
          const ma = amps * 1000;
          const isBurned = live.isRunning && (ma > 30 || pLayout.def.getLiveReading?.(rt ?? { pinVoltages: {}, pinCurrents: {}, powerWatts: 0, simTimeSec: 0 }, pLayout.part.props)?.burnedOut);
          if (isBurned) {
            anim.ledDomeMat.color.setHex(0x2a1a14);
            anim.ledDomeMat.emissive.setHex(0x1f0a06);
            anim.ledDomeMat.emissiveIntensity = 0.25;
            if (anim.ledHalo) anim.ledHalo.visible = false;
            if (anim.smokeGroup) {
              anim.smokeGroup.visible = !live.isLite3D;
              anim.smokeGroup.children.forEach((puff, idx) => {
                const cycle = ((simAnimSec * 0.9 + idx * 0.33) % 1);
                puff.position.y = cycle * 1.15;
                puff.scale.setScalar(0.8 + cycle * 0.65);
              });
            }
          } else {
            if (anim.ledBaseColorHex !== undefined) {
              anim.ledDomeMat.color.setHex(anim.ledBaseColorHex);
              anim.ledDomeMat.emissive.setHex(anim.ledBaseColorHex);
            }
            const bright = live.isRunning ? Math.min(1.4, ma / 20) : 0;
            anim.ledDomeMat.emissiveIntensity = live.isRunning ? 0.14 + bright * 2.1 : 0.08;
            if (anim.ledHalo && anim.ledHaloMat) {
              anim.ledHalo.visible = !live.isLite3D && live.isRunning && bright > 0.06;
              anim.ledHaloMat.opacity = Math.min(0.45, bright * 0.32);
            }
            if (anim.smokeGroup) anim.smokeGroup.visible = false;
          }
        }

        // DC Motor spin proportional to voltage & polarity
        if (anim.motorRotor) {
          const vDiff = rt ? (rt.pinVoltages.a ?? 0) - (rt.pinVoltages.b ?? 0) : 0;
          if (live.isRunning && Math.abs(vDiff) > 0.35) {
            const cur = motorAnglesRef.current.get(pLayout.part.instanceId) ?? 0;
            const next = cur + dt * vDiff * 3.4;
            motorAnglesRef.current.set(pLayout.part.instanceId, next);
            anim.motorRotor.rotation.x = next;
          }
        }

        // Servo horn smooth angle (0-180 deg)
        if (anim.servoArm) {
          const sigV = rt ? (rt.pinVoltages.sig ?? 0) - (rt.pinVoltages.gnd ?? 0) : 0;
          const vcc = rt ? (rt.pinVoltages.vcc ?? 0) - (rt.pinVoltages.gnd ?? 0) : 0;
          const fallbackDeg = Number(pLayout.part.props.angle ?? 90);
          const targetDeg =
            live.isRunning && vcc >= 4.0 && sigV > 0.05
              ? Math.max(0, Math.min(180, (sigV / 5) * 180))
              : fallbackDeg;
          const targetRad = ((targetDeg - 90) * Math.PI) / 180;
          const curRad = servoAnglesRef.current.get(pLayout.part.instanceId) ?? targetRad;
          const nextRad = curRad + (targetRad - curRad) * Math.min(1, dt * 10);
          servoAnglesRef.current.set(pLayout.part.instanceId, nextRad);
          anim.servoArm.rotation.y = nextRad;
        }

        // Buzzer active ring
        if (anim.buzzerRing) {
          const vBz = rt ? Math.abs((rt.pinVoltages.pos ?? 0) - (rt.pinVoltages.neg ?? 0)) : 0;
          const active = live.isRunning && vBz >= 2.0;
          anim.buzzerRing.visible = active && !live.isLite3D;
          if (active) {
            const s = 1 + ((simAnimSec * 3.5) % 1) * 0.45;
            anim.buzzerRing.scale.set(s, s, 1);
          }
        }

        // Arduino Uno LEDs
        if (anim.unoOnLedMat) {
          anim.unoOnLedMat.emissiveIntensity = live.isRunning ? 1.8 : 0.1;
        }
        if (anim.unoD13LedMat) {
          const d13v = rt?.pinVoltages.D13 ?? 0;
          anim.unoD13LedMat.emissiveIntensity = live.isRunning && d13v > 2.2 ? 2.4 : 0.05;
        }

        // OLED live CanvasTexture
        if (anim.oledCtx && anim.oledTex) {
          const vcc = rt ? (rt.pinVoltages.vcc ?? 0) - (rt.pinVoltages.gnd ?? 0) : 0;
          const powered = live.isRunning && vcc >= 2.8;
          const txt = String(pLayout.part.props.textLine ?? 'OLED 128x64 OK');
          const key = `${powered}|${txt}`;
          if (anim.lastOledKey !== key) {
            anim.lastOledKey = key;
            drawOledLiveTexture(anim.oledCtx, anim.oledTex, powered, txt);
          }
        }

        // LCD 16x2 live CanvasTexture
        if (anim.lcdCtx && anim.lcdTex) {
          const vdd = rt ? (rt.pinVoltages.vdd ?? 0) - (rt.pinVoltages.vss ?? 0) : 0;
          const powered = live.isRunning && vdd >= 4.0;
          const l1 = String(pLayout.part.props.line1 ?? 'CircuitForge v1');
          const l2 = String(pLayout.part.props.line2 ?? 'Ready');
          const key = `${powered}|${l1}|${l2}`;
          if (anim.lastLcdKey !== key) {
            anim.lastLcdKey = key;
            drawLcdLiveTexture(anim.lcdCtx, anim.lcdTex, powered, l1, l2);
          }
        }
      }

      // Animate wire current dots along energized jumper curves
      const showDots = live.showCurrentDots && !live.isLite3D && live.isRunning && live.wireSettings.showCurrentDots;
      for (const wd of wireDotsRef.current) {
        const metrics = live.snapshot?.wireMetrics[wd.wireId];
        const iAmps = metrics?.current ?? 0;
        const active = showDots && Math.abs(iAmps) >= 1e-4;
        const dir = iAmps >= 0 ? 1 : -1;
        const speed = Math.min(1.8, 0.28 + Math.abs(iAmps) * 18);

        wd.meshes.forEach((dot, idx) => {
          dot.visible = active;
          if (active) {
            let t = (simAnimSec * speed * dir + idx / wd.meshes.length) % 1;
            if (t < 0) t += 1;
            dot.position.copy(wd.curve.getPointAt(t));
          }
        });
      }

      // Update Sparky 3D companion standing on cutting mat corner
      if (sparkyRef.current) {
        const visible = live.showSparky3D && !live.isLite3D;
        sparkyRef.current.group.visible = visible;
        if (!visible) {
          sparkyRef.current.pointerBeam.visible = false;
        } else {
          const { bounds, partLayoutMap } = live.layout;
          const anchorPos = {
            x: bounds.center.x - bounds.sizeX * 0.42,
            z: bounds.center.z + bounds.sizeZ * 0.36,
          };
          const errPartId = live.diagnostics[0]?.partInstanceIds[0];
          const focusId = errPartId ?? live.selectedPartIds[0];
          const targetPart: PartLayout3D | undefined = focusId ? partLayoutMap.get(focusId) : undefined;
          const hasError = Boolean(live.diagnostics.some((d) => d.severity === 'error'));
          sparkyRef.current.update({
            simTimeSec: simAnimSec,
            face: hasError ? 'worried' : live.isRunning ? 'big_smile' : 'happy',
            anchorPos,
            targetPos: targetPart ? targetPart.center : null,
            isError: hasError,
          });
        }
      }

      renderer.render(scene, camera);
      needsStaticFrameRef.current = false;
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      sparkyGuide.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [webglSupported, applyCameraPreset, selectPart, setInspectorOpen]);

  // Update DPR on Lite 3D toggle dynamically
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLite3D ? 1 : 1.5));
  }, [isLite3D]);

  // Rebuild Cutting Mat, 3D Part Meshes & Curved Jumper Wires cleanly whenever circuit structure changes
  useEffect(() => {
    const root = circuitGroupRef.current;
    if (!root) return;

    // Clear previous scene meshes cleanly
    while (root.children.length > 0) {
      root.remove(root.children[0]);
    }
    partVisualsRef.current.clear();
    pickTargetsRef.current = [];
    wireDotsRef.current = [];

    const { bounds, partLayouts, wireLayouts } = layout;

    // 1. Soft Cutting Mat Workbench Surface
    const matTex = createCuttingMatTexture(bounds.sizeX, bounds.sizeZ);
    const matBoard = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.sizeX, 0.35, bounds.sizeZ),
      new THREE.MeshStandardMaterial({ color: 0x0b1c20, roughness: 0.85, metalness: 0.05 })
    );
    matBoard.position.set(bounds.center.x, -0.175, bounds.center.z);
    root.add(matBoard);

    const matTop = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.sizeX, bounds.sizeZ),
      new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.82, metalness: 0.04 })
    );
    matTop.rotation.x = -Math.PI / 2;
    matTop.position.set(bounds.center.x, 0.005, bounds.center.z);
    root.add(matTop);

    // 2. Build all Components in exact 2D-to-3D order & proportions
    for (const pLayout of partLayouts) {
      const built = buildPartMesh3D(THREE, pLayout, { lite: isLite3D });
      root.add(built.group);
      partVisualsRef.current.set(pLayout.part.instanceId, built);
      pickTargetsRef.current.push(...built.pinMeshes, built.group);
    }

    // 3. Build 3D Curved Jumper Wires with Plug Ends + Current Flow Dots
    const plugGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.36, isLite3D ? 6 : 10);
    const brassTipGeo = new THREE.CylinderGeometry(0.05, 0.04, 0.18, 6);
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });
    const dotGeo = new THREE.SphereGeometry(0.11, 8, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    for (const wLayout of wireLayouts) {
      const pts = wLayout.controlPoints.map((p) => new THREE.Vector3(p.x, p.y, p.z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const wireMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(wLayout.wire.color || '#ff6a3d'),
        roughness: 0.38,
        metalness: 0.12,
      });
      const tubeGeo = new THREE.TubeGeometry(curve, isLite3D ? 14 : 26, 0.085, isLite3D ? 5 : 8, false);
      const tube = new THREE.Mesh(tubeGeo, wireMat);
      root.add(tube);

      // Insulated plug housings sitting in the exact holes/pins at both ends
      for (const endPos of [wLayout.fromPos, wLayout.toPos]) {
        const plug = new THREE.Mesh(plugGeo, wireMat);
        plug.position.set(endPos.x, endPos.y + 0.22, endPos.z);
        root.add(plug);

        const tip = new THREE.Mesh(brassTipGeo, tipMat);
        tip.position.set(endPos.x, endPos.y + 0.02, endPos.z);
        root.add(tip);
      }

      // Pool 3 current dots per wire
      const dots: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.visible = false;
        root.add(dot);
        dots.push(dot);
      }
      wireDotsRef.current.push({ wireId: wLayout.wire.id, curve, meshes: dots });
    }

    needsStaticFrameRef.current = true;
  }, [layout, isLite3D]);

  // Reframe nicely only when parts count changes significantly (initial open or loading new example)
  const prevPartCountRef = useRef(0);
  useEffect(() => {
    if (parts.length !== prevPartCountRef.current) {
      const wasEmpty = prevPartCountRef.current === 0;
      prevPartCountRef.current = parts.length;
      if (wasEmpty || Math.abs(parts.length - prevPartCountRef.current) > 2) {
        applyCameraPreset('reset', false);
      }
    }
  }, [parts.length, applyCameraPreset]);

  const pinTelemetry = pinBadge ? snapshot?.partStates[pinBadge.partInstanceId] : undefined;
  const pinV = pinBadge ? pinTelemetry?.pinVoltages[pinBadge.pinId] ?? 0 : 0;
  const pinI = pinBadge ? pinTelemetry?.pinCurrents[pinBadge.pinId] ?? 0 : 0;

  if (!webglSupported) {
    return (
      <div
        data-testid="viewer-3d-fallback"
        className="glass-panel flex h-full w-full flex-col items-center justify-center p-8 text-center"
      >
        <div className="glass-pill mb-4 flex h-14 w-14 items-center justify-center text-orange-400">
          <Box className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          3D Preview Unavailable (No WebGL)
        </h2>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
          Your browser or graphics driver could not create a WebGL 3D context right now. All your
          circuits, simulation, and tools work normally in the 2D Editor.
        </p>
        <button
          type="button"
          onClick={() => setViewMode('2d')}
          className="glass-accent-btn glass-focus mt-5 rounded-full px-5 py-2 text-xs font-semibold"
        >
          Return to 2D Editor
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="viewer-3d-container"
      data-lite-3d={isLite3D ? 'true' : 'false'}
      className="glass-canvas-surface relative h-full w-full overflow-hidden rounded-[26px]"
    >
      <div ref={hostRef} className="h-full w-full" aria-label="3D Circuit Preview" />

      {/* Top-left Camera Preset & Controls Bar */}
      <div className="glass-pill absolute left-3.5 top-3.5 z-20 flex flex-wrap items-center gap-1 px-2 py-1 text-[11px]">
        {(
          [
            { id: 'reset', label: 'Reset' },
            { id: 'top', label: 'Top' },
            { id: 'front', label: 'Front' },
            { id: 'side', label: 'Side' },
          ] as Array<{ id: CameraPresetAngle; label: string }>
        ).map((p) => (
          <button
            key={p.id}
            type="button"
            data-testid={`cam-preset-${p.id}`}
            onClick={() => applyCameraPreset(p.id, false)}
            className="glass-focus flex items-center gap-1 rounded-full px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-white/15"
          >
            {p.id === 'reset' && <RotateCcw className="h-3 w-3" />}
            {p.label}
          </button>
        ))}

        <span className="h-4 w-px bg-white/25" aria-hidden="true" />

        <button
          type="button"
          data-testid="cam-autorotate-btn"
          onClick={() => setAutoRotate((v) => !v)}
          className={`glass-focus flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
            autoRotate
              ? 'glass-accent-btn'
              : 'text-[var(--text-secondary)] hover:bg-white/15'
          }`}
        >
          <RefreshCw className="h-3 w-3" />
          Auto-rotate
        </button>

        <button
          type="button"
          data-testid="3d-dots-btn"
          onClick={() => setShowCurrentDots((v) => !v)}
          className={`glass-focus flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
            showCurrentDots && !isLite3D
              ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50'
              : 'text-[var(--text-secondary)] hover:bg-white/15'
          }`}
        >
          <Zap className="h-3 w-3" />
          Dots
        </button>

        <button
          type="button"
          data-testid="3d-sparky-btn"
          onClick={() => setShowSparky3D((v) => !v)}
          className={`glass-focus flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
            showSparky3D && !isLite3D
              ? 'bg-orange-500/20 text-orange-200 ring-1 ring-orange-400/50'
              : 'text-[var(--text-secondary)] hover:bg-white/15'
          }`}
        >
          {showSparky3D ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          <Bot className="h-3 w-3" />
        </button>

        <button
          type="button"
          data-testid="3d-lite-btn"
          onClick={() => {
            setManualLite3D((v) => !v);
            setAutoLite3D(false);
          }}
          className={`glass-focus flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
            isLite3D
              ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/50'
              : 'text-[var(--text-secondary)] hover:bg-white/15'
          }`}
        >
          <Gauge className="h-3 w-3" />
          {isLite3D ? 'Lite 3D' : 'Std 3D'}
        </button>

        <button
          type="button"
          data-testid="3d-screenshot-btn"
          onClick={handleScreenshot}
          title="Save 3D view screenshot as PNG"
          className="glass-focus flex items-center gap-1 rounded-full px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-white/15"
        >
          <Camera className="h-3 w-3" />
          Shot
        </button>
      </div>

      {/* Top-right Read-only Indicator & FPS badge */}
      <div className="glass-pill pointer-events-none absolute right-14 top-3.5 z-20 flex items-center gap-2 px-3 py-1 font-mono text-[10.5px] text-slate-200">
        <Sparkles className="h-3 w-3 text-orange-400" />
        <span>3D View · Drag to orbit · Scroll zoom</span>
        <span
          data-testid="viewer-3d-fps"
          className="rounded-full bg-white/10 px-1.5 py-0.5 text-emerald-300"
        >
          {fpsReadout} FPS
        </span>
      </div>

      {/* Pin inspection tooltip on 3D pin click */}
      {pinBadge && (
        <div
          data-testid="viewer-3d-pin-badge"
          className="glass-pill absolute bottom-4 left-4 z-20 flex items-center gap-2.5 px-3.5 py-2 text-xs shadow-xl"
        >
          <div>
            <div className="font-semibold text-white">
              {pinBadge.partName} · <span className="text-orange-300">{pinBadge.pinName}</span>
            </div>
            <div className="font-mono text-[11px] text-teal-300">
              {pinBadge.electricalType.toUpperCase()} • {isRunning ? `${formatVoltage(pinV)} • ${formatCurrent(pinI)}` : 'Standby (click Run)'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPinBadge(null)}
            className="rounded-full px-1.5 py-0.5 text-xs text-slate-300 hover:bg-white/15"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
};
