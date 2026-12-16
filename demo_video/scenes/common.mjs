// Shared 3Blue1Brown-style Canvas + HTML/SVG helpers for clean, glare-free visuals

import { WIDTH, HEIGHT, COLORS, FONTS, clamp, hexToRgba } from '../config/theme.mjs';

export function drawBackdrop(ctx, accentHex = COLORS.blue, accentAlpha = 0.06) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  // Deep charcoal gradient
  const grad = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.42, 80, WIDTH * 0.5, HEIGHT * 0.5, WIDTH * 0.78);
  grad.addColorStop(0, '#121822');
  grad.addColorStop(1, COLORS.bgDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle ambient glow
  const glow = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.46, 20, WIDTH * 0.5, HEIGHT * 0.46, 620);
  glow.addColorStop(0, hexToRgba(accentHex, accentAlpha));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Ultra-faint 3b1b coordinate grid
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 246, 252, 0.025)';
  ctx.lineWidth = 1;
  const step = 80;
  ctx.beginPath();
  for (let x = step; x < WIDTH; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
  }
  for (let y = step; y < HEIGHT; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawWaveform(ctx, bars, x, y, w, h, playProgress, activeColor, inactiveColor = 'rgba(139,148,158,0.28)', alpha = 1) {
  if (!bars || !bars.length || alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const n = bars.length;
  const gap = w / n;
  const barW = Math.max(2.5, gap * 0.52);
  const cy = y + h / 2;

  for (let i = 0; i < n; i++) {
    const frac = i / Math.max(1, n - 1);
    const isPlayed = frac <= playProgress;
    const bh = Math.max(4, bars[i] * h * 0.92);
    const bx = x + i * gap + (gap - barW) / 2;
    const by = cy - bh / 2;

    if (isPlayed) {
      ctx.fillStyle = activeColor;
      ctx.shadowColor = hexToRgba(activeColor, 0.45);
      ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = inactiveColor;
      ctx.shadowBlur = 0;
    }
    roundRect(ctx, bx, by, barW, bh, barW / 2);
    ctx.fill();
  }

  // Crisp playhead cursor when playing
  if (playProgress > 0 && playProgress < 1) {
    const px = x + playProgress * w;
    ctx.shadowColor = hexToRgba(activeColor, 0.7);
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, y - 6);
    ctx.lineTo(px, y + h + 6);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSineWave(ctx, x, y, w, amp, freq, phase, color, lineWidth = 3, alpha = 1, harmonic = 0) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.shadowColor = hexToRgba(color, 0.5);
  ctx.shadowBlur = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 180;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const env = Math.sin(u * Math.PI); // smooth taper at ends
    const px = x + u * w;
    const s1 = Math.sin(u * Math.PI * 2 * freq + phase);
    const s2 = harmonic ? harmonic * Math.sin(u * Math.PI * 2 * freq * 2.35 - phase * 1.4) : 0;
    const py = y + env * amp * (s1 + s2);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawVoiceRing(ctx, cx, cy, r, bars, t, color = COLORS.blue, alpha = 1) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const n = 48;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
    const b = bars ? bars[Math.floor((i / n) * bars.length)] : 0.45 + 0.35 * Math.sin(i * 0.7 + t * 2.2);
    const len = 8 + b * 28;
    const x1 = cx + Math.cos(ang) * r;
    const y1 = cy + Math.sin(ang) * r;
    const x2 = cx + Math.cos(ang) * (r + len);
    const y2 = cy + Math.sin(ang) * (r + len);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.shadowColor = hexToRgba(color, 0.4);
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // Subtle inner circle
  ctx.shadowBlur = 0;
  ctx.strokeStyle = hexToRgba(color, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function headerHTML(sectionLabel, subtitle = '') {
  return `
    <div style="
      position:absolute; top:38px; left:64px; right:64px;
      display:flex; justify-content:space-between; align-items:center;
      font-family:${FONTS.sans}; pointer-events:none;
    ">
      <div style="display:flex; align-items:center; gap:14px;">
        <span style="
          font-size:22px; font-weight:600; letter-spacing:0.14em;
          text-transform:uppercase; color:${COLORS.blue};
        ">${sectionLabel}</span>
        ${subtitle ? `<span style="color:${COLORS.textDim}; font-size:22px;">·</span>
        <span style="font-size:23px; font-weight:400; color:${COLORS.textMuted};">${subtitle}</span>` : ''}
      </div>
      <div style="
        font-family:${FONTS.mono}; font-size:21px; font-weight:500;
        color:${COLORS.textDim}; letter-spacing:0.08em;
      ">TEAM 8511</div>
    </div>
  `;
}

export function karaokeHTML(words, progress, { font = FONTS.sans, fontSize = 36, activeColor = COLORS.text, pastColor = '#C9D1D9', futureColor = 'rgba(139,148,158,0.34)', highlights = {} } = {}) {
  const n = words.length;
  const activeIdx = Math.min(n - 1, Math.floor(clamp(progress, 0, 0.9999) * n));
  return words.map((w, i) => {
    const hl = highlights[i];
    let color = futureColor;
    let extra = '';
    if (progress <= 0) {
      color = hl ? hl.color : futureColor;
    } else if (i < activeIdx) {
      color = hl ? hl.color : pastColor;
    } else if (i === activeIdx) {
      color = hl ? hl.color : activeColor;
      extra = `text-shadow: 0 0 18px ${hexToRgba(hl ? hl.color : COLORS.blue, 0.55)};`;
    } else {
      color = hl && hl.alwaysShow ? hexToRgba(hl.color, 0.55) : futureColor;
    }
    return `<span style="color:${color}; font-family:${font}; font-size:${fontSize}px; font-weight:${i === activeIdx || hl ? 600 : 400}; ${extra} transition:none;">${w}</span>`;
  }).join(' ');
}
