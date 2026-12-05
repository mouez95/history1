import * as THREE from 'three';
import type {
  TarotArchetypeDef,
  TarotBackdropMood,
  TarotBotanicalStyle,
  TarotFrameVariant,
} from './tarotDeck27';

const BASE_CARD_W = 420;
const BASE_CARD_H = 600;
export const CARD_TEX_W = 420;
export const CARD_TEX_H = 600;

interface MoodPalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  haloInner: string;
  haloMid: string;
  cloudLight: string;
  cloudMid: string;
  cloudDark: string;
  mountainFar: string;
  mountainNear: string;
  waterTop: string;
  waterBottom: string;
  waterGlint: string;
  moonLit: string;
}

const MOOD_PALETTES: Record<TarotBackdropMood, MoodPalette> = {
  storm_dawn: {
    skyTop: '#080c16',
    skyMid: '#1f2634',
    skyHorizon: '#e5b869',
    haloInner: '#fff7dd',
    haloMid: '#f2b755',
    cloudLight: '#eeddc0',
    cloudMid: '#7d6b57',
    cloudDark: '#161b24',
    mountainFar: '#1a202b',
    mountainNear: '#0b0e15',
    waterTop: '#333b46',
    waterBottom: '#070a10',
    waterGlint: '#ffe3a3',
    moonLit: '#f2ead4',
  },
  crimson_eclipse: {
    skyTop: '#0b0306',
    skyMid: '#3f0e19',
    skyHorizon: '#ea6c4d',
    haloInner: '#ffe8de',
    haloMid: '#ef4444',
    cloudLight: '#f6b8a4',
    cloudMid: '#7f2431',
    cloudDark: '#17070c',
    mountainFar: '#240d14',
    mountainNear: '#0e0407',
    waterTop: '#3d121d',
    waterBottom: '#090205',
    waterGlint: '#fda4af',
    moonLit: '#fecdd3',
  },
  midnight_cosmos: {
    skyTop: '#030612',
    skyMid: '#101f44',
    skyHorizon: '#6bb0d8',
    haloInner: '#f0f9ff',
    haloMid: '#38bdf8',
    cloudLight: '#d9ecfb',
    cloudMid: '#3f5b82',
    cloudDark: '#091124',
    mountainFar: '#111d38',
    mountainNear: '#060a17',
    waterTop: '#1d3660',
    waterBottom: '#030612',
    waterGlint: '#bae6fd',
    moonLit: '#e0f2fe',
  },
  emerald_mist: {
    skyTop: '#040e0b',
    skyMid: '#103b30',
    skyHorizon: '#8bdba6',
    haloInner: '#ecfdf5',
    haloMid: '#10b981',
    cloudLight: '#d1fae5',
    cloudMid: '#346658',
    cloudDark: '#081814',
    mountainFar: '#0f261f',
    mountainNear: '#05100c',
    waterTop: '#174236',
    waterBottom: '#030b08',
    waterGlint: '#a7f3d0',
    moonLit: '#d1fae5',
  },
  amber_tempest: {
    skyTop: '#110703',
    skyMid: '#432009',
    skyHorizon: '#f7b239',
    haloInner: '#fffbeb',
    haloMid: '#f59e0b',
    cloudLight: '#ffe4a6',
    cloudMid: '#8a501f',
    cloudDark: '#1c0c05',
    mountainFar: '#2b1508',
    mountainNear: '#110703',
    waterTop: '#4e290d',
    waterBottom: '#0c0502',
    waterGlint: '#fde68a',
    moonLit: '#fef3c7',
  },
  violet_twilight: {
    skyTop: '#080414',
    skyMid: '#2a1452',
    skyHorizon: '#c29ef0',
    haloInner: '#f5f3ff',
    haloMid: '#a78bfa',
    cloudLight: '#ead6ff',
    cloudMid: '#5a3b86',
    cloudDark: '#130926',
    mountainFar: '#20113a',
    mountainNear: '#0a0514',
    waterTop: '#311d56',
    waterBottom: '#05020b',
    waterGlint: '#ddd6fe',
    moonLit: '#ede9fe',
  },
  silver_moonlight: {
    skyTop: '#050912',
    skyMid: '#1f2b40',
    skyHorizon: '#dbe4f0',
    haloInner: '#ffffff',
    haloMid: '#e2e8f0',
    cloudLight: '#ffffff',
    cloudMid: '#64748b',
    cloudDark: '#0e1524',
    mountainFar: '#1c273a',
    mountainNear: '#070b14',
    waterTop: '#324258',
    waterBottom: '#04070e',
    waterGlint: '#ffffff',
    moonLit: '#ffffff',
  },
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rOuter: number,
  rInner: number,
  fill: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? rOuter : rInner;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function paintFullBleedSkyAndRays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: MoodPalette,
  def: TarotArchetypeDef
) {
  // Edge-to-edge full-bleed atmospheric cinema gradient sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(0.52, pal.skyMid);
  skyGrad.addColorStop(1, pal.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Epic glowing backlight halo behind centerpiece
  const haloY = 250;
  const halo = ctx.createRadialGradient(w * 0.5, haloY, 10, w * 0.5, haloY, 240);
  halo.addColorStop(0, pal.haloInner);
  halo.addColorStop(0.28, hexToRgba(pal.haloMid, 0.62));
  halo.addColorStop(0.68, hexToRgba(pal.skyHorizon, 0.2));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Diagonal volumetric cinema god-rays slicing down from the upper sky
  ctx.save();
  const rayOriginX = w * (0.35 + (def.index % 3) * 0.15);
  const rayOriginY = -40;
  for (let r = 0; r < 6; r++) {
    const spreadX = -130 + r * 95;
    const rayG = ctx.createLinearGradient(rayOriginX, 0, rayOriginX + spreadX, h * 0.85);
    rayG.addColorStop(0, hexToRgba(pal.haloInner, 0.16));
    rayG.addColorStop(0.5, hexToRgba(pal.haloMid, 0.08));
    rayG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rayG;
    ctx.beginPath();
    ctx.moveTo(rayOriginX - 18, rayOriginY);
    ctx.lineTo(rayOriginX + 18, rayOriginY);
    ctx.lineTo(rayOriginX + spreadX + 68, h * 0.88);
    ctx.lineTo(rayOriginX + spreadX - 24, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Deep sky twinkling stars across upper canopy
  const seed = def.index * 23 + 7;
  for (let i = 0; i < 34; i++) {
    const sx = 18 + ((seed * 41 + i * 67) % (w - 36));
    const sy = 16 + ((seed * 59 + i * 43) % 190);
    if (i % 7 === 0) {
      drawFourPointStar(ctx, sx, sy, 9.5, 1.8, pal.haloInner);
    } else if (i % 3 === 0) {
      drawFourPointStar(ctx, sx, sy, 4.8, 1.0, pal.moonLit);
    } else {
      ctx.fillStyle = hexToRgba(pal.haloInner, 0.6);
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2 + (i % 2) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sculpted painted Moon in the upper left/right sky
  if (def.symbolKind !== 'black_sun' && def.symbolKind !== 'crescent_tides') {
    const moonSide = def.index % 2 === 0 ? 1 : -1;
    const mx = w * 0.5 + moonSide * 108;
    const my = 96 + (def.index % 3) * 14;
    const mr = 40;

    ctx.save();
    const moonGlow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 2.1);
    moonGlow.addColorStop(0, hexToRgba(pal.moonLit, 0.34));
    moonGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.clip();
    const moonSurf = ctx.createRadialGradient(
      mx + moonSide * 12,
      my - 8,
      4,
      mx,
      my,
      mr * 1.15
    );
    moonSurf.addColorStop(0, pal.moonLit);
    moonSurf.addColorStop(0.55, hexToRgba(pal.cloudMid, 0.52));
    moonSurf.addColorStop(1, 'rgba(6, 10, 20, 0.92)');
    ctx.fillStyle = moonSurf;
    ctx.beginPath();
    ctx.arc(mx + moonSide * 8, my - 3, mr * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function paintFullBleedStormClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  pal: MoodPalette,
  seed: number
) {
  const drawPuff = (x: number, y: number, r: number, bright: number) => {
    const g = ctx.createRadialGradient(x, y - r * 0.28, r * 0.1, x, y, r);
    const core = bright > 0.6 ? pal.cloudLight : bright > 0.3 ? pal.cloudMid : pal.cloudDark;
    g.addColorStop(0, hexToRgba(core, 0.94));
    g.addColorStop(0.58, hexToRgba(pal.cloudMid, 0.52));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Edge-to-edge dramatic rolling cumulus thunderheads flanking both left and right edges
  const puffs: Array<[number, number, number, number]> = [
    [16, 184, 72, 0.22],
    [68, 210, 74, 0.72],
    [24, 260, 82, 0.42],
    [98, 282, 68, 0.85],
    [38, 336, 84, 0.3],
    [118, 356, 62, 0.74],
    [w - 16, 190, 74, 0.22],
    [w - 72, 214, 72, 0.68],
    [w - 28, 266, 82, 0.4],
    [w - 102, 288, 66, 0.82],
    [w - 42, 342, 84, 0.28],
    [w - 122, 360, 62, 0.72],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pr, br] = puffs[i];
    const jx = ((seed * 13 + i * 7) % 15) - 7;
    drawPuff(px + jx, py, pr, br);
  }
}

function paintFullBleedHorizon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: MoodPalette,
  seed: number
) {
  const waterY = 418;

  // Shimmering ocean/lake extending cleanly to the very bottom edge (h = 600)
  const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
  waterGrad.addColorStop(0, pal.waterTop);
  waterGrad.addColorStop(0.55, pal.waterBottom);
  waterGrad.addColorStop(1, '#020409');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Shimmering reflected sunlight/moonlight across dark water ripples
  for (let row = 0; row < 28; row++) {
    const ry = waterY + 4 + row * 6.2;
    const span = Math.max(18, 120 - row * 3.2 + Math.sin(row * 1.8 + seed) * 18);
    const alpha = Math.max(0.06, 0.7 - row * 0.022);
    ctx.fillStyle = hexToRgba(pal.waterGlint, alpha);
    ctx.fillRect(w * 0.5 - span * 0.5, ry, span, 2.5);
  }

  // Distant atmospheric mist veil along shoreline
  const mistG = ctx.createLinearGradient(0, waterY - 46, 0, waterY + 34);
  mistG.addColorStop(0, 'rgba(0,0,0,0)');
  mistG.addColorStop(0.55, hexToRgba(pal.cloudLight, 0.22));
  mistG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistG;
  ctx.fillRect(0, waterY - 46, w, 80);

  // Edge-to-edge jagged mountains & distant cliff towers
  ctx.fillStyle = pal.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, waterY + 4);
  ctx.lineTo(0, waterY - 48);
  ctx.lineTo(68, waterY - 68);
  ctx.lineTo(132, waterY - 22);
  ctx.lineTo(188, waterY - 40);
  ctx.lineTo(w * 0.5, waterY - 8);
  ctx.lineTo(w - 172, waterY - 32);
  ctx.lineTo(w - 110, waterY - 62);
  ctx.lineTo(w - 42, waterY - 82);
  ctx.lineTo(w, waterY - 46);
  ctx.lineTo(w, waterY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, waterY + 72);
  ctx.lineTo(0, waterY - 28);
  ctx.lineTo(86, waterY - 10);
  ctx.lineTo(154, waterY + 28);
  ctx.lineTo(205, waterY + 72);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, waterY + 76);
  ctx.lineTo(w, waterY - 68);
  ctx.lineTo(w - 74, waterY - 40);
  ctx.lineTo(w - 134, waterY + 8);
  ctx.lineTo(w - 196, waterY + 52);
  ctx.lineTo(w - 196, waterY + 76);
  ctx.closePath();
  ctx.fill();

  // Silhouette cypress pines & gothic watchtower on cliff
  for (const [sx, hSpire] of [
    [w - 92, 64],
    [w - 76, 76],
    [w - 60, 58],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx, waterY - hSpire);
    ctx.lineTo(sx + 7, waterY - 22);
    ctx.lineTo(sx - 7, waterY - 22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(w - 124, waterY - 62, 18, 34);
  ctx.fillRect(w - 126, waterY - 68, 5, 6);
  ctx.fillRect(w - 113, waterY - 68, 5, 6);
}

function drawPaintedRose(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  outerHex: string,
  midHex: string,
  coreHex: string,
  highlightHex: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(4, 10, 6, 0.72)';
  ctx.beginPath();
  ctx.arc(0, 3, radius * 1.16, 0, Math.PI * 2);
  ctx.fill();

  for (let ring = 0; ring < 3; ring++) {
    const count = 6 - ring;
    const rr = radius * (1 - ring * 0.27);
    const col = ring === 0 ? outerHex : ring === 1 ? midHex : coreHex;
    for (let p = 0; p < count; p++) {
      const a = (p / count) * Math.PI * 2 + ring * 0.48;
      const px = Math.cos(a) * rr * 0.36;
      const py = Math.sin(a) * rr * 0.36;
      const g = ctx.createRadialGradient(px, py - rr * 0.14, 1, px, py, rr * 0.65);
      g.addColorStop(0, highlightHex);
      g.addColorStop(0.28, col);
      g.addColorStop(1, '#1a0409');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, rr * 0.56, rr * 0.42, a + Math.PI * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(12, 3, 6, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawLeafSpray(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  leafDark: string,
  leafLight: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, leafDark);
  g.addColorStop(0.6, leafLight);
  g.addColorStop(1, leafDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.48, -len * 0.3, len, 0);
  ctx.quadraticCurveTo(len * 0.48, len * 0.3, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

function paintFullBleedForegroundBotanicals(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: TarotBotanicalStyle
) {
  const baseBotY = h - 38;
  const leafDark = style === 'silver_roses' ? '#111a24' : '#092011';
  const leafLight =
    style === 'golden_laurel' ? '#8c6825' : style === 'silver_roses' ? '#334155' : '#264d2b';

  const leaves: Array<[number, number, number, number]> = [
    [14, baseBotY - 10, -1.3, 56],
    [28, baseBotY - 58, -0.95, 52],
    [48, baseBotY - 106, -0.7, 44],
    [82, baseBotY - 22, -0.45, 50],
    [130, baseBotY - 10, -0.25, 44],
    [w - 14, baseBotY - 10, -1.85, 56],
    [w - 38, baseBotY - 56, -2.3, 48],
    [w - 86, baseBotY - 18, -2.7, 46],
    [w - 128, baseBotY - 8, -2.9, 40],
  ];
  for (const [lx, ly, ang, ln] of leaves) {
    drawLeafSpray(ctx, lx, ly, ang, ln, leafDark, leafLight);
  }

  switch (style) {
    case 'golden_laurel': {
      for (const [lx, ly, ang, ln] of [
        [36, baseBotY - 30, -1.1, 42],
        [62, baseBotY - 68, -0.8, 36],
        [100, baseBotY - 26, -0.5, 38],
        [w - 36, baseBotY - 30, -2.0, 42],
        [w - 64, baseBotY - 66, -2.35, 36],
        [w - 100, baseBotY - 26, -2.65, 38],
      ]) {
        drawLeafSpray(ctx, lx, ly, ang, ln, '#785219', '#fde68a');
      }
      break;
    }
    case 'silver_roses': {
      drawPaintedRose(ctx, 68, baseBotY - 40, 32, '#94a3b8', '#cbd5e1', '#f8fafc', '#ffffff');
      drawPaintedRose(ctx, 34, baseBotY - 96, 24, '#64748b', '#cbd5e1', '#e2e8f0', '#ffffff');
      drawPaintedRose(ctx, w - 58, baseBotY - 36, 26, '#64748b', '#cbd5e1', '#f8fafc', '#ffffff');
      break;
    }
    case 'violet_nightshade': {
      drawPaintedRose(ctx, 68, baseBotY - 38, 30, '#4c1d95', '#7c3aed', '#3b0764', '#ddd6fe');
      drawPaintedRose(ctx, 36, baseBotY - 94, 22, '#5b21b6', '#8b5cf6', '#2e1065', '#c4b5fd');
      drawPaintedRose(ctx, w - 58, baseBotY - 34, 26, '#4c1d95', '#7c3aed', '#3b0764', '#ddd6fe');
      break;
    }
    case 'ember_thorns': {
      drawPaintedRose(ctx, 68, baseBotY - 38, 30, '#9a3412', '#ea580c', '#431407', '#fdba74');
      drawPaintedRose(ctx, 34, baseBotY - 96, 22, '#7f1d1d', '#dc2626', '#450a0a', '#fca5a5');
      drawPaintedRose(ctx, w - 58, baseBotY - 36, 26, '#9a3412', '#f97316', '#431407', '#fed7aa');
      break;
    }
    case 'crimson_roses':
    default: {
      drawPaintedRose(ctx, 74, baseBotY - 40, 34, '#7f1d1d', '#b91c1c', '#450a0a', '#fb7185');
      drawPaintedRose(ctx, 36, baseBotY - 98, 25, '#7f1d1d', '#9f1239', '#450a0a', '#f43f5e');
      drawPaintedRose(ctx, 126, baseBotY - 16, 18, '#881337', '#be123c', '#4c0519', '#fda4af');
      drawPaintedRose(ctx, w - 54, baseBotY - 38, 27, '#7f1d1d', '#b91c1c', '#450a0a', '#fb7185');
      break;
    }
  }
}

function paintFloatingEmbersAndSparks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  emberHex: string,
  seed: number
) {
  ctx.save();
  for (let i = 0; i < 28; i++) {
    const ex = 22 + ((seed * 31 + i * 73) % (w - 44));
    const ey = 70 + ((seed * 47 + i * 89) % (h - 140));
    const r = 1.2 + (i % 3) * 0.9;
    const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 3.2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, hexToRgba(emberHex, 0.85));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOrnateSword(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  bladeLen: number,
  gemHex: string,
  bladeWidth = 11
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const bladeGrad = ctx.createLinearGradient(-bladeWidth, 0, bladeWidth, 0);
  bladeGrad.addColorStop(0, '#475569');
  bladeGrad.addColorStop(0.35, '#e2e8f0');
  bladeGrad.addColorStop(0.5, '#64748b');
  bladeGrad.addColorStop(0.75, '#ffffff');
  bladeGrad.addColorStop(1, '#1e293b');

  ctx.fillStyle = bladeGrad;
  ctx.beginPath();
  ctx.moveTo(-bladeWidth * 0.85, 0);
  ctx.lineTo(-bladeWidth * 0.55, bladeLen - 20);
  ctx.lineTo(0, bladeLen);
  ctx.lineTo(bladeWidth * 0.55, bladeLen - 20);
  ctx.lineTo(bladeWidth * 0.85, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(0, bladeLen - 24);
  ctx.stroke();

  const goldGrad = ctx.createLinearGradient(-48, 0, 48, 0);
  goldGrad.addColorStop(0, '#855c20');
  goldGrad.addColorStop(0.3, '#fde68a');
  goldGrad.addColorStop(0.5, '#b8862d');
  goldGrad.addColorStop(0.75, '#fef3c7');
  goldGrad.addColorStop(1, '#6b4714');

  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.moveTo(-42, -6);
  ctx.quadraticCurveTo(-20, -2, -12, -9);
  ctx.lineTo(12, -9);
  ctx.quadraticCurveTo(20, -2, 42, -6);
  ctx.lineTo(45, 2);
  ctx.quadraticCurveTo(20, 6, 12, 9);
  ctx.lineTo(-12, 9);
  ctx.quadraticCurveTo(-20, 6, -45, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2e1d08';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#5a3a18';
  ctx.fillRect(-6, -58, 12, 50);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.2;
  for (let y = -52; y <= -14; y += 9) {
    ctx.beginPath();
    ctx.moveTo(-6, y);
    ctx.lineTo(6, y - 3);
    ctx.stroke();
  }

  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.arc(0, -64, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e1d08';
  ctx.stroke();

  const gem = ctx.createRadialGradient(-1.5, -1.5, 1, 0, 0, 6);
  gem.addColorStop(0, '#ffffff');
  gem.addColorStop(0.35, gemHex);
  gem.addColorStop(1, '#3b0712');
  ctx.fillStyle = gem;
  ctx.beginPath();
  ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawShadedCrackedHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.bezierCurveTo(-20, -94, -96, -86, -98, -20);
  ctx.bezierCurveTo(-100, 48, -36, 92, 0, 128);
  ctx.bezierCurveTo(36, 92, 100, 48, 98, -20);
  ctx.bezierCurveTo(96, -86, 20, -94, 0, -52);
  ctx.closePath();

  const hGrad = ctx.createRadialGradient(-28, -24, 10, 0, 18, 132);
  hGrad.addColorStop(0, '#ef4444');
  hGrad.addColorStop(0.38, '#b91c1c');
  hGrad.addColorStop(0.74, '#6b0f1a');
  hGrad.addColorStop(1, '#260408');
  ctx.fillStyle = hGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 186, 116, 0.65)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.strokeStyle = '#180205';
  ctx.lineWidth = 2.8;
  for (const poly of [
    [[-50, -14], [-30, 14], [-38, 38], [-16, 62]],
    [[52, -16], [30, 16], [40, 44], [18, 68]],
    [[-6, -34], [7, 20], [-5, 70]],
  ] as Array<Array<[number, number]>>) {
    ctx.beginPath();
    poly.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  }

  for (const [dx, dy, len] of [
    [-70, 62, 42],
    [-44, 90, 62],
    [66, 58, 38],
    [38, 94, 44],
  ]) {
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx, dy + len);
    ctx.stroke();

    const dropG = ctx.createRadialGradient(dx - 1, dy + len + 4, 1, dx, dy + len + 5, 6.5);
    dropG.addColorStop(0, '#fda4af');
    dropG.addColorStop(0.4, '#dc2626');
    dropG.addColorStop(1, '#450a0a');
    ctx.fillStyle = dropG;
    ctx.beginPath();
    ctx.arc(dx, dy + len + 5, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function paintCinematicFocalScene(
  ctx: CanvasRenderingContext2D,
  def: TarotArchetypeDef,
  w: number,
  h: number,
  pal: MoodPalette
) {
  const cx = w * 0.5;
  const cy = 278;

  const goldGrad = ctx.createLinearGradient(cx - 120, cy - 140, cx + 120, cy + 140);
  goldGrad.addColorStop(0, '#fffbeb');
  goldGrad.addColorStop(0.28, '#facc15');
  goldGrad.addColorStop(0.62, '#9a681c');
  goldGrad.addColorStop(1, '#fde68a');

  const steelGrad = ctx.createLinearGradient(cx - 90, cy - 120, cx + 90, cy + 120);
  steelGrad.addColorStop(0, '#f8fafc');
  steelGrad.addColorStop(0.45, '#64748b');
  steelGrad.addColorStop(0.75, '#e2e8f0');
  steelGrad.addColorStop(1, '#1e293b');

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle brass astrolabe framing behind heroic focal objects
  ctx.strokeStyle = hexToRgba(pal.haloInner, 0.35);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, 250, 148, 0, Math.PI * 2);
  ctx.stroke();

  switch (def.symbolKind) {
    case 'wounded_crest': {
      // Full-scale epic Three of Swords scene
      drawShadedCrackedHeart(ctx, cx, cy + 16, 1.18);
      drawOrnateSword(ctx, cx - 122, 114, -0.56, 224, '#dc2626', 10);
      drawOrnateSword(ctx, cx + 122, 114, 0.56, 224, '#dc2626', 10);
      drawOrnateSword(ctx, cx, 88, 0, 366, '#dc2626', 13);
      break;
    }

    case 'shattered_tower': {
      // Huge crumbling stone fortress split by blinding lightning & fire
      const towerG = ctx.createLinearGradient(cx - 64, 140, cx + 64, 420);
      towerG.addColorStop(0, '#334155');
      towerG.addColorStop(0.5, '#1e293b');
      towerG.addColorStop(1, '#090d16');
      ctx.fillStyle = towerG;
      ctx.beginPath();
      ctx.moveTo(cx - 62, 430);
      ctx.lineTo(cx - 44, 178);
      ctx.lineTo(cx + 44, 178);
      ctx.lineTo(cx + 62, 430);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Glowing magma furnace windows & vertical fissure crack
      ctx.fillStyle = '#fb923c';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 18;
      ctx.fillRect(cx - 12, 238, 24, 38);
      ctx.fillRect(cx - 8, 314, 16, 28);

      // Sheared battlements tumbling in mid-air
      ctx.save();
      ctx.translate(cx - 22, 134);
      ctx.rotate(-0.34);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-52, -18, 104, 36);
      ctx.restore();

      // Blinding lightning bolt tearing through sky into tower
      ctx.shadowColor = '#fb7185';
      ctx.shadowBlur = 24;
      ctx.strokeStyle = '#fff1f2';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx + 128, 28);
      ctx.lineTo(cx + 12, 168);
      ctx.lineTo(cx + 50, 186);
      ctx.lineTo(cx - 40, 336);
      ctx.stroke();
      break;
    }

    case 'crown_ladder': {
      // Monumental sunlit cliff stone stairway leading up to massive radiant royal crown
      for (let step = 0; step < 7; step++) {
        const sy = 420 - step * 30;
        const sw = 270 - step * 28;
        const stG = ctx.createLinearGradient(cx - sw * 0.5, sy, cx + sw * 0.5, sy);
        stG.addColorStop(0, '#0f172a');
        stG.addColorStop(0.5, '#64748b');
        stG.addColorStop(1, '#090d16');
        ctx.fillStyle = stG;
        ctx.fillRect(cx - sw * 0.5, sy, sw, 22);
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - sw * 0.5, sy, sw, 22);
      }
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 28;
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 92, 206);
      ctx.lineTo(cx - 108, 106);
      ctx.lineTo(cx - 46, 152);
      ctx.lineTo(cx, 74);
      ctx.lineTo(cx + 46, 152);
      ctx.lineTo(cx + 108, 106);
      ctx.lineTo(cx + 92, 206);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      [cx - 48, cx, cx + 48].forEach((jx, idx) => {
        ctx.fillStyle = idx === 1 ? '#dc2626' : '#10b981';
        ctx.beginPath();
        ctx.arc(jx, 188, 8, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'orbit_ranks': {
      // Twin dramatic war banners perched atop rocky mountain ridges under storm lightning
      for (const side of [-1, 1]) {
        const bx = cx + side * 86;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(bx - 42, 430);
        ctx.lineTo(bx - 12, 290);
        ctx.lineTo(bx + 42, 430);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx, 296);
        ctx.lineTo(bx, 96);
        ctx.stroke();
        ctx.fillStyle = side < 0 ? '#0ea5e9' : '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(bx, 104);
        ctx.lineTo(bx + side * 84, 134);
        ctx.lineTo(bx + side * 66, 186);
        ctx.lineTo(bx, 212);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      drawFourPointStar(ctx, cx, 194, 40, 11, '#ffffff');
      break;
    }

    case 'solar_sword': {
      // Colossal winged broadsword spanning almost the full card width
      ctx.strokeStyle = '#d4af37';
      ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        for (let f = 0; f < 7; f++) {
          ctx.beginPath();
          ctx.moveTo(cx, 198 + f * 15);
          ctx.quadraticCurveTo(
            cx + side * (120 - f * 10),
            132 + f * 22,
            cx + side * (186 - f * 15),
            176 + f * 24
          );
          ctx.quadraticCurveTo(
            cx + side * (95 - f * 8),
            194 + f * 20,
            cx,
            214 + f * 15
          );
          ctx.fill();
          ctx.stroke();
        }
      }
      drawOrnateSword(ctx, cx, 360, Math.PI, 286, '#10b981', 14);
      break;
    }

    case 'radiant_chalice': {
      // Giant embossed golden cup overflowing with glowing streams above lake
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 26;
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 98, 148);
      ctx.lineTo(cx + 98, 148);
      ctx.bezierCurveTo(cx + 92, 260, cx + 26, 282, cx + 22, 310);
      ctx.lineTo(cx + 24, 392);
      ctx.lineTo(cx + 76, 418);
      ctx.lineTo(cx - 76, 418);
      ctx.lineTo(cx - 24, 392);
      ctx.lineTo(cx - 22, 310);
      ctx.bezierCurveTo(cx - 26, 282, cx - 92, 260, cx - 98, 148);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 4;
      for (let s = -2; s <= 2; s++) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 26, 148);
        ctx.quadraticCurveTo(cx + s * 48, 214, cx + s * 58, 434);
        ctx.stroke();
      }
      drawFourPointStar(ctx, cx, 108, 28, 8, '#fffbeb');
      break;
    }

    case 'cosmic_hourglass': {
      // Massive brass & glass hourglass towering above storm crags
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 6;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.beginPath();
      ctx.moveTo(cx - 88, 106);
      ctx.lineTo(cx + 88, 106);
      ctx.bezierCurveTo(cx + 84, 212, cx + 16, 246, cx + 12, 276);
      ctx.bezierCurveTo(cx + 16, 306, cx + 84, 340, cx + 88, 426);
      ctx.lineTo(cx - 88, 426);
      ctx.bezierCurveTo(cx - 84, 340, cx - 16, 306, cx - 12, 276);
      ctx.bezierCurveTo(cx - 16, 246, cx - 84, 212, cx - 88, 106);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = goldGrad;
      ctx.fillRect(cx - 104, 96, 208, 16);
      ctx.fillRect(cx - 104, 422, 208, 18);
      ctx.fillStyle = 'rgba(253, 230, 138, 0.78)';
      ctx.beginPath();
      ctx.moveTo(cx - 60, 132);
      ctx.lineTo(cx + 60, 132);
      ctx.lineTo(cx, 260);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 72, 420);
      ctx.lineTo(cx + 72, 420);
      ctx.lineTo(cx, 344);
      ctx.closePath();
      ctx.fill();
      drawFourPointStar(ctx, cx, 276, 18, 5, '#ffffff');
      break;
    }

    case 'black_sun': {
      // Colossal roaring solar eclipse erupting crimson flares over dark peaks
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? '#fda4af' : '#f59e0b';
        ctx.lineWidth = i % 2 === 0 ? 4.2 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 82, cy - 16 + Math.sin(a) * 82);
        ctx.lineTo(
          cx + Math.cos(a) * (i % 2 === 0 ? 176 : 128),
          cy - 16 + Math.sin(a) * (i % 2 === 0 ? 176 : 128)
        );
        ctx.stroke();
      }
      ctx.fillStyle = '#030306';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy - 16, 82, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cracked_shield': {
      // Colossal battle-scarred iron shield split down the center with molten light bleeding out
      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.translate(side * 12, side * 5);
        ctx.fillStyle = steelGrad;
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx, 128);
        ctx.lineTo(cx + side * 124, 182);
        ctx.quadraticCurveTo(cx + side * 112, 326, cx, 412);
        ctx.lineTo(cx + side * 12, 286);
        ctx.lineTo(cx - side * 8, 224);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      drawFourPointStar(ctx, cx, cy, 34, 8, '#fda4af');
      break;
    }

    case 'hollow_gate': {
      // Monumental gothic castle gateway blasted wide open with blazing golden shafts pouring out
      ctx.fillStyle = '#141923';
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 3;
      ctx.fillRect(cx - 146, 118, 76, 304);
      ctx.strokeRect(cx - 146, 118, 76, 304);
      ctx.fillRect(cx + 70, 118, 76, 304);
      ctx.strokeRect(cx + 70, 118, 76, 304);
      ctx.fillRect(cx - 146, 108, 292, 34);
      ctx.strokeRect(cx - 146, 108, 292, 34);
      ctx.fillStyle = hexToRgba(def.accentHex, 0.45);
      ctx.fillRect(cx - 70, 142, 140, 280);
      drawFourPointStar(ctx, cx, 268, 44, 12, '#fffbeb');
      break;
    }

    case 'planetary_orrery': {
      // Cinematic close-up cosmic vista of gigantic ringed Saturn & glowing emerald moon
      const satX = cx + 18;
      const satY = 230;
      const orbG = ctx.createRadialGradient(satX - 30, satY - 30, 12, satX, satY, 96);
      orbG.addColorStop(0, '#fef3c7');
      orbG.addColorStop(0.5, '#d97706');
      orbG.addColorStop(1, '#291507');
      ctx.fillStyle = orbG;
      ctx.beginPath();
      ctx.arc(satX, satY, 88, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.ellipse(satX, satY, 174, 46, -0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(satX, satY, 148, 36, -0.28, 0, Math.PI * 2);
      ctx.stroke();

      const emG = ctx.createRadialGradient(cx - 118, 326, 4, cx - 110, 336, 36);
      emG.addColorStop(0, '#d1fae5');
      emG.addColorStop(0.55, '#10b981');
      emG.addColorStop(1, '#022c22');
      ctx.fillStyle = emG;
      ctx.beginPath();
      ctx.arc(cx - 110, 336, 34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crescent_tides': {
      // Huge luminous crescent moon hovering directly above crashing silver ocean waves
      ctx.shadowColor = '#bae6fd';
      ctx.shadowBlur = 32;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx - 16, 206, 108, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = pal.skyMid;
      ctx.beginPath();
      ctx.arc(cx + 34, 190, 92, 0, Math.PI * 2);
      ctx.fill();

      // Dramatic swelling storm ocean crests
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3.2;
      for (let wRow = 0; wRow < 4; wRow++) {
        const wy = 398 + wRow * 32;
        ctx.fillStyle = wRow % 2 === 0 ? '#0f172a' : '#1e293b';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, wy);
        for (let x = 0; x <= w; x += 20) {
          ctx.lineTo(x, wy - Math.sin(x * 0.03 + wRow * 1.4) * 18);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'phoenix_flame': {
      // Massive blazing Phoenix spreading incandescent wings of flame across the storm sky
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 28;
      const fireG = ctx.createRadialGradient(cx, cy - 20, 18, cx, cy, 178);
      fireG.addColorStop(0, '#fffbeb');
      fireG.addColorStop(0.35, '#f59e0b');
      fireG.addColorStop(0.75, '#dc2626');
      fireG.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = fireG;
      ctx.beginPath();
      ctx.moveTo(cx, 114);
      ctx.bezierCurveTo(cx + 160, 146, cx + 178, 310, cx, 404);
      ctx.bezierCurveTo(cx - 178, 310, cx - 160, 146, cx, 114);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      drawFourPointStar(ctx, cx, 232, 54, 15, '#fffbeb');
      break;
    }

    case 'seventh_eye': {
      // Giant realistic glowing golden-iris Sentinel Eye blazing over storm mountains
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 3.2;
      ctx.fillStyle = 'rgba(10, 14, 24, 0.86)';
      ctx.beginPath();
      ctx.moveTo(cx - 134, 244);
      ctx.quadraticCurveTo(cx, 144, cx + 134, 244);
      ctx.quadraticCurveTo(cx, 344, cx - 134, 244);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const iris = ctx.createRadialGradient(cx, 244, 8, cx, 244, 48);
      iris.addColorStop(0, '#020617');
      iris.addColorStop(0.38, '#f59e0b');
      iris.addColorStop(0.76, '#fef08a');
      iris.addColorStop(1, '#78350f');
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.arc(cx, 244, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(cx, 244, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 12, 230, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'silver_star_prism': {
      // Sovereign 8th Silver Oracle: Giant cut luminous platinum-diamond crystal spire rising above moonlit sea
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.8)' : 'rgba(203,213,225,0.38)';
        ctx.lineWidth = i % 2 === 0 ? 3 : 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16);
        ctx.lineTo(cx + Math.cos(a) * 185, cy - 16 + Math.sin(a) * 185);
        ctx.stroke();
      }
      const crystal = ctx.createLinearGradient(cx - 98, cy - 170, cx + 98, cy + 150);
      crystal.addColorStop(0, '#ffffff');
      crystal.addColorStop(0.45, '#94a3b8');
      crystal.addColorStop(1, '#1e293b');
      ctx.fillStyle = crystal;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 176);
      ctx.lineTo(cx + 102, cy - 16);
      ctx.lineTo(cx, cy + 148);
      ctx.lineTo(cx - 102, cy - 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy - 16, 48, 12, '#ffffff');
      break;
    }

    case 'crossed_spears': {
      drawOrnateSword(ctx, cx - 108, 396, -2.42, 326, '#2dd4bf', 8);
      drawOrnateSword(ctx, cx + 108, 396, 2.42, 326, '#2dd4bf', 8);
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 74, 0, Math.PI * 2);
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy - 12, 34, 9, '#ffffff');
      break;
    }

    case 'quantum_scales':
    case 'prism_pendulum': {
      // Giant bronze battle scales hanging amidst dramatic storm-lit sky
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(cx, 126);
      ctx.lineTo(cx, 412);
      ctx.moveTo(cx - 68, 412);
      ctx.lineTo(cx + 68, 412);
      ctx.moveTo(cx - 128, 194);
      ctx.lineTo(cx + 128, 194);
      ctx.moveTo(cx - 128, 194);
      ctx.lineTo(cx - 158, 286);
      ctx.moveTo(cx - 128, 194);
      ctx.lineTo(cx - 98, 286);
      ctx.moveTo(cx + 128, 194);
      ctx.lineTo(cx + 98, 286);
      ctx.moveTo(cx + 128, 194);
      ctx.lineTo(cx + 158, 286);
      ctx.stroke();
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.arc(cx - 128, 286, 32, 0, Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 128, 286, 32, 0, Math.PI);
      ctx.fill();
      drawFourPointStar(ctx, cx, 118, 26, 7, '#fffbeb');
      break;
    }

    case 'truth_mirror':
    case 'mind_wave': {
      // Ornate towering cathedral mirror floating above storm sea reflecting bright golden sunray
      const mirG = ctx.createRadialGradient(cx, cy - 20, 8, cx, cy - 20, 124);
      mirG.addColorStop(0, '#fffbeb');
      mirG.addColorStop(0.35, '#38bdf8');
      mirG.addColorStop(1, '#091124');
      ctx.fillStyle = mirG;
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 20, 92, 146, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy - 20, 44, 12, '#ffffff');
      break;
    }

    case 'golden_vault': {
      // Torch-lit iron & oak treasure sanctuary overflowing with pure golden light
      ctx.fillStyle = '#181008';
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(cx - 118, 178, 236, 196, 18);
      ctx.fill();
      ctx.stroke();
      const treasureG = ctx.createRadialGradient(cx, 250, 8, cx, 250, 118);
      treasureG.addColorStop(0, '#ffffff');
      treasureG.addColorStop(0.35, '#fde047');
      treasureG.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = treasureG;
      ctx.beginPath();
      ctx.arc(cx, 240, 118, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, cx, 232, 34, 9, '#fffbeb');
      break;
    }

    default: {
      // Grand Torch-Lit Coliseum / Sanctuary Archway with Heroic Sunburst Crest
      ctx.fillStyle = '#0e1420';
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 3.2;
      // Twin temple stone pillars flanking an illuminated vista
      ctx.fillRect(cx - 144, 116, 44, 304);
      ctx.strokeRect(cx - 144, 116, 44, 304);
      ctx.fillRect(cx + 100, 116, 44, 304);
      ctx.strokeRect(cx + 100, 116, 44, 304);

      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, 246, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, 246, 72, 0, Math.PI * 2);
      ctx.stroke();
      drawFourPointStar(ctx, cx, 246, 56, 15, '#fef08a');
      break;
    }
  }

  ctx.restore();
}

function paintCinematicOverlayFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  def: TarotArchetypeDef
) {
  const isSilver = Boolean(def.isSurpriseCard);
  const foil = isSilver ? 'rgba(241, 245, 249, 0.78)' : 'rgba(232, 198, 132, 0.78)';
  const ink = 'rgba(10, 8, 6, 0.72)';

  // Gentle cinematic lens vignette around outer edge (zero opaque beige walls!)
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.34, w * 0.5, h * 0.5, h * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.8, 'rgba(0,0,0,0.16)');
  vig.addColorStop(1, 'rgba(4,4,8,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Delicate architectural cameo hairline overlay based on frameVariant (without covering art!)
  ctx.save();
  ctx.strokeStyle = foil;
  ctx.lineWidth = 1.6;
  const inset = 14;
  if (def.frameVariant === 'cathedral_arch') {
    ctx.beginPath();
    ctx.moveTo(w * 0.5, inset);
    ctx.quadraticCurveTo(w - inset, inset + 34, w - inset, inset + 126);
    ctx.lineTo(w - inset, h - inset);
    ctx.lineTo(inset, h - inset);
    ctx.lineTo(inset, inset + 126);
    ctx.quadraticCurveTo(inset, inset + 34, w * 0.5, inset);
    ctx.closePath();
    ctx.stroke();
  } else if (def.frameVariant === 'celestial_dome') {
    const r = (w - inset * 2) * 0.5;
    ctx.beginPath();
    ctx.arc(w * 0.5, inset + r, r, Math.PI, 0, false);
    ctx.lineTo(w - inset, h - inset);
    ctx.lineTo(inset, h - inset);
    ctx.closePath();
    ctx.stroke();
  } else if (def.frameVariant === 'octagonal_alchemist') {
    const cut = 34;
    ctx.beginPath();
    ctx.moveTo(inset + cut, inset);
    ctx.lineTo(w - inset - cut, inset);
    ctx.lineTo(w - inset, inset + cut);
    ctx.lineTo(w - inset, h - inset - cut);
    ctx.lineTo(w - inset - cut, h - inset);
    ctx.lineTo(inset + cut, h - inset);
    ctx.lineTo(inset, h - inset - cut);
    ctx.lineTo(inset, inset + cut);
    ctx.closePath();
    ctx.stroke();
  } else if (def.frameVariant === 'baroque_oval') {
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.5, w * 0.46, h * 0.47, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, 12);
    ctx.stroke();
  }

  // Subtle corner 4-point star sparkles
  for (const [cx0, cy0] of [
    [26, 26],
    [w - 26, 26],
    [26, h - 26],
    [w - 26, h - 26],
  ]) {
    drawFourPointStar(ctx, cx0, cy0, 7, 1.8, foil);
  }

  // Sleek translucent smoked obsidian bottom nameplate pill preserving full-bleed art behind
  const plateLeft = 48;
  const plateRight = w - 48;
  const plateTop = h - 50;
  const plateBottom = h - 18;
  const plateCy = (plateTop + plateBottom) * 0.5;

  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(plateLeft + 12, plateTop);
  ctx.lineTo(plateRight - 12, plateTop);
  ctx.lineTo(plateRight, plateCy);
  ctx.lineTo(plateRight - 12, plateBottom);
  ctx.lineTo(plateLeft + 12, plateBottom);
  ctx.lineTo(plateLeft, plateCy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = foil;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = isSilver ? '#f8fafc' : '#fef3c7';
  ctx.font = 'bold 14.5px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.arcanaTitle, w * 0.5, plateCy + 0.5);
  ctx.restore();
}

export function paintTarotFaceCanvas(def: TarotArchetypeDef): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_TEX_W;
  canvas.height = CARD_TEX_H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.scale(CARD_TEX_W / BASE_CARD_W, CARD_TEX_H / BASE_CARD_H);
    const pal = MOOD_PALETTES[def.backdropMood];

    // Full-bleed edge-to-edge living cinema dark-fantasy Tarot scene
    paintFullBleedSkyAndRays(ctx, BASE_CARD_W, BASE_CARD_H, pal, def);
    paintFullBleedStormClouds(ctx, BASE_CARD_W, pal, def.index + 5);
    paintFullBleedHorizon(ctx, BASE_CARD_W, BASE_CARD_H, pal, def.index + 11);
    paintCinematicFocalScene(ctx, def, BASE_CARD_W, BASE_CARD_H, pal);
    paintFullBleedForegroundBotanicals(ctx, BASE_CARD_W, BASE_CARD_H, def.botanicalStyle);
    paintFloatingEmbersAndSparks(ctx, BASE_CARD_W, BASE_CARD_H, def.accentHex, def.index + 3);
    paintCinematicOverlayFrame(ctx, BASE_CARD_W, BASE_CARD_H, def);

    ctx.restore();
  }
  return canvas;
}

export function createTarotFaceTexture(
  def: TarotArchetypeDef,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = paintTarotFaceCanvas(def);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function paintTarotBackCanvas(): HTMLCanvasElement {
  const w = BASE_CARD_W;
  const h = BASE_CARD_H;
  const canvas = document.createElement('canvas');
  canvas.width = CARD_TEX_W;
  canvas.height = CARD_TEX_H;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.save();
    ctx.scale(CARD_TEX_W / BASE_CARD_W, CARD_TEX_H / BASE_CARD_H);

    // Full-bleed dark cosmic indigo-obsidian woven linen card back (zero plain outer frames)
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 18, w * 0.5, h * 0.5, h * 0.72);
    bg.addColorStop(0, '#18243a');
    bg.addColorStop(0.5, '#0b1220');
    bg.addColorStop(1, '#03060d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle organic woven linen cloth grain across entire card back
    ctx.fillStyle = 'rgba(226, 232, 240, 0.035)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 4) {
      ctx.fillRect(x, 0, 1, h);
    }

    // Soft central pewter cosmic astrolabe medallion & lunar phases
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const pewterGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, 142);
    pewterGlow.addColorStop(0, 'rgba(226, 232, 240, 0.24)');
    pewterGlow.addColorStop(0.62, 'rgba(148, 163, 184, 0.12)');
    pewterGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = pewterGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 142, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 94, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 7; i++) {
      const idx = (i * 2) % 7;
      const a = (idx / 7) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 90;
      const py = Math.sin(a) * 90;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    drawFourPointStar(ctx, 0, 0, 28, 8, 'rgba(248, 250, 252, 0.72)');

    [-168, 168].forEach((yy) => {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.beginPath();
      ctx.arc(0, yy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#070b14';
      ctx.beginPath();
      ctx.arc(7, yy - 3, 16, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Soft cinema vignette on back edges
    const edgeShade = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.36, w * 0.5, h * 0.5, h * 0.62);
    edgeShade.addColorStop(0, 'rgba(0,0,0,0)');
    edgeShade.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = edgeShade;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();
  }

  return canvas;
}

export function createTarotBackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = paintTarotBackCanvas();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
