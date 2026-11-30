/**
 * Photorealistic 2D Canvas Facial Expression & Phoneme-Viseme Rig
 *
 * Renders smooth 60 FPS lip articulation, lower-jaw motion, blinking eyelids,
 * eyebrow/cheek micro-expressions, and coupled head-neck kinematics onto a
 * stationary high-resolution base portrait so background, hair, and lighting
 * never shimmer or double-expose.
 */

export const INTERVIEWER_PERSONAS = [
  {
    id: 'sophia',
    name: 'Sophia Vance',
    role: 'Lead ML & Tech Recruiting Director',
    idleImage: '/avatars/sophia-idle.jpg',
    speakingImage: '/avatars/sophia-speaking.jpg',
    blinkImage: '/avatars/sophia-blink.jpg',
    accentColor: '#06B6D4',
    gender: 'FEMALE',
  },
  {
    id: 'marcus',
    name: 'Marcus Chen',
    role: 'Principal Systems Architect',
    idleImage: '/avatars/marcus-idle.jpg',
    speakingImage: '/avatars/marcus-speaking.jpg',
    blinkImage: '/avatars/marcus-blink.jpg',
    accentColor: '#3B82F6',
    gender: 'MALE',
  },
  {
    id: 'elena',
    name: 'Elena Rostova',
    role: 'VP of Engineering & Product',
    idleImage: '/avatars/elena-idle.jpg',
    speakingImage: '/avatars/elena-speaking.jpg',
    blinkImage: '/avatars/elena-blink.jpg',
    accentColor: '#8B5CF6',
    gender: 'FEMALE',
  },
];

export const PERSONA_RIGS = {
  sophia: {
    le: { x: 648, y: 212 },
    re: { x: 731, y: 205 },
    eyeRx: 34,
    eyeRy: 21,
    lb: { x: 646, y: 184 },
    rb: { x: 733, y: 177 },
    mouthX: 688,
    seamY: 300,
    mouthW: 37,
    chinY: 366,
    jawRx: 52,
    spkOffset: { x: 0, y: -2 },
    blinkOffset: { x: 0, y: 0 },
    chinDrop: 14,
  },
  marcus: {
    le: { x: 644, y: 226 },
    re: { x: 734, y: 225 },
    eyeRx: 34,
    eyeRy: 20,
    lb: { x: 642, y: 196 },
    rb: { x: 736, y: 195 },
    mouthX: 688,
    seamY: 330,
    mouthW: 44,
    chinY: 386,
    jawRx: 66,
    spkOffset: { x: 0, y: -1 },
    blinkOffset: { x: 0, y: 0 },
    chinDrop: 10.5,
  },
  elena: {
    le: { x: 650, y: 245 },
    re: { x: 749, y: 248 },
    eyeRx: 38,
    eyeRy: 22,
    lb: { x: 646, y: 215 },
    rb: { x: 749, y: 217 },
    mouthX: 695,
    seamY: 354,
    mouthW: 45,
    chinY: 405,
    jawRx: 64,
    spkOffset: { x: -2, y: -5 },
    blinkOffset: { x: 0, y: 0 },
    chinDrop: 12.5,
  },
};

const assetCache = new Map();

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

const extractRoiBytes = (img, roiX, roiY, roiW, roiH) => {
  const c = document.createElement('canvas');
  c.width = roiW;
  c.height = roiH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, roiX, roiY, roiW, roiH, 0, 0, roiW, roiH);
  return ctx.getImageData(0, 0, roiW, roiH).data;
};

const smoothstep01 = (t) => {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
};

