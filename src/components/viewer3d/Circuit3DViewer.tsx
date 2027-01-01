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
import { formatBreadboardHoverLabel, isBreadboardPartId } from '@/parts/definitions/breadboard';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { getSemanticWireColor } from '@/utils/wireRouter';
import {
  buildCircuit3DLayout,
  CameraPresetAngle,
  computeCameraPreset3D,
  describeWireInspection3D,
  findNearestBreadboardHole3D,
  PartLayout3D,
  resolvePinLiveTelemetry3D,
  Vec3,
} from '@/viewer3d/circuit3dLayout';
import {
  buildPartMesh3D,
  BuiltPart3D,
  Part3DAnimationTargets,
} from '@/viewer3d/models3d';
import {
  computeDisplay3DState,
  computeLed3DState,
  computeMotorAndFan3DSpeed,
  computeServo3DAngleDeg,
  computeWireCurrentDotMotion3D,
  evaluate3DPerformanceWatchdog,
  isPartBurning3D,
  VIEWER_3D_PERF_BUDGET,
} from '@/viewer3d/liveSimulation3d';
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
  line: string,
  statusLine = '0x3C OK'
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
    ctx.fillText(line.slice(0, 18), 128, 62, 220);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(statusLine.slice(0, 22), 128, 104, 220);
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

type Inspect3DBadge =
  | {
      kind: 'pin';
      partInstanceId: string;
      partId: string;
      partName: string;
      pinId: string;
      pinName: string;
      electricalType: string;
      worldPos: Vec3;
    }
  | {
      kind: 'wire';
      wireId: string;
    };

