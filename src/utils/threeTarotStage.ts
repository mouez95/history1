import * as THREE from 'three';
import {
  SILVER_SURPRISE_ARCHETYPE,
  TWENTY_SEVEN_TAROT_DECK,
} from './tarotDeck27';
import {
  createTarotBackTexture,
  createTarotFaceTexture,
} from './tarotCardPainter';

export type PortalRitualStage =
  | 'intro'
  | 'emerge_27'
  | 'shuffle_5s'
  | 'draw_7'
  | 'vanish_20'
  | 'narrate_7'
  | 'closing';

export interface TarotStageControlState {
  ritualStage: PortalRitualStage;
  drawnIndices: number[];
  drawnCount: number; // 0..7 during draw_7
  activeNarrateSlot: number; // 0..6 or 7 (8th Silver Surprise Card)
  accentHex: string;
  voiceLevel: number;
  voicePulse: number;
}

export const CARD_W = 2.24;
export const CARD_H = 3.2;
export const CARD_D = 0.026;

type CardSurfaceMat = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;

function createRoundedCardShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function createCardFaceGeometry(w: number, h: number, cornerR: number): THREE.ShapeGeometry {
  const shape = createRoundedCardShape(w, h, cornerR);
  const geo = new THREE.ShapeGeometry(shape, 8);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uvs[i * 2] = (px + w * 0.5) / w;
    uvs[i * 2 + 1] = (py + h * 0.5) / h;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

function createCardstockCoreGeometry(
  w: number,
  h: number,
  depth: number,
  cornerR: number
): THREE.ExtrudeGeometry {
  const shape = createRoundedCardShape(w, h, cornerR);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.0035,
    bevelSize: 0.0035,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createCardstockEdgeTexture(baseHex: string, plyDarkHex: string): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    // Authentic multi-ply paperboard lamination & organic pulp fibers
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? plyDarkHex : 'rgba(255,255,255,0.12)';
      ctx.globalAlpha = 0.22;
      ctx.fillRect(0, y, w, 1);
    }
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 160; i++) {
      const fx = (i * 37) % w;
      const fy = (i * 23) % h;
      ctx.fillStyle = i % 2 === 0 ? plyDarkHex : '#ffffff';
      ctx.fillRect(fx, fy, 3, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createStarburstSpriteTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const rad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
    rad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    rad.addColorStop(0.28, 'rgba(226, 232, 240, 0.56)');
    rad.addColorStop(0.65, 'rgba(148, 163, 184, 0.16)');
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      const ray = ctx.createLinearGradient(0, 0, cx, 0);
      ray.addColorStop(0, 'rgba(255,255,255,0.65)');
      ray.addColorStop(0.6, 'rgba(241,245,249,0.2)');
      ray.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(cx, 0);
      ctx.lineTo(0, 3.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createAuraSpriteTexture(innerHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.4, 'rgba(251, 191, 36, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLitCardMaterial(
  tex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
  emissiveIntensity: number
): CardSurfaceMat {
  if (isSoftwareGl) {
    return new THREE.MeshLambertMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity,
      transparent: true,
      opacity: 1,
    });
  }
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity,
    roughness: 0.24,
    metalness: 0.08,
    transparent: true,
    opacity: 1,
  });
}

interface CardInstance {
  deckIndex: number;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  frontMat: CardSurfaceMat;
  targetPos: THREE.Vector3;
  targetRot: THREE.Euler;
  targetScale: number;
  drawUnlockTimeSec: number;
  vanishVel: THREE.Vector3;
  orbitRadius: number;
  orbitPhase: number;
  orbitSpeed: number;
  orbitTilt: number;
  manualPos: { x: number; y: number } | null;
}

export class ThreeTarotDeckStage {
  private readonly group = new THREE.Group();
  private readonly cardstockCoreGeo: THREE.ExtrudeGeometry;
  private readonly facePlaneGeo: THREE.ShapeGeometry;
  private readonly backTex: THREE.CanvasTexture;
  private readonly backMat: CardSurfaceMat;
  private readonly cardInstances: CardInstance[] = [];
  private readonly pickTargets: THREE.Object3D[] = [];

  private readonly silverGroup: THREE.Group;
  private readonly silverHitMesh: THREE.Mesh;
  private readonly silverFrontMat: CardSurfaceMat;
  private silverManualPos: { x: number; y: number } | null = null;
  private readonly silverHaloSprite: THREE.Sprite;
  private readonly spotlightAuraSprite: THREE.Sprite;
  private readonly spotlightPointLight: THREE.PointLight;