export const loadPersonaRigAssets = async (persona) => {
  const cached = assetCache.get(persona.id);
  if (cached) return cached;

  const rig = PERSONA_RIGS[persona.id] || PERSONA_RIGS.sophia;
  const [idleImg, spkImg, blkImg] = await Promise.all([
    loadImage(persona.idleImage),
    loadImage(persona.speakingImage),
    loadImage(persona.blinkImage),
  ]);

  const imgW = idleImg.naturalWidth || 1376;
  const imgH = idleImg.naturalHeight || 768;

  const roiX = Math.max(0, Math.round(rig.mouthX - 118));
  const roiY = Math.max(0, Math.round(Math.min(rig.lb.y, rig.rb.y) - 38));
  const roiRight = Math.min(imgW, Math.round(rig.mouthX + 118));
  const roiBottom = Math.min(imgH, Math.round(rig.chinY + 34));
  const roiW = roiRight - roiX;
  const roiH = roiBottom - roiY;
  const len = roiW * roiH;

  const idlePixels = extractRoiBytes(idleImg, roiX, roiY, roiW, roiH);
  const spkPixels = extractRoiBytes(
    spkImg,
    roiX + rig.spkOffset.x,
    roiY + rig.spkOffset.y,
    roiW,
    roiH
  );
  const blkPixels = extractRoiBytes(
    blkImg,
    roiX + rig.blinkOffset.x,
    roiY + rig.blinkOffset.y,
    roiW,
    roiH
  );

  const browWeight = new Float32Array(len);
  const smileUyWeight = new Float32Array(len);
  const smileUxWeight = new Float32Array(len);
  const roundUxWeight = new Float32Array(len);
  const jawField = new Float32Array(len);
  const lowerFaceMask = new Float32Array(len);
  const mouthCoreWeight = new Float32Array(len);
  const leftEyeEllipse = new Float32Array(len);
  const rightEyeEllipse = new Float32Array(len);
  const roiEdgeAlpha = new Uint8ClampedArray(len);

  const mx = rig.mouthX - roiX;
  const my = rig.seamY - roiY;
  const mw = rig.mouthW;
  const chinY = rig.chinY - roiY;
  const jawRx = rig.jawRx;

  const lbx = rig.lb.x - roiX;
  const lby = rig.lb.y - roiY;
  const rbx = rig.rb.x - roiX;
  const rby = rig.rb.y - roiY;

  const lex = rig.le.x - roiX;
  const ley = rig.le.y - roiY;
  const rex = rig.re.x - roiX;
  const rey = rig.re.y - roiY;

  for (let y = 0; y < roiH; y++) {
    const vLip = smoothstep01((y - (my - 5)) / 9);
    const vChin = smoothstep01(1 - Math.max(0, y - (chinY - 8)) / 28);
    const vBlend = smoothstep01((y - (my - 13)) / 13) * vChin;

    const chinFactor = smoothstep01((y - my) / (chinY - my + 6));
    const maskHalfW = mw * (1.42 - 0.32 * chinFactor);

    for (let x = 0; x < roiW; x++) {
      const idx = y * roiW + x;
      const dxM = x - mx;
      const dyM = y - (my + 6);

      const wl = Math.exp(-(((x - lbx) ** 2) / (2 * 36 * 36) + ((y - lby) ** 2) / (2 * 16 * 16)));
      const wr = Math.exp(-(((x - rbx) ** 2) / (2 * 36 * 36) + ((y - rby) ** 2) / (2 * 16 * 16)));
      browWeight[idx] = wl + wr;

      const mEnv = Math.exp(-(dxM * dxM / (2 * (mw * 1.38) ** 2) + dyM * dyM / (2 * 26 * 26)));
      const cornerNorm = Math.min(1.25, Math.abs(dxM) / (mw * 0.85));
      const cWeight = cornerNorm * mEnv;
      smileUyWeight[idx] = cWeight;
      smileUxWeight[idx] = (dxM === 0 ? 0 : Math.sign(dxM)) * cWeight;

      const rEnv = Math.exp(-(dxM * dxM / (2 * (mw * 1.12) ** 2) + (y - (my + 8)) ** 2 / (2 * 24 * 24)));
      roundUxWeight[idx] = 0.25 * dxM * rEnv;

      const latJaw = Math.exp(-(dxM * dxM / (2 * (jawRx * 0.85) ** 2)));
      jawField[idx] = latJaw * vLip * vChin;

      const latBlend = Math.exp(-(dxM * dxM / (2 * (maskHalfW * 0.85) ** 2)));
      lowerFaceMask[idx] = latBlend * vBlend;

      mouthCoreWeight[idx] = Math.exp(
        -(dxM * dxM / (2 * (mw * 1.05) ** 2) + dyM * dyM / (2 * 19 * 19))
      );

      const ler = Math.hypot((x - lex) / rig.eyeRx, (y - ley) / rig.eyeRy);
      leftEyeEllipse[idx] = Math.max(0, Math.min(1, (1.0 - ler) / 0.26));

      const rer = Math.hypot((x - rex) / rig.eyeRx, (y - rey) / rig.eyeRy);
      rightEyeEllipse[idx] = Math.max(0, Math.min(1, (1.0 - rer) / 0.26));

      const edgeDist = Math.min(x, roiW - 1 - x, y, roiH - 1 - y);
      roiEdgeAlpha[idx] = Math.round(255 * Math.min(1, edgeDist / 6));
    }
  }

  const roiCanvas = document.createElement('canvas');
  roiCanvas.width = roiW;
  roiCanvas.height = roiH;
  const roiCtx = roiCanvas.getContext('2d');
  const outImageData = roiCtx.createImageData(roiW, roiH);

  const bundle = {
    rig,
    idleImg,
    imgW,
    imgH,
    roiX,
    roiY,
    roiW,
    roiH,
    roiCanvas,
    roiCtx,
    outImageData,
    idlePixels,
    spkPixels,
    blkPixels,
    browWeight,
    smileUyWeight,
    smileUxWeight,
    roundUxWeight,
    jawField,
    lowerFaceMask,
    mouthCoreWeight,
    leftEyeEllipse,
    rightEyeEllipse,
    roiEdgeAlpha,
  };

  assetCache.set(persona.id, bundle);
  return bundle;
};