function disposeObject3DTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        materials.add(m);
        const map = (m as THREE.MeshStandardMaterial).map;
        if (map) textures.add(map);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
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
  const selectedWireId = useCircuitStore((s) => s.selectedWireId);
  const selectedWireIds = useCircuitStore((s) => s.selectedWireIds);
  const wireSettings = useCircuitStore((s) => s.wireSettings);
  const selectPart = useCircuitStore((s) => s.selectPart);
  const selectWire = useCircuitStore((s) => s.selectWire);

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
  const [inspectBadge, setInspectBadge] = useState<Inspect3DBadge | null>(null);
  const [screenshotSaved, setScreenshotSaved] = useState(false);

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
    selectedWireId,
    selectedWireIds,
    inspectBadge,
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
    selectedWireId,
    selectedWireIds,
    inspectBadge,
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
  const pinBeaconRef = useRef<THREE.Mesh | null>(null);
  const sparkyRef = useRef<Sparky3DGuideHandle | null>(null);
  const partVisualsRef = useRef<Map<string, BuiltPart3D>>(new Map());
  const wireVisualsRef = useRef<Map<string, { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }>>(new Map());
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
  const startLoopRef = useRef<(() => void) | null>(null);
  const stopLoopRef = useRef<(() => void) | null>(null);
  const reducedMotionRef = useRef<boolean>(
    typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
  const motorAnglesRef = useRef<Map<string, number>>(new Map());
  const fanAnglesRef = useRef<Map<string, number>>(new Map());
  const servoAnglesRef = useRef<Map<string, number>>(new Map());
  const screenshotTimerRef = useRef<number | null>(null);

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
    setScreenshotSaved(true);
    if (screenshotTimerRef.current !== null) window.clearTimeout(screenshotTimerRef.current);
    screenshotTimerRef.current = window.setTimeout(() => setScreenshotSaved(false), 1400);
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
    renderer.shadowMap.enabled = VIEWER_3D_PERF_BUDGET.shadowsEnabled;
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

    // Glowing ring beacon shown over the selected component pin or breadboard hole
    const pinBeaconGeo = new THREE.RingGeometry(0.14, 0.25, 24);
    const pinBeaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide });
    const pinBeacon = new THREE.Mesh(pinBeaconGeo, pinBeaconMat);
    pinBeacon.rotation.x = -Math.PI / 2;
    pinBeacon.visible = false;
    pinBeacon.name = 'pin_selection_beacon';
    scene.add(pinBeacon);
    pinBeaconRef.current = pinBeacon;

    const sparkyGuide = createSparky3DGuide(THREE);
    scene.add(sparkyGuide.group);
    scene.add(sparkyGuide.pointerBeam);
    scene.add(sparkyGuide.pointerTip);
    sparkyRef.current = sparkyGuide;

    const markStaticDirty = () => {
      needsStaticFrameRef.current = true;
    };
    controls.addEventListener('change', markStaticDirty);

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
        setInspectBadge(null);
        selectWire(null, false);
        return;
      }

      const firstDist = hits[0].distance;
      const pinHit = hits.find(
        (h) => h.object.userData?.pickKind === 'pin' && h.distance <= firstDist + 0.35
      );
      const wireHit = hits.find(
        (h) => h.object.userData?.pickKind === 'wire' && h.distance <= firstDist + 0.28
      );

      // Prefer exact component pin hits, then jumper wires, then breadboard holes / part bodies
      if (pinHit && (!wireHit || pinHit.distance <= wireHit.distance + 0.12)) {
        const ud = pinHit.object.userData;
        const partId = String(ud.partInstanceId);
        const pinId = String(ud.pinId);
        selectPart(partId, false);
        setInspectorOpen(true);
        const partObj = liveStateRef.current.parts.find((p) => p.instanceId === partId);
        const def = partObj ? getPartDefinition(partObj.partId) : undefined;
        const pinLayout = liveStateRef.current.layout.partLayoutMap.get(partId)?.pins[pinId];
        setInspectBadge({
          kind: 'pin',
          partInstanceId: partId,
          partId: partObj?.partId ?? '',
          partName: def?.name ?? 'Part',
          pinId,
          pinName: String(ud.pinName ?? pinId),
          electricalType: String(ud.electricalType ?? 'passive'),
          worldPos: pinLayout?.worldPos ?? {
            x: pinHit.point.x,
            y: pinHit.point.y,
            z: pinHit.point.z,
          },
        });
        return;
      }

      if (wireHit) {
        const wireId = String(wireHit.object.userData.wireId);
        selectWire(wireId, false);
        setInspectBadge({ kind: 'wire', wireId });
        return;
      }

      const partHit = hits.find((h) => h.object.userData?.partInstanceId);
      if (!partHit) return;
      const partId = String(partHit.object.userData.partInstanceId);
      const partObj = liveStateRef.current.parts.find((p) => p.instanceId === partId);
      const def = partObj ? getPartDefinition(partObj.partId) : undefined;

      if (partObj && def && isBreadboardPartId(partObj.partId)) {
        const bLayout = liveStateRef.current.layout.partLayoutMap.get(partId);
        const hole = bLayout
          ? findNearestBreadboardHole3D(bLayout, partHit.point.x, partHit.point.z, 4.6)
          : null;
        selectPart(partId, false);
        setInspectorOpen(true);
        if (hole) {
          setInspectBadge({
            kind: 'pin',
            partInstanceId: partId,
            partId: partObj.partId,
            partName: def.name,
            pinId: hole.pinId,
            pinName: formatBreadboardHoverLabel(partObj, hole.pinId),
            electricalType: hole.electricalType,
            worldPos: hole.worldPos,
          });
          return;
        }
        setInspectBadge(null);
        setInspectorOpen(true);
        return;
      }

      selectPart(partId, false);
      setInspectorOpen(true);
      setInspectBadge(null);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Animation loop (truly stops rAF when hidden or in 2D mode; demand-renders when idle in Lite/reduced motion)
    let rafId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let fpsAccumMs = 0;
    let fpsFrames = 0;
    let slowCount = 0;
    let simAnimSec = 0;

    const frame = (now: number) => {
      const live = liveStateRef.current;
      if (disposed || live.viewMode !== '3d' || document.hidden) {
        rafId = 0;
        lastNow = now;
        return;
      }
      rafId = requestAnimationFrame(frame);

      const dt = Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      simAnimSec += dt;

      // Track FPS every ~600ms with tiered watchdog (hide Sparky first, then auto-Lite 3D)
      fpsFrames += 1;
      fpsAccumMs += dt * 1000;
      if (fpsAccumMs >= 600) {
        const currentFps = Math.round((fpsFrames * 1000) / fpsAccumMs);
        setFpsReadout(currentFps);
        const decision = evaluate3DPerformanceWatchdog({
          currentFps,
          slowWindows: slowCount,
          isLite3D: live.isLite3D,
          showSparky3D: live.showSparky3D,
          partCount: live.parts.length,
        });
        slowCount = decision.nextSlowWindows;
        if (decision.hideSparky) {
          setShowSparky3D(false);
        }
        if (decision.activateLite3D) {
          setAutoLite3D(true);
        }
        fpsFrames = 0;
        fpsAccumMs = 0;
      }

      // Skip redundant WebGL draw calls when completely idle in Lite / reduced-motion mode
      const isIdle = !live.isRunning && !live.autoRotate && !cameraLerpRef.current?.active;
      if (isIdle && (live.isLite3D || reducedMotionRef.current) && !needsStaticFrameRef.current) {
        controls.update();
        return;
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
      controls.autoRotateSpeed = 1.1;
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

        const isBurning = isPartBurning3D(pLayout.def, pLayout.part.props, rt, live.isRunning);

        // LED & RGB LED glow (real current proportionality + RGB mixing)
        if (anim.ledDomeMat) {
          const ledState = computeLed3DState(pLayout.def, pLayout.part.props, rt, live.isRunning);
          anim.ledDomeMat.color.setHex(ledState.colorHex);
          anim.ledDomeMat.emissive.setHex(ledState.colorHex);
          anim.ledDomeMat.emissiveIntensity = ledState.emissiveIntensity;
          if (anim.ledHalo && anim.ledHaloMat) {
            anim.ledHalo.visible = !live.isLite3D && ledState.haloOpacity > 0.01;
            anim.ledHaloMat.color.setHex(ledState.colorHex);
            anim.ledHaloMat.opacity = ledState.haloOpacity;
          }
        }

        // Overheated resistor red-hot thermal glow
        if (anim.resistorBodyMat && anim.resistorBaseColorHex !== undefined) {
          if (isBurning) {
            const pulse = 0.65 + Math.sin(simAnimSec * 8) * 0.25;
            anim.resistorBodyMat.color.setHex(0xdc2626);
            anim.resistorBodyMat.emissive.setHex(0xef4444);
            anim.resistorBodyMat.emissiveIntensity = pulse;
          } else {
            anim.resistorBodyMat.color.setHex(anim.resistorBaseColorHex);
            anim.resistorBodyMat.emissive.setHex(0x000000);
            anim.resistorBodyMat.emissiveIntensity = 0;
          }
        }

        // Universal burnout / overheat billowing smoke puffs
        if (anim.smokeGroup) {
          anim.smokeGroup.visible = isBurning && !live.isLite3D;
          if (anim.smokeGroup.visible) {
            anim.smokeGroup.children.forEach((puff, idx) => {
              const cycle = (simAnimSec * 0.85 + idx * 0.33) % 1;
              puff.position.y = cycle * 1.35;
              puff.position.x = Math.sin(simAnimSec * 2.2 + idx * 2) * 0.16 * cycle;
              puff.scale.setScalar(0.75 + cycle * 0.85);
            });
          }
        }

        // DC / Gear / Vibration Motor & 12V PWM Fan spin proportional to voltage & PWM
        if (anim.motorRotor || anim.fanRotor) {
          const speed = computeMotorAndFan3DSpeed(pLayout.def, pLayout.part.props, rt, live.isRunning);
          if (anim.motorRotor && Math.abs(speed.radPerSec) > 0.01) {
            const cur = motorAnglesRef.current.get(pLayout.part.instanceId) ?? 0;
            const next = cur + dt * speed.radPerSec;
            motorAnglesRef.current.set(pLayout.part.instanceId, next);
            anim.motorRotor.rotation.x = next;
          }
          if (anim.fanRotor && Math.abs(speed.radPerSec) > 0.01) {
            const cur = fanAnglesRef.current.get(pLayout.part.instanceId) ?? 0;
            const next = cur + dt * speed.radPerSec;
            fanAnglesRef.current.set(pLayout.part.instanceId, next);
            anim.fanRotor.rotation.y = next;
          }
        }

        // Servo horn smooth angle (0-180 deg)
        if (anim.servoArm) {
          const targetDeg = computeServo3DAngleDeg(pLayout.def, pLayout.part.props, rt, live.isRunning);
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
          const disp = computeDisplay3DState(pLayout.def, pLayout.part.props, rt, live.isRunning);
          if (disp.kind === 'oled') {
            const key = `${disp.powered}|${disp.line1}|${disp.statusLine}`;
            if (anim.lastOledKey !== key) {
              anim.lastOledKey = key;
              drawOledLiveTexture(anim.oledCtx, anim.oledTex, disp.powered, disp.line1, disp.statusLine);
            }
          }
        }

        // LCD 16x2 / 20x4 / I2C live CanvasTexture
        if (anim.lcdCtx && anim.lcdTex) {
          const disp = computeDisplay3DState(pLayout.def, pLayout.part.props, rt, live.isRunning);
          if (disp.kind === 'lcd') {
            const key = `${disp.powered}|${disp.line1}|${disp.line2}`;
            if (anim.lastLcdKey !== key) {
              anim.lastLcdKey = key;
              drawLcdLiveTexture(anim.lcdCtx, anim.lcdTex, disp.powered, disp.line1, disp.line2);
            }
          }
        }

        // 7-Segment Display individual bars a..g + dp
        if (anim.sevenSegMats && anim.sevenSegBaseHex !== undefined) {
          const disp = computeDisplay3DState(pLayout.def, pLayout.part.props, rt, live.isRunning);
          if (disp.kind === 'seven-segment') {
            for (const [segId, mat] of Object.entries(anim.sevenSegMats)) {
              const lvl = disp.segments[segId as keyof typeof disp.segments] ?? 0;
              if (lvl > 0.05) {
                mat.color.setHex(disp.burnedOut ? 0x2a1a14 : anim.sevenSegBaseHex);
                mat.emissive.setHex(anim.sevenSegBaseHex);
                mat.emissiveIntensity = disp.burnedOut ? 0.2 : 0.35 + lvl * 1.9;
              } else {
                mat.color.setHex(0x2a1e24);
                mat.emissiveIntensity = 0.03;
              }
            }
          }
        }
      }

      // Highlight selected jumper wires & animate current dots along energized curves
      const activeWireSet = new Set<string>(live.selectedWireIds);
      if (live.selectedWireId) activeWireSet.add(live.selectedWireId);
      if (live.inspectBadge?.kind === 'wire') activeWireSet.add(live.inspectBadge.wireId);

      wireVisualsRef.current.forEach((entry, wId) => {
        const isSel = activeWireSet.has(wId);
        if (isSel) {
          entry.mat.emissive.copy(entry.baseColor);
          entry.mat.emissiveIntensity = 0.55 + Math.sin(simAnimSec * 5) * 0.12;
        } else {
          entry.mat.emissive.setHex(0x000000);
          entry.mat.emissiveIntensity = 0;
        }
      });

      // Position glowing amber beacon on selected pin or breadboard hole
      if (pinBeaconRef.current) {
        if (live.inspectBadge?.kind === 'pin') {
          const wp = live.inspectBadge.worldPos;
          pinBeaconRef.current.visible = true;
          pinBeaconRef.current.position.set(wp.x, wp.y + 0.025, wp.z);
          const pulse = 1 + Math.sin(simAnimSec * 5) * 0.08;
          pinBeaconRef.current.scale.set(pulse, pulse, 1);
        } else {
          pinBeaconRef.current.visible = false;
        }
      }

      const showDots = live.showCurrentDots && !live.isLite3D && live.wireSettings.showCurrentDots;
      for (const wd of wireDotsRef.current) {
        const metrics = live.snapshot?.wireMetrics[wd.wireId];
        const motion = computeWireCurrentDotMotion3D(metrics?.current ?? 0, live.isRunning, showDots);

        wd.meshes.forEach((dot, idx) => {
          dot.visible = motion.active;
          if (motion.active) {
            let t = (simAnimSec * motion.speed * motion.direction + idx / wd.meshes.length) % 1;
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
          sparkyRef.current.pointerTip.visible = false;
        } else {
          const { bounds, partLayoutMap } = live.layout;
          const anchorPos = {
            x: bounds.center.x - bounds.sizeX * 0.42,
            z: bounds.center.z + bounds.sizeZ * 0.36,
          };
          const diagPartId = activeDiag?.partInstanceIds[0];
          const errPartId = live.diagnostics.find((d) => d.severity === 'error')?.partInstanceIds[0];
          const targetPartId = diagPartId ?? errPartId ?? live.selectedPartIds[0];
          const targetPart: PartLayout3D | undefined = targetPartId ? partLayoutMap.get(targetPartId) : undefined;
          const targetPos =
            live.inspectBadge?.kind === 'pin' && !diagPartId && !errPartId
              ? live.inspectBadge.worldPos
              : targetPart
              ? targetPart.center
              : null;
          const hasError = Boolean(errPartId);
          sparkyRef.current.update({
            simTimeSec: simAnimSec,
            face: hasError ? 'worried' : live.isRunning ? 'big_smile' : 'happy',
            anchorPos,
            targetPos,
            isError: hasError,
            reducedMotion: reducedMotionRef.current,
          });
        }
      }

      renderer.render(scene, camera);
      needsStaticFrameRef.current = false;
    };

    const startLoop = () => {
      if (disposed || rafId !== 0 || document.hidden || liveStateRef.current.viewMode !== '3d') {
        return;
      }
      lastNow = performance.now();
      needsStaticFrameRef.current = true;
      rafId = requestAnimationFrame(frame);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    startLoopRef.current = startLoop;
    stopLoopRef.current = stopLoop;
    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      startLoopRef.current = null;
      stopLoopRef.current = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      controls.removeEventListener('change', markStaticDirty);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      if (circuitGroupRef.current) {
        disposeObject3DTree(circuitGroupRef.current);
      }
      pinBeaconGeo.dispose();
      pinBeaconMat.dispose();
      pinBeaconRef.current = null;
      controls.dispose();
      sparkyGuide.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [webglSupported, applyCameraPreset, selectPart, selectWire, setInspectorOpen]);

  // Pause/resume rAF strictly when switching between 2D and 3D views
  useEffect(() => {
    if (viewMode === '3d') {
      startLoopRef.current?.();
    } else {
      stopLoopRef.current?.();
    }
  }, [viewMode]);

  // Mark scene dirty whenever selection, running state, or snapshot changes during demand rendering
  useEffect(() => {
    needsStaticFrameRef.current = true;
  }, [isRunning, snapshot, diagnostics, selectedPartIds, selectedWireId, inspectBadge, autoRotate, showCurrentDots, showSparky3D]);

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

    // Clear & dispose previous scene meshes cleanly
    disposeObject3DTree(root);
    while (root.children.length > 0) {
      root.remove(root.children[0]);
    }
    partVisualsRef.current.clear();
    wireVisualsRef.current.clear();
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

    // 3. Build 3D Curved Jumper Wires with DuPont Plug Housings, Color Collars, Silver Pins & Current Dots
    const housingGeo = new THREE.BoxGeometry(0.21, 0.36, 0.21);
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.58,
      metalness: 0.14,
    });
    const collarGeo = new THREE.CylinderGeometry(0.115, 0.095, 0.10, isLite3D ? 6 : 10);
    const pinTipGeo = new THREE.CylinderGeometry(0.042, 0.034, 0.22, 6);
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.24, metalness: 0.88 });
    const dotGeo = new THREE.SphereGeometry(0.11, 8, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    const colorByMeaning = liveStateRef.current.wireSettings.colorByMeaning;
    const netInfo = liveStateRef.current.snapshot?.netInfo;

    for (const wLayout of wireLayouts) {
      const pts = wLayout.controlPoints.map((p) => new THREE.Vector3(p.x, p.y, p.z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const wireHex = colorByMeaning
        ? getSemanticWireColor(wLayout.wire, liveStateRef.current.parts, netInfo, getPartDefinition)
        : wLayout.wire.color || '#ff6a3d';
      const baseColor = new THREE.Color(wireHex);
      const wireMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.36,
        metalness: 0.1,
      });
      const tubeGeo = new THREE.TubeGeometry(curve, isLite3D ? 14 : 28, 0.082, isLite3D ? 5 : 8, false);
      const tube = new THREE.Mesh(tubeGeo, wireMat);
      tube.userData = { pickKind: 'wire', wireId: wLayout.wire.id };
      root.add(tube);
      pickTargetsRef.current.push(tube);
      wireVisualsRef.current.set(wLayout.wire.id, { mat: wireMat, baseColor });

      // Realistic DuPont crimp housings, color strain collars & silver male pins seated in the exact holes
      for (const endPos of [wLayout.fromPos, wLayout.toPos]) {
        const housing = new THREE.Mesh(housingGeo, housingMat);
        housing.position.set(endPos.x, endPos.y + 0.24, endPos.z);
        housing.userData = { pickKind: 'wire', wireId: wLayout.wire.id };
        root.add(housing);
        pickTargetsRef.current.push(housing);

        const collar = new THREE.Mesh(collarGeo, wireMat);
        collar.position.set(endPos.x, endPos.y + 0.45, endPos.z);
        collar.userData = { pickKind: 'wire', wireId: wLayout.wire.id };
        root.add(collar);

        const tip = new THREE.Mesh(pinTipGeo, tipMat);
        tip.position.set(endPos.x, endPos.y + 0.03, endPos.z);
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
  }, [layout, isLite3D, wireSettings.colorByMeaning]);

  // Keep 3D inspection badge in sync if a wire is selected from the 2D store / externally
  useEffect(() => {
    if (selectedWireId) {
      setInspectBadge((prev) =>
        prev?.kind === 'wire' && prev.wireId === selectedWireId
          ? prev
          : { kind: 'wire', wireId: selectedWireId }
      );
    } else {
      setInspectBadge((prev) => (prev?.kind === 'wire' ? null : prev));
    }
  }, [selectedWireId]);

  // Reframe nicely only when parts count changes significantly (initial open or loading new example)
  const prevPartCountRef = useRef(0);
  useEffect(() => {
    const prev = prevPartCountRef.current;
    if (parts.length !== prev) {
      prevPartCountRef.current = parts.length;
      if (prev === 0 || Math.abs(parts.length - prev) > 2) {
        applyCameraPreset('reset', false);
      }
    }
  }, [parts.length, applyCameraPreset]);

  const pinTelemetry =
    inspectBadge?.kind === 'pin'
      ? resolvePinLiveTelemetry3D(
          snapshot,
          inspectBadge.partInstanceId,
          inspectBadge.pinId,
          inspectBadge.partId
        )
      : null;

  const inspectedWireObj =
    inspectBadge?.kind === 'wire'
      ? wires.find((w) => w.id === inspectBadge.wireId) ?? null
      : null;
  const wireInspection = inspectedWireObj
    ? describeWireInspection3D(inspectedWireObj, parts, snapshot, getPartDefinition)
    : null;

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
          className={`glass-focus flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
            screenshotSaved
              ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
              : 'text-[var(--text-primary)] hover:bg-white/15'
          }`}
        >
          <Camera className="h-3 w-3" />
          {screenshotSaved ? 'Saved!' : 'Shot'}
        </button>
      </div>

      {/* Top-right Read-only Indicator & FPS badge */}
      <div className="glass-pill pointer-events-none absolute right-14 top-3.5 z-20 flex items-center gap-2 px-3 py-1 font-mono text-[10.5px] text-slate-200">
        <Sparkles className="h-3 w-3 text-orange-400" />
        <span className="hidden xl:inline">3D View · Drag to orbit · Scroll zoom</span>
        <span
          data-testid="viewer-3d-fps"
          className="rounded-full bg-white/10 px-1.5 py-0.5 text-emerald-300"
        >
          {fpsReadout} FPS
        </span>
      </div>

      {/* Pin / Breadboard Hole / Jumper Wire inspection tooltip on 3D click */}
      {inspectBadge?.kind === 'pin' && pinTelemetry && (
        <div
          data-testid="viewer-3d-pin-badge"
          className="glass-pill absolute bottom-4 left-4 z-20 flex items-center gap-2.5 px-3.5 py-2 text-xs shadow-xl"
        >
          <div>
            <div className="font-semibold text-white">
              {inspectBadge.partName} · <span className="text-orange-300">{inspectBadge.pinName}</span>
            </div>
            <div className="font-mono text-[11px] text-teal-300">
              {inspectBadge.electricalType.toUpperCase()}
              {pinTelemetry.netId ? ` (${pinTelemetry.netId === '0' ? 'GND' : pinTelemetry.netId})` : ''}
              {' • '}
              {formatVoltage(pinTelemetry.voltage)}
              {isRunning && Math.abs(pinTelemetry.current) >= 1e-6
                ? ` • ${formatCurrent(pinTelemetry.current)}`
                : !isRunning
                ? ' (Standby)'
                : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInspectBadge(null)}
            className="rounded-full px-1.5 py-0.5 text-xs text-slate-300 hover:bg-white/15"
          >
            ×
          </button>
        </div>
      )}

      {inspectBadge?.kind === 'wire' && wireInspection && (
        <div
          data-testid="viewer-3d-pin-badge"
          className="glass-pill absolute bottom-4 left-4 z-20 flex items-center gap-2.5 px-3.5 py-2 text-xs shadow-xl"
        >
          <div>
            <div className="font-semibold text-white">
              <span className="text-orange-300">{wireInspection.name}</span> · {wireInspection.endpoints}
            </div>
            <div className="font-mono text-[11px] text-teal-300">
              WIRE
              {wireInspection.netId ? ` (${wireInspection.netId === '0' ? 'GND' : wireInspection.netId})` : ''}
              {' • '}
              {formatVoltage(wireInspection.voltage)}
              {isRunning ? ` • ${formatCurrent(wireInspection.current)}` : ' (Standby)'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setInspectBadge(null);
              selectWire(null, false);
            }}
            className="rounded-full px-1.5 py-0.5 text-xs text-slate-300 hover:bg-white/15"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
};