  private readonly vanishPoints: THREE.Points;
  private readonly vanishGeo: THREE.BufferGeometry;
  private readonly vanishMat: THREE.PointsMaterial;
  private readonly vanishPositions: Float32Array;
  private readonly vanishVelocities: Float32Array;
  private vanishTriggered = false;
  private vanishAge = 0;

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private lastDrawnCount = 0;
  private lastStage: PortalRitualStage | null = null;
  private stageStartElapsed = 0;
  private lastSpotlightSlot = -1;
  private spotlightSwitchAge = 0;

  private activeDragDeckIdx: number | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  private readonly _tmpColor = new THREE.Color();

  constructor(
    scene: THREE.Scene,
    maxAnisotropy: number,
    isSoftwareGl: boolean
  ) {
    scene.add(this.group);

    const cornerRadius = 0.085;
    this.cardstockCoreGeo = createCardstockCoreGeometry(
      CARD_W - 0.008,
      CARD_H - 0.008,
      CARD_D - 0.006,
      cornerRadius
    );
    this.facePlaneGeo = createCardFaceGeometry(CARD_W, CARD_H, cornerRadius);
    this.disposables.push(this.cardstockCoreGeo, this.facePlaneGeo);

    this.backTex = createTarotBackTexture(maxAnisotropy);
    this.backMat = createLitCardMaterial(this.backTex, isSoftwareGl, 0.72);
    this.disposables.push(this.backTex, this.backMat);

    // Genuine laminated dark-stone & museum linen paperboard core edge (zero plain borders)
    const parchmentEdgeTex = createCardstockEdgeTexture('#7d705c', '#3c3429');
    const cardstockEdgeMat = isSoftwareGl
      ? new THREE.MeshLambertMaterial({
          map: parchmentEdgeTex,
          color: 0xa69882,
        })
      : new THREE.MeshStandardMaterial({
          map: parchmentEdgeTex,
          color: 0xb2a38b,
          roughness: 0.88,
          metalness: 0.03,
        });
    this.disposables.push(parchmentEdgeTex, cardstockEdgeMat);

    const faceZ = CARD_D * 0.5 + 0.0015;

    // Create all 27 genuine die-cut rounded physical Tarot cards
    for (let i = 0; i < TWENTY_SEVEN_TAROT_DECK.length; i++) {
      const def = TWENTY_SEVEN_TAROT_DECK[i];
      const faceTex = createTarotFaceTexture(def, maxAnisotropy);
      const frontMat = createLitCardMaterial(faceTex, isSoftwareGl, 0.78);
      this.disposables.push(faceTex, frontMat);

      const cardGroup = new THREE.Group();
      const coreMesh = new THREE.Mesh(this.cardstockCoreGeo, cardstockEdgeMat);
      coreMesh.userData.cardDeckIndex = i;

      const frontMesh = new THREE.Mesh(this.facePlaneGeo, frontMat);
      frontMesh.position.z = faceZ;
      frontMesh.userData.cardDeckIndex = i;

      const backMesh = new THREE.Mesh(this.facePlaneGeo, this.backMat);
      backMesh.position.z = -faceZ;
      backMesh.rotation.y = Math.PI;
      backMesh.userData.cardDeckIndex = i;

      cardGroup.add(coreMesh);
      cardGroup.add(frontMesh);
      cardGroup.add(backMesh);
      cardGroup.position.set(0, 3.0, -5.5);
      cardGroup.scale.setScalar(0.24);
      cardGroup.visible = false;
      this.group.add(cardGroup);
      this.pickTargets.push(frontMesh, backMesh, coreMesh);

      this.cardInstances.push({
        deckIndex: i,
        group: cardGroup,
        hitMesh: frontMesh,
        frontMat,
        targetPos: new THREE.Vector3(0, 3.0, -5.5),
        targetRot: new THREE.Euler(0, 0, 0),
        targetScale: 0.24,
        drawUnlockTimeSec: -1,
        vanishVel: new THREE.Vector3(
          Math.cos(i * 1.7) * (6 + (i % 4) * 2),
          3.2 + Math.sin(i * 2.1) * 3.5,
          -6 - (i % 5) * 2.5
        ),
        orbitRadius: 4.4 + (i % 5) * 1.38,
        orbitPhase: (i / 27) * Math.PI * 2,
        orbitSpeed: 2.05 + (i % 4) * 0.42,
        orbitTilt: ((i % 7) - 3) * 0.22,
        manualPos: null,
      });
    }

    // 8th Silver Oracle Card composite with genuine cool museum linen cardstock edge
    const silverTex = createTarotFaceTexture(SILVER_SURPRISE_ARCHETYPE, maxAnisotropy);
    this.silverFrontMat = createLitCardMaterial(silverTex, isSoftwareGl, 0.88);
    const silverEdgeTex = createCardstockEdgeTexture('#d5dde8', '#94a3b8');
    const silverEdgeMat = isSoftwareGl
      ? new THREE.MeshLambertMaterial({
          map: silverEdgeTex,
          color: 0xe2e8f0,
        })
      : new THREE.MeshStandardMaterial({
          map: silverEdgeTex,
          color: 0xe2e8f0,
          roughness: 0.78,
          metalness: 0.08,
        });

    this.silverGroup = new THREE.Group();
    const silverCoreMesh = new THREE.Mesh(this.cardstockCoreGeo, silverEdgeMat);
    silverCoreMesh.userData.cardDeckIndex = 27;

    this.silverHitMesh = new THREE.Mesh(this.facePlaneGeo, this.silverFrontMat);
    this.silverHitMesh.position.z = faceZ;
    this.silverHitMesh.userData.cardDeckIndex = 27;

    const silverBackMesh = new THREE.Mesh(this.facePlaneGeo, this.backMat);
    silverBackMesh.position.z = -faceZ;
    silverBackMesh.rotation.y = Math.PI;
    silverBackMesh.userData.cardDeckIndex = 27;

    this.silverGroup.add(silverCoreMesh);
    this.silverGroup.add(this.silverHitMesh);
    this.silverGroup.add(silverBackMesh);
    this.silverGroup.visible = false;
    this.group.add(this.silverGroup);
    this.pickTargets.push(this.silverHitMesh, silverBackMesh, silverCoreMesh);
    this.disposables.push(silverTex, this.silverFrontMat, silverEdgeTex, silverEdgeMat);

    // Silver Starburst Halo behind 8th card
    const starburstTex = createStarburstSpriteTexture();
    const haloMat = new THREE.SpriteMaterial({
      map: starburstTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.silverHaloSprite = new THREE.Sprite(haloMat);
    this.silverHaloSprite.visible = false;
    this.group.add(this.silverHaloSprite);
    this.disposables.push(starburstTex, haloMat);

    // Warm golden aura sprite behind the actively narrated card
    const auraTex = createAuraSpriteTexture('rgba(254, 240, 138, 0.85)');
    const auraMat = new THREE.SpriteMaterial({
      map: auraTex,
      color: 0xfde68a,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.spotlightAuraSprite = new THREE.Sprite(auraMat);
    this.spotlightAuraSprite.visible = false;
    this.group.add(this.spotlightAuraSprite);
    this.disposables.push(auraTex, auraMat);

    // Dedicated warm-golden spotlight illuminating active card & metallic gold bevels
    this.spotlightPointLight = new THREE.PointLight(0xfde68a, 5.2, 46, 1.15);
    this.spotlightPointLight.position.set(0, 1.8, 12.0);
    this.group.add(this.spotlightPointLight);

    // Stardust particle dispersion burst when remaining 20 cards vanish
    const pCount = isSoftwareGl ? 160 : 380;
    this.vanishPositions = new Float32Array(pCount * 3);
    this.vanishVelocities = new Float32Array(pCount * 3);
    this.vanishGeo = new THREE.BufferGeometry();
    this.vanishGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.vanishPositions, 3)
    );
    this.vanishGeo.computeBoundingSphere();
    this.vanishMat = new THREE.PointsMaterial({
      size: 0.4,
      map: auraTex,
      color: 0xfde68a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.vanishPoints = new THREE.Points(this.vanishGeo, this.vanishMat);
    this.vanishPoints.frustumCulled = false;
    this.vanishPoints.visible = false;
    this.group.add(this.vanishPoints);
    this.disposables.push(this.vanishGeo, this.vanishMat);
  }

  public getPickTargets(): THREE.Object3D[] {
    return this.pickTargets;
  }

  public getCardWorldPosition(deckIndex: number, out: THREE.Vector3): boolean {
    if (deckIndex === 27 && this.silverGroup.visible) {
      out.copy(this.silverGroup.position);
      return true;
    }
    const card = this.cardInstances[deckIndex];
    if (!card || !card.group.visible) return false;
    out.copy(card.group.position);
    return true;
  }

  public getSpotlightWorldPosition(
    drawnIndices: number[],
    activeNarrateSlot: number,
    out: THREE.Vector3
  ): boolean {
    if (activeNarrateSlot === 7 && this.silverGroup.visible) {
      out.copy(this.silverGroup.position);
      return true;
    }
    const deckIdx = drawnIndices[activeNarrateSlot];
    if (typeof deckIdx === 'number') {
      return this.getCardWorldPosition(deckIdx, out);
    }
    return false;
  }

  public beginDrag(deckIndex: number, hitWorldX: number, hitWorldY: number): void {
    this.activeDragDeckIdx = deckIndex;
    if (deckIndex === 27) {
      this.dragOffsetX = this.silverGroup.position.x - hitWorldX;
      this.dragOffsetY = this.silverGroup.position.y - hitWorldY;
      this.silverManualPos = {
        x: this.silverGroup.position.x,
        y: this.silverGroup.position.y,
      };
      return;
    }
    const card = this.cardInstances[deckIndex];
    if (!card) return;
    this.dragOffsetX = card.group.position.x - hitWorldX;
    this.dragOffsetY = card.group.position.y - hitWorldY;
    card.manualPos = {
      x: card.group.position.x,
      y: card.group.position.y,
    };
  }

  public moveDrag(worldX: number, worldY: number): void {
    if (this.activeDragDeckIdx === null) return;
    const nx = worldX + this.dragOffsetX;
    const ny = worldY + this.dragOffsetY;
    if (this.activeDragDeckIdx === 27) {
      this.silverManualPos = { x: nx, y: ny };
      return;
    }
    const card = this.cardInstances[this.activeDragDeckIdx];
    if (card) {
      card.manualPos = { x: nx, y: ny };
    }
  }

  public endDrag(): void {
    this.activeDragDeckIdx = null;
  }

  public clearManualOverride(deckIndex: number): void {
    if (deckIndex === 27) {
      this.silverManualPos = null;
      return;
    }
    const card = this.cardInstances[deckIndex];
    if (card) {
      card.manualPos = null;
    }
  }

  public clearAllManualOverrides(): void {
    this.silverManualPos = null;
    for (const c of this.cardInstances) {
      c.manualPos = null;
    }
  }

  public update(
    dt: number,
    elapsed: number,
    camera: THREE.PerspectiveCamera,
    state: TarotStageControlState
  ): void {
    const {
      ritualStage,
      drawnIndices,
      drawnCount,
      activeNarrateSlot,
      accentHex,
      voiceLevel,
      voicePulse,
    } = state;

    if (ritualStage !== this.lastStage) {
      this.lastStage = ritualStage;
      this.stageStartElapsed = elapsed;
      if (ritualStage === 'vanish_20' && !this.vanishTriggered) {
        this.triggerTwentyCardsVanishBurst(drawnIndices);
      }
      if (ritualStage !== 'vanish_20' && ritualStage !== 'narrate_7') {
        this.vanishTriggered = false;
      }
      if (ritualStage === 'intro' || ritualStage === 'emerge_27') {
        this.lastDrawnCount = 0;
        this.clearAllManualOverrides();
        for (const c of this.cardInstances) {
          c.drawUnlockTimeSec = -1;
          c.frontMat.opacity = 1;
        }
      }
    }

    const stageElapsedSec = Math.max(0, elapsed - this.stageStartElapsed);

    if (drawnCount > this.lastDrawnCount) {
      for (let slot = this.lastDrawnCount; slot < drawnCount; slot++) {
        const deckIdx = drawnIndices[slot];
        const card = this.cardInstances[deckIdx];
        if (card && card.drawUnlockTimeSec < 0) {
          card.drawUnlockTimeSec = elapsed;
        }
      }
      this.lastDrawnCount = drawnCount;
    }

    if (activeNarrateSlot !== this.lastSpotlightSlot) {
      this.lastSpotlightSlot = activeNarrateSlot;
      this.spotlightSwitchAge = 0;
    }
    this.spotlightSwitchAge += dt;

    // Visible frustum extents at z = 0 for 27-card formation
    const camDist = Math.max(8, camera.position.z);
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camDist;
    const halfW = halfH * camera.aspect;

    // Visible frustum extents at bottom row's true z (~2.5) so portrait mobile never clips bottom cards
    const rowDist = Math.max(5.5, camDist - 2.65);
    const rowHalfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * rowDist;
    const rowHalfW = rowHalfH * camera.aspect;

    const usableW27 = Math.min(24.2, halfW * 1.8);
    const usableH27 = Math.min(11.8, halfH * 1.4);
    const scale27 = Math.min(
      0.86,
      usableW27 / (9 * CARD_W * 1.1),
      usableH27 / (3.3 * CARD_H)
    );

    // 7 Chosen Cards at Bottom of Screen: crisp, wide, and fully inside the viewport on mobile & desktop
    const rowW7 = Math.min(24.0, rowHalfW * 1.9);
    const slotScale7 = Math.min(
      1.24,
      rowW7 / (7 * (CARD_W + 0.12) * 1.04),
      (rowHalfH * 0.52) / (CARD_H + 0.3)
    );
    const bottomRowY = -rowHalfH + (CARD_H + 0.28) * slotScale7 * 0.54 + 0.2;

    const voiceLift = voiceLevel * 0.65 + voicePulse * 0.55;
    const dampSpeed =
      ritualStage === 'shuffle_5s'
        ? 9.0
        : ritualStage === 'draw_7'
          ? 7.5
          : ritualStage === 'vanish_20'
            ? 5.8
            : 6.4;

    let spotlightPosX = 0;
    let spotlightPosY = 0;
    let spotlightPosZ = 0;
    let spotlightScale = 0;
    let showSpotlightAura = false;

    for (let i = 0; i < this.cardInstances.length; i++) {
      const card = this.cardInstances[i];
      const drawnSlot = drawnIndices.indexOf(i);
      const isSelected = drawnSlot !== -1 && drawnSlot < drawnCount;
      const isDragged = this.activeDragDeckIdx === i;

      if (ritualStage === 'intro') {
        card.group.visible = false;
        card.group.position.set(0, 3.0, -5.5);
        card.group.scale.setScalar(0.24);
        card.targetPos.set(0, 3.0, -5.5);
        card.targetScale = 0.24;
        continue;
      }

      if (ritualStage === 'emerge_27') {
        const emergeDelay = i * 0.05;
        const active = stageElapsedSec >= emergeDelay;
        if (!active) {
          card.group.visible = false;
          card.group.position.set(0, 3.4, -5.2);
          card.group.scale.setScalar(0.24);
          continue;
        }
        if (!card.group.visible) {
          card.group.visible = true;
          card.group.position.set(0, 3.4, -5.2);
          card.group.scale.setScalar(0.24);
        }
        const col = i % 9;
        const row = Math.floor(i / 9);
        const normX = (col - 4) / 4;
        const tx = normX * (usableW27 * 0.46);
        const ty =
          (1 - row) * (usableH27 * 0.34) -
          0.55 +
          Math.cos(normX * 1.2) * 0.36 +
          Math.sin(elapsed * 1.7 + i * 0.4) * 0.09;
        const tz = 1.6 - Math.abs(col - 4) * 0.26 - row * 0.4;

        card.targetPos.set(tx, ty, tz);
        card.targetRot.set(
          Math.sin(elapsed * 1.2 + i) * 0.05,
          -normX * 0.18,
          Math.cos(elapsed * 1.1 + i) * 0.03
        );
        card.targetScale = scale27;
        card.frontMat.emissiveIntensity = 0.78;
        card.frontMat.opacity = 1;
      } else if (ritualStage === 'shuffle_5s') {
        card.group.visible = true;
        // MUCH LARGER 27 cards swirling FACE-DOWN showing metallic gold rims & silver engraved backs!
        const theta = card.orbitPhase + elapsed * card.orbitSpeed;
        const swirlPulse = Math.min(1, stageElapsedSec / 0.55);
        const rx = card.orbitRadius * (0.9 + 0.26 * Math.sin(elapsed * 1.5 + i)) * swirlPulse;
        const ry = (1.7 + (i % 4) * 0.82) * swirlPulse;
        const tx = Math.cos(theta) * rx * Math.min(1.08, halfW / 9.2);
        const ty =
          Math.sin(theta * 1.35 + card.orbitTilt) * ry -
          0.3 +
          Math.cos(elapsed * 2.0 + i) * 0.45;
        const tz = 1.2 + Math.sin(theta) * 3.8;

        card.targetPos.set(tx, ty, tz);
        card.targetRot.set(
          Math.sin(elapsed * 2.8 + i) * 0.28,
          Math.PI + Math.sin(elapsed * 2.1 + i * 0.7) * 0.24,
          Math.cos(elapsed * 2.4 + i) * 0.24
        );
        // Significantly enlarged card scale during shuffle!
        card.targetScale = Math.min(1.68, scale27 * 1.75);
        card.frontMat.emissiveIntensity = 0.65;
        card.frontMat.opacity = 1;
      } else if (ritualStage === 'draw_7') {
        card.group.visible = true;
        if (isSelected) {
          const rtlNorm = (3 - drawnSlot) / 3;
          const slotX = rtlNorm * (rowW7 * 0.435);
          const slotZ = 2.6 - Math.abs(drawnSlot - 3) * 0.22;
          const slotRotY = -rtlNorm * 0.1;

          const sinceUnlock =
            card.drawUnlockTimeSec >= 0 ? elapsed - card.drawUnlockTimeSec : 1.0;

          if (sinceUnlock < 0.62 && !card.manualPos) {
            card.targetPos.set(slotX * 0.35, 0.7, 6.2);
            card.targetRot.set(0.05, 0, -0.04);
            card.targetScale = Math.min(1.62, slotScale7 * 1.38);
          } else {
            card.targetPos.set(slotX, bottomRowY, slotZ);
            card.targetRot.set(
              -0.08 + Math.sin(elapsed * 1.4 + drawnSlot) * 0.02,
              slotRotY,
              0
            );
            card.targetScale = slotScale7;
          }
          card.frontMat.emissiveIntensity = 0.84;
          card.frontMat.opacity = 1;
        } else {
          // Remaining cards still large & ornate face-down orbiting upper background
          const theta = card.orbitPhase + elapsed * (card.orbitSpeed * 0.8);
          const rx = card.orbitRadius * 0.92 * Math.min(1.0, halfW / 9.5);
          card.targetPos.set(
            Math.cos(theta) * rx,
            2.1 + Math.sin(theta * 1.4) * 1.1,
            -4.4 + Math.sin(theta) * 1.6
          );
          card.targetRot.set(
            Math.sin(elapsed * 2.2 + i) * 0.2,
            Math.PI + Math.sin(elapsed * 1.8 + i) * 0.18,
            Math.cos(elapsed * 2.0 + i) * 0.18
          );
          card.targetScale = Math.min(1.25, scale27 * 1.25);
          card.frontMat.opacity = 1;
        }
      } else if (ritualStage === 'vanish_20') {
        if (isSelected) {
          card.group.visible = true;
          const rtlNorm = (3 - drawnSlot) / 3;
          card.targetPos.set(
            rtlNorm * (rowW7 * 0.435),
            bottomRowY,
            2.6 - Math.abs(drawnSlot - 3) * 0.22
          );
          card.targetRot.set(-0.08, -rtlNorm * 0.1, 0);
          card.targetScale = slotScale7;
          card.frontMat.emissiveIntensity = 0.86;
          card.frontMat.opacity = 1;
        } else {
          const vanishRatio = Math.min(1, stageElapsedSec / 1.1);
          card.targetPos.set(
            card.group.position.x + card.vanishVel.x * dt * 2.8,
            card.group.position.y + card.vanishVel.y * dt * 2.8,
            card.group.position.z + card.vanishVel.z * dt * 2.4
          );
          card.targetRot.set(
            card.group.rotation.x + dt * 4.5,
            card.group.rotation.y + dt * 5.2,
            card.group.rotation.z + dt * 3.8
          );
          card.targetScale = Math.max(0.001, scale27 * 0.78 * (1 - vanishRatio));
          card.frontMat.opacity = Math.max(0, 1 - vanishRatio * 1.35);
          if (vanishRatio >= 0.96) {
            card.group.visible = false;
          }
        }
      } else if (ritualStage === 'narrate_7') {
        if (!isSelected) {
          card.group.visible = false;
          continue;
        }
        card.group.visible = true;
        card.frontMat.opacity = 1;

        const isActiveCard = activeNarrateSlot === drawnSlot;
        const rtlNorm = (3 - drawnSlot) / 3;

        if (isActiveCard) {
          // Center spotlight card — big, crisp, front-and-center above the bottom 7-card strip
          const spotlightScaleVal = Math.min(1.96, halfW * 0.56, halfH * 0.5);
          const breathY = 0.84 + Math.sin(elapsed * 2.1) * (0.07 + voiceLift * 0.08);
          const focusZ = 7.45;

          card.targetPos.set(0, breathY, focusZ);
          card.targetRot.set(
            Math.sin(elapsed * 1.4) * 0.045,
            Math.sin(elapsed * 1.1) * 0.075,
            Math.sin(elapsed * 0.85) * 0.02
          );
          card.targetScale = spotlightScaleVal * (1 + voiceLift * 0.036);
          card.frontMat.emissiveIntensity = 0.88 + voiceLift * 0.16;

          spotlightPosX = card.group.position.x;
          spotlightPosY = card.group.position.y;
          spotlightPosZ = card.group.position.z - 0.85;
          spotlightScale = spotlightScaleVal * 3.9;
          showSpotlightAura = true;
        } else {
          // Keep the 7 selected cards large, crisp, and realistically grounded along the BOTTOM of the screen
          card.targetPos.set(
            rtlNorm * (rowW7 * 0.435),
            bottomRowY,
            2.3 - Math.abs(drawnSlot - 3) * 0.22
          );
          card.targetRot.set(-0.08, -rtlNorm * 0.1, 0);
          card.targetScale = slotScale7 * 0.96;
          card.frontMat.emissiveIntensity = drawnSlot < activeNarrateSlot ? 0.78 : 0.72;
        }
      } else {
        if (!isSelected) {
          card.group.visible = false;
          continue;
        }
        card.targetPos.set(0, 2.2, -8.8);
        card.targetRot.set(0.4, elapsed * 3.0, 0.25);
        card.targetScale = 0.005;
        card.frontMat.opacity = Math.max(0, 1 - stageElapsedSec * 0.75);
      }

      // Apply manual user drag position cleanly if user clicked & dragged this card anywhere on screen
      if (card.manualPos && ritualStage !== 'closing') {
        card.targetPos.x = card.manualPos.x;
        card.targetPos.y = card.manualPos.y;
        card.targetPos.z = Math.max(card.targetPos.z, isDragged ? 7.8 : 5.6);
        if (isDragged) {
          card.targetRot.set(0, 0, 0);
          card.targetScale = Math.max(card.targetScale, 1.38);
          card.frontMat.emissiveIntensity = 0.94;
        }
      }

      const posLambda = isDragged ? 22 : dampSpeed;
      card.group.position.x = THREE.MathUtils.damp(card.group.position.x, card.targetPos.x, posLambda, dt);
      card.group.position.y = THREE.MathUtils.damp(card.group.position.y, card.targetPos.y, posLambda, dt);
      card.group.position.z = THREE.MathUtils.damp(card.group.position.z, card.targetPos.z, posLambda, dt);

      card.group.rotation.x = THREE.MathUtils.damp(card.group.rotation.x, card.targetRot.x, dampSpeed, dt);
      card.group.rotation.y = THREE.MathUtils.damp(card.group.rotation.y, card.targetRot.y, dampSpeed, dt);
      card.group.rotation.z = THREE.MathUtils.damp(card.group.rotation.z, card.targetRot.z, dampSpeed, dt);

      const curScale = THREE.MathUtils.damp(card.group.scale.x, card.targetScale, posLambda, dt);
      card.group.scale.setScalar(curScale);
    }

    // 8th Radiant Silver Surprise Card handling (plus manual drag support)
    const showSilver = ritualStage === 'narrate_7' && activeNarrateSlot === 7;
    if (showSilver) {
      if (!this.silverGroup.visible) {
        this.silverGroup.visible = true;
        this.silverGroup.position.set(0, 3.0, -5.5);
        this.silverGroup.scale.setScalar(0.28);
        this.silverGroup.rotation.set(0, Math.PI, 0);
      }
      const silverTargetScale = Math.min(1.98, halfW * 0.58, halfH * 0.51);
      const breathY = 0.86 + Math.sin(elapsed * 2.2) * (0.08 + voiceLift * 0.08);
      const isSilverDragged = this.activeDragDeckIdx === 27;

      const sTargetX = this.silverManualPos ? this.silverManualPos.x : 0;
      const sTargetY = this.silverManualPos ? this.silverManualPos.y : breathY;
      const sTargetZ = isSilverDragged ? 8.2 : this.silverManualPos ? 6.8 : 7.6;

      this.silverGroup.position.x = THREE.MathUtils.damp(this.silverGroup.position.x, sTargetX, isSilverDragged ? 22 : 5.5, dt);
      this.silverGroup.position.y = THREE.MathUtils.damp(this.silverGroup.position.y, sTargetY, isSilverDragged ? 22 : 5.5, dt);
      this.silverGroup.position.z = THREE.MathUtils.damp(this.silverGroup.position.z, sTargetZ, isSilverDragged ? 22 : 5.5, dt);
      this.silverGroup.rotation.x = THREE.MathUtils.damp(this.silverGroup.rotation.x, Math.sin(elapsed * 1.5) * 0.05, 5.5, dt);
      this.silverGroup.rotation.y = THREE.MathUtils.damp(this.silverGroup.rotation.y, Math.sin(elapsed * 1.2) * 0.08, 5.5, dt);
      this.silverGroup.rotation.z = THREE.MathUtils.damp(this.silverGroup.rotation.z, 0, 5.5, dt);

      const sScale = THREE.MathUtils.damp(
        this.silverGroup.scale.x,
        silverTargetScale * (1 + voiceLift * 0.04),
        5.5,
        dt
      );
      this.silverGroup.scale.setScalar(sScale);
      this.silverFrontMat.emissiveIntensity = 0.9 + voiceLift * 0.22;

      this.silverHaloSprite.visible = true;
      this.silverHaloSprite.position.set(
        this.silverGroup.position.x,
        this.silverGroup.position.y,
        this.silverGroup.position.z - 0.65
      );
      const haloSize = sScale * (5.0 + Math.sin(elapsed * 3.1) * 0.35 + voiceLift * 0.65);
      this.silverHaloSprite.scale.set(haloSize, haloSize, 1);
      (this.silverHaloSprite.material as THREE.SpriteMaterial).rotation += dt * 0.35;

      this._tmpColor.set('#ffffff');
      this.spotlightPointLight.color.lerp(this._tmpColor, 0.2);
      this.spotlightPointLight.intensity = 6.5 + voiceLift * 2.4;
      this.spotlightAuraSprite.visible = false;
    } else {
      this.silverGroup.visible = false;
      this.silverHaloSprite.visible = false;

      this._tmpColor.set(accentHex || '#fde68a');
      this.spotlightPointLight.color.lerp(this._tmpColor, 0.12);
      this.spotlightPointLight.intensity = showSpotlightAura ? 5.2 + voiceLift * 1.8 : 3.6;

      this.spotlightAuraSprite.visible = showSpotlightAura;
      if (showSpotlightAura) {
        this.spotlightAuraSprite.position.set(spotlightPosX, spotlightPosY, spotlightPosZ);
        const pulseScale = spotlightScale * (1 + voiceLift * 0.14);
        this.spotlightAuraSprite.scale.set(pulseScale, pulseScale * 1.25, 1);
        (this.spotlightAuraSprite.material as THREE.SpriteMaterial).color.copy(this._tmpColor);
        (this.spotlightAuraSprite.material as THREE.SpriteMaterial).opacity =
          0.48 + Math.min(0.4, this.spotlightSwitchAge * 0.4) * (0.75 + voiceLift * 0.35);
      }
    }

    if (this.vanishPoints.visible) {
      this.vanishAge += dt;
      const pAttr = this.vanishGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = pAttr.array as Float32Array;
      const count = arr.length / 3;
      for (let k = 0; k < count; k++) {
        const idx = k * 3;
        arr[idx] += this.vanishVelocities[idx] * dt;
        arr[idx + 1] += this.vanishVelocities[idx + 1] * dt;
        arr[idx + 2] += this.vanishVelocities[idx + 2] * dt;
      }
      pAttr.needsUpdate = true;
      this.vanishMat.opacity = Math.max(0, 0.92 * (1 - this.vanishAge / 1.55));
      if (this.vanishAge > 1.6) {
        this.vanishPoints.visible = false;
      }
    }
  }

  private triggerTwentyCardsVanishBurst(drawnIndices: number[]): void {
    this.vanishTriggered = true;
    this.vanishAge = 0;
    this.vanishPoints.visible = true;
    this.vanishMat.opacity = 0.92;

    const unselected = this.cardInstances.filter(
      (c) => drawnIndices.indexOf(c.deckIndex) === -1
    );
    const count = this.vanishPositions.length / 3;
    for (let k = 0; k < count; k++) {
      const srcCard = unselected[k % Math.max(1, unselected.length)] ?? this.cardInstances[k % 27];
      const idx = k * 3;
      this.vanishPositions[idx] = srcCard.group.position.x + (Math.random() - 0.5) * 1.4;
      this.vanishPositions[idx + 1] = srcCard.group.position.y + (Math.random() - 0.5) * 1.8;
      this.vanishPositions[idx + 2] = srcCard.group.position.z + (Math.random() - 0.5) * 0.8;

      this.vanishVelocities[idx] = (Math.random() - 0.5) * 7.5 + srcCard.group.position.x * 0.45;
      this.vanishVelocities[idx + 1] = 1.6 + Math.random() * 5.2;
      this.vanishVelocities[idx + 2] = -3.0 + (Math.random() - 0.5) * 4.5;
    }
    (this.vanishGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