const sampleBilinearRgb = (pixels, roiW, roiH, sx, sy) => {
  const cx = sx < 0 ? 0 : sx > roiW - 1.001 ? roiW - 1.001 : sx;
  const cy = sy < 0 ? 0 : sy > roiH - 1.001 ? roiH - 1.001 : sy;
  const x0 = cx | 0;
  const y0 = cy | 0;
  const fx = cx - x0;
  const fy = cy - y0;
  const w00 = (1 - fx) * (1 - fy);
  const w10 = fx * (1 - fy);
  const w01 = (1 - fx) * fy;
  const w11 = fx * fy;

  const i00 = (y0 * roiW + x0) << 2;
  const i10 = i00 + 4;
  const i01 = i00 + (roiW << 2);
  const i11 = i01 + 4;

  return [
    pixels[i00] * w00 + pixels[i10] * w10 + pixels[i01] * w01 + pixels[i11] * w11,
    pixels[i00 + 1] * w00 + pixels[i10 + 1] * w10 + pixels[i01 + 1] * w01 + pixels[i11 + 1] * w11,
    pixels[i00 + 2] * w00 + pixels[i10 + 2] * w10 + pixels[i01 + 2] * w01 + pixels[i11 + 2] * w11,
  ];
};

export const drawRiggedPortraitFrame = (
  targetCtx,
  canvasWidth,
  canvasHeight,
  assets,
  pose
) => {
  const {
    rig,
    idleImg,
    imgW,
    imgH,
    roiX,
    roiY,
    roiW,
    roiH,
    roiCanvas,
    roiCtx,
    outImageData,
    idlePixels,
    spkPixels,
    blkPixels,
    browWeight,
    smileUyWeight,
    smileUxWeight,
    roundUxWeight,
    jawField,
    lowerFaceMask,
    mouthCoreWeight,
    leftEyeEllipse,
    rightEyeEllipse,
    roiEdgeAlpha,
  } = assets;

  const jawOpen = Math.max(0, Math.min(1.25, pose.jawOpen || 0));
  const wide = Math.max(0, Math.min(1, pose.wide || 0));
  const round = Math.max(0, Math.min(1, pose.round || 0));
  const smile = Math.max(-0.2, Math.min(1, pose.smile || 0));
  const brow = Math.max(-0.5, Math.min(1, pose.brow || 0));
  const blink = Math.max(0, Math.min(1, pose.blink || 0));

  const out = outImageData.data;
  const D = rig.chinDrop;
  const tBlend = Math.min(1, jawOpen);
  const isSpeakingOpen = jawOpen > 0.025;
  const isBlinking = blink > 0.015;
  const hasBrow = Math.abs(brow) > 0.005;
  const hasCornerShape = Math.abs(smile) > 0.005 || wide > 0.005 || round > 0.005;

  const ley = rig.le.y - roiY;
  const rey = rig.re.y - roiY;
  const leftSweepY = ley - rig.eyeRy * 1.0 + blink * (rig.eyeRy * 2.85);
  const rightSweepY = rey - rig.eyeRy * 1.0 + blink * (rig.eyeRy * 2.85);

  const skipRoiDeform = !isSpeakingOpen && !isBlinking && !hasBrow && !hasCornerShape;

  if (!skipRoiDeform) {
    for (let y = 0; y < roiH; y++) {
      const leftSweep = isBlinking ? Math.max(0, Math.min(1, (leftSweepY - y) / 4.5)) : 0;
      const rightSweep = isBlinking ? Math.max(0, Math.min(1, (rightSweepY - y) / 4.5)) : 0;

      for (let x = 0; x < roiW; x++) {
        const idx = y * roiW + x;
        const pIdx = idx << 2;

        let ux = x;
        let uy = y;

        if (hasBrow) {
          uy += brow * 4.2 * browWeight[idx];
        }
        if (hasCornerShape) {
          uy += smile * 3.9 * smileUyWeight[idx];
          ux -= (smile * 3.4 + wide * 5.2) * smileUxWeight[idx];
          ux += round * roundUxWeight[idx];
        }

        const jw = jawField[idx];
        const shiftIdle = jawOpen * D * jw;
        const [r0, g0, b0] = sampleBilinearRgb(idlePixels, roiW, roiH, ux, uy - shiftIdle);
        let r = r0;
        let g = g0;
        let b = b0;

        if (isSpeakingOpen) {
          const blendBase = tBlend * (1 + 1.55 * mouthCoreWeight[idx]);
          const alpha = (blendBase > 1 ? 1 : blendBase) * lowerFaceMask[idx];
          if (alpha > 0.01) {
            const shiftSpk = (1 - jawOpen) * D * jw;
            const [r1, g1, b1] = sampleBilinearRgb(spkPixels, roiW, roiH, ux, uy + shiftSpk);
            const inv = 1 - alpha;
            r = r * inv + r1 * alpha;
            g = g * inv + g1 * alpha;
            b = b * inv + b1 * alpha;
          }
        }

        if (isBlinking) {
          const bMaskL = leftEyeEllipse[idx] * leftSweep;
          const bMaskR = rightEyeEllipse[idx] * rightSweep;
          const bMask = bMaskL > bMaskR ? bMaskL : bMaskR;
          if (bMask > 0.01) {
            const inv = 1 - bMask;
            r = r * inv + blkPixels[pIdx] * bMask;
            g = g * inv + blkPixels[pIdx + 1] * bMask;
            b = b * inv + blkPixels[pIdx + 2] * bMask;
          }
        }

        out[pIdx] = r;
        out[pIdx + 1] = g;
        out[pIdx + 2] = b;
        out[pIdx + 3] = roiEdgeAlpha[idx];
      }
    }
    roiCtx.putImageData(outImageData, 0, 0);
  }

  const coverScale = Math.max(canvasWidth / imgW, canvasHeight / imgH) * (pose.zoom || 1.03);
  const drawW = imgW * coverScale;
  const drawH = imgH * coverScale;
  const drawX = (canvasWidth - drawW) * 0.5 + (pose.shiftX || 0);
  const drawY = (canvasHeight - drawH) * 0.18 + (pose.shiftY || 0);

  const pivotX = canvasWidth * 0.5;
  const pivotY = canvasHeight * 0.94;

  targetCtx.save();
  targetCtx.clearRect(0, 0, canvasWidth, canvasHeight);
  targetCtx.translate(pivotX, pivotY);
  targetCtx.rotate(((pose.headTiltDeg || 0) * Math.PI) / 180);
  targetCtx.translate(-pivotX, -pivotY);

  targetCtx.drawImage(idleImg, drawX, drawY, drawW, drawH);

  if (!skipRoiDeform) {
    targetCtx.drawImage(
      roiCanvas,
      0,
      0,
      roiW,
      roiH,
      drawX + roiX * coverScale,
      drawY + roiY * coverScale,
      roiW * coverScale,
      roiH * coverScale
    );
  }

  targetCtx.restore();
};

