// Scene 2: Part 2 — Cross-lingual voice cloning (3Blue1Brown-grade 1920x1080)

import {
  WIDTH, HEIGHT, COLORS, FONTS,
  clamp, lerp, invLerp,
  easeOutCubic, easeInOutCubic, easeOutQuart,
  prog, hexToRgba,
} from '../config/theme.mjs';
import {
  drawBackdrop, drawWaveform, drawSineWave, drawVoiceRing,
  roundRect, headerHTML, karaokeHTML,
} from './common.mjs';

const DEFAULT_BEATS = {
  b1:             { start: 0.3,  end: 11.5 },
  b2:             { start: 11.9, end: 27.5 },
  intro_enroll:   { start: 27.9, end: 30.2 },
  clip_enroll:    { start: 30.5, end: 39.6 },
  intro_bho_base: { start: 40.0, end: 43.0 },
  clip_bho_base:  { start: 43.3, end: 51.3 },
  intro_bho_ours: { start: 51.7, end: 52.8 },
  clip_bho_ours:  { start: 53.1, end: 63.1 },
  bridge:         { start: 63.5, end: 66.0 },
};

const ENROLL_TEXT = 'भारत का चंद्रयान-3 मिशन के तहत भेजा गया लैंडर चंद्रमा के दक्षिणी ध्रुव की सतह पर सफलतापूर्वक उतर गया।';
const ENROLL_WORDS = ENROLL_TEXT.split(' ');

const BHO_TEXT = 'ध्यान दीं, गंडक नदी के पानी खतरा के निसान से ऊपर बह रहल बा, नीचला इलाका के लोग आज साँझ तक ऊँच जगह पर चल जाईं।';
const BHO_WORDS = BHO_TEXT.split(' ');

const V4B_ROWS = [
  { measure: 'Whisper CER ↓', lang: 'Bhojpuri',         base: '0.224', ours: '0.199', isCer: true },
  { measure: 'Whisper CER ↓', lang: 'Tamil → Bhojpuri', base: '0.263', ours: '0.212', isCer: true },
  { measure: 'Whisper CER ↓', lang: 'Hindi',            base: '0.117', ours: '0.093', isCer: true },
  { measure: 'Whisper CER ↓', lang: 'English',          base: '0.011', ours: '0.004', isCer: true },
  { measure: 'WavLM-SV ↑',    lang: 'hi + ta + en',     base: '0.959', ours: '0.948', isCer: false },
];

// Deterministic donor bank constellation points (normalized [-1, 1])
const DONOR_DOTS = [
  { dx: -0.78, dy: -0.58, r: 3.5 },
  { dx: -0.52, dy: -0.76, r: 3.0 },
  { dx: -0.18, dy: -0.68, r: 3.6 },
  { dx:  0.22, dy: -0.82, r: 2.8 },
  { dx:  0.58, dy: -0.52, r: 3.4 },
  { dx: -0.86, dy: -0.12, r: 3.0 },
  { dx: -0.44, dy: -0.22, r: 3.8 },
  { dx: -0.08, dy: -0.18, r: 3.2 },
  { dx:  0.34, dy: -0.14, r: 5.5, selected: true }, // ECAPA nearest native donor
  { dx:  0.76, dy: -0.06, r: 3.0 },
  { dx: -0.72, dy:  0.36, r: 3.2 },
  { dx: -0.32, dy:  0.32, r: 3.5 },
  { dx:  0.04, dy:  0.42, r: 3.0 },
  { dx:  0.48, dy:  0.44, r: 3.4 },
  { dx:  0.82, dy:  0.38, r: 2.8 },
  { dx: -0.48, dy:  0.74, r: 3.0 },
  { dx: -0.06, dy:  0.80, r: 3.2 },
  { dx:  0.36, dy:  0.78, r: 3.0 },
];

// --- Local Canvas Helpers ---

function lerpColor(hexA, hexB, u) {
  const t = clamp(u);
  const a = hexA.replace('#', '');
  const b = hexB.replace('#', '');
  const r = Math.round(lerp(parseInt(a.slice(0, 2), 16), parseInt(b.slice(0, 2), 16), t));
  const g = Math.round(lerp(parseInt(a.slice(2, 4), 16), parseInt(b.slice(2, 4), 16), t));
  const bl = Math.round(lerp(parseInt(a.slice(4, 6), 16), parseInt(b.slice(4, 6), 16), t));
  return `rgb(${r}, ${g}, ${bl})`;
}

