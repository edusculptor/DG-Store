import * as THREE from 'three';
import { CardPersonalization, FinishSpec, LanguagePack } from './types';

export const FINISH_SPECS: Record<string, FinishSpec> = {
  ceramic: {
    id: 'ceramic',
    name: 'Matte Ceramic',
    materialLabel: 'Sintered Matte Composite',
    swatchHex: '#F2F1EC',
    baseColor: 0xf2f1ec,
    accentColor: '#1A73E8',
    textColor: '#111214',
    subtextColor: '#52525B',
    metalness: 0.04,
    roughness: 0.34,
    anisotropy: 0.0,
    clearcoat: 0.25,
    priceDelta: 0,
  },
  obsidian: {
    id: 'obsidian',
    name: 'Matte Obsidian',
    materialLabel: 'Bead-Blasted Anodized Aluminum',
    swatchHex: '#181A1F',
    baseColor: 0x181a1f,
    accentColor: '#EAB308',
    textColor: '#F8FAFC',
    subtextColor: '#94A3B8',
    metalness: 0.65,
    roughness: 0.42,
    anisotropy: 0.25,
    clearcoat: 0.12,
    priceDelta: 150,
  },
  titanium: {
    id: 'titanium',
    name: 'Brushed Titanium',
    materialLabel: 'Grade-5 Brushed Titanium',
    swatchHex: '#8E95A0',
    baseColor: 0x8e95a0,
    accentColor: '#1D4ED8',
    textColor: '#0F172A',
    subtextColor: '#334155',
    metalness: 0.85,
    roughness: 0.24,
    anisotropy: 0.85,
    clearcoat: 0.18,
    priceDelta: 250,
  },
  gold: {
    id: 'gold',
    name: '24K Brushed Gold',
    materialLabel: 'PVD Champagne Stainless Steel',
    swatchHex: '#D4AF37',
    baseColor: 0xcda449,
    accentColor: '#111827',
    textColor: '#1C1917',
    subtextColor: '#44403C',
    metalness: 0.88,
    roughness: 0.22,
    anisotropy: 0.88,
    clearcoat: 0.25,
    priceDelta: 350,
  },
  walnut: {
    id: 'walnut',
    name: 'American Walnut',
    materialLabel: 'Oiled Natural Hardwood Core',
    swatchHex: '#6F4E37',
    baseColor: 0x6f4e37,
    accentColor: '#FDE68A',
    textColor: '#FAF5EE',
    subtextColor: '#D6C7B8',
    metalness: 0.04,
    roughness: 0.62,
    anisotropy: 0.1,
    clearcoat: 0.08,
    priceDelta: 200,
  },
};

export const LANGUAGE_PACKS: Record<string, LanguagePack> = {
  en: {
    id: 'en',
    label: 'English',
    nativeLabel: 'English',
    cardHeadline: 'WE WOULD APPRECIATE YOUR GOOGLE REVIEW!',
    cardSubline: 'Tap to rate your experience',
    scanLabel: 'OR SCAN QR BACKUP',
    phonePrompt: 'Rate your experience',
  },
  es: {
    id: 'es',
    label: 'Spanish',
    nativeLabel: 'Español',
    cardHeadline: '¡AGRADECERÍAMOS TU RESEÑA EN GOOGLE!',
    cardSubline: 'Toca para calificar tu experiencia',
    scanLabel: 'O ESCANEA EL CÓDIGO QR',
    phonePrompt: 'Califica tu experiencia',
  },
  fr: {
    id: 'fr',
    label: 'French',
    nativeLabel: 'Français',
    cardHeadline: 'VOTRE AVIS GOOGLE COMPTE POUR NOUS !',
    cardSubline: 'Touchez pour noter votre visite',
    scanLabel: 'OU SCANNEZ LE QR CODE',
    phonePrompt: 'Évaluez votre visite',
  },
  de: {
    id: 'de',
    label: 'German',
    nativeLabel: 'Deutsch',
    cardHeadline: 'WIR FREUEN UNS ÜBER IHRE GOOGLE-BEWERTUNG!',
    cardSubline: 'Tippen zum Bewerten',
    scanLabel: 'ODER QR-CODE SCANNEN',
    phonePrompt: 'Bewerten Sie Ihren Besuch',
  },
  ja: {
    id: 'ja',
    label: 'Japanese',
    nativeLabel: '日本語',
    cardHeadline: 'GOOGLEクチコミにご協力ください',
    cardSubline: 'タップして体験を評価',
    scanLabel: 'QRコードでも読み取れます',
    phonePrompt: '体験を評価してください',
  },
  hi: {
    id: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    cardHeadline: 'हमें आपका GOOGLE रिव्यू पसंद आएगा!',
    cardSubline: 'अपना अनुभव साझा करने के लिए टैप करें',
    scanLabel: 'या QR कोड स्कैन करें',
    phonePrompt: 'अपना अनुभव साझा करें',
  },
};