const CLOSED_CONSONANTS = new Set(['m', 'b', 'p']);
const DENTAL_FRICATIVES = new Set(['f', 'v', 's', 'z', 'c', 't', 'd', 'n', 'l']);
const WIDE_VOWELS = new Set(['e', 'i', 'y']);
const ROUND_LETTERS = new Set(['o', 'u', 'w', 'q']);

export const buildWordVisemeTimeline = (word = '') => {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) {
    return [{ at: 0, jawOpen: 0.08, wide: 0.1, round: 0, smileMod: 0 }];
  }

  const frames = [];
  let i = 0;

  while (i < clean.length) {
    const ch = clean[i];
    const dig = clean.slice(i, i + 2);

    if (dig === 'oo' || dig === 'ou' || dig === 'ow' || dig === 'qu') {
      frames.push({ jawOpen: 0.68, wide: 0.0, round: 0.92, smileMod: -0.1 });
      i += 2;
    } else if (dig === 'ee' || dig === 'ea' || dig === 'ie') {
      frames.push({ jawOpen: 0.44, wide: 0.88, round: 0.0, smileMod: 0.2 });
      i += 2;
    } else if (dig === 'sh' || dig === 'ch' || dig === 'th' || dig === 'ph') {
      frames.push({ jawOpen: 0.3, wide: 0.35, round: dig === 'sh' || dig === 'ch' ? 0.35 : 0.0, smileMod: 0.0 });
      i += 2;
    } else if (CLOSED_CONSONANTS.has(ch)) {
      frames.push({ jawOpen: 0.03, wide: 0.0, round: 0.08, smileMod: -0.05 });
      i += 1;
    } else if (ch === 'a') {
      frames.push({ jawOpen: 0.96, wide: 0.12, round: 0.05, smileMod: 0.05 });
      i += 1;
    } else if (WIDE_VOWELS.has(ch)) {
      frames.push({ jawOpen: 0.45, wide: 0.78, round: 0.0, smileMod: 0.18 });
      i += 1;
    } else if (ROUND_LETTERS.has(ch)) {
      frames.push({ jawOpen: 0.64, wide: 0.0, round: 0.88, smileMod: -0.12 });
      i += 1;
    } else if (DENTAL_FRICATIVES.has(ch)) {
      frames.push({ jawOpen: 0.28, wide: 0.45, round: 0.0, smileMod: 0.04 });
      i += 1;
    } else {
      frames.push({ jawOpen: 0.36, wide: 0.15, round: 0.1, smileMod: 0.0 });
      i += 1;
    }
  }

  const maxSteps = Math.min(6, frames.length);
  const sampled = [];
  for (let s = 0; s < maxSteps; s++) {
    const srcIdx = Math.min(frames.length - 1, Math.round((s / Math.max(1, maxSteps - 1)) * (frames.length - 1)));
    sampled.push({
      at: maxSteps === 1 ? 0.42 : 0.08 + (s / (maxSteps - 1)) * 0.76,
      ...frames[srcIdx],
    });
  }

  sampled.push({ at: 0.98, jawOpen: 0.14, wide: 0.12, round: 0.05, smileMod: 0.08 });
  return sampled;
};

export const sampleVisemeTimeline = (timeline, progress) => {
  if (!timeline || timeline.length === 0) {
    return { jawOpen: 0.0, wide: 0.0, round: 0.0, smileMod: 0.0 };
  }
  const p = Math.max(0, Math.min(1, progress));
  if (p <= timeline[0].at) return timeline[0];
  const last = timeline[timeline.length - 1];
  if (p >= last.at) return last;

  for (let i = 0; i < timeline.length - 1; i++) {
    const a = timeline[i];
    const b = timeline[i + 1];
    if (p >= a.at && p <= b.at) {
      const span = Math.max(0.001, b.at - a.at);
      const t = smoothstep01((p - a.at) / span);
      return {
        jawOpen: a.jawOpen + (b.jawOpen - a.jawOpen) * t,
        wide: a.wide + (b.wide - a.wide) * t,
        round: a.round + (b.round - a.round) * t,
        smileMod: a.smileMod + (b.smileMod - a.smileMod) * t,
      };
    }
  }
  return last;
};
