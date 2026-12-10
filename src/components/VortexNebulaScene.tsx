"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { FormulaAnalysis, MicroClimateState } from "@/types/formula";
import { createMezzotintThreeTexture } from "@/lib/mezzotintEngine";
import { sensoryAudio } from "@/lib/sensoryAudio";
import { OLFACTORY_FAMILY_META, PERFUME_CONCENTRATION_PRESETS } from "@/lib/v8LibraryData";
import { Video, Check } from "lucide-react";

interface VortexNebulaSceneProps {
  lang: "zh" | "en";
  modName: string;
  tierId: keyof typeof PERFUME_CONCENTRATION_PRESETS;
  analysis: FormulaAnalysis;
  timeHours: number;
  isPlaying: boolean;
  showAxisGrid: boolean;
  microClimate: MicroClimateState;
  onTimeUpdate: (nextHours: number) => void;
  onPlaybackComplete: () => void;
  onToggleMicroClimate: () => void;
  onChangeTier: (nextTier: keyof typeof PERFUME_CONCENTRATION_PRESETS) => void;
  onSensorPing?: (eventType: string, payload?: unknown) => void;
}

interface ParticleSeed {
  baseAngle: number;
  basePolar: number;
  baseRadius: number;
  orbitSpeed: number;
  infallDelay: number;
  infallDuration: number;
  luminosityWeight: number;
  baseSize: number;
  viscosityMobility: number;
  phaseOffset: number;
  toneTier: 1 | 2 | 3;
  family: string;
  color: THREE.Color;
}

interface DynamicOdorLabel {
  id: string;
  code: string;
  pct: number;
  color: string;
  x: number;
  y: number;
  visible: boolean;
}

