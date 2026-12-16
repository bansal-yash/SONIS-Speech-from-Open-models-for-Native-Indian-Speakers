// Scene 0: Opening — One 9-second Hindi voice fanning out to 4 languages + hard bilingual spans
import {
  WIDTH, HEIGHT, COLORS, FONTS,
  clamp, lerp, invLerp, easeOutCubic, easeInOutCubic, hexToRgba,
} from '../config/theme.mjs';
import { drawBackdrop, drawWaveform } from './common.mjs';

// Deterministic ambient dust particles for subtle 3b1b depth
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(851100);
const AMBIENT_DOTS = Array.from({ length: 42 }, () => ({
  x: rng() * WIDTH,
  y: rng() * HEIGHT,
  r: 1.0 + rng() * 1.8,
  vx: (rng() - 0.5) * 6,
  vy: (rng() - 0.5) * 4,
  phase: rng() * Math.PI * 2,
  alpha: 0.08 + rng() * 0.14,
}));

const FALLBACK_BARS = Array.from({ length: 84 }, (_, i) => {
  const u = i / 83;
  const env = Math.sin(u * Math.PI);
  return clamp(0.12 + env * (0.45 + 0.35 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21))), 0.06, 1);
});

const TARGETS = [
  { script: 'हिन्दी', label: 'Hindi', font: FONTS.deva, color: COLORS.orange, y: 245, size: 54 },
  { script: 'தமிழ்', label: 'Tamil', font: FONTS.tamil, color: COLORS.blue, y: 392, size: 50 },
  { script: 'English', label: 'English', font: FONTS.sans, color: COLORS.violet, y: 538, size: 48 },
  { script: 'भोजपुरी', label: 'Bhojpuri', font: FONTS.deva, color: COLORS.gold, y: 685, size: 54 },
];

function cubicPoint(p0, p1, p2, p3, u) {
  const mu = 1 - u;
  const b0 = mu * mu * mu;
  const b1 = 3 * mu * mu * u;
  const b2 = 3 * mu * u * u;
  const b3 = u * u * u;
  return {
    x: b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
    y: b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y,
  };
}

function drawPartialBezier(ctx, p0, p1, p2, p3, frac, color, alpha, lineWidth = 2.6) {
  if (frac <= 0.002 || alpha <= 0.005) return;
  const steps = Math.max(8, Math.ceil(90 * frac));
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.lineCap = 'round';

  // Soft outer glow pass
  ctx.strokeStyle = hexToRgba(color, 0.28);
  ctx.lineWidth = lineWidth * 3.2;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const pt = cubicPoint(p0, p1, p2, p3, (i / steps) * frac);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // Crisp luminous core pass
  const grad = ctx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
  grad.addColorStop(0, hexToRgba(COLORS.blue, 0.9));
  grad.addColorStop(0.45, hexToRgba(color, 0.92));
  grad.addColorStop(1, color);
  ctx.strokeStyle = grad;
  ctx.lineWidth = lineWidth;
  ctx.shadowColor = hexToRgba(color, 0.55);
  ctx.shadowBlur = 12;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const pt = cubicPoint(p0, p1, p2, p3, (i / steps) * frac);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.restore();
}