export function resolveCategoryLabel(p: CardPersonalization): string {
  if (p.category === 'Other') {
    return p.customCategory.trim() || 'Local Business';
  }
  return p.category || 'Local Business';
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [26, 115, 232];
}

function isLightHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.56;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawNfcWavesVertical(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  scale = 1
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6 * scale;

  for (let i = 0; i < 4; i++) {
    const r = (14 + i * 14) * scale;
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI * 0.28, Math.PI * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGoogleG(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const thick = radius * 0.34;

  ctx.beginPath();
  ctx.arc(0, 0, radius - thick / 2, -0.1, 0.82);
  ctx.strokeStyle = '#4285F4';
  ctx.lineWidth = thick;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius - thick / 2, 0.8, 2.55);
  ctx.strokeStyle = '#34A853';
  ctx.lineWidth = thick;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius - thick / 2, 2.53, 3.72);
  ctx.strokeStyle = '#FBBC05';
  ctx.lineWidth = thick;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius - thick / 2, 3.7, 5.45);
  ctx.strokeStyle = '#EA4335';
  ctx.lineWidth = thick;
  ctx.stroke();

  ctx.fillStyle = '#4285F4';
  ctx.fillRect(0, -thick * 0.45, radius * 0.95, thick * 0.9);
  ctx.restore();
}

function drawQrGrid(
  ctx: CanvasRenderingContext2D,
  qrX: number,
  qrY: number,
  qrSize: number,
  seedStr: string
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24, 14);
  ctx.fill();

  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  const cells = 21;
  const cellPx = qrSize / cells;
  ctx.fillStyle = '#111214';

  const drawFinder = (gx: number, gy: number) => {
    ctx.fillRect(qrX + gx * cellPx, qrY + gy * cellPx, 7 * cellPx, 7 * cellPx);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX + (gx + 1) * cellPx, qrY + (gy + 1) * cellPx, 5 * cellPx, 5 * cellPx);
    ctx.fillStyle = '#111214';
    ctx.fillRect(qrX + (gx + 2) * cellPx, qrY + (gy + 2) * cellPx, 3 * cellPx, 3 * cellPx);
  };

  drawFinder(0, 0);
  drawFinder(cells - 7, 0);
  drawFinder(0, cells - 7);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= cells - 8) || (r >= cells - 8 && c < 8);
      if (inFinder) continue;
      const hash = ((r * 73856093) ^ (c * 19349663) ^ seed) >>> 0;
      if (hash % 11 < 5) {
        ctx.fillRect(qrX + c * cellPx, qrY + r * cellPx, Math.ceil(cellPx), Math.ceil(cellPx));
      }
    }
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

/**
 * Landscape CR80 NFC Card Front Artwork with customizable headerColor & bodyColor
 */