/** Draw a voice wave with optional deterministic room-noise fuzz & red accent-drift ticks */
function drawNoisyWave(ctx, {
  x, y, w, amp, freq, phase, color, harmonic = 0.25,
  noiseAmount = 0, noiseSeed = 1, redTicks = 0,
  lineWidth = 3, alpha = 1, cleanCutX = null,
}) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const steps = 160;

  // 1. Grey room-noise fuzz around the wave
  if (noiseAmount > 0.01) {
    ctx.save();
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = x + u * w;
        const localNoise = cleanCutX !== null
          ? noiseAmount * clamp((px - cleanCutX) / 28, 0, 1)
          : noiseAmount;
        if (localNoise <= 0.01) {
          started = false;
          continue;
        }
        const env = Math.sin(u * Math.PI);
        const s1 = Math.sin(u * Math.PI * 2 * freq + phase);
        const s2 = harmonic * Math.sin(u * Math.PI * 2 * freq * 2.35 - phase * 1.4);
        const basePy = y + env * amp * (s1 + s2);
        const jitter = (
          Math.sin(i * 17.3 + phase * 7 + layer * 3.1 + noiseSeed * 11) * 0.55 +
          Math.cos(i * 31.7 - phase * 11 + layer * 5.7) * 0.45
        ) * 26 * localNoise * (0.35 + 0.65 * env);
        const py = basePy + jitter;
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = layer === 0 ? 'rgba(139, 148, 158, 0.34)' : 'rgba(139, 148, 158, 0.20)';
      ctx.lineWidth = layer === 0 ? 1.5 : 1.1;
      ctx.stroke();
    }

    // Scattered faint grey noise specks
    for (let k = 0; k < 28; k++) {
      const u = (k + 0.5) / 28;
      const px = x + u * w;
      const localNoise = cleanCutX !== null
        ? noiseAmount * clamp((px - cleanCutX) / 22, 0, 1)
        : noiseAmount;
      if (localNoise <= 0.05) continue;
      const env = Math.sin(u * Math.PI);
      const s1 = Math.sin(u * Math.PI * 2 * freq + phase);
      const basePy = y + env * amp * s1;
      const oy = Math.sin(k * 23.7 + phase * 5 + noiseSeed) * 34 * localNoise;
      ctx.fillStyle = `rgba(139, 148, 158, ${0.42 * localNoise})`;
      ctx.beginPath();
      ctx.arc(px, basePy + oy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Main luminous wave
  drawSineWave(ctx, x, y, w, amp, freq, phase, color, lineWidth, alpha, harmonic);

  // 3. Red accent-drift ticks (for PS baseline Bhojpuri output)
  if (redTicks > 0.01) {
    const tickUs = [0.20, 0.38, 0.56, 0.72, 0.84];
    ctx.save();
    ctx.globalAlpha = clamp(alpha * redTicks);
    for (let idx = 0; idx < tickUs.length; idx++) {
      const u = tickUs[idx];
      const env = Math.sin(u * Math.PI);
      const px = x + u * w;
      const s1 = Math.sin(u * Math.PI * 2 * freq + phase);
      const s2 = harmonic * Math.sin(u * Math.PI * 2 * freq * 2.35 - phase * 1.4);
      const py = y + env * amp * (s1 + s2);
      const dir = py >= y ? 1 : -1;
      const pulse = 0.75 + 0.25 * Math.sin(phase * 3 + idx * 1.7);

      ctx.strokeStyle = COLORS.red;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.shadowColor = hexToRgba(COLORS.red, 0.65);
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(px, py + dir * 6);
      ctx.lineTo(px, py + dir * (20 + 6 * pulse));
      ctx.stroke();

      ctx.fillStyle = COLORS.red;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Draw a wave that transitions smoothly from Gold → Blue across morphU (0..1) while keeping native shape intact */
function drawMorphWave(ctx, { x, y, w, amp, freq, phase, harmonic, morphU, lineWidth = 3.2, alpha = 1 }) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const steps = 140;
  ctx.lineCap = 'round';

  for (let i = 0; i < steps; i++) {
    const u0 = i / steps;
    const u1 = (i + 1) / steps;
    const um = (u0 + u1) * 0.5;
    const env0 = Math.sin(u0 * Math.PI);
    const env1 = Math.sin(u1 * Math.PI);
    const x0 = x + u0 * w;
    const x1 = x + u1 * w;
    const y0 = y + env0 * amp * (Math.sin(u0 * Math.PI * 2 * freq + phase) + harmonic * Math.sin(u0 * Math.PI * 2 * freq * 2.35 - phase * 1.4));
    const y1 = y + env1 * amp * (Math.sin(u1 * Math.PI * 2 * freq + phase) + harmonic * Math.sin(u1 * Math.PI * 2 * freq * 2.35 - phase * 1.4));

    // Smooth color blend around morphU
    const blend = clamp((morphU - um) / 0.08 + 0.5, 0, 1);
    const segColor = lerpColor(COLORS.gold, COLORS.blue, blend);

    ctx.strokeStyle = segColor;
    ctx.lineWidth = lineWidth;
    ctx.shadowColor = blend > 0.5 ? hexToRgba(COLORS.blue, 0.5) : hexToRgba(COLORS.gold, 0.5);
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  // Luminous vertical morph pulse sweeping across
  if (morphU > 0.02 && morphU < 0.98) {
    const px = x + morphU * w;
    const grad = ctx.createLinearGradient(px, y - amp * 1.6, px, y + amp * 1.6);
    grad.addColorStop(0, 'rgba(79, 195, 247, 0)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(1, 'rgba(255, 213, 79, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.shadowColor = hexToRgba(COLORS.blue, 0.85);
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(px, y - amp * 1.65);
    ctx.lineTo(px, y + amp * 1.65);
    ctx.stroke();

    // Soft radial halo at wave intersection
    const env = Math.sin(morphU * Math.PI);
    const py = y + env * amp * (Math.sin(morphU * Math.PI * 2 * freq + phase) + harmonic * Math.sin(morphU * Math.PI * 2 * freq * 2.35 - phase * 1.4));
    const halo = ctx.createRadialGradient(px, py, 2, px, py, 26);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    halo.addColorStop(0.4, hexToRgba(COLORS.blue, 0.45));
    halo.addColorStop(1, 'rgba(79, 195, 247, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(px, py, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Cubic Bezier point evaluation */
function bezierPt(p0, p1, p2, p3, u) {
  const m = 1 - u;
  return {
    x: m * m * m * p0.x + 3 * m * m * u * p1.x + 3 * m * u * u * p2.x + u * u * u * p3.x,
    y: m * m * m * p0.y + 3 * m * m * u * p1.y + 3 * m * u * u * p2.y + u * u * u * p3.y,
  };
}

/** Draw a glowing Bezier connector with optional traveling light pulse */
function drawGlowBezier(ctx, p0, p1, p2, p3, {
  color = COLORS.blue, lineWidth = 2, alpha = 1,
  pulsePos = null, dashed = false,
} = {}) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.strokeStyle = hexToRgba(color, 0.55);
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([6, 6]);
  ctx.shadowColor = hexToRgba(color, 0.45);
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
  ctx.stroke();
  ctx.setLineDash([]);

  if (pulsePos !== null && pulsePos >= 0 && pulsePos <= 1) {
    // Draw glowing tail + bright head
    const tailSteps = 14;
    for (let i = 0; i < tailSteps; i++) {
      const u = pulsePos - i * 0.012;
      if (u < 0 || u > 1) continue;
      const pt = bezierPt(p0, p1, p2, p3, u);
      const frac = 1 - i / tailSteps;
      ctx.fillStyle = hexToRgba(color, frac * 0.75);
      ctx.shadowColor = hexToRgba(color, 0.8);
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.5 + frac * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const head = bezierPt(p0, p1, p2, p3, pulsePos);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = hexToRgba(color, 0.95);
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Subtle glowing open circular node (no heavy PowerPoint box) */
function drawOpenNode(ctx, cx, cy, r, color, alpha = 1, pulse = 0) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const bgGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 1.35);
  bgGrad.addColorStop(0, hexToRgba(color, 0.14 + pulse * 0.06));
  bgGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hexToRgba(color, 0.55);
  ctx.lineWidth = 1.8;
  ctx.shadowColor = hexToRgba(color, 0.45);
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = hexToRgba(color, 0.2);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function fmtSec(s) {
  return `${Math.max(0, s).toFixed(1)} s`;
}

// --- Main Render Entry Point ---

export function renderFrame(ctx, ov, t, { clipsData = {}, timeline = {} } = {}) {
  const b = { ...DEFAULT_BEATS, ...(timeline?.scene2?.beats || {}) };

  // Ambient backdrop accent shifts gently by narrative beat
  let accentHex = COLORS.blue;
  let accentAlpha = 0.055;
  if (t >= b.b2.start && t < b.intro_enroll.start) {
    accentHex = t < b.b2.start + 6.5 ? COLORS.gold : COLORS.blue;
    accentAlpha = 0.05;
  } else if (t >= b.bridge.start - 0.3) {
    accentHex = COLORS.gold;
    accentAlpha = 0.06;
  }
  drawBackdrop(ctx, accentHex, accentAlpha);

  let html = headerHTML('Part 2', 'Cross-lingual voice cloning');

  // =========================================================================
  // BEAT 1: Visual Metaphor + PS Baseline (Zero-shot OmniVoice)
  // =========================================================================
  const b1In = prog(t, b.b1.start, 0.8);
  const b1Out = 1 - prog(t, b.b1.end - 0.35, 0.55);
  const b1Alpha = clamp(b1In * b1Out);

  if (b1Alpha > 0.005) {
    const meta1 = prog(t, b.b1.start + 0.1, 0.9) * b1Alpha;
    const meta2 = prog(t, b.b1.start + 0.6, 0.9) * b1Alpha;
    const baseIn = prog(t, b.b1.start + 1.4, 1.0) * b1Alpha;
    const baseOutWave = prog(t, b.b1.start + 2.3, 1.0) * b1Alpha;
    const baseMetric = prog(t, b.b1.start + 3.0, 0.8) * b1Alpha;

    // --- Top Metaphor Band (y = 140..305) ---
    // Left mini-wave: Blue color = timbre
    drawSineWave(ctx, 180, 212, 230, 28, 2.2, t * 2.2, COLORS.blue, 3.2, meta1, 0.18);

    // Subtle vertical hairline divider between the two metaphors
    ctx.save();
    ctx.globalAlpha = 0.12 * meta2;
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(960, 155);
    ctx.lineTo(960, 275);
    ctx.stroke();
    ctx.restore();

    // Right mini-waves: Two distinct shapes in neutral silver/gold = prosody & phonetics
    drawSineWave(ctx, 1030, 192, 230, 18, 2.0, t * 2.0, 'rgba(240,246,252,0.72)', 2.4, meta2, 0.15);
    drawSineWave(ctx, 1030, 240, 230, 22, 3.8, t * 2.6, COLORS.gold, 2.6, meta2, 0.45);

    // Subtle horizontal hairline separating metaphor from baseline diagram
    ctx.save();
    ctx.globalAlpha = 0.09 * baseIn;
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, 336);
    ctx.lineTo(1800, 336);
    ctx.stroke();
    ctx.restore();

    // --- Main Stage: Zero-shot OmniVoice Baseline (y = 390..880) ---
    const cy = 590;

    // 1. Left: Raw Hindi enrollment (blue wave + grey room noise)
    drawNoisyWave(ctx, {
      x: 120, y: cy, w: 480, amp: 52, freq: 2.3, phase: t * 2.4,
      color: COLORS.blue, harmonic: 0.22,
      noiseAmount: 0.95, noiseSeed: 2, lineWidth: 3.4, alpha: baseIn,
    });

    // Connector Left -> Center OmniVoice
    const p1 = (t * 0.42) % 1;
    drawGlowBezier(ctx,
      { x: 616, y: cy }, { x: 700, y: cy }, { x: 760, y: cy }, { x: 848, y: cy },
      { color: COLORS.blue, lineWidth: 2, alpha: baseIn * 0.9, pulsePos: p1 }
    );

    // 2. Center: Open glowing ring for Base OmniVoice
    drawOpenNode(ctx, 960, cy, 86, COLORS.slate, baseIn, 0.5 + 0.5 * Math.sin(t * 2));

    // Connector Center -> Right Output
    const p2 = ((t * 0.42) + 0.5) % 1;
    drawGlowBezier(ctx,
      { x: 1072, y: cy }, { x: 1140, y: cy }, { x: 1200, y: cy }, { x: 1296, y: cy },
      { color: COLORS.blue, lineWidth: 2, alpha: baseOutWave * 0.9, pulsePos: p2 }
    );

    // 3. Right: Output Bhojpuri — same Hindi wave geometry + residual noise + red accent ticks
    drawNoisyWave(ctx, {
      x: 1312, y: cy, w: 480, amp: 52, freq: 2.3, phase: t * 2.4 + 0.9,
      color: COLORS.blue, harmonic: 0.22,
      noiseAmount: 0.72, noiseSeed: 5,
      redTicks: baseMetric, lineWidth: 3.4, alpha: baseOutWave,
    });

    // HTML Typography for Beat 1
    html += `
      <!-- Metaphor Left -->
      <div style="position:absolute; left:438px; top:168px; width:470px; opacity:${meta1}; font-family:${FONTS.sans};">
        <div style="font-size:28px; font-weight:600; color:${COLORS.blue}; letter-spacing:-0.01em;">
          Blue color <span style="color:${COLORS.textMuted}; font-weight:400;">=</span> <span style="color:${COLORS.text};">whose voice</span>
        </div>
        <div style="margin-top:8px; font-size:21px; color:${COLORS.textMuted};">
          Speaker timbre &amp; vocal identity
        </div>
      </div>

      <!-- Metaphor Right -->
      <div style="position:absolute; left:1292px; top:168px; width:540px; opacity:${meta2}; font-family:${FONTS.sans};">
        <div style="font-size:28px; font-weight:600; color:${COLORS.gold}; letter-spacing:-0.01em;">
          Wave shape <span style="color:${COLORS.textMuted}; font-weight:400;">=</span> <span style="color:${COLORS.text};">how it's pronounced</span>
        </div>
        <div style="margin-top:8px; font-size:21px; color:${COLORS.textMuted};">
          Target language prosody &amp; phonetics
        </div>
      </div>

      <!-- PS Baseline Eyebrow -->
      <div style="position:absolute; left:120px; top:368px; opacity:${baseIn}; font-family:${FONTS.mono}; font-size:21px; letter-spacing:0.12em; text-transform:uppercase; color:${COLORS.textMuted};">
        PS PART 2 BASELINE · ZERO-SHOT OMNIVOICE
      </div>

      <!-- Left Wave Labels -->
      <div style="position:absolute; left:120px; top:455px; width:480px; opacity:${baseIn}; font-family:${FONTS.sans};">
        <div style="font-size:24px; font-weight:600; color:${COLORS.text};">
          Raw Hindi enrollment <span style="font-family:${FONTS.mono}; font-size:23px; font-weight:500; color:${COLORS.blue}; margin-left:8px;">≤ 30 s</span>
        </div>
      </div>
      <div style="position:absolute; left:120px; top:692px; width:480px; opacity:${baseIn}; font-family:${FONTS.sans}; font-size:21px; color:${COLORS.textMuted};">
        Hindi wave geometry + ambient room noise
      </div>

      <!-- Center Node Label -->
      <div style="position:absolute; left:850px; top:556px; width:220px; text-align:center; opacity:${baseIn}; font-family:${FONTS.sans};">
        <div style="font-size:24px; font-weight:600; color:${COLORS.text};">OmniVoice</div>
        <div style="margin-top:4px; font-family:${FONTS.mono}; font-size:17px; color:${COLORS.textMuted};">base · zero-shot</div>
      </div>

      <!-- Right Output Labels -->
      <div style="position:absolute; left:1312px; top:455px; width:560px; white-space:nowrap; opacity:${baseOutWave}; font-family:${FONTS.sans};">
        <div style="font-size:24px; font-weight:600; color:${COLORS.text};">
          Bhojpuri output
        </div>
        <div style="margin-top:4px; font-size:23px; color:${COLORS.red};">
          Drags Hindi prosody &amp; room noise into Bhojpuri
        </div>
      </div>

      <!-- Right Metric Callout -->
      <div style="position:absolute; left:1312px; top:692px; width:480px; display:flex; align-items:baseline; gap:16px; opacity:${baseMetric}; font-family:${FONTS.sans};">
        <span style="font-size:22px; color:${COLORS.textMuted};">Bhojpuri CER</span>
        <span style="font-family:${FONTS.mono}; font-size:38px; font-weight:700; color:${COLORS.red}; text-shadow:0 0 20px ${hexToRgba(COLORS.red, 0.35)};">0.224</span>
        <span style="font-size:21px; color:${COLORS.red}; opacity:0.85;">accent drift</span>
      </div>

      <!-- Bottom Summary Caption -->
      <div style="position:absolute; left:120px; right:120px; top:868px; text-align:center; opacity:${baseMetric}; font-family:${FONTS.sans}; font-size:23px; color:${COLORS.textMuted};">
        The voice stays <span style="color:${COLORS.blue}; font-weight:600;">blue</span> — but the <span style="color:${COLORS.red}; font-weight:600;">wrong wave shape</span> and background noise carry straight over.
      </div>
    `;
  }

  // =========================================================================
  // BEAT 2: Our Cascade + v4b Side-by-Side Comparison Table
  // =========================================================================
  const b2In = prog(t, b.b2.start, 0.7);
  const b2Out = 1 - prog(t, b.b2.end - 0.35, 0.55);
  const b2Alpha = clamp(b2In * b2Out);

  if (b2Alpha > 0.005) {
    // Cascade glides smoothly up when the v4b table enters in the second half of b2
    const tableShift = prog(t, b.b2.start + 6.9, 1.3, easeInOutCubic); // 18.8 -> 20.1
    const yOff = lerp(128, 0, tableShift);

    const step1In = prog(t, b.b2.start + 0.1, 0.7) * b2Alpha;
    const cleanSweep = prog(t, b.b2.start + 0.9, 1.5, easeInOutCubic); // 12.8 -> 14.3
    const step2In = prog(t, b.b2.start + 1.3, 0.8) * b2Alpha;
    const step3In = prog(t, b.b2.start + 2.1, 0.7) * b2Alpha;
    // Morph sweeps 0 -> 1 between t = 14.2 and t = 17.0 (so at t = 16.0 it is ~64% mid-sweep!)
    const morphU = prog(t, b.b2.start + 2.3, 2.8, easeInOutCubic);
    const step4In = prog(t, b.b2.start + 3.0, 0.8) * b2Alpha;

    const topY = 204 + yOff;
    const botY = 386 + yOff;
    const joinY = 294 + yOff;

    // --- Step 1 (Top-Left): Clean Enrollee (DeepFilterNet 3 + loudness) ---
    const s1X = 96;
    const s1W = 390;
    const cleanCutX = s1X + cleanSweep * (s1W + 40);
    drawNoisyWave(ctx, {
      x: s1X, y: topY, w: s1W, amp: 34, freq: 2.3, phase: t * 2.2,
      color: COLORS.blue, harmonic: 0.22,
      noiseAmount: 0.9, noiseSeed: 3, lineWidth: 3.0, alpha: step1In,
      cleanCutX,
    });
    // Subtle vertical cleaning scan-line while sweeping
    if (cleanSweep > 0.02 && cleanSweep < 0.98) {
      const sx = s1X + cleanSweep * s1W;
      ctx.save();
      ctx.globalAlpha = step1In * 0.9;
      ctx.strokeStyle = COLORS.green;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = hexToRgba(COLORS.green, 0.7);
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(sx, topY - 46);
      ctx.lineTo(sx, topY + 46);
      ctx.stroke();
      ctx.restore();
    }

    // --- Step 2 (Bottom-Left): Native Donor Bank + ECAPA Retrieval ---
    const bankCx = 168;
    const bankCy = botY;
    const bankRx = 72;
    const bankRy = 46;
    let selX = bankCx;
    let selY = bankCy;

    ctx.save();
    ctx.globalAlpha = step2In;
    for (const d of DONOR_DOTS) {
      const px = bankCx + d.dx * bankRx;
      const py = bankCy + d.dy * bankRy;
      if (d.selected) {
        selX = px;
        selY = py;
        // Glowing selection halo
        const halo = ctx.createRadialGradient(px, py, 2, px, py, 22);
        halo.addColorStop(0, hexToRgba(COLORS.gold, 0.65));
        halo.addColorStop(1, 'rgba(255,213,79,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(px, py, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 11 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#FFF8DC';
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = hexToRgba(COLORS.gold, 0.36);
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Subtle retrieval arc from selected donor dot -> authentic gold wave
    drawGlowBezier(ctx,
      { x: selX + 10, y: selY },
      { x: selX + 42, y: selY - 12 },
      { x: 255, y: botY },
      { x: 282, y: botY },
      { color: COLORS.gold, lineWidth: 1.8, alpha: step2In * 0.85 }
    );

    // Authentic Gold native wave (distinct higher-harmonic prosody shape)
    drawSineWave(ctx, 286, botY, 200, 32, 3.4, t * 2.5, COLORS.gold, 3.0, step2In, 0.44);

    // Connector Gold wave -> Seed-VC morph wave
    drawGlowBezier(ctx,
      { x: 498, y: botY }, { x: 530, y: botY }, { x: 550, y: botY }, { x: 584, y: botY },
      { color: COLORS.gold, lineWidth: 2, alpha: step3In * 0.85, pulsePos: (t * 0.45) % 1 }
    );

    // --- Step 3 (Center-Bottom): Seed-VC Gold -> Blue Morph (shape intact!) ---
    drawMorphWave(ctx, {
      x: 594, y: botY, w: 430, amp: 36, freq: 3.4, phase: t * 2.5 + 0.5,
      harmonic: 0.44, morphU, lineWidth: 3.2, alpha: step3In,
    });

    // --- Step 4 (Right): 50/50 Split Prompt Join -> OmniVoice + LoRA ---
    // Top Bezier: Clean enrollee (496, topY) -> Split prompt left (1140, joinY - 14)
    drawGlowBezier(ctx,
      { x: 498, y: topY },
      { x: 820, y: topY },
      { x: 1000, y: joinY - 14 },
      { x: 1138, y: joinY - 14 },
      { color: COLORS.blue, lineWidth: 2, alpha: step4In * 0.85, pulsePos: (t * 0.38) % 1 }
    );

    // Bottom Bezier: Converted donor (1034, botY) -> Split prompt right (1140, joinY + 14)
    drawGlowBezier(ctx,
      { x: 1036, y: botY },
      { x: 1086, y: botY },
      { x: 1096, y: joinY + 14 },
      { x: 1138, y: joinY + 14 },
      { color: COLORS.blue, lineWidth: 2, alpha: step4In * 0.85, pulsePos: ((t * 0.38) + 0.35) % 1 }
    );

    // Joined Split Prompt (7.5s enrollee + 0.3s + 7.5s converted donor)
    const spX = 1150;
    drawSineWave(ctx, spX, joinY, 170, 28, 2.2, t * 2.2, COLORS.blue, 2.8, step4In, 0.22);
    // 0.3s separator tick
    ctx.save();
    ctx.globalAlpha = step4In * 0.5;
    ctx.strokeStyle = COLORS.textMuted;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(spX + 186, joinY - 34);
    ctx.lineTo(spX + 186, joinY + 34);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // 7.5s converted native donor
    drawSineWave(ctx, spX + 202, joinY, 170, 28, 3.4, t * 2.5, COLORS.blue, 2.8, step4In, 0.44);

    // Connector Split Prompt -> OmniVoice + LoRA node
    drawGlowBezier(ctx,
      { x: 1534, y: joinY }, { x: 1564, y: joinY }, { x: 1584, y: joinY }, { x: 1618, y: joinY },
      { color: COLORS.green, lineWidth: 2.2, alpha: step4In * 0.9, pulsePos: ((t * 0.48) + 0.2) % 1 }
    );

    // OmniVoice + LoRA open glowing node
    drawOpenNode(ctx, 1726, joinY, 78, COLORS.green, step4In, 0.5 + 0.5 * Math.sin(t * 2.5));

    // HTML Typography for Cascade
    html += `
      <!-- Step 1 Label -->
      <div style="position:absolute; left:96px; top:${Math.round(topY - 98)}px; width:440px; opacity:${step1In}; font-family:${FONTS.sans};">
        <div style="font-size:22px; font-weight:600; color:${COLORS.text};">
          <span style="color:${COLORS.blue}; font-family:${FONTS.mono}; font-size:21px; margin-right:6px;">01</span> Clean enrollee
        </div>
        <div style="margin-top:3px; font-size:21px; color:${COLORS.textMuted};">DeepFilterNet 3 + loudness</div>
      </div>

      <!-- Step 2 Label -->
      <div style="position:absolute; left:96px; top:${Math.round(botY + 58)}px; width:420px; opacity:${step2In}; font-family:${FONTS.sans};">
        <div style="font-size:22px; font-weight:600; color:${COLORS.text};">
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-size:21px; margin-right:6px;">02</span> Native donor bank
        </div>
        <div style="margin-top:3px; font-size:21px; color:${COLORS.gold}; opacity:0.9;">ECAPA retrieval → native prosody</div>
      </div>

      <!-- Step 3 Label -->
      <div style="position:absolute; left:594px; top:${Math.round(botY - 100)}px; width:440px; opacity:${step3In}; font-family:${FONTS.sans};">
        <div style="font-size:22px; font-weight:600; color:${COLORS.text};">
          <span style="color:${COLORS.blue}; font-family:${FONTS.mono}; font-size:21px; margin-right:6px;">03</span> Seed-VC timbre transfer
        </div>
        <div style="margin-top:3px; font-size:21px; color:${COLORS.textMuted};">
          <span style="color:${COLORS.gold};">Gold</span> → <span style="color:${COLORS.blue};">Blue</span>, native wave shape stays intact
        </div>
      </div>

      <!-- Step 4 Split Prompt Labels -->
      <div style="position:absolute; left:1150px; top:${Math.round(joinY - 82)}px; width:380px; opacity:${step4In}; font-family:${FONTS.sans};">
        <div style="font-size:22px; font-weight:600; color:${COLORS.text};">
          <span style="color:${COLORS.green}; font-family:${FONTS.mono}; font-size:21px; margin-right:6px;">04</span> 50/50 split prompt
        </div>
      </div>
      <div style="position:absolute; left:1148px; top:${Math.round(joinY + 46)}px; width:380px; display:flex; justify-content:space-between; opacity:${step4In}; font-family:${FONTS.mono}; font-size:16px; color:${COLORS.textMuted};">
        <span>7.5s enrollee</span>
        <span style="color:${COLORS.textDim};">0.3s</span>
        <span style="color:${COLORS.blue};">7.5s converted donor</span>
      </div>

      <!-- OmniVoice + LoRA Node Text -->
      <div style="position:absolute; left:1636px; top:${Math.round(joinY - 30)}px; width:180px; text-align:center; opacity:${step4In}; font-family:${FONTS.sans};">
        <div style="font-size:23px; font-weight:700; color:${COLORS.text}; line-height:1.2;">OmniVoice<br/><span style="color:${COLORS.green};">+ LoRA</span></div>
        <div style="margin-top:6px; font-family:${FONTS.mono}; font-size:16px; color:${COLORS.textMuted};">blend-back 0.75</div>
      </div>
    `;

    // --- Bottom Half of Beat 2: v4b Side-by-Side Comparison Table ---
    const tblIn = prog(t, b.b2.start + 7.5, 1.1) * b2Alpha; // enters ~19.4 -> 20.5
    if (tblIn > 0.005) {
      // Subtle full-width hairline separating cascade from evaluation table
      ctx.save();
      ctx.globalAlpha = 0.10 * tblIn;
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(120, 506);
      ctx.lineTo(1800, 506);
      ctx.stroke();
      ctx.restore();

      const rowsHtml = V4B_ROWS.map((r, idx) => {
        const rowAlpha = prog(t, b.b2.start + 7.8 + idx * 0.25, 0.55) * b2Alpha;
        const baseColor = r.isCer ? '#E57373' : COLORS.textMuted;
        const oursColor = r.isCer ? COLORS.green : COLORS.text;
        return `
          <div style="
            display:grid; grid-template-columns: 1.3fr 1.2fr 1.1fr 1.1fr;
            align-items:center; padding: 13px 16px;
            border-bottom: 1px solid rgba(240,246,252,0.07);
            opacity:${rowAlpha};
            ${idx === 0 ? 'background:rgba(102,187,106,0.045);' : ''}
          ">
            <div style="font-family:${FONTS.mono}; font-size:21px; color:${COLORS.textMuted};">${r.measure}</div>
            <div style="font-family:${FONTS.sans}; font-size:23px; font-weight:500; color:${COLORS.text};">${r.lang}</div>
            <div style="font-family:${FONTS.mono}; font-size:22px; font-weight:500; color:${baseColor}; text-align:right;">${r.base}</div>
            <div style="font-family:${FONTS.mono}; font-size:24px; font-weight:700; color:${oursColor}; text-align:right; ${r.isCer ? `text-shadow:0 0 14px ${hexToRgba(COLORS.green, 0.35)};` : ''}">${r.ours}</div>
          </div>
        `;
      }).join('');

      const noteAlpha = prog(t, b.b2.start + 9.3, 0.7) * b2Alpha;
      html += `
        <div style="position:absolute; left:140px; right:140px; top:530px; opacity:${tblIn}; font-family:${FONTS.sans};">
          <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:14px;">
            <div style="font-size:21px; font-weight:600; color:${COLORS.text};">
              v4b evaluation set <span style="color:${COLORS.textMuted}; font-weight:400; margin-left:8px;">· 720 items</span>
            </div>
            <div style="font-family:${FONTS.mono}; font-size:17px; color:${COLORS.textMuted};">
              CER ↓ lower is better · WavLM-SV ↑ higher is better
            </div>
          </div>

          <!-- Table Header -->
          <div style="
            display:grid; grid-template-columns: 1.3fr 1.2fr 1.1fr 1.1fr;
            padding: 10px 16px 12px 16px;
            border-bottom: 1.5px solid rgba(240,246,252,0.18);
            font-family:${FONTS.mono}; font-size:17px; font-weight:600;
            letter-spacing:0.08em; text-transform:uppercase; color:${COLORS.textMuted};
          ">
            <div>Measure</div>
            <div>Language</div>
            <div style="text-align:right;">Zero-shot OmniVoice</div>
            <div style="text-align:right; color:${COLORS.green};">Ours (cascade)</div>
          </div>

          ${rowsHtml}

          <div style="margin-top:14px; padding-left:16px; opacity:${noteAlpha}; font-size:21px; color:${COLORS.textMuted}; font-style:italic;">
            * WavLM-SV 0.948 vs 0.959: denoising removes copied background noise + 50/50 prompt split
          </div>
        </div>
      `;
    }
  }

  // =========================================================================
  // BEAT 3: Live Hindi Enrollment Demo (intro_enroll & clip_enroll)
  // =========================================================================
  const enrollIn = prog(t, b.intro_enroll.start, 0.7);
  const enrollMorph = prog(t, b.clip_enroll.end - 0.9, 1.3, easeInOutCubic); // 38.7 -> 40.0
  const enrollStageAlpha = clamp(enrollIn * (1 - enrollMorph));

  if (enrollStageAlpha > 0.005) {
    const clipDur = Math.max(0.1, b.clip_enroll.end - b.clip_enroll.start);
    const playProg = t < b.clip_enroll.start
      ? 0
      : clamp((t - b.clip_enroll.start) / clipDur, 0, 1);
    const elapsed = clamp(t - b.clip_enroll.start, 0, clipDur);

    const enrollBars = clipsData?.enroll?.bars || [];
    drawWaveform(ctx, enrollBars, 160, 565, 1600, 152, playProg, COLORS.blue, 'rgba(79,195,247,0.22)', enrollStageAlpha);

    const kHtml = karaokeHTML(ENROLL_WORDS, playProg, {
      font: FONTS.deva,
      fontSize: 44,
      activeColor: '#FFFFFF',
      pastColor: '#D6E4F0',
      futureColor: 'rgba(139,148,158,0.38)',
    });

    html += `
      <div style="position:absolute; left:160px; right:160px; top:200px; opacity:${enrollStageAlpha}; font-family:${FONTS.sans};">
        <div style="display:flex; align-items:center; gap:12px;">
          <span style="width:10px; height:10px; border-radius:50%; background:${COLORS.blue}; box-shadow:0 0 12px ${COLORS.blue}; display:inline-block;"></span>
          <span style="font-family:${FONTS.mono}; font-size:22px; font-weight:600; letter-spacing:0.12em; color:${COLORS.blue};">
            ENROLLEE · 9.1 s · HINDI ONLY
          </span>
        </div>

        <div style="margin-top:34px; line-height:1.72; max-width:1560px;">
          ${kHtml}
        </div>
      </div>

      <div style="position:absolute; left:160px; right:160px; top:746px; display:flex; justify-content:space-between; align-items:baseline; opacity:${enrollStageAlpha}; font-family:${FONTS.sans};">
        <div style="font-size:28px; color:#C9D1D9;">
          “India’s Chandrayaan-3 lander successfully touched down on the Moon’s south pole.”
        </div>
        <div style="font-family:${FONTS.mono}; font-size:23px; color:${COLORS.blue};">
          ${fmtSec(elapsed)} <span style="color:${COLORS.textDim};">/ 9.1 s</span>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // PERSISTENT LEFT VOICEPRINT RING (end of clip_enroll -> Bhojpuri -> bridge)
  // =========================================================================
  const ringIn = prog(t, b.clip_enroll.end - 0.7, 1.1, easeOutCubic);
  if (ringIn > 0.005) {
    const enrollBars = clipsData?.enroll?.bars || null;
    // Gently drift from center-left into docked (240, 540)
    const ringX = lerp(420, 240, ringIn);
    const ringY = 540;
    const ringR = lerp(56, 82, ringIn);

    drawVoiceRing(ctx, ringX, ringY, ringR, enrollBars, t, COLORS.blue, ringIn);

    // Subtle vertical hairline separating voiceprint dock from right stage
    ctx.save();
    ctx.globalAlpha = 0.09 * ringIn;
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(436, 152);
    ctx.lineTo(436, 940);
    ctx.stroke();
    ctx.restore();

    html += `
      <div style="position:absolute; left:${Math.round(ringX - 150)}px; top:668px; width:300px; text-align:center; opacity:${ringIn}; font-family:${FONTS.sans};">
        <div style="font-size:22px; font-weight:600; color:${COLORS.text};">Speaker voiceprint</div>
        <div style="margin-top:6px; font-family:${FONTS.mono}; font-size:21px; color:${COLORS.blue};">Hindi only · 9.1 s</div>
      </div>
    `;
  }

  // =========================================================================
  // BEAT 4: Live Bhojpuri Flood Warning Demo (baseline vs ours)
  // =========================================================================
  const bhoIn = prog(t, b.intro_bho_base.start, 0.7);
  const bhoOut = 1 - prog(t, b.bridge.start - 0.2, 0.7);
  const bhoAlpha = clamp(bhoIn * bhoOut);

  if (bhoAlpha > 0.005) {
    const baseDur = Math.max(0.1, b.clip_bho_base.end - b.clip_bho_base.start);
    const oursDur = Math.max(0.1, b.clip_bho_ours.end - b.clip_bho_ours.start);

    const isOursPhase = t >= b.intro_bho_ours.start;
    const baseProg = t < b.clip_bho_base.start
      ? 0
      : clamp((t - b.clip_bho_base.start) / baseDur, 0, 1);
    const oursProg = t < b.clip_bho_ours.start
      ? 0
      : clamp((t - b.clip_bho_ours.start) / oursDur, 0, 1);

    // Karaoke tracks whichever clip is active
    const activeKaraokeProg = isOursPhase ? oursProg : baseProg;
    const bhoKaraoke = karaokeHTML(BHO_WORDS, activeKaraokeProg, {
      font: FONTS.deva,
      fontSize: 40,
      activeColor: '#FFFFFF',
      pastColor: isOursPhase ? '#D6ECFA' : '#B8C2CC',
      futureColor: 'rgba(139,148,158,0.36)',
    });

    // Lane 1: voice-gain baseline (24h Bhojpuri)
    const lane1Alpha = bhoAlpha * (isOursPhase ? 0.42 : 1.0);
    const baseBars = clipsData?.bho_baseline?.bars || [];
    drawWaveform(ctx, baseBars, 496, 600, 1320, 86, baseProg, '#B0BAC5', 'rgba(139,148,158,0.20)', lane1Alpha);

    // Lane 2: ours (374h Bhojpuri + cascade)
    const lane2Appear = prog(t, b.intro_bho_base.start + 0.5, 0.7);
    const lane2Alpha = bhoAlpha * lane2Appear * (isOursPhase ? 1.0 : 0.45);
    const oursBars = clipsData?.bho?.bars || [];
    drawWaveform(ctx, oursBars, 496, 804, 1320, 96, oursProg, COLORS.blue, 'rgba(79,195,247,0.20)', lane2Alpha);

    // Glowing Bezier curve + energy pulse from left voiceprint ring into Lane 2 at start of clip_bho_ours
    const pulseActive = prog(t, b.intro_bho_ours.start, 0.6) * bhoAlpha;
    if (pulseActive > 0.005) {
      const sinceOurs = t - b.clip_bho_ours.start;
      // Primary arrival pulse right at clip_bho_ours.start, then gentle periodic pulses during playback
      let pulsePos = null;
      if (sinceOurs >= -0.35 && sinceOurs < 1.2) {
        pulsePos = clamp((sinceOurs + 0.35) / 1.15, 0, 1);
      } else if (sinceOurs >= 1.2 && t <= b.clip_bho_ours.end) {
        pulsePos = ((sinceOurs - 1.2) * 0.42) % 1;
      }
      drawGlowBezier(ctx,
        { x: 356, y: 565 },
        { x: 420, y: 635 },
        { x: 425, y: 852 },
        { x: 486, y: 852 },
        { color: COLORS.blue, lineWidth: 2.4, alpha: pulseActive * 0.9, pulsePos }
      );
    }

    const baseElapsed = clamp(t - b.clip_bho_base.start, 0, baseDur);
    const oursElapsed = clamp(t - b.clip_bho_ours.start, 0, oursDur);

    const baseStatus = (t >= b.clip_bho_base.start && t <= b.clip_bho_base.end)
      ? `<span style="color:#E6EDF3;">● PLAYING</span> · ${fmtSec(baseElapsed)} / ${fmtSec(baseDur)}`
      : (t > b.clip_bho_base.end ? `${fmtSec(baseDur)}` : `0.0 s / ${fmtSec(baseDur)}`);

    const oursStatus = (t >= b.clip_bho_ours.start && t <= b.clip_bho_ours.end)
      ? `<span style="color:${COLORS.blue};">● PLAYING</span> · ${fmtSec(oursElapsed)} / ${fmtSec(oursDur)}`
      : (t > b.clip_bho_ours.end ? `${fmtSec(oursDur)}` : `0.0 s / ${fmtSec(oursDur)}`);

    html += `
      <!-- Right Stage Header -->
      <div style="position:absolute; left:496px; right:104px; top:142px; display:flex; justify-content:space-between; align-items:center; opacity:${bhoAlpha}; font-family:${FONTS.sans};">
        <div style="display:flex; align-items:center; gap:18px;">
          <span style="font-family:${FONTS.deva}; font-size:32px; font-weight:700; color:${COLORS.text};">भोजपुरी · Bhojpuri</span>
          <span style="
            padding: 5px 14px; border-radius: 999px;
            background: rgba(255, 213, 79, 0.11);
            border: 1px solid rgba(255, 213, 79, 0.36);
            font-size: 17px; font-weight: 500; color: ${COLORS.gold};
          ">never recorded by this speaker</span>
        </div>
        <div style="font-family:${FONTS.mono}; font-size:21px; color:${COLORS.textMuted};">
          Bihar · Gandak river flood
        </div>
      </div>

      <!-- Bhojpuri Karaoke Text -->
      <div style="position:absolute; left:496px; right:104px; top:226px; line-height:1.7; opacity:${bhoAlpha};">
        ${bhoKaraoke}
      </div>

      <!-- English Gloss -->
      <div style="position:absolute; left:496px; right:104px; top:456px; opacity:${bhoAlpha}; font-family:${FONTS.sans}; font-size:28px; color:#C9D1D9;">
        “Attention: the Gandak is flowing above the danger mark; move to high ground by evening.”
      </div>

      <!-- Lane 1 Label -->
      <div style="position:absolute; left:496px; right:104px; top:556px; display:flex; justify-content:space-between; align-items:baseline; opacity:${lane1Alpha}; font-family:${FONTS.sans};">
        <div style="font-size:21px; font-weight:${isOursPhase ? 400 : 600}; color:${isOursPhase ? COLORS.textMuted : '#E6EDF3'};">
          voice-gain baseline <span style="color:${COLORS.textMuted}; font-weight:400;">· 24h Bhojpuri</span>
        </div>
        <div style="font-family:${FONTS.mono}; font-size:21px; color:${COLORS.textMuted};">${baseStatus}</div>
      </div>

      <!-- Lane 2 Label -->
      <div style="position:absolute; left:496px; right:104px; top:760px; display:flex; justify-content:space-between; align-items:baseline; opacity:${lane2Alpha}; font-family:${FONTS.sans};">
        <div style="font-size:22px; font-weight:600; color:${isOursPhase ? COLORS.blue : COLORS.textMuted};">
          ours <span style="color:${isOursPhase ? COLORS.text : COLORS.textMuted}; font-weight:400;">· 374h Bhojpuri + cascade</span>
        </div>
        <div style="font-family:${FONTS.mono}; font-size:21px; color:${isOursPhase ? COLORS.blue : COLORS.textMuted};">${oursStatus}</div>
      </div>
    `;
  }

  // =========================================================================
  // BEAT 5: Bridge to Part 3 (Code-mixed reply preview)
  // =========================================================================
  const bridgeIn = prog(t, b.bridge.start, 0.9);
  if (bridgeIn > 0.005) {
    // Glowing Bezier connecting docked blue voiceprint ring -> code-mixed reply preview
    drawGlowBezier(ctx,
      { x: 356, y: 540 },
      { x: 430, y: 540 },
      { x: 460, y: 518 },
      { x: 520, y: 518 },
      { color: COLORS.blue, lineWidth: 2.2, alpha: bridgeIn * 0.85, pulsePos: (t * 0.5) % 1 }
    );

    const tokens = [
      { text: '500 mg',       tag: 'dosage',      color: COLORS.gold },
      { text: '1/2',          tag: 'fraction',    color: COLORS.orange },
      { text: '101.5°F',      tag: 'temperature', color: COLORS.violet },
      { text: '235803764128', tag: '12-digit ID', color: COLORS.blue },
    ];

    const tokHtml = tokens.map((tk, idx) => {
      const tkAlpha = prog(t, b.bridge.start + 0.25 + idx * 0.18, 0.55);
      return `
        <div style="display:flex; flex-direction:column; align-items:flex-start; opacity:${tkAlpha};">
          <div style="
            font-family:${FONTS.mono}; font-size:44px; font-weight:600; color:${tk.color};
            padding-bottom:10px;
            border-bottom: 2px solid ${hexToRgba(tk.color, 0.55)};
            text-shadow: 0 0 22px ${hexToRgba(tk.color, 0.35)};
          ">${tk.text}</div>
          <div style="margin-top:10px; font-family:${FONTS.mono}; font-size:17px; letter-spacing:0.08em; text-transform:uppercase; color:${COLORS.textMuted};">
            ${tk.tag}
          </div>
        </div>
      `;
    }).join(`<div style="font-size:36px; color:${COLORS.textDim}; padding-top:6px;">·</div>`);

    html += `
      <div style="position:absolute; left:548px; right:110px; top:308px; opacity:${bridgeIn}; font-family:${FONTS.sans};">
        <div style="font-family:${FONTS.mono}; font-size:21px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase; color:${COLORS.gold};">
          UP NEXT · PART 3 · TEXT NORMALIZATION
        </div>
        <div style="margin-top:18px; font-size:30px; font-weight:500; color:${COLORS.text};">
          Same speaker voice — now reading messy code-mixed replies:
        </div>

        <div style="margin-top:64px; display:flex; align-items:flex-start; gap:36px; flex-wrap:nowrap;">
          ${tokHtml}
        </div>

        <div style="margin-top:78px; font-size:21px; color:${COLORS.textMuted};">
          How do we speak numbers, units, and mixed scripts naturally without breaking the voice?
        </div>
      </div>
    `;
  }

  ov.innerHTML = html;
}