export function renderFrame(ctx, ov, t, { clipsData, timeline } = {}) {
  const open = timeline?.scene0?.beats?.open || { start: 0.3, end: 12.6 };
  const u = invLerp(open.start, open.end, t);

  // 1. Deep dark backdrop
  drawBackdrop(ctx, COLORS.blue, 0.08);

  // Subtle ambient drifting particles
  ctx.save();
  for (const d of AMBIENT_DOTS) {
    const px = ((d.x + d.vx * t) % WIDTH + WIDTH) % WIDTH;
    const py = ((d.y + d.vy * t) % HEIGHT + HEIGHT) % HEIGHT;
    const a = d.alpha * (0.65 + 0.35 * Math.sin(t * 1.1 + d.phase));
    ctx.fillStyle = hexToRgba(COLORS.blue, a);
    ctx.beginPath();
    ctx.arc(px, py, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Center-left glowing blue waveform (9 seconds · Hindi)
  const waveX = 148;
  const waveY = 392;
  const waveW = 540;
  const waveH = 146;
  const originX = waveX + waveW + 26;
  const originY = waveY + waveH / 2;

  const rawBars = clipsData?.enroll?.bars?.length ? clipsData.enroll.bars : FALLBACK_BARS;
  const animatedBars = rawBars.map((b, i) => {
    const breathe = 0.88 + 0.12 * Math.sin(t * 2.8 + i * 0.24);
    return clamp(b * breathe, 0.05, 1);
  });

  const waveAlpha = easeOutCubic(invLerp(0.0, 0.14, u));
  const playProg = easeInOutCubic(invLerp(0.03, 0.48, u));

  // Subtle ambient halo behind the waveform
  if (waveAlpha > 0.01) {
    ctx.save();
    const wg = ctx.createRadialGradient(
      waveX + waveW * 0.5, originY, 20,
      waveX + waveW * 0.5, originY, 340,
    );
    wg.addColorStop(0, hexToRgba(COLORS.blue, 0.11 * waveAlpha));
    wg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(waveX - 100, waveY - 120, waveW + 200, waveH + 240);
    ctx.restore();
  }

  drawWaveform(
    ctx,
    animatedBars,
    waveX,
    waveY,
    waveW,
    waveH,
    playProg >= 0.995 ? 1.0 : playProg,
    COLORS.blue,
    'rgba(139, 148, 158, 0.26)',
    waveAlpha,
  );

  // Subtle luminous origin node at the right edge of the waveform
  const nodeAlpha = easeOutCubic(invLerp(0.10, 0.24, u));
  if (nodeAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = nodeAlpha;
    const pulse = 1 + 0.18 * Math.sin(t * 3.0);
    ctx.fillStyle = hexToRgba(COLORS.blue, 0.18);
    ctx.beginPath();
    ctx.arc(originX, originY, 15 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.blue;
    ctx.shadowColor = hexToRgba(COLORS.blue, 0.8);
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(originX, originY, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Four graceful glowing Bezier arcs fanning out to the four scripts
  const targetX = 1235;
  const targetAlphas = [];

  TARGETS.forEach((item, idx) => {
    const arcStart = 0.15 + idx * 0.065;
    const arcDur = 0.22;
    const arcFrac = easeInOutCubic(invLerp(arcStart, arcStart + arcDur, u));
    const arrivalAlpha = easeOutCubic(invLerp(arcStart + arcDur * 0.58, arcStart + arcDur + 0.06, u));
    targetAlphas.push(arrivalAlpha);

    const p0 = { x: originX, y: originY };
    const p1 = { x: originX + 215, y: originY + (item.y - originY) * 0.12 };
    const p2 = { x: targetX - 220, y: item.y };
    const p3 = { x: targetX, y: item.y };

    drawPartialBezier(ctx, p0, p1, p2, p3, arcFrac, item.color, 0.92, 2.5);

    // Traveling light pulse along the arc once mostly drawn
    if (arcFrac > 0.85) {
      const pulsePhase = ((t * 0.42 + idx * 0.27) % 1.0);
      const pt = cubicPoint(p0, p1, p2, p3, pulsePhase);
      const edgeFade = Math.sin(pulsePhase * Math.PI);
      ctx.save();
      ctx.globalAlpha = edgeFade * 0.85;
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = item.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Luminous anchor dot at the right terminus
    if (arrivalAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = arrivalAlpha;
      const haloR = 13 + 2.5 * Math.sin(t * 2.4 + idx * 1.4);
      ctx.fillStyle = hexToRgba(item.color, 0.16);
      ctx.beginPath();
      ctx.arc(targetX, item.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hexToRgba(item.color, 0.45);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(targetX, item.y, 9.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = item.color;
      ctx.shadowColor = hexToRgba(item.color, 0.8);
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(targetX, item.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

  // 4. Subtle bottom hairline divider before the realistic bilingual snippet
  const snippetAlpha = easeOutCubic(invLerp(0.55, 0.72, u));
  if (snippetAlpha > 0.01) {
    ctx.save();
    const lineW = 1080 * easeOutCubic(invLerp(0.55, 0.76, u));
    const lx0 = (WIDTH - lineW) / 2;
    const lx1 = lx0 + lineW;
    const lg = ctx.createLinearGradient(lx0, 812, lx1, 812);
    lg.addColorStop(0, 'rgba(240, 246, 252, 0)');
    lg.addColorStop(0.2, hexToRgba(COLORS.text, 0.16 * snippetAlpha));
    lg.addColorStop(0.8, hexToRgba(COLORS.text, 0.16 * snippetAlpha));
    lg.addColorStop(1, 'rgba(240, 246, 252, 0)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx0, 812);
    ctx.lineTo(lx1, 812);
    ctx.stroke();
    ctx.restore();
  }

  // Highlight progress for each of the three hard spans in the bilingual snippet
  const hl1 = easeOutCubic(invLerp(0.60, 0.74, u));
  const hl2 = easeOutCubic(invLerp(0.68, 0.82, u));
  const hl3 = easeOutCubic(invLerp(0.76, 0.90, u));

  const spanStyle = (hl) => {
    const goldAlpha = lerp(0.55, 1.0, hl);
    const glow = (0.35 * hl).toFixed(3);
    const underline = hexToRgba(COLORS.gold, 0.55 * hl);
    return `
      color:${hexToRgba(COLORS.gold, goldAlpha)};
      font-weight:600;
      text-shadow:0 0 20px rgba(255,213,79,${glow});
      border-bottom:2px solid ${underline};
      padding-bottom:3px;
    `;
  };

  // 5. HTML Typography Overlay (HarfBuzz-shaped Indic scripts + crisp Inter / Fira Code)
  const scriptsHTML = TARGETS.map((item, idx) => {
    const a = targetAlphas[idx];
    const shiftX = (1 - a) * 18;
    return `
      <div style="
        position:absolute;
        left:${targetX + 34}px;
        top:${item.y - 36}px;
        height:72px;
        display:flex;
        align-items:baseline;
        gap:20px;
        opacity:${a.toFixed(4)};
        transform:translateX(${shiftX.toFixed(1)}px);
      ">
        <span style="
          font-family:${item.font};
          font-size:${item.size}px;
          font-weight:600;
          color:${COLORS.text};
          letter-spacing:${item.label === 'English' ? '-0.02em' : '0'};
          text-shadow:0 0 28px ${hexToRgba(item.color, 0.25)};
          line-height:1.15;
        ">${item.script}</span>
        ${item.label !== item.script ? `<span style="
          font-family:${FONTS.sans};
          font-size:21px;
          font-weight:500;
          color:${hexToRgba(item.color, 0.82)};
          letter-spacing:0.06em;
          text-transform:uppercase;
        ">${item.label}</span>` : `<span style="
          font-family:${FONTS.sans};
          font-size:21px;
          font-weight:500;
          color:${hexToRgba(item.color, 0.82)};
          letter-spacing:0.06em;
          text-transform:uppercase;
        ">EN</span>`}
      </div>
    `;
  }).join('');

  const snippetShiftY = (1 - snippetAlpha) * 16;

  ov.innerHTML = `
    <!-- Top-right subtle TEAM 8511 header -->
    <div style="
      position:absolute; top:38px; right:64px;
      font-family:${FONTS.mono}; font-size:21px; font-weight:500;
      color:${COLORS.textDim}; letter-spacing:0.08em;
    ">TEAM 8511</div>

    <!-- Center-left waveform labels -->
    <div style="
      position:absolute; left:${waveX}px; top:${waveY - 46}px;
      opacity:${waveAlpha.toFixed(4)};
      font-family:${FONTS.sans}; font-size:21px; font-weight:600;
      letter-spacing:0.16em; text-transform:uppercase;
      color:${COLORS.textMuted};
    ">Reference voice</div>

    <div style="
      position:absolute; left:${waveX}px; top:${waveY + waveH + 22}px;
      width:${waveW}px;
      display:flex; align-items:center; gap:14px;
      opacity:${waveAlpha.toFixed(4)};
      font-family:${FONTS.sans};
    ">
      <span style="
        font-family:${FONTS.mono}; font-size:22px; font-weight:600;
        color:${COLORS.blue};
        text-shadow:0 0 18px ${hexToRgba(COLORS.blue, 0.35)};
      ">9 seconds</span>
      <span style="color:${COLORS.textDim}; font-size:23px;">·</span>
      <span style="font-size:22px; font-weight:400; color:${COLORS.textMuted};">Hindi</span>
    </div>

    <!-- Four fanned-out script targets -->
    ${scriptsHTML}

    <!-- Realistic bilingual snippet with gold highlights on hard spans -->
    <div style="
      position:absolute;
      left:64px; right:64px; top:854px;
      text-align:center;
      opacity:${snippetAlpha.toFixed(4)};
      transform:translateY(${snippetShiftY.toFixed(1)}px);
      font-family:${FONTS.sans};
    ">
      <div style="
        font-size:32px; font-weight:400; line-height:1.45;
        color:#C9D1D9; letter-spacing:-0.005em;
      ">
        <span style="font-family:${FONTS.deva}; color:${COLORS.textMuted};">आज</span>
        <span style="${spanStyle(hl1)} margin:0 6px;">Bukhaar 101.5°F</span>
        <span style="color:${COLORS.textDim}; margin:0 16px;">·</span>
        <span style="font-family:${FONTS.sans}; color:${COLORS.textMuted}; font-size:24px;">ID</span>
        <span style="font-family:${FONTS.mono}; font-size:29px; ${spanStyle(hl2)} margin:0 6px;">235803764128</span>
        <span style="color:${COLORS.textDim}; margin:0 16px;">·</span>
        <span style="font-family:${FONTS.deva}; color:${COLORS.textMuted};">कुल</span>
        <span style="font-family:${FONTS.mono}; font-size:30px; ${spanStyle(hl3)} margin:0 6px;">₹9,09,090.09</span>
      </div>
      <div style="
        margin-top:18px;
        font-size:23px; font-weight:400; letter-spacing:0.04em;
        color:${COLORS.textMuted};
        opacity:${easeOutCubic(invLerp(0.66, 0.85, u)).toFixed(4)};
      ">Code-switched speech, exact numbers, and low-resource Indian languages — from one voice</div>
    </div>
  `;
}