export function createFrontCardTexture(
  _finish: FinishSpec,
  personalization: CardPersonalization,
  lang: LanguagePack,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const headerHex = personalization.headerColor || '#1A73E8';
  const bodyHex = personalization.bodyColor || '#FFFFFF';
  const headerText = isLightHex(headerHex) ? '#111214' : '#FFFFFF';
  const bodyText = isLightHex(bodyHex) ? '#111214' : '#F8FAFC';
  const bodySubtext = isLightHex(bodyHex) ? '#52545C' : '#CBD5E1';

  // Full body background
  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, w, h);

  // Curved top accent header wave (matching reference card layout)
  ctx.fillStyle = headerHex;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, 278);
  ctx.quadraticCurveTo(w * 0.5, 326, 0, 278);
  ctx.closePath();
  ctx.fill();

  // Top-left subtle DG Store label
  ctx.fillStyle = isLightHex(headerHex) ? 'rgba(17,18,20,0.65)' : 'rgba(255,255,255,0.8)';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DG STORE', 48, 52);

  // Top-right category tag
  ctx.textAlign = 'right';
  ctx.fillText(resolveCategoryLabel(personalization).slice(0, 28), w - 48, 52);
  ctx.textAlign = 'left';

  // 5 Crisp Gold Stars centered in header
  for (let i = 0; i < 5; i++) {
    drawStar(ctx, w / 2 - 124 + i * 62, 102, 24, 11, '#FACC15');
  }

  // Localized Headline inside header band
  ctx.fillStyle = headerText;
  ctx.textAlign = 'center';
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  const headlineLines = wrapTextLines(ctx, lang.cardHeadline, w - 140);
  headlineLines.forEach((ln, idx) => {
    ctx.fillText(ln, w / 2, 174 + idx * 44);
  });

  // Lower body: Google G + NFC Wave side-by-side cleanly centered
  drawGoogleG(ctx, w / 2 - 72, 392, 46);
  drawNfcWavesVertical(ctx, w / 2 + 28, 392, bodyText, 1.05);

  // Business Name prominently below G + NFC
  const bizName = (personalization.businessName || 'Your Business Name').trim();
  ctx.fillStyle = bodyText;
  let bizFont = 42;
  if (bizName.length > 22) bizFont = 34;
  ctx.font = `700 ${bizFont}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(bizName.slice(0, 32), w / 2, 504);

  // Tap subline
  ctx.fillStyle = bodySubtext;
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText(lang.cardSubline, w / 2, 558);

  ctx.textAlign = 'left';
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Portrait Countertop Standee Front Artwork (640 x 960) modeled cleanly after the showcase card
 */
export function createStandeePlaqueTexture(
  personalization: CardPersonalization,
  lang: LanguagePack,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 640;
  const h = 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const headerHex = personalization.headerColor || '#1A73E8';
  const bodyHex = personalization.bodyColor || '#FFFFFF';
  const headerText = isLightHex(headerHex) ? '#111214' : '#FFFFFF';
  const bodyText = isLightHex(bodyHex) ? '#111214' : '#F8FAFC';
  const bodySubtext = isLightHex(bodyHex) ? '#52545C' : '#CBD5E1';

  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, w, h);

  // Curved top header wave (portrait ratio)
  ctx.fillStyle = headerHex;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, 345);
  ctx.quadraticCurveTo(w * 0.5, 405, 0, 345);
  ctx.closePath();
  ctx.fill();

  // Subtle top brand + category
  ctx.fillStyle = isLightHex(headerHex) ? 'rgba(17,18,20,0.7)' : 'rgba(255,255,255,0.82)';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `DG STORE · ${resolveCategoryLabel(personalization).slice(0, 22)}`,
    w / 2,
    48
  );

  // 5 Stars
  for (let i = 0; i < 5; i++) {
    drawStar(ctx, w / 2 - 120 + i * 60, 128, 24, 11, '#FACC15');
  }

  // Headline
  ctx.fillStyle = headerText;
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  const headlineLines = wrapTextLines(ctx, lang.cardHeadline, w - 80);
  headlineLines.forEach((ln, idx) => {
    ctx.fillText(ln, w / 2, 214 + idx * 44);
  });

  // Google G centered
  drawGoogleG(ctx, w / 2, 485, 52);

  // NFC contactless icon below G
  drawNfcWavesVertical(ctx, w / 2 - 28, 616, bodyText, 1.15);

  // Business Name
  const bizName = (personalization.businessName || 'Your Business Name').trim();
  ctx.fillStyle = bodyText;
  ctx.font = `700 ${bizName.length > 20 ? 32 : 38}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(bizName.slice(0, 26), w / 2, 748);

  // Tap prompt
  ctx.fillStyle = bodySubtext;
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText(lang.cardSubline, w / 2, 804);

  // Quiet bottom chip line
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText('NTAG215 · TAP OR SCAN BACK', w / 2, 902);

  ctx.textAlign = 'left';
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Circular Table Tap Puck Top Artwork (512 x 512)
 */
