import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import type { VoiceMetrics } from '../utils/cosmicAudio';
import { paintTarotBackCanvas, paintTarotFaceCanvas } from '../utils/tarotCardPainter';
import { SILVER_SURPRISE_ARCHETYPE, TWENTY_SEVEN_TAROT_DECK } from '../utils/tarotDeck27';
import {
  ThreeTarotDeckStage,
  type PortalRitualStage,
} from '../utils/threeTarotStage';

export interface SpaceBlackHoleCanvasProps {
  ritualStage: PortalRitualStage;
  drawnIndices: number[];
  drawnCount: number;
  activeNarrateSlot: number;
  accentHex: string;
  dissolvePulse: number;
  getVoiceMetrics?: (nowMs: number) => VoiceMetrics;
  onDoubleClickCardSlot?: (slotIndex: number) => void;
}

const INTRO_DURATION_MS = 1800;
const CLOSE_DURATION_MS = 1900;

// Upper-sky vantage directions from which the Portal Eye focuses dynamically on each narrated card
const EYE_VANTAGE_DIRECTIONS: ReadonlyArray<[number, number, number]> = [
  [-5.2, 4.9, -9.8], // slot 0: upper-left diagonal
  [5.4, 4.8, -10.0], // slot 1: upper-right diagonal
  [0.0, 5.4, -10.8], // slot 2: high zenith center
  [-7.2, 4.2, -9.2], // slot 3: far upper-left flank
  [7.0, 4.3, -9.4],  // slot 4: far upper-right flank
  [-3.2, 5.2, -10.4],// slot 5: upper mid-left crown
  [3.4, 5.1, -10.2], // slot 6: upper mid-right crown
  [0.0, 5.5, -10.2], // slot 7 (Silver card): sovereign zenith
];

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render|softpipe/i.test(renderer);
  } catch {
    return true;
  }
}

function createGlowSpriteTexture(innerColor: string, midColor: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.32, midColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPlanetTexture(
  baseA: string,
  baseB: string,
  accent: string,
  anisotropy: number
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, baseA);
    bg.addColorStop(0.5, baseB);
    bg.addColorStop(1, baseA);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 14; i++) {
      const y = (i / 14) * h;
      const bandH = 4 + (i % 4) * 3;
      ctx.fillStyle = i % 3 === 0 ? accent : baseB;
      ctx.globalAlpha = 0.2 + (i % 4) * 0.06;
      ctx.fillRect(0, y, w, bandH);
    }
    ctx.globalAlpha = 0.28;
    for (let s = 0; s < 10; s++) {
      const cx = (s * 37) % w;
      const cy = 14 + ((s * 23) % (h - 28));
      ctx.beginPath();
      ctx.ellipse(cx, cy, 18 + (s % 4) * 6, 5 + (s % 3) * 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

const MISTY_PORTAL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MISTY_PORTAL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uShockwave;
  uniform float uVoicePulse;
  uniform float uVoiceRing;
  uniform float uIntroFire;
  uniform vec2 uPointer;
  uniform float uHaloMode;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = p * 2.02 + vec2(2.1, 7.4);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    vec2 warpOffset = uPointer * 0.05 * max(0.0, 1.0 - length(centered));
    vec2 p = centered + warpOffset;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x + 0.00005);
    float safeR = max(r, 0.035);
    float twist = angle + 5.2 * log(safeR) - uTime * 1.75;

    float smokeA = fbm(vec2(r * 4.5 - uTime * 0.85, angle * 2.0 + sin(twist) * 1.2));
    float smokeB = fbm(vec2(r * 7.5 - uTime * 1.35, twist * 1.15 + smokeA * 1.4));

    float spiralWave = 0.5 + 0.5 * sin(twist * 3.0 + smokeA * 3.0);
    float ridgeLight = pow(max(0.0001, 1.0 - spiralWave), 1.65);
    float outerWisps = pow(max(0.0001, 0.5 + 0.5 * cos(twist * 4.0 - uTime * 0.7 + smokeB * 2.2)), 1.55);

    float coreAbyss = 1.0 - smoothstep(0.05, 0.135, r);
    float eventHorizonRim = exp(-pow((r - 0.155 - smokeA * 0.025) * 11.5, 2.0)) * (0.75 + 0.35 * smokeB);
    float fireRingOuter = exp(-pow((r - 0.36 - smokeB * 0.05) * 5.2, 2.0));
    float gasBand = exp(-pow((r - 0.52 - smokeB * 0.1) * 3.0, 2.0));
    float shockRipple = exp(-pow((r - fract(uShockwave) * 0.92) * 13.0, 2.0)) * (1.0 - step(0.99, uShockwave)) * 0.72;
    float voiceWaveA = exp(-pow((r - fract(uVoiceRing) * 0.95) * 14.0, 2.0)) * uVoicePulse;
    float voiceWaveB = exp(-pow((r - fract(uVoiceRing + 0.45) * 0.95) * 11.0, 2.0)) * (uVoicePulse * 0.75);
    float outerFade = 1.0 - smoothstep(0.55, 0.98, r);

    vec3 pitchVoid = vec3(0.008, 0.012, 0.026);
    vec3 smokyObsidian = vec3(0.06, 0.09, 0.18);
    vec3 mistySlate = vec3(0.28, 0.44, 0.68);
    vec3 coldGasCyan = vec3(0.45, 0.85, 1.0);
    vec3 fieryIrisAmber = vec3(1.0, 0.52, 0.08);
    vec3 fieryIrisGold = vec3(1.0, 0.92, 0.52);

    if (uHaloMode > 0.5) {
      vec3 gasCol = mix(smokyObsidian, mistySlate, clamp(smokeA * 0.85 + gasBand * 0.65, 0.0, 1.0));
      gasCol += coldGasCyan * clamp(outerWisps * smokeB * 0.65 + eventHorizonRim * 0.85 + voiceWaveB * 1.1, 0.0, 1.0);
      gasCol += mix(fieryIrisAmber, fieryIrisGold, fireRingOuter) * (0.35 + uIntroFire * 0.95) * (eventHorizonRim + fireRingOuter * 0.65 + voiceWaveA);
      float gasAlpha = outerFade * clamp(0.22 + smokeA * 0.38 + gasBand * 0.32 + eventHorizonRim * 0.42 + voiceWaveA * 0.45, 0.0, 0.88) * (0.7 + 0.3 * uProgress);
      gl_FragColor = vec4(gasCol, gasAlpha);
      return;
    }

    vec3 spiralCol = mix(smokyObsidian, mistySlate, clamp(ridgeLight * 0.85 + smokeA * 0.45, 0.0, 1.0));
    spiralCol += coldGasCyan * (eventHorizonRim * 0.72 + outerWisps * 0.45 + shockRipple * 0.85 + voiceWaveB * 1.15);
    vec3 fireGlow = mix(fieryIrisAmber, fieryIrisGold, clamp(eventHorizonRim + ridgeLight * 0.5, 0.0, 1.0));
    spiralCol += fireGlow * (0.45 + uIntroFire * 1.15 + uVoicePulse * 0.65) * (eventHorizonRim * 1.25 + fireRingOuter * 0.85 + outerWisps * 0.55 + shockRipple + voiceWaveA * 1.35);
    spiralCol = mix(spiralCol, pitchVoid, coreAbyss);

    float finalAlpha = clamp(max(outerFade * (0.42 + ridgeLight * 0.45 + eventHorizonRim * 0.55 + fireRingOuter * 0.35 + voiceWaveA * 0.5), coreAbyss * 0.96) * (0.72 + 0.28 * uProgress), 0.0, 0.97);

    gl_FragColor = vec4(spiralCol, finalAlpha);
  }
`;

const LENS_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LENS_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(max(0.0001, 1.0 - abs(dot(n, v))), 2.6);
    vec3 rimGlow = mix(vec3(0.35, 0.75, 0.98), vec3(0.98, 0.68, 0.25), fresnel);
    gl_FragColor = vec4(rimGlow, clamp(fresnel * 0.65, 0.0, 0.65));
  }
`;