const NEBULA_VERTEX_SHADER = `
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  void main() {
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (340.0 / max(0.8, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const NEBULA_FRAGMENT_SHADER = `
  varying vec3 vColor;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv) * 2.0;
    if (dist > 1.0) discard;

    float outerHalo = exp(-dist * dist * 2.8);
    float innerCore = exp(-dist * dist * 11.0);
    float alpha = (outerHalo * 0.42 + innerCore * 0.58);

    vec3 finalColor = vColor * (0.85 + innerCore * 1.15);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export default function VortexNebulaScene({
  lang,
  modName,
  tierId,
  analysis,
  timeHours,
  isPlaying,
  showAxisGrid,
  microClimate,
  onTimeUpdate,
  onPlaybackComplete,
  onToggleMicroClimate,
  onChangeTier,
  onSensorPing,
}: VortexNebulaSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(false);
  const [floatingLabels, setFloatingLabels] = useState<DynamicOdorLabel[]>([]);
  const [recordingState, setRecordingState] = useState<"IDLE" | "RECORDING" | "DONE">("IDLE");

  const tierPreset = PERFUME_CONCENTRATION_PRESETS[tierId] || PERFUME_CONCENTRATION_PRESETS.EdP_15;

  const sensorRef = useRef({
    targetTiltX: 0,
    targetTiltZ: 0,
    currentTiltX: 0,
    currentTiltZ: 0,
    sloshX: 0,
    sloshY: 0,
    sloshZ: 0,
    velX: 0,
    velY: 0,
    velZ: 0,
    agitation: 0,
    pointerNormX: 0,
    pointerNormY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    hasPointer: false,
    downX: 0,
    downY: 0,
  });

  const stateRef = useRef({
    timeHours,
    isPlaying,
    showAxisGrid,
    microClimate,
    tierPreset,
    onTimeUpdate,
    onPlaybackComplete,
  });
  stateRef.current = {
    timeHours,
    isPlaying,
    showAxisGrid,
    microClimate,
    tierPreset,
    onTimeUpdate,
    onPlaybackComplete,
  };

  const internalSimHoursRef = useRef<number>(timeHours);
  useEffect(() => {
    if (!isPlaying) {
      internalSimHoursRef.current = timeHours;
    }
  }, [timeHours, isPlaying]);

  const gridGroupRef = useRef<THREE.Group | null>(null);
  const windGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    if (gridGroupRef.current) {
      gridGroupRef.current.visible = showAxisGrid;
    }
    if (windGroupRef.current) {
      windGroupRef.current.visible = showAxisGrid && microClimate.enabled;
    }
  }, [showAxisGrid, microClimate.enabled]);

  // One-Click Viral Social Video Export (6s Engraved Mezzotint Reel with watermark & formula spectral badge)
  const handleExportViralVideo = async () => {
    if (recordingState === "RECORDING") return;
    const sourceCanvas = webglCanvasRef.current;
    if (!sourceCanvas) return;

    sensoryAudio.playCrystalTap(1.25);
    setRecordingState("RECORDING");
    onSensorPing?.("EXPORT_VIRAL_GALAXY_VIDEO", { modName, tierId });

    // Create a 720x1280 (9:16 IG Reels / TikTok / Shorts) composite canvas with Mezzotint frame & spectral signature
    const recCanvas = document.createElement("canvas");
    recCanvas.width = 720;
    recCanvas.height = 1280;
    const rCtx = recCanvas.getContext("2d");
    if (!rCtx) {
      setRecordingState("IDLE");
      return;
    }

    // Trigger gentle agitation pulse so the exported reel opens with mesmerizing fluid motion
    sensorRef.current.agitation = 0.75;
    sensorRef.current.velX = 0.85;
    sensorRef.current.velY = 0.65;

    const stream = recCanvas.captureStream(30);
    const mimeTypes = ["video/mp4", "video/webm;codecs=vp9", "video/webm"];
    const chosenMime = mimeTypes.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) || "";

    if (!chosenMime) {
      // Fallback: export high-res snapshot if browser lacks MediaRecorder
      const a = document.createElement("a");
      a.download = `${modName.replace(/\s+/g, "_")}_Galaxy.png`;
      a.href = sourceCanvas.toDataURL("image/png");
      a.click();
      setRecordingState("DONE");
      setTimeout(() => setRecordingState("IDLE"), 2200);
      return;
    }

    const recorder = new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 4_500_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      const ext = chosenMime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: chosenMime });
      const fileName = `Nanmen_${modName.replace(/\s+/g, "_")}.${ext}`;

      // Use native Web Share API on mobile if supported (direct share to IG/LINE/TikTok), otherwise download
      const file = new File([blob], fileName, { type: chosenMime });
      if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: modName,
          });
        } catch {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = fileName;
          a.click();
          URL.revokeObjectURL(url);
        }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      }
      setRecordingState("DONE");
      setTimeout(() => setRecordingState("IDLE"), 2500);
    };

    recorder.start();

    let drawId = 0;
    const startMs = performance.now();
    const durationMs = 5500; // 5.5-second loopable social reel

    const renderFrame = () => {
      const elapsed = performance.now() - startMs;
      rCtx.fillStyle = "#060608";
      rCtx.fillRect(0, 0, 720, 1280);

      // Center-crop WebGL crystal globe onto 9:16 portrait frame
      const sw = sourceCanvas.width;
      const sh = sourceCanvas.height;
      const scale = Math.max(720 / sw, 920 / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      rCtx.drawImage(sourceCanvas, (720 - dw) / 2, (1280 - dh) / 2 - 30, dw, dh);

      // Copperplate engraved frame & spectral telemetry signature (Zero formula leak)
      rCtx.strokeStyle = "rgba(244, 241, 234, 0.45)";
      rCtx.lineWidth = 1.5;
      rCtx.strokeRect(28, 28, 664, 1224);

      rCtx.fillStyle = "rgba(244, 241, 234, 0.65)";
      rCtx.font = "16px ui-monospace, SFMono-Regular, Menlo, monospace";
      rCtx.fillText("NANMEN SCENT LAB // 10.4", 54, 76);
      rCtx.textAlign = "right";
      rCtx.fillText(`${tierPreset.en} · ${analysis.tenacity_score}/100`, 666, 76);

      rCtx.textAlign = "left";
      rCtx.fillStyle = "#F4F1EA";
      rCtx.font = "34px Georgia, serif";
      rCtx.fillText(modName, 54, 1145);

      // Family color dots bar
      let dotX = 54;
      Object.entries(analysis.family_pct).forEach(([fam, pct]) => {
        const meta = OLFACTORY_FAMILY_META[fam as keyof typeof OLFACTORY_FAMILY_META] || OLFACTORY_FAMILY_META.Woody;
        rCtx.fillStyle = meta.color;
        rCtx.beginPath();
        rCtx.arc(dotX + 6, 1185, 6, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.fillStyle = "rgba(244, 241, 234, 0.8)";
        rCtx.font = "15px ui-monospace, SFMono-Regular, Menlo, monospace";
        const lbl = `${meta.label.toUpperCase()} ${Number(pct).toFixed(0)}%`;
        rCtx.fillText(lbl, dotX + 18, 1190);
        dotX += rCtx.measureText(lbl).width + 38;
      });

      if (elapsed < durationMs) {
        drawId = requestAnimationFrame(renderFrame);
      } else {
        cancelAnimationFrame(drawId);
        recorder.stop();
      }
    };
    renderFrame();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const s = sensorRef.current;

    if (s.hasPointer) {
      const dx = nx - s.lastPointerX;
      const dy = ny - s.lastPointerY;
      const speed = Math.hypot(dx, dy);
      if (speed > 0.004) {
        s.velX += dx * 2.2;
        s.velY += -dy * 1.8;
        s.velZ += dx * 1.4;
        s.agitation = Math.min(1.0, s.agitation + speed * 0.9);
      }
    }
    s.lastPointerX = nx;
    s.lastPointerY = ny;
    s.pointerNormX = nx;
    s.pointerNormY = ny;
    s.hasPointer = true;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    sensorRef.current.downX = e.clientX;
    sensorRef.current.downY = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const dist = Math.hypot(e.clientX - sensorRef.current.downX, e.clientY - sensorRef.current.downY);
    if (dist < 6) {
      sensorRef.current.agitation = Math.min(1.0, sensorRef.current.agitation + 0.55);
      sensorRef.current.velY += 1.4;
      sensoryAudio.playCrystalTap(1.05);
    }
  };

  const handleToggleMotion = async () => {
    if (motionEnabled) {
      setMotionEnabled(false);
      sensorRef.current.targetTiltX = 0;
      sensorRef.current.targetTiltZ = 0;
      sensorRef.current.agitation = 0;
      return;
    }
    try {
      const DevOrient = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      if (typeof DevOrient?.requestPermission === "function") {
        const res = await DevOrient.requestPermission();
        if (res !== "granted") return;
      }
      setMotionEnabled(true);
      sensoryAudio.playCrystalTap(1.15);
      onSensorPing?.("SNOWGLOBE_SENSOR_ENABLED", { tierId });
    } catch {
      setMotionEnabled(true);
    }
  };

  useEffect(() => {
    if (!motionEnabled) return;

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const betaRad = ((e.beta || 45) * Math.PI) / 180;
      const uprightDamping = Math.max(0.15, Math.abs(Math.cos(betaRad)));
      const clampedGamma = Math.max(-45, Math.min(45, e.gamma));
      const clampedBeta = Math.max(0, Math.min(85, e.beta)) - 42;
      const nextX = (clampedGamma / 45) * 0.45 * uprightDamping;
      const nextZ = (clampedBeta / 45) * 0.45;
      if (Math.abs(nextX - sensorRef.current.targetTiltX) < 0.35) sensorRef.current.targetTiltX = nextX;
      if (Math.abs(nextZ - sensorRef.current.targetTiltZ) < 0.35) sensorRef.current.targetTiltZ = nextZ;
    };

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.acceleration;
      if (acc && (acc.x !== null || acc.y !== null || acc.z !== null)) {
        const ax = Math.max(-12, Math.min(12, acc.x || 0));
        const ay = Math.max(-12, Math.min(12, acc.y || 0));
        const az = Math.max(-12, Math.min(12, acc.z || 0));
        const mag = Math.sqrt(ax * ax + ay * ay + az * az);
        if (mag > 0.6) {
          sensorRef.current.velX += -ax * 0.048;
          sensorRef.current.velZ += ay * 0.048;
          sensorRef.current.velY += az * 0.035;
          sensorRef.current.agitation = Math.min(1.0, sensorRef.current.agitation + mag * 0.035);
          sensoryAudio.playFluidSwell(Math.min(1, mag / 10));
        }
        return;
      }
      const accG = e.accelerationIncludingGravity;
      if (accG) {
        const magG = Math.abs(Math.sqrt((accG.x || 0) ** 2 + (accG.y || 0) ** 2 + (accG.z || 0) ** 2) - 9.81);
        if (magG > 0.9) {
          sensorRef.current.velX += (Math.random() - 0.5) * magG * 0.08;
          sensorRef.current.velZ += (Math.random() - 0.5) * magG * 0.08;
          sensorRef.current.agitation = Math.min(1.0, sensorRef.current.agitation + magG * 0.04);
        }
      }
    };

    window.addEventListener("deviceorientation", onOrientation);
    window.addEventListener("devicemotion", onMotion);
    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
      window.removeEventListener("devicemotion", onMotion);
    };
  }, [motionEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight - 56;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#060608");
    scene.fog = new THREE.FogExp2("#060608", 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 8.6);

    // preserveDrawingBuffer: true enables One-Click Video / Reel capture
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    webglCanvasRef.current = renderer.domElement;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 4.2;
    controls.maxDistance = 14;

    const GLOBE_RADIUS = 3.55;
    const mezzotintTex = createMezzotintThreeTexture();
    const crystalShell = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64),
      new THREE.MeshBasicMaterial({
        map: mezzotintTex,
        color: "#F4F1EA",
        transparent: true,
        opacity: 0.14,
        side: THREE.BackSide,
      })
    );

    const buildEtchedRing = (r: number, opacity: number, dash: boolean) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = dash
        ? new THREE.LineDashedMaterial({ color: "#F4F1EA", dashSize: 0.14, gapSize: 0.1, transparent: true, opacity })
        : new THREE.LineBasicMaterial({ color: "#F4F1EA", transparent: true, opacity });
      const line = new THREE.Line(geo, mat);
      if (dash) line.computeLineDistances();
      return line;
    };

    const equatorRim = buildEtchedRing(GLOBE_RADIUS, 0.36, false);
    const meridianRim1 = buildEtchedRing(GLOBE_RADIUS, 0.24, true);
    meridianRim1.rotation.z = Math.PI / 2;
    const meridianRim2 = buildEtchedRing(GLOBE_RADIUS, 0.24, true);
    meridianRim2.rotation.x = Math.PI / 2;
    scene.add(crystalShell, equatorRim, meridianRim1, meridianRim2);

    const coreColor = analysis.all_ifra_pass ? "#F4F1EA" : "#F59E0B";
    const blackHole = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 48, 48),
      new THREE.MeshBasicMaterial({ color: "#030305" })
    );
    const glowMat = new THREE.MeshBasicMaterial({
      color: coreColor,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
    });
    const glowSphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 48), glowMat);

    const perceptionRing = buildEtchedRing(0.45, 0.72, false);
    perceptionRing.rotation.set(Math.PI / 2.3, 0.18, 0);
    scene.add(blackHole, glowSphere, perceptionRing);

    const gridGroup = new THREE.Group();
    gridGroup.visible = stateRef.current.showAxisGrid;
    gridGroupRef.current = gridGroup;

    [1.25, 2.35, GLOBE_RADIUS].forEach((r, idx) => {
      gridGroup.add(buildEtchedRing(r, idx === 2 ? 0.35 : 0.2, true));
    });
    const axisMat = new THREE.LineDashedMaterial({
      color: "#F4F1EA",
      dashSize: 0.1,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.24,
    });
    const addDashedAxis = (p1: [number, number, number], p2: [number, number, number]) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p1), new THREE.Vector3(...p2)]), axisMat);
      l.computeLineDistances();
      gridGroup.add(l);
    };
    addDashedAxis([-GLOBE_RADIUS, 0, 0], [GLOBE_RADIUS, 0, 0]);
    addDashedAxis([0, -GLOBE_RADIUS, 0], [0, GLOBE_RADIUS, 0]);
    addDashedAxis([0, 0, -GLOBE_RADIUS], [0, 0, GLOBE_RADIUS]);

    const windGroup = new THREE.Group();
    windGroup.visible = stateRef.current.showAxisGrid && stateRef.current.microClimate.enabled;
    windGroupRef.current = windGroup;
    for (let s = -2; s <= 2; s++) {
      const yOff = s * 0.65;
      const maxSpan = Math.sqrt(Math.max(0.2, GLOBE_RADIUS * GLOBE_RADIUS - yOff * yOff)) * 0.88;
      const curvePts: THREE.Vector3[] = [];
      for (let step = 0; step <= 24; step++) {
        const t = (step / 24) * 2 - 1;
        const x = t * maxSpan;
        const waveY = yOff + Math.sin(t * Math.PI * 1.5 + s) * 0.22;
        const waveZ = Math.cos(t * Math.PI + s) * 0.35;
        curvePts.push(new THREE.Vector3(x, waveY, waveZ));
      }
      const streamLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curvePts),
        new THREE.LineDashedMaterial({ color: "#7DD3FC", dashSize: 0.16, gapSize: 0.1, transparent: true, opacity: 0.55 })
      );
      streamLine.computeLineDistances();
      windGroup.add(streamLine);
    }
    gridGroup.add(windGroup);
    scene.add(gridGroup);

    const totalParticles = 14000;
    const seeds: ParticleSeed[] = [];
    const positions = new Float32Array(totalParticles * 3);
    const colors = new Float32Array(totalParticles * 3);
    const sizes = new Float32Array(totalParticles);

    const rows = analysis.compounding_rows;
    const totalActive = Math.max(0.001, analysis.total_active_g);

    const familyCentroids: Record<string, { angle: number; polar: number; radius: number; code: string; pct: number; color: string }> = {};

    let cursor = 0;
    rows.forEach((row, idx) => {
      const share = row.active_g / totalActive;
      const count =
        idx === rows.length - 1 ? totalParticles - cursor : Math.max(320, Math.floor(totalParticles * share));

      const famMeta = OLFACTORY_FAMILY_META[row.family] || OLFACTORY_FAMILY_META.Woody;
      const normalizedMass = Math.min(1, Math.max(0, (row.mol_w - 110) / 165));
      const baseSphereRadius = 0.82 + normalizedMass * 2.35;
      const basePolar = row.note.includes("Top") ? 0.55 : row.note.includes("Base") ? -0.55 : 0.05;

      if (!familyCentroids[row.family]) {
        familyCentroids[row.family] = {
          angle: famMeta.angleRad,
          polar: basePolar,
          radius: baseSphereRadius,
          code: `${row.cas} · ${famMeta.label.toUpperCase()}`,
          pct: Number((analysis.family_pct[row.family] || share * 100).toFixed(0)),
          color: famMeta.color,
        };
      }

      const lineStat = analysis.ifra_status[row.line_id];
      const isBreach = lineStat ? lineStat.eu_banned || !lineStat.is_safe : false;
      const isNatural = row.type.includes("Natural");

      for (let i = 0; i < count && cursor < totalParticles; i++, cursor++) {
        const angularSpread = isNatural ? 0.95 : 0.45;
        const u1 = Math.max(1e-5, Math.random());
        const u2 = Math.random();
        const gauss = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);

        const theta = famMeta.angleRad + gauss * angularSpread + (Math.random() - 0.5) * 0.45;
        const phi = basePolar + (Math.random() - 0.5) * 1.45;
        const radius = Math.min(GLOBE_RADIUS - 0.18, Math.max(0.65, baseSphereRadius + gauss * 0.52));

        let infallDelay = normalizedMass * 0.64 + Math.random() * 0.24;
        if (normalizedMass > 0.55 && Math.random() < 0.15) infallDelay = Math.random() * 0.14;

        const toneTier: 1 | 2 | 3 = i % 6 === 0 ? 3 : i % 3 === 0 ? 1 : 2;
        let c: THREE.Color;
        if (isBreach) {
          c = new THREE.Color("#F59E0B");
        } else if (toneTier === 3) {
          c = new THREE.Color("#FFFDF8");
        } else if (toneTier === 1) {
          c = new THREE.Color(famMeta.color).multiplyScalar(0.42);
        } else {
          c = new THREE.Color(famMeta.color).multiplyScalar(0.88);
        }

        const isCloudCore = i % 7 === 0;
        const pSize = toneTier === 3 ? 0.14 + Math.random() * 0.1 : isCloudCore ? 0.52 + Math.random() * 0.34 : 0.16 + Math.random() * 0.12;

        seeds.push({
          baseAngle: theta,
          basePolar: phi,
          baseRadius: radius,
          orbitSpeed: (0.24 / Math.sqrt(radius)) * (0.85 + Math.random() * 0.3),
          infallDelay: Math.min(0.92, Math.max(0, infallDelay)),
          infallDuration: 0.26 + Math.random() * 0.16,
          luminosityWeight: Math.min(1.9, 0.7 + share * 2.4),
          baseSize: pSize,
          viscosityMobility: 1.15 - normalizedMass * 0.77,
          phaseOffset: (i % 97) * 0.065,
          toneTier,
          family: row.family,
          color: c,
        });

        const cosPhi = Math.cos(phi);
        positions[cursor * 3] = Math.cos(theta) * cosPhi * radius;
        positions[cursor * 3 + 1] = Math.sin(phi) * radius;
        positions[cursor * 3 + 2] = Math.sin(theta) * cosPhi * radius;

        colors[cursor * 3] = c.r;
        colors[cursor * 3 + 1] = c.g;
        colors[cursor * 3 + 2] = c.b;
        sizes[cursor] = pSize;
      }
    });

    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pointsGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    pointsGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

    const shaderMat = new THREE.ShaderMaterial({
      vertexShader: NEBULA_VERTEX_SHADER,
      fragmentShader: NEBULA_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const pointsMesh = new THREE.Points(pointsGeo, shaderMat);
    scene.add(pointsMesh);

    let animId = 0;
    let frameCounter = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      frameCounter++;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const {
        isPlaying: playing,
        microClimate: climate,
        tierPreset: tier,
        onTimeUpdate: pushTime,
        onPlaybackComplete: finishPlay,
      } = stateRef.current;

      const infusionBloom = Math.min(1, elapsed / 1.8);
      const bloomEase = 1 - Math.pow(1 - infusionBloom, 3);

      if (playing) {
        internalSimHoursRef.current += dt * (8.0 / 45.0);
        if (internalSimHoursRef.current >= 8.0) {
          internalSimHoursRef.current = 8.0;
          pushTime(8.0);
          finishPlay();
        } else if (frameCounter % 3 === 0) {
          pushTime(Number(internalSimHoursRef.current.toFixed(2)));
        }
      }
      const simTime = internalSimHoursRef.current;

      const concOptical = tier.opticalDensity;
      const concBrightness = 0.38 + Math.pow(concOptical, 1.15) * 0.95;
      const concPointScale = 0.55 + concOptical * 0.75;
      const concCoreGather = (1.18 - concOptical * 0.34) * (0.35 + 0.65 * bloomEase);

      const humidityNorm = climate.enabled ? Math.max(0, Math.min(1, (climate.humidityPct - 35) / 60)) : 0.4;
      const humidityCrystalBoost = climate.enabled ? 0.72 + humidityNorm * 0.85 : 1.0;
      const windDriftX = climate.enabled ? Math.min(0.65, (climate.windKmh / 20) * 0.45) : 0;
      const windSpeedMult = climate.enabled ? 0.8 + (climate.windKmh / 18) * 0.7 : 1.0;

      (crystalShell.material as THREE.MeshBasicMaterial).opacity = climate.enabled
        ? 0.12 + humidityNorm * 0.16
        : 0.12 + concOptical * 0.06;
      windGroup.rotation.y = Math.sin(elapsed * 0.3) * 0.15;

      const sRef = sensorRef.current;
      sRef.currentTiltX += (sRef.targetTiltX - sRef.currentTiltX) * 0.06;
      sRef.currentTiltZ += (sRef.targetTiltZ - sRef.currentTiltZ) * 0.06;

      const stiffness = 14.0;
      const damping = 3.0 + concOptical * 1.6;
      sRef.velX += (-stiffness * sRef.sloshX - damping * sRef.velX) * dt;
      sRef.velY += (-stiffness * sRef.sloshY - damping * sRef.velY) * dt;
      sRef.velZ += (-stiffness * sRef.sloshZ - damping * sRef.velZ) * dt;

      sRef.sloshX = Math.max(-0.75, Math.min(0.75, sRef.sloshX + sRef.velX * dt));
      sRef.sloshY = Math.max(-0.55, Math.min(0.55, sRef.sloshY + sRef.velY * dt));
      sRef.sloshZ = Math.max(-0.75, Math.min(0.75, sRef.sloshZ + sRef.velZ * dt));
      sRef.agitation = Math.max(0, sRef.agitation - dt * 0.55);

      pointsMesh.rotation.z = -(sRef.currentTiltX * 0.18 + sRef.sloshX * 0.12);
      pointsMesh.rotation.x = sRef.currentTiltZ * 0.18 + sRef.sloshZ * 0.12;

      const activePulse =
        playing || simTime > 0.05 || sRef.agitation > 0.03
          ? 0.5 + 0.32 * Math.sin(elapsed * 2.4 + simTime * 1.5) * Math.exp(-simTime * 0.1) + sRef.agitation * 0.25
          : 0.22;
      glowMat.opacity = activePulse;
      const pulseScale = 1 + activePulse * 0.2;
      glowSphere.scale.set(pulseScale, pulseScale, pulseScale);
      perceptionRing.rotation.z = elapsed * 0.25;

      const normT = simTime / 8.0;
      const isStaticEquilibrium = !playing && simTime <= 0.01;
      const specAngle = sRef.currentTiltX * 2.5 + sRef.pointerNormX * 1.8;

      const posAttr = pointsGeo.attributes.position as THREE.BufferAttribute;
      const colAttr = pointsGeo.attributes.aColor as THREE.BufferAttribute;
      const sizeAttr = pointsGeo.attributes.aSize as THREE.BufferAttribute;

      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];

        const copperGlint =
          s.toneTier === 3 ? 0.78 + 0.45 * Math.max(0, Math.cos(s.baseAngle - specAngle)) : 1.0;

        const crystalSparkle =
          s.toneTier === 3 && climate.enabled
            ? humidityCrystalBoost * copperGlint * (0.85 + 0.35 * Math.sin(elapsed * 4.2 + s.phaseOffset * 5.0))
            : s.toneTier === 3
            ? 1.05 * copperGlint
            : concBrightness * (climate.enabled ? 0.9 + humidityNorm * 0.25 : 1.0);

        if (isStaticEquilibrium) {
          const swirlRipple = sRef.agitation * 0.26 * Math.sin(elapsed * 4.5 + s.phaseOffset) * s.viscosityMobility;
          const theta = s.baseAngle + elapsed * s.orbitSpeed * 0.32 * windSpeedMult + swirlRipple;
          const phi = s.basePolar + Math.sin(elapsed * 0.7 + s.phaseOffset) * 0.08;
          const breathe = 1 + 0.03 * Math.sin(elapsed * 1.1 + s.baseRadius * 2.0);
          const r = Math.min(GLOBE_RADIUS - 0.14, Math.max(0.42, s.baseRadius * breathe * concCoreGather));

          const cosPhi = Math.cos(phi);
          const windOffset = windDriftX * s.viscosityMobility * (0.7 + 0.3 * Math.sin(elapsed * 1.5 + s.phaseOffset));
          let px = Math.cos(theta) * cosPhi * r + windOffset + (sRef.sloshX * 0.65 + sRef.currentTiltX * 0.4) * s.viscosityMobility;
          let py = Math.sin(phi) * r + sRef.sloshY * 0.45 * s.viscosityMobility;
          let pz = Math.sin(theta) * cosPhi * r + (sRef.sloshZ * 0.65 + sRef.currentTiltZ * 0.4) * s.viscosityMobility;

          const distFromCenter = Math.sqrt(px * px + py * py + pz * pz);
          if (distFromCenter > GLOBE_RADIUS - 0.12) {
            const clampScale = (GLOBE_RADIUS - 0.12) / distFromCenter;
            px *= clampScale;
            py *= clampScale;
            pz *= clampScale;
          }

          posAttr.setXYZ(i, px, py, pz);
          const lum = crystalSparkle + sRef.agitation * 0.25;
          colAttr.setXYZ(i, Math.min(1.3, s.color.r * lum), Math.min(1.3, s.color.g * lum), Math.min(1.3, s.color.b * lum));
          sizeAttr.setX(i, s.baseSize * concPointScale * (1 + sRef.agitation * 0.16));
          continue;
        }

        const rawProgress = (normT - s.infallDelay) / s.infallDuration;

        if (rawProgress <= 0) {
          const theta = s.baseAngle + elapsed * s.orbitSpeed * 0.45 * windSpeedMult;
          const cosPhi = Math.cos(s.basePolar);
          const r = Math.max(0.6, (s.baseRadius - Math.max(0, normT * 0.25)) * concCoreGather);
          posAttr.setXYZ(i, Math.cos(theta) * cosPhi * r, Math.sin(s.basePolar) * r, Math.sin(theta) * cosPhi * r);
          colAttr.setXYZ(i, s.color.r * crystalSparkle, s.color.g * crystalSparkle, s.color.b * crystalSparkle);
          sizeAttr.setX(i, s.baseSize * concPointScale);
        } else if (rawProgress < 1) {
          const p = rawProgress;
          const spiralTwist = p * p * 4.4;
          const theta = s.baseAngle + elapsed * s.orbitSpeed * 0.4 + spiralTwist;
          const phi = s.basePolar * (1 - Math.pow(p, 1.2)) + Math.sin(p * Math.PI * 3 + s.phaseOffset) * 0.18 * (1 - p);

          const targetCoreR = 0.26;
          const baseR = THREE.MathUtils.lerp(s.baseRadius * concCoreGather, targetCoreR, Math.pow(p, 1.28));
          const tidalBloom = Math.sin(p * Math.PI);
          const compressionFactor = p > 0.72 ? Math.max(0.24, (1 - p) * 3.6) : 1.0 + tidalBloom * 0.55;

          const cosPhi = Math.cos(phi);
          posAttr.setXYZ(
            i,
            Math.cos(theta) * cosPhi * baseR,
            Math.sin(phi) * baseR,
            Math.sin(theta) * cosPhi * baseR
          );
          sizeAttr.setX(i, s.baseSize * concPointScale * compressionFactor);

          const receptorFlash =
            p > 0.75 ? 1.0 + ((p - 0.75) / 0.25) * s.luminosityWeight * 1.35 : 1.0 + tidalBloom * 0.35;
          colAttr.setXYZ(
            i,
            Math.min(1.3, s.color.r * crystalSparkle * receptorFlash),
            Math.min(1.3, s.color.g * crystalSparkle * receptorFlash),
            Math.min(1.3, s.color.b * crystalSparkle * receptorFlash)
          );
        } else {
          const remTheta = s.baseAngle + elapsed * 0.65 + (i % 7);
          const remPhi = ((i % 11) - 5) * 0.14;
          const remR = 0.3 + (i % 9) * 0.01;
          posAttr.setXYZ(
            i,
            Math.cos(remTheta) * Math.cos(remPhi) * remR,
            Math.sin(remPhi) * remR,
            Math.sin(remTheta) * Math.cos(remPhi) * remR
          );
          const glow = 0.72 * s.luminosityWeight;
          colAttr.setXYZ(i, Math.min(1, s.color.r * glow), Math.min(1, s.color.g * glow), Math.min(1, s.color.b * glow));
          sizeAttr.setX(i, s.baseSize * 0.5);
        }
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (stateRef.current.showAxisGrid && frameCounter % 4 === 0 && container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextLabels: DynamicOdorLabel[] = Object.entries(familyCentroids).map(([fam, info]) => {
          const liveTheta = info.angle + elapsed * 0.14 * windSpeedMult;
          const liveR = info.radius * concCoreGather * (1 - normT * 0.58);
          const livePhi = info.polar * (1 - normT * 0.6);
          projVec.set(
            Math.cos(liveTheta) * Math.cos(livePhi) * liveR + windDriftX * 0.6,
            Math.sin(livePhi) * liveR,
            Math.sin(liveTheta) * Math.cos(livePhi) * liveR
          );
          projVec.applyEuler(pointsMesh.rotation);
          projVec.project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-(projVec.y * 0.5) + 0.5) * h;
          return {
            id: fam,
            code: info.code,
            pct: info.pct,
            color: info.color,
            x: sx,
            y: sy,
            visible: projVec.z < 1 && sx > 24 && sx < w - 24 && sy > 24 && sy < h - 24,
          };
        });
        setFloatingLabels(nextLabels);
      }
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [analysis]);

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative h-full w-full overflow-hidden bg-[#060608]"
    >
      <div ref={containerRef} className="h-full w-full" />

      {showAxisGrid && (
        <>
          {floatingLabels.map(
            (lbl) =>
              lbl.visible && (
                <div
                  key={lbl.id}
                  style={{ transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0)` }}
                  className="pointer-events-none absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
                >
                  <div className="flex items-center gap-1.5 border-b border-white/40 pb-0.5 font-mono text-[9px] tracking-widest text-[#F4F1EA]">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: lbl.color }} />
                    <span>{lbl.code}</span>
                    <span style={{ color: lbl.color }}>{lbl.pct}%</span>
                  </div>
                </div>
              )
          )}

          <div className="pointer-events-none absolute bottom-24 right-5 border-l border-white/35 pl-3 font-mono text-[9px] leading-relaxed text-[#F4F1EA]/75">
            <div>ρ {(tierPreset.ratio * 100).toFixed(0)}% · OD {tierPreset.opticalDensity.toFixed(2)}</div>
            {microClimate.enabled && (
              <div className="mt-0.5 text-sky-200">
                <div>→ {microClimate.windKmh} km/h</div>
                <div>◈ {microClimate.humidityPct}% RH · {microClimate.temperatureC}°C</div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Minimalist Symbolic Controls + One-Click Viral Video Export */}
      <div className="absolute right-4 top-4 flex flex-col items-end gap-2.5 font-mono text-[10px] text-[#F4F1EA] sm:right-6 sm:top-6 sm:text-[11px]">
        <div className="flex items-center gap-1.5 border-b border-white/30 pb-1">
          <span className="text-[9px] text-white/50">ρ</span>
          <select
            value={tierId}
            onChange={(e) => {
              sensoryAudio.playCrystalTap(1.12);
              onChangeTier(e.target.value as keyof typeof PERFUME_CONCENTRATION_PRESETS);
            }}
            className="bg-transparent font-mono text-[10px] text-[#F4F1EA] focus:outline-none sm:text-[11px]"
          >
            {Object.entries(PERFUME_CONCENTRATION_PRESETS).map(([k, v]) => (
              <option key={k} value={k} className="bg-[#09090B] text-[#F4F1EA]">
                {v.en}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            sensoryAudio.playCrystalTap(0.95);
            onToggleMicroClimate();
          }}
          className={`border-b pb-1 text-right transition ${
            microClimate.enabled
              ? "border-sky-300 text-sky-200"
              : "border-white/25 text-white/60 hover:border-white hover:text-white"
          }`}
        >
          {microClimate.enabled
            ? `☁ ${microClimate.temperatureC}°C · ${microClimate.humidityPct}% · →${microClimate.windKmh}`
            : lang === "zh"
            ? "☁ 氣候 · OFF"
            : "☁ CLIMATE · OFF"}
        </button>

        <button
          onClick={handleToggleMotion}
          className={`border-b pb-1 text-right transition ${
            motionEnabled
              ? "border-emerald-300 text-emerald-200"
              : "border-white/25 text-white/60 hover:border-white hover:text-white"
          }`}
        >
          {motionEnabled
            ? lang === "zh"
              ? "◎ 體感 · ON"
              : "◎ SENSOR · ON"
            : lang === "zh"
            ? "◎ 體感 · OFF"
            : "◎ SENSOR · OFF"}
        </button>

        {/* One-Click Viral Social Reel Export Button */}
        <button
          onClick={handleExportViralVideo}
          disabled={recordingState === "RECORDING"}
          className={`mt-1 inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] transition ${
            recordingState === "RECORDING"
              ? "border-rose-400/80 bg-rose-500/20 text-rose-200 animate-pulse"
              : recordingState === "DONE"
              ? "border-emerald-400/80 bg-emerald-500/20 text-emerald-200"
              : "border-[#F4F1EA]/45 bg-[#060608]/80 text-[#F4F1EA] hover:border-[#F4F1EA] hover:bg-[#F4F1EA] hover:text-[#060608]"
          }`}
        >
          {recordingState === "DONE" ? <Check className="h-3 w-3" /> : <Video className="h-3 w-3" />}
          <span>
            {recordingState === "RECORDING"
              ? "REC 5s..."
              : recordingState === "DONE"
              ? "✓ SAVED"
              : lang === "zh"
              ? "匯出影片"
              : "REEL"}
          </span>
        </button>
      </div>
    </div>
  );
}