export function createPuckTopTexture(
  personalization: CardPersonalization,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const headerHex = personalization.headerColor || '#1A73E8';
  const bodyHex = personalization.bodyColor || '#FFFFFF';
  const bodyText = isLightHex(bodyHex) ? '#111214' : '#F8FAFC';

  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, size, size);

  // Outer color-matched perimeter band
  ctx.strokeStyle = headerHex;
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Google G + NFC icon
  drawGoogleG(ctx, size / 2 - 46, size / 2 - 12, 42);
  drawNfcWavesVertical(ctx, size / 2 + 24, size / 2 - 12, bodyText, 0.9);

  // 5 mini stars below
  for (let i = 0; i < 5; i++) {
    drawStar(ctx, size / 2 - 64 + i * 32, size / 2 + 84, 11, 5, '#FACC15');
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBackCardTexture(
  _finish: FinishSpec,
  personalization: CardPersonalization,
  lang: LanguagePack,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bodyHex = personalization.bodyColor || '#FFFFFF';
  const headerHex = personalization.headerColor || '#1A73E8';
  const bodyText = isLightHex(bodyHex) ? '#111214' : '#F8FAFC';
  const bodySubtext = isLightHex(bodyHex) ? '#52545C' : '#CBD5E1';

  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, w, h);

  // Accent side bar
  ctx.fillStyle = headerHex;
  ctx.fillRect(0, 0, 24, h);

  const qrSize = 276;
  const qrX = 86;
  const qrY = (h - qrSize) / 2;

  drawQrGrid(
    ctx,
    qrX,
    qrY,
    qrSize,
    `${personalization.businessName}|${personalization.reviewUrl}`
  );

  const tx = 426;
  ctx.fillStyle = bodyText;
  ctx.font = '700 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(personalization.businessName.slice(0, 26) || 'DG Store', tx, 200);

  ctx.fillStyle = headerHex;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(lang.scanLabel, tx, 256);

  ctx.fillStyle = bodyText;
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText('Works with iPhone & Android', tx, 330);
  ctx.fillText('No app or subscription required', tx, 370);

  ctx.fillStyle = bodySubtext;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  const cleanUrl = (personalization.reviewUrl || 'g.page/r/your-business/review').slice(0, 38);
  ctx.fillText(cleanUrl, tx, 450);

  ctx.fillText('DG STORE · VERIFIED NTAG215', tx, 536);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createSurfaceRoughnessMap(finish: FinishSpec): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseVal = Math.round(finish.roughness * 255);
  ctx.fillStyle = `rgb(${baseVal},${baseVal},${baseVal})`;
  ctx.fillRect(0, 0, size, size);

  if (finish.id === 'titanium' || finish.id === 'gold') {
    for (let y = 0; y < size; y++) {
      const delta = ((y * 37) % 24) - 12;
      const v = Math.max(20, Math.min(240, baseVal + delta));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else if (finish.id === 'walnut') {
    for (let y = 0; y < size; y += 2) {
      const delta = Math.round(Math.sin(y * 0.18) * 24);
      const v = Math.max(40, Math.min(245, baseVal + delta));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createPhoneScreenTexture(
  personalization: CardPersonalization,
  lang: LanguagePack,
  tapConfirmed: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath();
  ctx.roundRect(28, 48, w - 56, 54, 27);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('g.page/r/review-now', w / 2, 82);

  drawGoogleG(ctx, w / 2, 190, 38);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((personalization.businessName || 'Your Business').slice(0, 22), w / 2, 276);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 22px "DM Sans", sans-serif';
  ctx.fillText(resolveCategoryLabel(personalization).slice(0, 28), w / 2, 316);

  const starFill = tapConfirmed ? '#F59E0B' : '#CBD5E1';
  for (let i = 0; i < 5; i++) {
    drawStar(ctx, 106 + i * 75, 410, 28, 13, starFill);
  }

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(lang.phonePrompt, w / 2, 486);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(40, 534, w - 80, 190, 20);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = tapConfirmed ? '#0F172A' : '#94A3B8';
  ctx.font = '400 22px "DM Sans", sans-serif';
  if (tapConfirmed) {
    ctx.fillText('Fast service, spotless space,', 64, 594);
    ctx.fillText('and effortless tap review!', 64, 632);
  } else {
    ctx.fillText('Share details of your own', 64, 594);
    ctx.fillText('experience at this place...', 64, 632);
  }

  const accentHex = personalization.headerColor || '#2563EB';
  ctx.fillStyle = tapConfirmed ? accentHex : '#E2E8F0';
  ctx.beginPath();
  ctx.roundRect(40, 770, w - 80, 74, 18);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = tapConfirmed
    ? isLightHex(accentHex)
      ? '#111214'
      : '#FFFFFF'
    : '#64748B';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(tapConfirmed ? 'NFC Link Opened · Post' : 'Waiting for NFC Tap', w / 2, 816);

  if (tapConfirmed) {
    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.roundRect(64, 886, w - 128, 58, 14);
    ctx.fill();
    ctx.fillStyle = '#047857';
    ctx.font = '600 20px "DM Sans", sans-serif';
    ctx.fillText('NTAG215 Tag Read in 0.2s', w / 2, 922);
  }

  ctx.textAlign = 'left';
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.1,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.24)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.08)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