function dampVal(cur: number, target: number, lambda: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

interface Card2DState {
  x: number;
  y: number;
  scale: number;
  flipCos: number;
  alpha: number;
  visible: boolean;
  drawUnlockTimeSec: number;
  manualPos: { x: number; y: number } | null;
  lastRenderRect: { cx: number; cy: number; hw: number; hh: number; zKey: number };
}

/**
 * Full-featured 2D Canvas fallback renderer matching 3D geometry/interaction 1:1.
 */
function startFallback2DRitual(
  container: HTMLDivElement,
  stateRef: { current: SpaceBlackHoleCanvasProps }
): () => void {
  const canvas = document.createElement('canvas');
  canvas.className = 'w-full h-full block touch-none';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const faceCanvases = TWENTY_SEVEN_TAROT_DECK.map((def) => paintTarotFaceCanvas(def));
  const silverCanvas = paintTarotFaceCanvas(SILVER_SURPRISE_ARCHETYPE);
  const backCanvas = paintTarotBackCanvas();

  const cards2D: Card2DState[] = TWENTY_SEVEN_TAROT_DECK.map(() => ({
    x: 0,
    y: 0,
    scale: 0.1,
    flipCos: 1,
    alpha: 1,
    visible: false,
    drawUnlockTimeSec: -1,
    manualPos: null,
    lastRenderRect: { cx: 0, cy: 0, hw: 0, hh: 0, zKey: 0 },
  }));
  let silver2DRect = { cx: 0, cy: 0, hw: 0, hh: 0, visible: false };
  let silver2DManual: { x: number; y: number } | null = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(container);

  let dragIdx: number | null = null;
  let dragOffX = 0;
  let dragOffY = 0;
  let lastTapIdx: number | null = null;
  let lastTapMs = 0;

  const hitTest2D = (px: number, py: number): number | null => {
    if (
      silver2DRect.visible &&
      Math.abs(px - silver2DRect.cx) <= silver2DRect.hw &&
      Math.abs(py - silver2DRect.cy) <= silver2DRect.hh
    ) {
      return 27;
    }
    let bestIdx: number | null = null;
    let bestZ = -Infinity;
    for (let i = 0; i < cards2D.length; i++) {
      const c = cards2D[i];
      if (!c.visible || c.alpha < 0.15) continue;
      const r = c.lastRenderRect;
      if (Math.abs(px - r.cx) <= r.hw && Math.abs(py - r.cy) <= r.hh && r.zKey > bestZ) {
        bestZ = r.zKey;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const triggerNarrateIfSelected = (deckIndex: number) => {
    const { ritualStage, drawnIndices, drawnCount, onDoubleClickCardSlot } = stateRef.current;
    if (!onDoubleClickCardSlot) return;
    if (deckIndex === 27) {
      silver2DManual = null;
      onDoubleClickCardSlot(7);
      return;
    }
    const slot = drawnIndices.indexOf(deckIndex);
    if (
      slot >= 0 &&
      (slot < drawnCount || ritualStage === 'narrate_7' || ritualStage === 'vanish_20')
    ) {
      cards2D[deckIndex].manualPos = null;
      onDoubleClickCardSlot(slot);
    }
  };

  const onPointerDown2D = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hit = hitTest2D(px, py);
    if (hit === null) return;
    dragIdx = hit;
    if (hit === 27) {
      dragOffX = silver2DRect.cx - px;
      dragOffY = silver2DRect.cy - py;
      silver2DManual = { x: silver2DRect.cx, y: silver2DRect.cy };
    } else {
      const c = cards2D[hit];
      dragOffX = c.x - px;
      dragOffY = c.y - py;
      c.manualPos = { x: c.x, y: c.y };
    }
    canvas.style.cursor = 'grabbing';
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onPointerMove2D = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (dragIdx !== null) {
      if (dragIdx === 27) {
        silver2DManual = { x: px + dragOffX, y: py + dragOffY };
      } else if (cards2D[dragIdx]) {
        cards2D[dragIdx].manualPos = { x: px + dragOffX, y: py + dragOffY };
      }
      return;
    }
    canvas.style.cursor = hitTest2D(px, py) !== null ? 'grab' : 'default';
  };

  const onPointerUp2D = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hit = hitTest2D(px, py);
    const now = performance.now();
    if (e.pointerType !== 'mouse' && hit !== null) {
      if (lastTapIdx === hit && now - lastTapMs < 360) {
        triggerNarrateIfSelected(hit);
        lastTapIdx = null;
      } else {
        lastTapIdx = hit;
        lastTapMs = now;
      }
    }
    dragIdx = null;
    canvas.style.cursor = hit !== null ? 'grab' : 'default';
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onDblClick2D = (e: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hit = hitTest2D(px, py);
    if (hit !== null) {
      triggerNarrateIfSelected(hit);
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown2D);
  canvas.addEventListener('pointermove', onPointerMove2D);
  canvas.addEventListener('pointerup', onPointerUp2D);
  canvas.addEventListener('pointercancel', onPointerUp2D);
  canvas.addEventListener('dblclick', onDblClick2D);

  let rafId = 0;
  const mountStartMs = performance.now();
  let lastMs = mountStartMs;
  let lastStage: PortalRitualStage | null = null;
  let stageStartMs = mountStartMs;
  let lastDrawnCount = 0;
  let shockwaves2D: Array<{ r: number; alpha: number; color: string }> = [];
  let lastVoicePulseAt = 0;
  let eyeXCur = 0;
  let eyeYCur = 0;
  let eyeInit = false;

  const drawPaintedCard = (
    c2d: CanvasRenderingContext2D,
    px: number,
    py: number,
    cardW: number,
    cardH: number,
    flipCos: number,
    alpha: number,
    frontImg: HTMLCanvasElement,
    glowHex?: string
  ) => {
    if (alpha <= 0.02 || cardW < 2 || cardH < 2) return;
    const absCos = Math.max(0.08, Math.abs(flipCos));
    const drawW = cardW * absCos;
    const img = flipCos >= 0 ? frontImg : backCanvas;

    c2d.save();
    c2d.globalAlpha = Math.max(0, Math.min(1, alpha));
    c2d.translate(px, py);

    if (glowHex) {
      c2d.shadowColor = glowHex;
      c2d.shadowBlur = 24;
    }

    c2d.drawImage(img, -drawW * 0.5, -cardH * 0.5, drawW, cardH);
    c2d.restore();
  };

  const render2D = (now: number) => {
    if (!ctx) return;
    const dt = Math.min((now - lastMs) / 1000, 0.1);
    lastMs = now;
    const t = (now - mountStartMs) * 0.001;

    const {
      ritualStage,
      drawnIndices,
      drawnCount,
      activeNarrateSlot,
      accentHex,
      getVoiceMetrics,
    } = stateRef.current;

    if (ritualStage !== lastStage) {
      lastStage = ritualStage;
      stageStartMs = now;
      if (ritualStage === 'intro' || ritualStage === 'emerge_27') {
        lastDrawnCount = 0;
        silver2DManual = null;
        for (const c of cards2D) {
          c.drawUnlockTimeSec = -1;
          c.alpha = 1;
          c.manualPos = null;
        }
      }
    }

    if (drawnCount > lastDrawnCount) {
      for (let slot = lastDrawnCount; slot < drawnCount; slot++) {
        const deckIdx = drawnIndices[slot];
        if (cards2D[deckIdx] && cards2D[deckIdx].drawUnlockTimeSec < 0) {
          cards2D[deckIdx].drawUnlockTimeSec = t;
        }
      }
      lastDrawnCount = drawnCount;
    }

    const stageElapsedMs = Math.max(0, now - stageStartMs);
    const stageElapsedSec = stageElapsedMs * 0.001;
    const portalProgress =
      ritualStage === 'intro'
        ? Math.min(1, stageElapsedMs / INTRO_DURATION_MS)
        : ritualStage === 'closing'
          ? Math.max(0, 1 - stageElapsedMs / CLOSE_DURATION_MS)
          : 1;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const isPortalActive = ritualStage !== 'intro' && ritualStage !== 'closing';
    const cx = w * 0.5;
    const minDim = Math.min(w, h);
    const maxR = Math.hypot(w, h) * 0.58;

    // Moving Portal Eye at upper dome focusing from any direction during narration
    const vantage = EYE_VANTAGE_DIRECTIONS[activeNarrateSlot] ?? [0, 5.2, -10];
    let eyeTargetX = cx;
    let eyeTargetY = h * 0.5;
    if (ritualStage === 'narrate_7') {
      eyeTargetX = cx + (vantage[0] / 8.0) * (w * 0.26) + Math.sin(t * 1.1) * 18;
      eyeTargetY = h * 0.14 + Math.cos(t * 0.9) * 12;
    } else if (isPortalActive) {
      eyeTargetX = cx + Math.sin(t * 0.85) * (w * 0.22);
      eyeTargetY = h * 0.15 + Math.cos(t * 1.1) * 14;
    }
    if (!eyeInit) {
      eyeXCur = eyeTargetX;
      eyeYCur = eyeTargetY;
      eyeInit = true;
    } else {
      eyeXCur = dampVal(eyeXCur, eyeTargetX, 3.8, dt);
      eyeYCur = dampVal(eyeYCur, eyeTargetY, 3.8, dt);
    }

    const expand =
      ritualStage === 'intro'
        ? 0.22 + Math.pow(portalProgress, 0.8) * 0.34
        : ritualStage === 'closing'
          ? Math.max(0.02, Math.pow(portalProgress, 1.3) * 0.34)
          : 0.22;
    const vortexR = minDim * expand;

    ctx.fillStyle = '#020308';
    ctx.fillRect(0, 0, w, h);

    // Distant cosmic nebula & stars
    const neb = ctx.createRadialGradient(eyeXCur, eyeYCur, vortexR * 0.1, eyeXCur, eyeYCur, maxR * 0.85);
    neb.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
    neb.addColorStop(0.24, 'rgba(56, 189, 248, 0.22)');
    neb.addColorStop(0.55, 'rgba(30, 58, 138, 0.16)');
    neb.addColorStop(1, 'rgba(2, 3, 8, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 160; i++) {
      const a = i * 2.39996 + t * 0.07;
      const dist = ((i * 29 + t * (ritualStage === 'intro' ? 68 : 22)) % (maxR * 1.1));
      const sx = eyeXCur + Math.cos(a) * dist;
      const sy = eyeYCur + Math.sin(a) * dist * 0.82;
      ctx.fillStyle = i % 4 === 0 ? '#fde68a' : i % 3 === 0 ? '#7dd3fc' : '#ffffff';
      ctx.globalAlpha = 0.32 + (i % 5) * 0.14;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.8 + (i % 3) * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Fiery swirling spiral arms
    ctx.save();
    for (let arm = 0; arm < 8; arm++) {
      const baseAngle = (arm / 8) * Math.PI * 2 + t * (ritualStage === 'intro' ? 2.2 : 1.1);
      ctx.beginPath();
      for (let step = 0; step <= 32; step++) {
        const u = step / 32;
        const r = vortexR * (0.18 + u * 1.25);
        const theta = baseAngle + u * 4.2;
        const px = eyeXCur + Math.cos(theta) * r;
        const py = eyeYCur + Math.sin(theta) * r * 0.78;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = arm % 2 === 0 ? 'rgba(251, 146, 60, 0.58)' : 'rgba(56, 189, 248, 0.44)';
      ctx.lineWidth = Math.max(4, vortexR * 0.09);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();

    const ring = ctx.createRadialGradient(eyeXCur, eyeYCur, vortexR * 0.08, eyeXCur, eyeYCur, vortexR * 0.85);
    ring.addColorStop(0, '#020308');
    ring.addColorStop(0.22, '#050814');
    ring.addColorStop(0.32, 'rgba(251, 191, 36, 0.92)');
    ring.addColorStop(0.46, 'rgba(56, 189, 248, 0.55)');
    ring.addColorStop(1, 'rgba(2, 3, 8, 0)');
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(eyeXCur, eyeYCur, vortexR * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Voice-synced shockwave ripples emitting from the Portal Eye
    const voice = getVoiceMetrics ? getVoiceMetrics(now) : undefined;
    const voiceLift = voice ? voice.level * 0.48 + voice.wordPulse * 0.52 : 0;
    if (voice && (voice.wordPulse > 0.42 || voice.level > 0.35) && now - lastVoicePulseAt > 240) {
      lastVoicePulseAt = now;
      shockwaves2D.push({ r: vortexR * 0.25, alpha: 0.95, color: accentHex || '#fde68a' });
    }
    shockwaves2D = shockwaves2D.filter((s) => s.alpha > 0.03);
    for (const sw of shockwaves2D) {
      sw.r += dt * Math.max(220, minDim * 0.48);
      sw.alpha = Math.max(0, sw.alpha - dt * 1.15);
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = sw.alpha;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(eyeXCur, eyeYCur, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    silver2DRect.visible = false;

    if (isPortalActive) {
      const baseCardH27 = Math.min(h * 0.22, (w * 0.88) / 9 * 1.43);
      const baseCardW27 = baseCardH27 * (420 / 600);
      const rowCardW7 = Math.min((w * 0.92) / 7 * 0.93, h * 0.29 * (420 / 600));
      const rowCardH7 = rowCardW7 * (600 / 420);
      const bottomY2D = h - rowCardH7 * 0.54 - 16;

      const drawOrder: Array<{
        deckIndex: number;
        zKey: number;
        px: number;
        py: number;
        cw: number;
        ch: number;
        flipCos: number;
        alpha: number;
        img: HTMLCanvasElement;
        glow?: string;
      }> = [];

      for (let i = 0; i < cards2D.length; i++) {
        const st = cards2D[i];
        const drawnSlot = drawnIndices.indexOf(i);
        const isSelected = drawnSlot !== -1 && drawnSlot < drawnCount;

        let tx = eyeXCur;
        let ty = eyeYCur;
        let tScale = 1;
        let tFlip = 1;
        let tAlpha = 1;
        let zKey = 0;
        let glow: string | undefined;

        if (ritualStage === 'emerge_27') {
          const emergeDelay = i * 0.05;
          if (stageElapsedSec < emergeDelay) {
            st.visible = false;
            st.x = eyeXCur;
            st.y = eyeYCur;
            st.scale = 0.2;
            continue;
          }
          if (!st.visible) {
            st.visible = true;
            st.x = eyeXCur;
            st.y = eyeYCur;
            st.scale = 0.25;
          }
          const col = i % 9;
          const row = Math.floor(i / 9);
          tx = cx + ((col - 4) / 4) * (w * 0.41);
          ty = h * 0.34 + row * (baseCardH27 * 1.12);
          tScale = 1;
          tFlip = 1;
          zKey = 10 + i;
        } else if (ritualStage === 'shuffle_5s') {
          st.visible = true;
          const theta = (i / 27) * Math.PI * 2 + t * (2.05 + (i % 4) * 0.4);
          const rx = minDim * (0.2 + (i % 5) * 0.055);
          const ry = h * (0.14 + (i % 4) * 0.045);
          tx = cx + Math.cos(theta) * rx;
          ty = h * 0.54 + Math.sin(theta * 1.3) * ry;
          // Much larger 27 cards when shuffling!
          tScale = 1.68 + Math.sin(theta) * 0.24;
          tFlip = -1;
          zKey = Math.sin(theta) * 10;
        } else if (ritualStage === 'draw_7') {
          st.visible = true;
          if (isSelected) {
            const rtlNorm = (3 - drawnSlot) / 3;
            const slotX = cx + rtlNorm * (w * 0.43);
            const sinceUnlock = st.drawUnlockTimeSec >= 0 ? t - st.drawUnlockTimeSec : 1;
            if (sinceUnlock < 0.6 && !st.manualPos) {
              tx = cx + rtlNorm * (w * 0.16);
              ty = h * 0.42;
              tScale = (rowCardH7 / baseCardH27) * 1.36;
              zKey = 50;
              glow = TWENTY_SEVEN_TAROT_DECK[i].accentHex;
            } else {
              tx = slotX;
              ty = bottomY2D;
              tScale = rowCardH7 / baseCardH27;
              zKey = 30 - Math.abs(drawnSlot - 3);
              glow = TWENTY_SEVEN_TAROT_DECK[i].accentHex;
            }
            tFlip = 1;
          } else {
            const theta = (i / 27) * Math.PI * 2 + t * 1.75;
            tx = cx + Math.cos(theta) * (w * 0.34);
            ty = h * 0.3 + Math.sin(theta) * (h * 0.09);
            tScale = 1.18;
            tFlip = -1;
            zKey = 2;
          }
        } else if (ritualStage === 'vanish_20') {
          if (isSelected) {
            st.visible = true;
            const rtlNorm = (3 - drawnSlot) / 3;
            tx = cx + rtlNorm * (w * 0.43);
            ty = bottomY2D;
            tScale = rowCardH7 / baseCardH27;
            tFlip = 1;
            zKey = 30;
            glow = TWENTY_SEVEN_TAROT_DECK[i].accentHex;
          } else {
            const ratio = Math.min(1, stageElapsedSec / 1.1);
            tx = st.x + Math.cos(i * 1.7) * 140 * dt;
            ty = st.y - 120 * dt;
            tScale = Math.max(0.05, 0.75 * (1 - ratio));
            tAlpha = Math.max(0, 1 - ratio * 1.4);
            tFlip = -1;
            if (ratio >= 0.96) st.visible = false;
          }
        } else if (ritualStage === 'narrate_7') {
          if (!isSelected) {
            st.visible = false;
            continue;
          }
          st.visible = true;
          const rtlNorm = (3 - drawnSlot) / 3;
          const isActive = activeNarrateSlot === drawnSlot;
          if (isActive) {
            tx = cx;
            ty = h * 0.4 + Math.sin(t * 2.2) * 5;
            tScale = (Math.min(h * 0.42, w * 0.44) / baseCardH27) * (1 + voiceLift * 0.04);
            zKey = 80;
            glow = accentHex || TWENTY_SEVEN_TAROT_DECK[i].accentHex;
          } else {
            tx = cx + rtlNorm * (w * 0.43);
            ty = bottomY2D;
            tScale = rowCardH7 / baseCardH27;
            zKey = 25 - Math.abs(drawnSlot - 3);
          }
          tFlip = 1;
        }

        if (st.manualPos) {
          tx = st.manualPos.x;
          ty = st.manualPos.y;
          zKey = 92;
        }

        const dampRate = st.manualPos ? 20 : 7.5;
        st.x = dampVal(st.x, tx, dampRate, dt);
        st.y = dampVal(st.y, ty, dampRate, dt);
        st.scale = dampVal(st.scale, tScale, 7.5, dt);
        st.flipCos = dampVal(st.flipCos, tFlip, 8.5, dt);
        st.alpha = dampVal(st.alpha, tAlpha, 8.5, dt);

        const cw = baseCardW27 * st.scale;
        const ch = baseCardH27 * st.scale;
        st.lastRenderRect = { cx: st.x, cy: st.y, hw: cw * 0.5, hh: ch * 0.5, zKey };

        drawOrder.push({
          deckIndex: i,
          zKey,
          px: st.x,
          py: st.y,
          cw,
          ch,
          flipCos: st.flipCos,
          alpha: st.alpha,
          img: faceCanvases[i],
          glow,
        });
      }

      if (ritualStage === 'narrate_7' && activeNarrateSlot === 7) {
        const sH = Math.min(h * 0.45, w * 0.48) * (1 + voiceLift * 0.04);
        const sW = sH * (420 / 600);
        const sx = silver2DManual ? silver2DManual.x : cx;
        const sy = silver2DManual ? silver2DManual.y : h * 0.4 + Math.sin(t * 2.4) * 5;
        silver2DRect = { cx: sx, cy: sy, hw: sW * 0.5, hh: sH * 0.5, visible: true };
        drawOrder.push({
          deckIndex: 27,
          zKey: 100,
          px: sx,
          py: sy,
          cw: sW,
          ch: sH,
          flipCos: 1,
          alpha: 1,
          img: silverCanvas,
          glow: '#ffffff',
        });
      }

      // Draw soft energy gaze ray from upper moving Portal Eye toward spotlight card
      if (ritualStage === 'narrate_7') {
        const spot = drawOrder.find((d) => d.zKey >= 80);
        if (spot) {
          ctx.save();
          const grad = ctx.createLinearGradient(eyeXCur, eyeYCur, spot.px, spot.py);
          grad.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
          grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.2)');
          grad.addColorStop(1, 'rgba(253, 224, 71, 0.02)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 4 + voiceLift * 6;
          ctx.beginPath();
          ctx.moveTo(eyeXCur, eyeYCur);
          ctx.lineTo(spot.px, spot.py);
          ctx.stroke();
          ctx.restore();
        }
      }

      drawOrder.sort((a, b) => a.zKey - b.zKey);
      for (const item of drawOrder) {
        drawPaintedCard(
          ctx,
          item.px,
          item.py,
          item.cw,
          item.ch,
          item.flipCos,
          item.alpha,
          item.img,
          item.glow
        );
      }
    }

    rafId = requestAnimationFrame(render2D);
  };

  rafId = requestAnimationFrame(render2D);
  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    ro?.disconnect();
    canvas.removeEventListener('pointerdown', onPointerDown2D);
    canvas.removeEventListener('pointermove', onPointerMove2D);
    canvas.removeEventListener('pointerup', onPointerUp2D);
    canvas.removeEventListener('pointercancel', onPointerUp2D);
    canvas.removeEventListener('dblclick', onDblClick2D);
    if (canvas.parentElement === container) {
      container.removeChild(canvas);
    }
  };
}

export function SpaceBlackHoleCanvas(props: SpaceBlackHoleCanvasProps) {
  const {
    ritualStage,
    drawnIndices,
    drawnCount,
    activeNarrateSlot,
    accentHex,
    dissolvePulse,
    getVoiceMetrics,
    onDoubleClickCardSlot,
  } = props;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<SpaceBlackHoleCanvasProps>(props);

  stateRef.current = {
    ritualStage,
    drawnIndices,
    drawnCount,
    activeNarrateSlot,
    accentHex,
    dissolvePulse,
    getVoiceMetrics,
    onDoubleClickCardSlot,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return startFallback2DRitual(container, stateRef);
    }

    let cleanupFallback: (() => void) | null = null;
    const disposables: Array<{ dispose: () => void }> = [];
    let tarotDeckStage: ThreeTarotDeckStage | null = null;
    let disposed = false;
    let rafId = 0;
    let fenceTimer = 0;
    let contextLost = false;
    let resizeObserver: ResizeObserver | null = null;

    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };

    let cleanupListeners: (() => void) | null = null;

    try {
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.className = 'w-full h-full block touch-none';
      container.appendChild(renderer.domElement);

      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

      const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x020308);
      scene.fog = new THREE.FogExp2(0x020308, 0.005);

      if (!isSoftwareGl) {
        try {
          const pmrem = new THREE.PMREMGenerator(renderer);
          const roomEnv = new RoomEnvironment();
          const envTarget = pmrem.fromScene(roomEnv, 0.04);
          scene.environment = envTarget.texture;
          roomEnv.dispose();
          pmrem.dispose();
          disposables.push(envTarget);
        } catch {
          // Proceed with lights below
        }
      }

      const camera = new THREE.PerspectiveCamera(56, width / Math.max(1, height), 0.1, 280);
      camera.position.set(0, 0.25, 17.5);

      const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.88);
      scene.add(ambientLight);

      const hemiLight = new THREE.HemisphereLight(0xfef08a, 0x0f172a, 0.95);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
      keyLight.position.set(8, 12, 12);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.05);
      rimLight.position.set(-9, 6, -8);
      scene.add(rimLight);

      const portalMistLight = new THREE.PointLight(0xf59e0b, 4.8, 52, 1.25);
      portalMistLight.position.set(0, 2.5, 3.2);
      scene.add(portalMistLight);

      // 1. Dynamic Moving Portal Eye Group in Upper Sky
      const blackHoleGroup = new THREE.Group();
      scene.add(blackHoleGroup);

      const coreGeo = new THREE.SphereGeometry(0.92, 32, 32);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x02030a,
        roughness: 0.25,
        metalness: 0.65,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      blackHoleGroup.add(coreMesh);
      disposables.push(coreGeo, coreMat);

      const lensGeo = new THREE.SphereGeometry(1.32, 32, 32);
      const lensMat = new THREE.ShaderMaterial({
        vertexShader: LENS_VERTEX,
        fragmentShader: LENS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const lensMesh = new THREE.Mesh(lensGeo, lensMat);
      blackHoleGroup.add(lensMesh);
      disposables.push(lensGeo, lensMat);

      const vortexUniforms = {
        uTime: { value: 0 },
        uProgress: { value: 0.35 },
        uShockwave: { value: 1.0 },
        uVoicePulse: { value: 0.0 },
        uVoiceRing: { value: 0.0 },
        uIntroFire: { value: 1.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uHaloMode: { value: 0.0 },
      };
      const haloUniforms = {
        uTime: { value: 0 },
        uProgress: { value: 0.35 },
        uShockwave: { value: 1.0 },
        uVoicePulse: { value: 0.0 },
        uVoiceRing: { value: 0.0 },
        uIntroFire: { value: 1.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uHaloMode: { value: 1.0 },
      };

      const vortexGeo = new THREE.PlaneGeometry(14, 14, 1, 1);
      const vortexMat = new THREE.ShaderMaterial({
        vertexShader: MISTY_PORTAL_VERTEX,
        fragmentShader: MISTY_PORTAL_FRAGMENT,
        uniforms: vortexUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const mistVeilMat = new THREE.ShaderMaterial({
        vertexShader: MISTY_PORTAL_VERTEX,
        fragmentShader: MISTY_PORTAL_FRAGMENT,
        uniforms: haloUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const primaryVortex = new THREE.Mesh(vortexGeo, vortexMat);
      primaryVortex.position.z = 0.28;
      primaryVortex.rotation.x = -0.06;
      blackHoleGroup.add(primaryVortex);

      const mistVeilFront = new THREE.Mesh(vortexGeo, mistVeilMat);
      mistVeilFront.position.z = -1.2;
      mistVeilFront.rotation.x = 0.05;
      mistVeilFront.scale.setScalar(1.3);
      blackHoleGroup.add(mistVeilFront);

      const secondaryVortex = new THREE.Mesh(vortexGeo, mistVeilMat);
      secondaryVortex.position.z = -2.2;
      secondaryVortex.rotation.x = 0.18;
      secondaryVortex.scale.setScalar(1.52);
      blackHoleGroup.add(secondaryVortex);

      const tiltedGasRing = new THREE.Mesh(vortexGeo, mistVeilMat);
      tiltedGasRing.rotation.x = Math.PI * 0.38;
      tiltedGasRing.scale.setScalar(1.06);
      blackHoleGroup.add(tiltedGasRing);

      disposables.push(vortexGeo, vortexMat, mistVeilMat);

      // Pooled 3D expanding voice-synced shockwave rings emitted from Portal Eye toward active Tarot card
      const shockGeo = new THREE.RingGeometry(0.95, 1.38, 48);
      disposables.push(shockGeo);
      const shockPool: Array<{
        mesh: THREE.Mesh;
        mat: THREE.MeshBasicMaterial;
        active: boolean;
        age: number;
        maxAge: number;
        dir: THREE.Vector3;
      }> = [];
      for (let i = 0; i < 4; i++) {
        const sMat = new THREE.MeshBasicMaterial({
          color: 0xfde68a,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });
        const sMesh = new THREE.Mesh(shockGeo, sMat);
        sMesh.visible = false;
        scene.add(sMesh);
        disposables.push(sMat);
        shockPool.push({
          mesh: sMesh,
          mat: sMat,
          active: false,
          age: 0,
          maxAge: 1.05,
          dir: new THREE.Vector3(0, -0.35, 1),
        });
      }

      // 2. Swirling Fiery & Cosmic Gas Sparks Surrounding the Portal + Deep Stars
      const gasTex = createGlowSpriteTexture('rgba(253,224,71,0.55)', 'rgba(56,189,248,0.22)');
      const starTex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(186,210,255,0.65)');
      const nebulaTex = createGlowSpriteTexture('rgba(99,102,241,0.45)', 'rgba(56,189,248,0.22)');
      const eyeBacklitTex = createGlowSpriteTexture('rgba(56,189,248,0.36)', 'rgba(245,158,11,0.12)');
      const eyeSmokeTex = createGlowSpriteTexture('rgba(10,16,32,0.55)', 'rgba(15,23,42,0.22)');
      disposables.push(gasTex, starTex, nebulaTex, eyeBacklitTex, eyeSmokeTex);

      const gasCount = isSoftwareGl ? 180 : 380;
      const gasPos = new Float32Array(gasCount * 3);
      const gasCol = new Float32Array(gasCount * 3);
      const gasData = new Float32Array(gasCount * 3);

      const gasPalette = [
        new THREE.Color(0xf59e0b),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0xfde68a),
        new THREE.Color(0x6366f1),
      ];

      for (let i = 0; i < gasCount; i++) {
        const r = 1.6 + Math.random() * 14;
        const a = Math.random() * Math.PI * 2;
        gasData[i * 3] = r;
        gasData[i * 3 + 1] = a;
        gasData[i * 3 + 2] = 0.55 + Math.random() * 1.15;

        gasPos[i * 3] = Math.cos(a) * r;
        gasPos[i * 3 + 1] = Math.sin(a) * r * 0.74;
        gasPos[i * 3 + 2] = -4 - Math.random() * 16;

        const c = gasPalette[i % gasPalette.length];
        gasCol[i * 3] = c.r;
        gasCol[i * 3 + 1] = c.g;
        gasCol[i * 3 + 2] = c.b;
      }

      const gasGeo = new THREE.BufferGeometry();
      gasGeo.setAttribute('position', new THREE.BufferAttribute(gasPos, 3));
      gasGeo.setAttribute('color', new THREE.BufferAttribute(gasCol, 3));
      gasGeo.computeBoundingSphere();

      const gasMat = new THREE.PointsMaterial({
        size: 1.6,
        map: gasTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const gasPoints = new THREE.Points(gasGeo, gasMat);
      gasPoints.frustumCulled = false;
      scene.add(gasPoints);
      disposables.push(gasGeo, gasMat);

      const eyeSmokeCount = isSoftwareGl ? 56 : 110;
      const eyeBacklitPos = new Float32Array(eyeSmokeCount * 3);
      const eyeSmokePos = new Float32Array(eyeSmokeCount * 3);
      const eyeSmokeLife = new Float32Array(eyeSmokeCount * 4);

      for (let i = 0; i < eyeSmokeCount; i++) {
        eyeSmokeLife[i * 4] = i / eyeSmokeCount;
        eyeSmokeLife[i * 4 + 1] = 0.19 + Math.random() * 0.18;
        eyeSmokeLife[i * 4 + 2] = i % 2 === 0 ? -1 : 1;
        eyeSmokeLife[i * 4 + 3] = 2.0 + Math.random() * 2.6;
      }

      const eyeBacklitGeo = new THREE.BufferGeometry();
      eyeBacklitGeo.setAttribute('position', new THREE.BufferAttribute(eyeBacklitPos, 3));
      eyeBacklitGeo.computeBoundingSphere();
      const eyeBacklitMat = new THREE.PointsMaterial({
        size: 4.2,
        map: eyeBacklitTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const eyeBacklitPoints = new THREE.Points(eyeBacklitGeo, eyeBacklitMat);
      eyeBacklitPoints.frustumCulled = false;
      scene.add(eyeBacklitPoints);
      disposables.push(eyeBacklitGeo, eyeBacklitMat);

      const eyeSmokeGeo = new THREE.BufferGeometry();
      eyeSmokeGeo.setAttribute('position', new THREE.BufferAttribute(eyeSmokePos, 3));
      eyeSmokeGeo.computeBoundingSphere();
      const eyeSmokeMat = new THREE.PointsMaterial({
        size: 3.4,
        map: eyeSmokeTex,
        color: 0x0f172a,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const eyeSmokePoints = new THREE.Points(eyeSmokeGeo, eyeSmokeMat);
      eyeSmokePoints.frustumCulled = false;
      scene.add(eyeSmokePoints);
      disposables.push(eyeSmokeGeo, eyeSmokeMat);

      // 3. Distant Deep-Space Starfield & Cosmic Nebula
      const starCount = isSoftwareGl ? 900 : 1900;
      const starPositions = new Float32Array(starCount * 3);
      const starColors = new Float32Array(starCount * 3);
      const starMeta = new Float32Array(starCount * 2);

      const starPalette = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xfef08a),
        new THREE.Color(0x93c5fd),
        new THREE.Color(0xe2e8f0),
        new THREE.Color(0xc7d2fe),
      ];

      for (let i = 0; i < starCount; i++) {
        const radius = 2.6 + Math.random() * 48;
        const angle = Math.random() * Math.PI * 2;
        const z = -15 - Math.random() * 68;
        starPositions[i * 3] = Math.cos(angle) * radius;
        starPositions[i * 3 + 1] = Math.sin(angle) * radius * 0.78;
        starPositions[i * 3 + 2] = z;
        starMeta[i * 2] = radius;
        starMeta[i * 2 + 1] = angle;

        const c = starPalette[i % starPalette.length];
        starColors[i * 3] = c.r;
        starColors[i * 3 + 1] = c.g;
        starColors[i * 3 + 2] = c.b;
      }

      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
      starGeo.computeBoundingSphere();

      const starMat = new THREE.PointsMaterial({
        size: 0.45,
        map: starTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const starPoints = new THREE.Points(starGeo, starMat);
      starPoints.frustumCulled = false;
      scene.add(starPoints);
      disposables.push(starGeo, starMat);

      const nebulaCount = isSoftwareGl ? 110 : 220;
      const nebulaPos = new Float32Array(nebulaCount * 3);
      const nebulaColors = new Float32Array(nebulaCount * 3);
      const nebulaPalette = [
        new THREE.Color(0x1d4ed8),
        new THREE.Color(0x0369a1),
        new THREE.Color(0x4338ca),
        new THREE.Color(0x92400e),
      ];
      for (let i = 0; i < nebulaCount; i++) {
        const r = 4.5 + Math.random() * 34;
        const a = Math.random() * Math.PI * 2;
        nebulaPos[i * 3] = Math.cos(a) * r;
        nebulaPos[i * 3 + 1] = Math.sin(a) * r * 0.72;
        nebulaPos[i * 3 + 2] = -18 - Math.random() * 44;
        const nc = nebulaPalette[i % nebulaPalette.length];
        nebulaColors[i * 3] = nc.r;
        nebulaColors[i * 3 + 1] = nc.g;
        nebulaColors[i * 3 + 2] = nc.b;
      }
      const nebulaGeo = new THREE.BufferGeometry();
      nebulaGeo.setAttribute('position', new THREE.BufferAttribute(nebulaPos, 3));
      nebulaGeo.setAttribute('color', new THREE.BufferAttribute(nebulaColors, 3));
      nebulaGeo.computeBoundingSphere();
      const nebulaMat = new THREE.PointsMaterial({
        size: 9.0,
        map: nebulaTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const nebulaPoints = new THREE.Points(nebulaGeo, nebulaMat);
      nebulaPoints.frustumCulled = false;
      scene.add(nebulaPoints);
      disposables.push(nebulaGeo, nebulaMat);

      // 4. Distant Orbiting Celestial Bodies & Drifting Asteroids
      const planetsGroup = new THREE.Group();
      scene.add(planetsGroup);

      const saturnTex = createPlanetTexture('#1e293b', '#334155', '#94a3b8', maxAnisotropy);
      const saturnGeo = new THREE.SphereGeometry(1.15, 28, 28);
      const saturnMat = new THREE.MeshStandardMaterial({
        map: saturnTex,
        roughness: 0.68,
        metalness: 0.16,
      });
      const saturnGroup = new THREE.Group();
      const saturnSphere = new THREE.Mesh(saturnGeo, saturnMat);
      saturnGroup.add(saturnSphere);
      saturnGroup.position.set(-10.5, 4.6, -12.5);
      planetsGroup.add(saturnGroup);
      disposables.push(saturnTex, saturnGeo, saturnMat);

      const oceanTex = createPlanetTexture('#0f172a', '#1d4ed8', '#60a5fa', maxAnisotropy);
      const oceanGeo = new THREE.SphereGeometry(0.82, 26, 26);
      const oceanMat = new THREE.MeshStandardMaterial({
        map: oceanTex,
        roughness: 0.52,
        metalness: 0.18,
      });
      const oceanGroup = new THREE.Group();
      const oceanSphere = new THREE.Mesh(oceanGeo, oceanMat);
      oceanGroup.add(oceanSphere);

      const moonGeo = new THREE.SphereGeometry(0.22, 16, 16);
      const moonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
      const moonMesh = new THREE.Mesh(moonGeo, moonMat);
      moonMesh.position.set(1.5, 0.28, 0);
      oceanGroup.add(moonMesh);
      oceanGroup.position.set(10.8, -3.8, -11.0);
      planetsGroup.add(oceanGroup);
      disposables.push(oceanTex, oceanGeo, oceanMat, moonGeo, moonMat);

      const darkPlanetTex = createPlanetTexture('#1e1b4b', '#4338ca', '#818cf8', maxAnisotropy);
      const darkPlanetGeo = new THREE.SphereGeometry(0.68, 24, 24);
      const darkPlanetMat = new THREE.MeshStandardMaterial({
        map: darkPlanetTex,
        roughness: 0.65,
        metalness: 0.18,
      });
      const darkPlanetMesh = new THREE.Mesh(darkPlanetGeo, darkPlanetMat);
      darkPlanetMesh.position.set(8.8, 5.2, -14.5);
      planetsGroup.add(darkPlanetMesh);
      disposables.push(darkPlanetTex, darkPlanetGeo, darkPlanetMat);

      const asteroidCount = isSoftwareGl ? 8 : 16;
      const asteroidMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.78,
        metalness: 0.32,
      });
      const asteroidMatAccent = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.62,
        metalness: 0.45,
      });
      disposables.push(asteroidMat, asteroidMatAccent);

      const asteroidEntries: Array<{
        mesh: THREE.Mesh;
        baseY: number;
        speedX: number;
        speedZ: number;
        rotVx: number;
        rotVy: number;
      }> = [];

      for (let i = 0; i < asteroidCount; i++) {
        const geo = new THREE.IcosahedronGeometry(0.28 + (i % 4) * 0.13, 1);
        const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
        for (let v = 0; v < posAttr.count; v++) {
          const vx = posAttr.getX(v);
          const vy = posAttr.getY(v);
          const vz = posAttr.getZ(v);
          const warp =
            1 +
            0.22 * Math.sin(vx * 5.2 + i) +
            0.16 * Math.cos(vy * 6.4 - i * 1.3) +
            0.14 * Math.sin(vz * 4.8 + i * 0.7);
          posAttr.setXYZ(v, vx * warp, vy * warp * 0.85, vz * warp);
        }
        geo.computeVertexNormals();
        disposables.push(geo);

        const mesh = new THREE.Mesh(geo, i % 3 === 0 ? asteroidMatAccent : asteroidMat);
        const side = i % 2 === 0 ? -1 : 1;
        mesh.position.set(
          side * (5.5 + (i % 5) * 2.8) + (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 14,
          -6 - (i / asteroidCount) * 34
        );
        planetsGroup.add(mesh);
        asteroidEntries.push({
          mesh,
          baseY: mesh.position.y,
          speedX: 0.35 + (i % 4) * 0.18,
          speedZ: 1.6 + (i % 5) * 0.45,
          rotVx: 0.18 + (i % 3) * 0.12,
          rotVy: 0.24 + (i % 4) * 0.14,
        });
      }

      // 5. Realistic Beveled Gold+Silver 27-Card Tarot Stage & 8th Silver Card
      tarotDeckStage = new ThreeTarotDeckStage(scene, maxAnisotropy, isSoftwareGl);

      // Raycasting + Drag & Drop + Double-Click Direct Narration
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const pointerTarget = new THREE.Vector2(0, 0);
      const pointerSmooth = new THREE.Vector2(0, 0);
      const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      const dragHitVec = new THREE.Vector3();
      const _camFwd = new THREE.Vector3();
      const _cardWorldPos = new THREE.Vector3();
      const _eyeFocusTarget = new THREE.Vector3(0, 0.5, 4);
      const _shockDir = new THREE.Vector3();

      let isDragging = false;
      let lastHoverCheck = 0;
      let lastTapDeckIdx: number | null = null;
      let lastTapTime = 0;
      let shockwaveTimer = 0.0;
      let lastVoiceShockAt = 0;
      let voiceRingPhase = 0;

      const emitShockwaveFromEye = (colorHex: string) => {
        const slot = shockPool.find((s) => !s.active) ?? shockPool[0];
        slot.active = true;
        slot.age = 0;
        slot.mesh.visible = true;
        slot.mesh.position.copy(blackHoleGroup.position);
        slot.mesh.scale.setScalar(1.0);
        slot.mat.color.set(colorHex || '#fde68a');
        slot.mat.opacity = 0.92;

        if (
          tarotDeckStage?.getSpotlightWorldPosition(
            stateRef.current.drawnIndices,
            stateRef.current.activeNarrateSlot,
            _cardWorldPos
          )
        ) {
          _shockDir.subVectors(_cardWorldPos, blackHoleGroup.position).normalize();
        } else {
          _shockDir.set(0, -0.35, 0.93).normalize();
        }
        slot.dir.copy(_shockDir);
        slot.mesh.lookAt(
          slot.mesh.position.x + _shockDir.x,
          slot.mesh.position.y + _shockDir.y,
          slot.mesh.position.z + _shockDir.z
        );
      };

      const updateNdcFromClient = (clientX: number, clientY: number) => {
        if (!renderer) return;
        const rect = renderer.domElement.getBoundingClientRect();
        const rw = Math.max(1, rect.width);
        const rh = Math.max(1, rect.height);
        pointerNdc.x = ((clientX - rect.left) / rw) * 2 - 1;
        pointerNdc.y = -((clientY - rect.top) / rh) * 2 + 1;
      };

      const raycastVisibleCard = (clientX: number, clientY: number) => {
        if (!tarotDeckStage) return null;
        updateNdcFromClient(clientX, clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(tarotDeckStage.getPickTargets(), false);
        for (const hit of hits) {
          const deckIndex = hit.object.userData.cardDeckIndex as number | undefined;
          if (typeof deckIndex !== 'number') continue;
          if (tarotDeckStage.getCardWorldPosition(deckIndex, _cardWorldPos)) {
            return { deckIndex, point: hit.point };
          }
        }
        return null;
      };

      const triggerDoubleClickNarration = (deckIndex: number) => {
        const {
          ritualStage: rStage,
          drawnIndices: dIndices,
          drawnCount: dCount,
          accentHex: aHex,
          onDoubleClickCardSlot: onDblCb,
        } = stateRef.current;
        if (!onDblCb) return;
        if (deckIndex === 27) {
          tarotDeckStage?.clearManualOverride(27);
          shockwaveTimer = 0.0;
          emitShockwaveFromEye('#ffffff');
          onDblCb(7);
          return;
        }
        const slot = dIndices.indexOf(deckIndex);
        if (
          slot >= 0 &&
          (slot < dCount || rStage === 'narrate_7' || rStage === 'vanish_20')
        ) {
          tarotDeckStage?.clearManualOverride(deckIndex);
          shockwaveTimer = 0.0;
          emitShockwaveFromEye(aHex || '#fde68a');
          onDblCb(slot);
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        shockwaveTimer = 0.0;
        const hit = raycastVisibleCard(e.clientX, e.clientY);
        if (!hit || !tarotDeckStage || !renderer) return;

        isDragging = true;
        camera.getWorldDirection(_camFwd);
        dragPlane.setFromNormalAndCoplanarPoint(_camFwd, hit.point);
        tarotDeckStage.beginDrag(hit.deckIndex, hit.point.x, hit.point.y);
        renderer.domElement.style.cursor = 'grabbing';
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
        pointerTarget.set(nx, ny);

        if (isDragging && tarotDeckStage) {
          updateNdcFromClient(e.clientX, e.clientY);
          raycaster.setFromCamera(pointerNdc, camera);
          if (raycaster.ray.intersectPlane(dragPlane, dragHitVec)) {
            tarotDeckStage.moveDrag(dragHitVec.x, dragHitVec.y);
          }
          return;
        }

        const now = performance.now();
        if (now - lastHoverCheck > 48 && renderer) {
          lastHoverCheck = now;
          const hover = raycastVisibleCard(e.clientX, e.clientY);
          renderer.domElement.style.cursor = hover ? 'grab' : 'default';
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (isDragging) {
          isDragging = false;
          tarotDeckStage?.endDrag();
        }
        if (renderer) {
          try {
            renderer.domElement.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
        // Touch-device double-tap support
        if (e.pointerType !== 'mouse') {
          const hit = raycastVisibleCard(e.clientX, e.clientY);
          const now = performance.now();
          if (hit) {
            if (lastTapDeckIdx === hit.deckIndex && now - lastTapTime < 360) {
              triggerDoubleClickNarration(hit.deckIndex);
              lastTapDeckIdx = null;
            } else {
              lastTapDeckIdx = hit.deckIndex;
              lastTapTime = now;
            }
          }
        }
      };

      const onDoubleClick = (e: MouseEvent) => {
        const hit = raycastVisibleCard(e.clientX, e.clientY);
        if (hit) {
          triggerDoubleClickNarration(hit.deckIndex);
        }
      };

      const handleResize = () => {
        if (!container || disposed || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        if (w <= 0 || h <= 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      dom.addEventListener('dblclick', onDoubleClick);
      window.addEventListener('resize', handleResize);
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(container);
      }

      cleanupListeners = () => {
        dom.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        dom.removeEventListener('dblclick', onDoubleClick);
        window.removeEventListener('resize', handleResize);
        resizeObserver?.disconnect();
      };

      const mountStartTime = performance.now();
      let lastTime = mountStartTime;
      let lastStage: PortalRitualStage | null = null;
      let stageStartMs = mountStartTime;
      let currentVortexScale = 0.55;
      let currentCamZ = 17.5;
      let lastDissolvePulse = stateRef.current.dissolvePulse;
      let skyBurstEnergy = 0;

      const afterDraw = (cb: () => void) => {
        if (!isSoftwareGl || !renderer) {
          rafId = requestAnimationFrame(cb);
          return;
        }
        const gl = renderer.getContext();
        if ('fenceSync' in gl) {
          const sync = (gl as WebGL2RenderingContext).fenceSync(
            (gl as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE,
            0
          );
          gl.flush();
          if (sync) {
            (gl as WebGL2RenderingContext).deleteSync(sync);
          }
        }
        fenceTimer = window.setTimeout(cb, 55);
      };

      const switchToFallback = () => {
        if (disposed || cleanupFallback) return;
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(fenceTimer);
        cleanupListeners?.();
        tarotDeckStage?.dispose();
        for (const item of disposables) item.dispose();
        if (renderer) {
          renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
          renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
          renderer.dispose();
          if (renderer.domElement.parentElement === container) {
            container.removeChild(renderer.domElement);
          }
        }
        cleanupFallback = startFallback2DRitual(container, stateRef);
      };

      const tick = () => {
        if (disposed || !renderer) return;
        if (contextLost) {
          afterDraw(tick);
          return;
        }

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.14);
        lastTime = now;
        const elapsed = (now - mountStartTime) * 0.001;

        const {
          ritualStage: rStage,
          drawnIndices: dIndices,
          drawnCount: dCount,
          activeNarrateSlot: aSlot,
          accentHex: aHex,
          dissolvePulse: dPulse,
          getVoiceMetrics: voiceFn,
        } = stateRef.current;

        if (rStage !== lastStage) {
          lastStage = rStage;
          stageStartMs = now;
        }
        const stageElapsedMs = Math.max(0, now - stageStartMs);
        const prog =
          rStage === 'intro'
            ? Math.min(1, stageElapsedMs / INTRO_DURATION_MS)
            : rStage === 'closing'
              ? Math.max(0, 1 - stageElapsedMs / CLOSE_DURATION_MS)
              : 1;

        const isIntro = rStage === 'intro';
        const isClosing = rStage === 'closing';
        const isCardsPhase = !isIntro && !isClosing;

        const voice = voiceFn ? voiceFn(now) : undefined;
        const voiceLift = voice ? voice.level * 0.48 + voice.wordPulse * 0.52 : 0;

        if (dPulse !== lastDissolvePulse) {
          lastDissolvePulse = dPulse;
          skyBurstEnergy = 1.0;
          shockwaveTimer = 0.0;
          if (isCardsPhase) {
            emitShockwaveFromEye(aHex || '#fde68a');
          }
        }
        skyBurstEnergy = THREE.MathUtils.damp(skyBurstEnergy, 0, 2.2, dt);

        if (shockwaveTimer < 1.0) {
          shockwaveTimer = Math.min(1.0, shockwaveTimer + dt * 0.75);
        }

        // Emit concentric 3D shockwave rings synced to Developer's voice audio peaks!
        if (
          rStage === 'narrate_7' &&
          voice &&
          (voice.wordPulse > 0.44 || voice.level > 0.34) &&
          now - lastVoiceShockAt > 250
        ) {
          lastVoiceShockAt = now;
          emitShockwaveFromEye(aHex || '#fde68a');
        }
        voiceRingPhase = (voiceRingPhase + dt * (0.75 + voiceLift * 1.45)) % 1;

        pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, dt);
        pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, dt);

        const introFireAmount = isIntro
          ? 1.0
          : rStage === 'shuffle_5s'
            ? 0.85
            : rStage === 'emerge_27'
              ? 0.65
              : 0.45 + voiceLift * 0.55;

        vortexUniforms.uTime.value = elapsed;
        vortexUniforms.uProgress.value = isIntro
          ? Math.max(0.76, 0.76 + prog * 0.24)
          : isClosing
            ? Math.max(0.05, prog)
            : 1.0;
        vortexUniforms.uShockwave.value = shockwaveTimer;
        vortexUniforms.uVoicePulse.value = THREE.MathUtils.damp(
          vortexUniforms.uVoicePulse.value,
          voiceLift,
          8.5,
          dt
        );
        vortexUniforms.uVoiceRing.value = voiceRingPhase;
        vortexUniforms.uIntroFire.value = THREE.MathUtils.damp(
          vortexUniforms.uIntroFire.value,
          introFireAmount,
          3.5,
          dt
        );
        vortexUniforms.uPointer.value.copy(pointerSmooth);

        haloUniforms.uTime.value = elapsed;
        haloUniforms.uProgress.value = vortexUniforms.uProgress.value;
        haloUniforms.uShockwave.value = shockwaveTimer;
        haloUniforms.uVoicePulse.value = vortexUniforms.uVoicePulse.value;
        haloUniforms.uVoiceRing.value = voiceRingPhase;
        haloUniforms.uIntroFire.value = vortexUniforms.uIntroFire.value;
        haloUniforms.uPointer.value.copy(pointerSmooth);

        // Update 27-card 3D Tarot deck choreography first so Portal Eye tracks live card focus target!
        tarotDeckStage?.update(dt, elapsed, camera, {
          ritualStage: rStage,
          drawnIndices: dIndices,
          drawnCount: dCount,
          activeNarrateSlot: aSlot,
          accentHex: aHex,
          voiceLevel: voice?.level ?? 0,
          voicePulse: voice?.wordPulse ?? 0,
        });

        // Dynamic Upper-Sky Movement & Directional Gaze of the Portal Eye
        const targetVortexScale = isIntro
          ? 0.55 + Math.pow(prog, 0.78) * 0.65
          : isClosing
            ? Math.max(0.04, 0.04 + Math.pow(prog, 1.3) * 1.1)
            : rStage === 'shuffle_5s'
              ? 1.24
              : 1.06 + voiceLift * 0.18;
        currentVortexScale =
          isIntro || isClosing
            ? targetVortexScale
            : THREE.MathUtils.damp(currentVortexScale, targetVortexScale, 4.2, dt);
        blackHoleGroup.scale.setScalar(currentVortexScale);

        let eyeTargetX = 0;
        let eyeTargetY = 0.15;
        let eyeTargetZ = 0;
        if (rStage === 'narrate_7') {
          const vantage = EYE_VANTAGE_DIRECTIONS[aSlot] ?? [0, 5.2, -10.2];
          eyeTargetX = vantage[0] + Math.sin(elapsed * 0.95) * 1.15;
          eyeTargetY = vantage[1] + Math.cos(elapsed * 0.8) * 0.45;
          eyeTargetZ = vantage[2];
        } else if (isCardsPhase) {
          eyeTargetX = Math.sin(elapsed * 0.72) * 5.2;
          eyeTargetY = 4.65 + Math.cos(elapsed * 0.9) * 0.55;
          eyeTargetZ = -10.5 + Math.sin(elapsed * 0.5) * 1.1;
        }

        blackHoleGroup.position.x = THREE.MathUtils.damp(
          blackHoleGroup.position.x,
          eyeTargetX,
          3.2,
          dt
        );
        blackHoleGroup.position.y = THREE.MathUtils.damp(
          blackHoleGroup.position.y,
          eyeTargetY,
          isClosing ? 4.8 : 3.2,
          dt
        );
        blackHoleGroup.position.z = THREE.MathUtils.damp(
          blackHoleGroup.position.z,
          eyeTargetZ,
          isClosing ? 4.8 : 3.2,
          dt
        );

        // Aim the glowing Portal Eye straight toward the active Tarot card!
        if (
          rStage === 'narrate_7' &&
          tarotDeckStage?.getSpotlightWorldPosition(dIndices, aSlot, _cardWorldPos)
        ) {
          _eyeFocusTarget.lerp(_cardWorldPos, 1 - Math.exp(-5.0 * dt));
        } else {
          _eyeFocusTarget.set(0, isCardsPhase ? 0.0 : 0.15, isCardsPhase ? 3.5 : 10.0);
        }
        blackHoleGroup.lookAt(_eyeFocusTarget);

        // Animate pooled 3D shockwave pulse rings shooting out from Portal Eye
        for (const sw of shockPool) {
          if (!sw.active) continue;
          sw.age += dt;
          const u = sw.age / sw.maxAge;
          if (u >= 1) {
            sw.active = false;
            sw.mesh.visible = false;
            continue;
          }
          sw.mesh.position.addScaledVector(sw.dir, dt * 11.5);
          const s = 1.0 + Math.pow(u, 0.72) * 7.2;
          sw.mesh.scale.setScalar(s);
          sw.mat.opacity = Math.max(0, (1 - u) * 0.78);
        }

        const spinRate = isIntro
          ? 1.65
          : isClosing
            ? -2.35
            : rStage === 'shuffle_5s'
              ? 1.85
              : 0.55 + voiceLift * 0.35;
        primaryVortex.rotation.z += dt * spinRate;
        mistVeilFront.rotation.z += dt * (spinRate * 1.2);
        secondaryVortex.rotation.z -= dt * (isIntro ? 0.6 : isClosing ? -1.4 : 0.25);
        tiltedGasRing.rotation.z += dt * (isClosing ? -1.6 : 0.65);

        const targetCamZ = isIntro
          ? 17.5 - Math.pow(prog, 1.0) * 3.6
          : isClosing
            ? 16.5 + (1 - prog) * 8.0
            : 16.5;
        currentCamZ = THREE.MathUtils.damp(currentCamZ, targetCamZ, 5.0, dt);
        camera.position.z = currentCamZ;
        camera.position.x = pointerSmooth.x * 0.85 + Math.sin(elapsed * 0.22) * 0.2;
        camera.position.y = 0.2 + pointerSmooth.y * 0.5 + Math.cos(elapsed * 0.19) * 0.15;
        camera.lookAt(0, isCardsPhase ? -0.1 : 0, -5);

        const gAttr = gasGeo.getAttribute('position') as THREE.BufferAttribute;
        const gArr = gAttr.array as Float32Array;
        for (let i = 0; i < gasCount; i++) {
          const idx = i * 3;
          gasData[i * 3 + 1] +=
            dt * gasData[i * 3 + 2] * (isIntro || rStage === 'shuffle_5s' ? 0.95 : 0.38);
          const r = gasData[i * 3];
          const a = gasData[i * 3 + 1];
          gArr[idx] = Math.cos(a) * r + blackHoleGroup.position.x * 0.45 + pointerSmooth.x * 0.35;
          gArr[idx + 1] = Math.sin(a) * r * 0.72 + blackHoleGroup.position.y * 0.3 + skyBurstEnergy * dt * 5.0;
          gArr[idx + 2] += dt * (isIntro ? 3.2 : 0.8);
          if (gArr[idx + 2] > 14) {
            gArr[idx + 2] = -18 - Math.random() * 10;
          }
        }
        gAttr.needsUpdate = true;

        const eyeAttr = eyeSmokeGeo.getAttribute('position') as THREE.BufferAttribute;
        const eyeArr = eyeAttr.array as Float32Array;
        const backAttr = eyeBacklitGeo.getAttribute('position') as THREE.BufferAttribute;
        const backArr = backAttr.array as Float32Array;
        eyeSmokePoints.visible = isCardsPhase;
        eyeBacklitPoints.visible = isCardsPhase;

        if (isCardsPhase) {
          eyeSmokeMat.size = 3.4 + voiceLift * 1.1;
          eyeBacklitMat.size = 4.2 + voiceLift * 1.3;
          eyeBacklitMat.opacity = 0.32 + voiceLift * 0.18;

          for (let i = 0; i < eyeSmokeCount; i++) {
            const base = i * 4;
            eyeSmokeLife[base] += dt * eyeSmokeLife[base + 1] * (1 + voiceLift * 0.65);
            if (eyeSmokeLife[base] >= 1) {
              eyeSmokeLife[base] -= 1;
            }
            const u = eyeSmokeLife[base];
            const side = eyeSmokeLife[base + 2];
            const freq = eyeSmokeLife[base + 3];

            const arcSpan = Math.sin(u * Math.PI);
            const curl = Math.sin(elapsed * freq + u * 6.5) * (0.45 + u * 1.0);
            const ex =
              blackHoleGroup.position.x * 0.55 +
              side * (1.8 + arcSpan * 9.5 + u * 2.0) +
              curl +
              pointerSmooth.x * 0.35;
            const ey =
              blackHoleGroup.position.y -
              Math.pow(u, 0.85) * 9.0 +
              Math.cos(elapsed * 1.4 + i) * 0.32;
            const ez = -11.5 + u * 5.0;

            const pIdx = i * 3;
            eyeArr[pIdx] = ex;
            eyeArr[pIdx + 1] = ey;
            eyeArr[pIdx + 2] = ez;

            backArr[pIdx] = ex * 1.03;
            backArr[pIdx + 1] = ey + 0.15;
            backArr[pIdx + 2] = ez - 0.8;
          }
          eyeAttr.needsUpdate = true;
          backAttr.needsUpdate = true;
        }

        const posAttr = starGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const speedZ = isIntro
          ? 5.0 + prog * 9.0
          : rStage === 'shuffle_5s'
            ? 6.2
            : 1.8 + skyBurstEnergy * 4.5 + voiceLift * 2.2;
        for (let i = 0; i < starCount; i++) {
          const idx = i * 3;
          arr[idx + 2] += dt * speedZ;
          starMeta[i * 2 + 1] += dt * (isIntro || rStage === 'shuffle_5s' ? 0.25 : 0.06);
          const r = starMeta[i * 2];
          const a = starMeta[i * 2 + 1];
          arr[idx] = Math.cos(a) * r;
          arr[idx + 1] = Math.sin(a) * r * 0.76;
          if (arr[idx + 2] > 10) {
            arr[idx + 2] = -78;
          }
        }
        posAttr.needsUpdate = true;

        nebulaPoints.rotation.z += dt * 0.04;

        saturnSphere.rotation.y += dt * 0.14;
        saturnGroup.position.x = -10.2 + Math.cos(elapsed * 0.12) * 1.4;
        saturnGroup.position.y = 4.4 + Math.sin(elapsed * 0.16) * 0.7;

        oceanSphere.rotation.y += dt * 0.2;
        moonMesh.position.x = Math.cos(elapsed * 0.85) * 1.5;
        moonMesh.position.z = Math.sin(elapsed * 0.85) * 1.5;
        oceanGroup.position.x = 10.4 + Math.sin(elapsed * 0.1) * 1.1;

        darkPlanetMesh.rotation.y -= dt * 0.18;
        darkPlanetMesh.position.y = 5.0 + Math.cos(elapsed * 0.22) * 0.6;

        const asteroidBoost = isIntro || rStage === 'shuffle_5s' ? 2.1 : 1.0 + voiceLift * 0.55;
        for (const item of asteroidEntries) {
          item.mesh.rotation.x += dt * item.rotVx;
          item.mesh.rotation.y += dt * item.rotVy;
          item.mesh.position.z += dt * item.speedZ * asteroidBoost;
          item.mesh.position.x -= dt * item.speedX * asteroidBoost;
          item.mesh.position.y = item.baseY + Math.sin(elapsed * 0.45 + item.speedZ) * 0.55;
          if (item.mesh.position.z > 9 || item.mesh.position.x < -24) {
            item.mesh.position.z = -38 - Math.random() * 12;
            item.mesh.position.x = 18 + Math.random() * 8;
          }
        }

        try {
          renderer.render(scene, camera);
        } catch {
          switchToFallback();
          return;
        }
        afterDraw(tick);
      };

      tick();
    } catch {
      cancelAnimationFrame(rafId);
      clearTimeout(fenceTimer);
      cleanupListeners?.();
      tarotDeckStage?.dispose();
      for (const item of disposables) item.dispose();
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      }
      return startFallback2DRitual(container, stateRef);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(fenceTimer);
      cleanupListeners?.();
      cleanupFallback?.();

      tarotDeckStage?.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full pointer-events-auto"
      aria-hidden="true"
    />
  );
}
