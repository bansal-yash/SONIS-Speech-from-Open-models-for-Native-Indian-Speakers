// Scene 1: Part 1 — Data from almost nothing (489.9h -> 24.2h baseline vs 374.3h cleaned funnel)
import {
  WIDTH, HEIGHT, COLORS, FONTS,
  clamp, lerp, invLerp, easeOutCubic, easeInOutCubic, easeOutQuart, hexToRgba,
} from '../config/theme.mjs';
import { drawBackdrop, headerHTML, roundRect } from './common.mjs';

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

// Deterministic 480-dot corpus representation (~1h per dot of raw Vaani Bhojpuri)
const rng = mulberry32(851101);
const COLS = 24;
const ROWS = 20;
const TOTAL_DOTS = COLS * ROWS; // 480

// Funnel gate X positions (horizontal left -> right particle stream)
const FUNNEL_X0 = 120;
const FUNNEL_X1 = 1470;
const FUNNEL_CY = 465;
const GATES = [
  { id: 'lid', x: 410, label: 'Vaani-LID', sub: 'Hindi bleed', drop: '−71.0 h', color: COLORS.red, dir: -1, actStart: 0.06, actEnd: 0.22 },
  { id: 'sil', x: 690, label: '2 s Speech Gate', sub: 'Silence / noise', drop: '−10.5 h', color: COLORS.slate, dir: 1, actStart: 0.24, actEnd: 0.40 },
  { id: 'asr', x: 975, label: 'ASR + ByT5 Corrector', sub: 'log-prob ≥ −0.28', drop: '−32.0 h', color: COLORS.orange, dir: 1, actStart: 0.42, actEnd: 0.58 },
  { id: 'lex', x: 1265, label: 'Romanization Lexicon', sub: '8,470 English words', drop: 'Script clean', color: COLORS.blue, dir: 0, actStart: 0.60, actEnd: 0.76 },
];

// Assign each dot a deterministic fate matching exact corpus ratios:
// 489.9h total: -71.0h LID (14.5% -> 70 dots), -10.5h silence (2.1% -> 10 dots),
// -32.0h low-conf ASR (6.5% -> 31 dots), remaining 369 dots (~76.4% -> 374.3h kept!)
const fateOrder = Array.from({ length: TOTAL_DOTS }, (_, i) => i);
for (let i = fateOrder.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1));
  [fateOrder[i], fateOrder[j]] = [fateOrder[j], fateOrder[i]];
}
const fateByIdx = new Array(TOTAL_DOTS).fill('keep');
let assigned = 0;
for (let k = 0; k < fateOrder.length; k++) {
  const idx = fateOrder[k];
  const row = Math.floor(idx / COLS);
  if (row === ROWS - 1) continue; // bottom 5% row is human-transcribed gold sliver -> kept
  if (assigned < 70) fateByIdx[idx] = 'lid';
  else if (assigned < 80) fateByIdx[idx] = 'sil';
  else if (assigned < 111) fateByIdx[idx] = 'asr';
  assigned++;
}

const DOT_FIELD_X0 = 135;
const DOT_FIELD_W = 835;
const DOT_FIELD_Y0 = 248;
const DOT_FIELD_H = 532;

const PARTICLES = Array.from({ length: TOTAL_DOTS }, (_, i) => {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const isHuman = row === ROWS - 1; // bottom 5% (24 / 480 = 5.0%)
  const gx = DOT_FIELD_X0 + (col / (COLS - 1)) * DOT_FIELD_W + (rng() - 0.5) * 11;
  const gy = DOT_FIELD_Y0 + (row / (ROWS - 1)) * DOT_FIELD_H + (rng() - 0.5) * 9;
  const lane = (rng() - 0.5) * 2; // -1..1
  return {
    i,
    col,
    row,
    isHuman,
    fate: fateByIdx[i],
    gx,
    gy,
    r: isHuman ? 4.3 : 3.2 + rng() * 0.9,
    phase: rng() * Math.PI * 2,
    lane,
    speed: 0.145 + rng() * 0.06,
    streamOffset: rng(),
    peelCurve: 0.65 + rng() * 0.7,
    peelSpread: 110 + rng() * 145,
  };
});

// Beat 3: Deterministic constellation of native Bhojpuri donor speaker nodes
const rng3 = mulberry32(851103);
const DONOR_NODES = Array.from({ length: 44 }, (_, i) => {
  const ring = i < 6 ? 0 : i < 18 ? 1 : 2;
  const baseR = ring === 0 ? 48 + rng3() * 45 : ring === 1 ? 105 + rng3() * 68 : 180 + rng3() * 88;
  const ang = (i / (ring === 0 ? 6 : ring === 1 ? 12 : 26)) * Math.PI * 2 + rng3() * 0.45;
  return {
    dx: Math.cos(ang) * baseR * 1.18,
    dy: Math.sin(ang) * baseR * 0.78,
    r: ring === 0 ? 6.2 : ring === 1 ? 4.5 : 3.2 + rng3() * 1.4,
    phase: rng3() * Math.PI * 2,
    delay: ring * 0.14 + rng3() * 0.16,
  };
});

// Precompute short constellation edges between nearby donor nodes
const DONOR_EDGES = [];
for (let i = 0; i < DONOR_NODES.length; i++) {
  for (let j = i + 1; j < DONOR_NODES.length; j++) {
    const dx = DONOR_NODES[i].dx - DONOR_NODES[j].dx;
    const dy = DONOR_NODES[i].dy - DONOR_NODES[j].dy;
    const dist = Math.hypot(dx, dy);
    if (dist < 108) DONOR_EDGES.push([i, j, dist]);
  }
}

function halfWidthAtX(x) {
  // Smooth funnel narrowing as particles pass each gate
  const u = invLerp(FUNNEL_X0, FUNNEL_X1, x);
  return lerp(155, 86, easeInOutCubic(u));
}

function drawBracket(ctx, x, y0, y1, color, alpha, tick = 14) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - tick, y0);
  ctx.lineTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.lineTo(x - tick, y1);
  ctx.stroke();
  ctx.restore();
}

export function renderFrame(ctx, ov, t, { timeline } = {}) {
  const beats = timeline?.scene1?.beats || {};
  const b1 = beats.b1 || { start: 0.3, end: 13.0 };
  const b2 = beats.b2 || { start: 13.4, end: 31.0 };
  const b3 = beats.b3 || { start: 31.4, end: 37.6 };

  const u1 = invLerp(b1.start, b1.end, t);
  const u2 = invLerp(b2.start, b2.end, t);
  const u3 = invLerp(b3.start, b3.end, t);

  const trans12 = easeInOutCubic(invLerp(b1.end - 0.35, b2.start + 0.9, t));
  const trans23 = easeInOutCubic(invLerp(b2.end - 0.25, b3.start + 0.85, t));

  const b1Vis = (1 - trans12);
  const b2Vis = trans12 * (1 - trans23);
  const b3Vis = trans23;

  // Ambient backdrop shifts subtly from gold/blue in b1 -> green/blue in b2/b3
  const bgAccent = b3Vis > 0.5 ? COLORS.green : b2Vis > 0.5 ? COLORS.blue : COLORS.gold;
  drawBackdrop(ctx, bgAccent, 0.065);

  // =========================================================================
  // CANVAS LAYER: B1 DOT FIELD + B2 PARTICLE-STREAM FUNNEL
  // =========================================================================
  const fieldAndFunnelAlpha = 1 - trans23;
  if (fieldAndFunnelAlpha > 0.005) {
    const funnelShiftY = -48 * trans23;

    // 1. Subtle funnel guide curves & luminous vertical filter gates (Beat 2)
    if (b2Vis > 0.01) {
      ctx.save();
      ctx.translate(0, funnelShiftY);
      ctx.globalAlpha = b2Vis;

      // Top & bottom thin tapered stream rails
      ctx.strokeStyle = 'rgba(240, 246, 252, 0.085)';
      ctx.lineWidth = 1.4;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        const steps = 60;
        for (let k = 0; k <= steps; k++) {
          const x = lerp(FUNNEL_X0, FUNNEL_X1, k / steps);
          const y = FUNNEL_CY + sgn * (halfWidthAtX(x) + 14);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Four thin luminous vertical filter gates (NO heavy boxes)
      for (const g of GATES) {
        const gAct = easeOutCubic(invLerp(g.actStart - 0.04, g.actEnd, u2));
        const lineAlpha = lerp(0.18, 0.88, gAct);
        const yTop = FUNNEL_CY - 205;
        const yBot = FUNNEL_CY + 205;

        const lg = ctx.createLinearGradient(g.x, yTop, g.x, yBot);
        lg.addColorStop(0, 'rgba(0,0,0,0)');
        lg.addColorStop(0.15, hexToRgba(g.color, lineAlpha * 0.7));
        lg.addColorStop(0.5, hexToRgba(g.color, lineAlpha));
        lg.addColorStop(0.85, hexToRgba(g.color, lineAlpha * 0.7));
        lg.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.save();
        ctx.strokeStyle = lg;
        ctx.lineWidth = lerp(1.2, 2.2, gAct);
        ctx.shadowColor = hexToRgba(g.color, 0.55 * gAct);
        ctx.shadowBlur = 14 * gAct;
        ctx.beginPath();
        ctx.moveTo(g.x, yTop);
        ctx.lineTo(g.x, yBot);
        ctx.stroke();

        // Subtle glowing node at top of gate line
        ctx.fillStyle = hexToRgba(g.color, lineAlpha);
        ctx.beginPath();
        ctx.arc(g.x, yTop + 26, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle glowing collector ring on the right side of the funnel
      const outGlow = easeOutCubic(invLerp(0.58, 0.82, u2));
      const cg = ctx.createRadialGradient(FUNNEL_X1 + 20, FUNNEL_CY, 10, FUNNEL_X1 + 20, FUNNEL_CY, 160);
      cg.addColorStop(0, hexToRgba(COLORS.green, 0.14 * outGlow));
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(FUNNEL_X1 - 140, FUNNEL_CY - 160, 320, 320);

      ctx.restore();
    }

    // 2. Render all 480 particles (smoothly morphing from b1 field -> b2 stream)
    const dotReveal = easeOutCubic(invLerp(0.0, 0.24, u1));
    const lidAct = easeOutCubic(invLerp(GATES[0].actStart, GATES[0].actEnd, u2));
    const silAct = easeOutCubic(invLerp(GATES[1].actStart, GATES[1].actEnd, u2));
    const asrAct = easeOutCubic(invLerp(GATES[2].actStart, GATES[2].actEnd, u2));
    const lexAct = easeOutCubic(invLerp(GATES[3].actStart, GATES[3].actEnd, u2));

    ctx.save();
    ctx.translate(0, funnelShiftY);
    for (const p of PARTICLES) {
      // Beat 1 position: subtle gentle float
      const b1x = p.gx + Math.sin(t * 0.9 + p.phase) * 2.2;
      const b1y = p.gy + Math.cos(t * 0.8 + p.phase) * 2.2;

      // Beat 2 position: continuous left -> right stream through the 4 gates
      const sProg = (p.streamOffset + (t - b2.start) * p.speed) % 1.0;
      const streamS = sProg < 0 ? sProg + 1 : sProg;
      let b2x = lerp(FUNNEL_X0, FUNNEL_X1, streamS);
      let b2y = FUNNEL_CY + p.lane * halfWidthAtX(b2x) * 0.88 + Math.sin(t * 2.2 + p.phase) * 3.5;

      let dotColor = p.isHuman ? COLORS.gold : COLORS.slate;
      let dotAlpha = p.isHuman ? 0.96 : 0.72;
      let glowBlur = p.isHuman ? 10 : 0;

      if (trans12 > 0.01) {
        // Determine particle behavior in funnel
        const edgeFade = Math.min(invLerp(0.0, 0.06, streamS), invLerp(1.0, 0.93, streamS));
        let funnelAlpha = edgeFade * 0.88;
        let funnelColor = p.isHuman ? COLORS.gold : '#8DA2B8';
        let funnelGlow = p.isHuman ? 8 : 0;

        if (p.fate === 'lid' && lidAct > 0.01) {
          const gateU = invLerp(GATES[0].x - 30, GATES[0].x + 210, b2x);
          if (gateU > 0) {
            funnelColor = COLORS.red;
            funnelGlow = 8;
            const peel = Math.pow(gateU, 1.35) * lidAct;
            b2y -= peel * p.peelSpread * 1.15;
            b2x -= peel * 35;
            funnelAlpha *= (1 - easeInOutCubic(clamp(gateU * 1.15))) * 0.95;
          } else if (b2x > GATES[0].x - 95) {
            funnelColor = COLORS.red;
          }
        } else if (p.fate === 'sil' && silAct > 0.01) {
          const gateU = invLerp(GATES[1].x - 20, GATES[1].x + 170, b2x);
          if (gateU > 0) {
            funnelColor = COLORS.slate;
            const peel = Math.pow(gateU, 1.3) * silAct;
            b2y += peel * p.peelSpread * 0.95;
            funnelAlpha *= (1 - easeInOutCubic(clamp(gateU * 1.2)));
          }
        } else if (p.fate === 'asr' && asrAct > 0.01) {
          const gateU = invLerp(GATES[2].x - 20, GATES[2].x + 185, b2x);
          if (gateU > 0) {
            funnelColor = COLORS.orange;
            funnelGlow = 6;
            const peel = Math.pow(gateU, 1.35) * asrAct;
            b2y += peel * p.peelSpread * 1.05;
            funnelAlpha *= (1 - easeInOutCubic(clamp(gateU * 1.18)));
          } else if (b2x > GATES[2].x - 75) {
            funnelColor = COLORS.orange;
          }
        } else if (p.fate === 'keep') {
          if (b2x > GATES[3].x - 10 && lexAct > 0.01) {
            funnelColor = COLORS.green;
            funnelGlow = 9;
          } else if (b2x > GATES[2].x && asrAct > 0.01) {
            funnelColor = p.isHuman ? COLORS.gold : COLORS.blue;
            funnelGlow = 6;
          }
        }

        dotColor = trans12 > 0.5 ? funnelColor : dotColor;
        dotAlpha = lerp(dotAlpha, funnelAlpha, trans12);
        glowBlur = lerp(glowBlur, funnelGlow, trans12);
      }

      const px = lerp(b1x, b2x, trans12);
      const py = lerp(b1y, b2y, trans12);
      const finalAlpha = dotAlpha * dotReveal * fieldAndFunnelAlpha;
      if (finalAlpha <= 0.01) continue;

      ctx.globalAlpha = clamp(finalAlpha);
      ctx.fillStyle = dotColor;
      if (glowBlur > 0.5) {
        ctx.shadowColor = hexToRgba(dotColor, 0.7);
        ctx.shadowBlur = glowBlur;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Beat 1 brackets & connecting curve to 24.2h baseline callout
    if (b1Vis > 0.01) {
      const br95 = easeOutCubic(invLerp(0.18, 0.36, u1)) * b1Vis;
      const br5 = easeOutCubic(invLerp(0.38, 0.56, u1)) * b1Vis;

      // Upper 95% bracket
      drawBracket(ctx, 1004, DOT_FIELD_Y0 - 6, DOT_FIELD_Y0 + DOT_FIELD_H - 36, COLORS.slate, br95 * 0.75, 14);
      // Lower 5% golden sliver bracket
      drawBracket(ctx, 1004, DOT_FIELD_Y0 + DOT_FIELD_H - 20, DOT_FIELD_Y0 + DOT_FIELD_H + 10, COLORS.gold, br5 * 0.95, 16);

      // Subtle glowing highlight line along the golden sliver
      if (br5 > 0.01) {
        ctx.save();
        ctx.globalAlpha = br5 * 0.85;
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 1.8;
        ctx.shadowColor = hexToRgba(COLORS.gold, 0.6);
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(1004, DOT_FIELD_Y0 + DOT_FIELD_H - 5);
        ctx.bezierCurveTo(1055, DOT_FIELD_Y0 + DOT_FIELD_H - 5, 1055, 705, 1105, 705);
        ctx.stroke();

        ctx.fillStyle = COLORS.gold;
        ctx.beginPath();
        ctx.arc(1105, 705, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Beat 2 subtle bottom hairline above the Romanization morphing example
    const morphAlpha = easeOutCubic(invLerp(0.56, 0.72, u2)) * b2Vis;
    if (morphAlpha > 0.01) {
      ctx.save();
      ctx.translate(0, funnelShiftY);
      const lineW = 1020 * easeOutCubic(invLerp(0.56, 0.76, u2));
      const lx0 = (WIDTH - lineW) / 2;
      const lg = ctx.createLinearGradient(lx0, 804, lx0 + lineW, 804);
      lg.addColorStop(0, 'rgba(240,246,252,0)');
      lg.addColorStop(0.2, hexToRgba(COLORS.blue, 0.25 * morphAlpha));
      lg.addColorStop(0.8, hexToRgba(COLORS.blue, 0.25 * morphAlpha));
      lg.addColorStop(1, 'rgba(240,246,252,0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lx0, 804);
      ctx.lineTo(lx0 + lineW, 804);
      ctx.stroke();
      ctx.restore();
    }
  }

  // =========================================================================
  // CANVAS LAYER: BEAT 3 — TWO MINIMAL TAKEAWAY VISUALS
  // =========================================================================
  if (b3Vis > 0.005) {
    ctx.save();
    ctx.globalAlpha = b3Vis;

    // Subtle vertical center divider hairline
    const divGrad = ctx.createLinearGradient(960, 210, 960, 860);
    divGrad.addColorStop(0, 'rgba(240,246,252,0)');
    divGrad.addColorStop(0.2, 'rgba(240,246,252,0.10)');
    divGrad.addColorStop(0.8, 'rgba(240,246,252,0.10)');
    divGrad.addColorStop(1, 'rgba(240,246,252,0)');
    ctx.strokeStyle = divGrad;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(960, 210);
    ctx.lineTo(960, 860);
    ctx.stroke();

    // --- LEFT: Minimal Bar Chart (1.1% -> 0.3% severe Bhojpuri breakdowns) ---
    const axisY = 720;
    const baseBarX = 245;
    const oursBarX = 515;
    const barW = 148;
    const maxBarH = 290; // represents 1.1%
    const oursTargetH = maxBarH * (0.3 / 1.1); // exact proportion (~79px)

    const barIn = easeOutCubic(invLerp(0.0, 0.28, u3));
    const shrinkProg = easeInOutCubic(invLerp(0.18, 0.56, u3));
    const baseH = maxBarH * barIn;
    const oursH = lerp(maxBarH, oursTargetH, shrinkProg) * barIn;

    // Clean baseline axis
    ctx.strokeStyle = 'rgba(240, 246, 252, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(160, axisY);
    ctx.lineTo(765, axisY);
    ctx.stroke();

    // Baseline slate bar (1.1%)
    if (baseH > 1) {
      ctx.fillStyle = hexToRgba(COLORS.slate, 0.85);
      roundRect(ctx, baseBarX, axisY - baseH, barW, baseH, 8);
      ctx.fill();
    }

    // Ours green bar (0.3%)
    if (oursH > 1) {
      ctx.save();
      ctx.fillStyle = COLORS.green;
      ctx.shadowColor = hexToRgba(COLORS.green, 0.45);
      ctx.shadowBlur = 18;
      roundRect(ctx, oursBarX, axisY - oursH, barW, oursH, 8);
      ctx.fill();
      ctx.restore();
    }

    // Graceful curved arrow showing ~4x reduction from top of 1.1% bar to 0.3% bar
    const arcProg = easeOutCubic(invLerp(0.45, 0.72, u3));
    if (arcProg > 0.01) {
      ctx.save();
      ctx.globalAlpha = b3Vis * arcProg;
      const sx = baseBarX + barW + 18;
      const sy = axisY - maxBarH + 18;
      const ex = oursBarX + barW / 2;
      const ey = axisY - oursTargetH - 58;
      ctx.strokeStyle = COLORS.green;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + ex) / 2 + 45, sy - 10, ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small crisp arrowhead
      ctx.fillStyle = COLORS.green;
      ctx.beginPath();
      ctx.moveTo(ex, ey + 6);
      ctx.lineTo(ex - 6, ey - 6);
      ctx.lineTo(ex + 6, ey - 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // --- RIGHT: Expanding Constellation of Golden Speaker Nodes ---
    const cx = 1435;
    const cy = 530;
    const expand = easeOutQuart(invLerp(0.05, 0.68, u3));

    // Soft golden radial aura behind constellation
    const aura = ctx.createRadialGradient(cx, cy, 15, cx, cy, 310 * Math.max(0.2, expand));
    aura.addColorStop(0, hexToRgba(COLORS.gold, 0.14 * b3Vis));
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(cx - 340, cy - 300, 680, 600);

    // Constellation edges
    ctx.save();
    for (const [i, j, dist] of DONOR_EDGES) {
      const a = DONOR_NODES[i];
      const b = DONOR_NODES[j];
      const eVis = easeOutCubic(invLerp(Math.max(a.delay, b.delay), Math.max(a.delay, b.delay) + 0.35, u3));
      if (eVis <= 0.01) continue;
      const ax = cx + a.dx * expand + Math.sin(t * 0.9 + a.phase) * 3;
      const ay = cy + a.dy * expand + Math.cos(t * 0.8 + a.phase) * 3;
      const bx = cx + b.dx * expand + Math.sin(t * 0.9 + b.phase) * 3;
      const by = cy + b.dy * expand + Math.cos(t * 0.8 + b.phase) * 3;
      ctx.strokeStyle = hexToRgba(COLORS.gold, (1 - dist / 112) * 0.26 * eVis * b3Vis);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // Golden speaker nodes
    for (const n of DONOR_NODES) {
      const nVis = easeOutCubic(invLerp(n.delay, n.delay + 0.3, u3));
      if (nVis <= 0.01) continue;
      const nx = cx + n.dx * expand + Math.sin(t * 0.9 + n.phase) * 3;
      const ny = cy + n.dy * expand + Math.cos(t * 0.8 + n.phase) * 3;
      const pulse = 1 + 0.12 * Math.sin(t * 2.2 + n.phase);

      ctx.globalAlpha = nVis * b3Vis;
      ctx.fillStyle = hexToRgba(COLORS.gold, 0.18);
      ctx.beginPath();
      ctx.arc(nx, ny, n.r * 2.5 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.gold;
      ctx.shadowColor = hexToRgba(COLORS.gold, 0.75);
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(nx, ny, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // HTML TYPOGRAPHY OVERLAY
  // =========================================================================
  let b1HTML = '';
  if (b1Vis > 0.01) {
    const titleA = easeOutCubic(invLerp(0.0, 0.18, u1)) * b1Vis;
    const lbl95A = easeOutCubic(invLerp(0.20, 0.38, u1)) * b1Vis;
    const calloutA = easeOutCubic(invLerp(0.42, 0.62, u1)) * b1Vis;

    b1HTML = `
      <!-- Top-left corpus total -->
      <div style="
        position:absolute; left:${DOT_FIELD_X0}px; top:136px;
        opacity:${titleA.toFixed(4)};
        font-family:${FONTS.sans};
        display:flex; align-items:baseline; gap:20px;
      ">
        <span style="
          font-family:${FONTS.mono}; font-size:56px; font-weight:700;
          color:${COLORS.text}; letter-spacing:-0.02em;
        ">489.9 h</span>
        <span style="font-size:22px; font-weight:400; color:${COLORS.textMuted};">
          287,492 clips · raw Vaani Bhojpuri
        </span>
      </div>

      <!-- 95% untranscribed callout -->
      <div style="
        position:absolute; left:1036px; top:395px; width:780px;
        opacity:${lbl95A.toFixed(4)};
        font-family:${FONTS.sans};
      ">
        <div style="font-size:32px; font-weight:600; color:${COLORS.slate};">
          95% untranscribed
        </div>
        <div style="margin-top:8px; font-size:21px; font-weight:400; color:${COLORS.textMuted};">
          465 hours unused by the standard recipe
        </div>
      </div>

      <!-- Bottom 5% golden sliver label -->
      <div style="
        position:absolute; left:${DOT_FIELD_X0}px; top:${DOT_FIELD_Y0 + DOT_FIELD_H + 26}px;
        opacity:${calloutA.toFixed(4)};
        font-family:${FONTS.sans}; font-size:21px; font-weight:500;
        color:${COLORS.gold}; letter-spacing:0.03em;
      ">▲ 5% human transcribed</div>

      <!-- Right-side PS 7-step baseline recipe callout -->
      <div style="
        position:absolute; left:1126px; top:608px; width:700px;
        opacity:${calloutA.toFixed(4)};
        font-family:${FONTS.sans};
      ">
        <div style="
          font-size:21px; font-weight:600; letter-spacing:0.15em;
          text-transform:uppercase; color:${COLORS.gold};
        ">PS 7-step baseline recipe</div>
        <div style="
          margin-top:8px; display:flex; align-items:baseline; gap:18px;
        ">
          <span style="
            font-family:${FONTS.mono}; font-size:66px; font-weight:700;
            color:${COLORS.gold};
            text-shadow:0 0 26px ${hexToRgba(COLORS.gold, 0.35)};
          ">24.2 h</span>
          <span style="font-size:22px; font-weight:400; color:${COLORS.text};">
            14,249 pairs
          </span>
        </div>
        <div style="margin-top:6px; font-size:22px; color:${COLORS.textMuted};">
          Keeps only the human-transcribed sliver — leaving 465 hours unused
        </div>
      </div>
    `;
  }

  let b2HTML = '';
  if (b2Vis > 0.01) {
    const funnelShiftY = -48 * trans23;

    // Live animated hour counter synchronized with the 4 filter gates
    const lidDrop = 71.0 * easeInOutCubic(invLerp(GATES[0].actStart, GATES[0].actEnd + 0.04, u2));
    const silDrop = 10.5 * easeInOutCubic(invLerp(GATES[1].actStart, GATES[1].actEnd + 0.04, u2));
    const asrDrop = 32.0 * easeInOutCubic(invLerp(GATES[2].actStart, GATES[2].actEnd + 0.04, u2));
    const lexTrim = 2.1 * easeInOutCubic(invLerp(GATES[3].actStart, GATES[3].actEnd + 0.04, u2));
    const liveHours = Math.max(374.3, 489.9 - lidDrop - silDrop - asrDrop - lexTrim);
    const settled = easeOutCubic(invLerp(0.68, 0.80, u2));

    const gateLabelsHTML = GATES.map((g, idx) => {
      const gAct = easeOutCubic(invLerp(g.actStart - 0.04, g.actEnd, u2));
      const op = lerp(0.32, 1.0, gAct) * b2Vis;
      return `
        <div style="
          position:absolute;
          left:${g.x - 135}px; top:${144 + funnelShiftY}px; width:270px;
          text-align:center;
          opacity:${op.toFixed(4)};
          font-family:${FONTS.sans};
        ">
          <div style="
            font-family:${FONTS.mono}; font-size:16px; font-weight:600;
            letter-spacing:0.12em; text-transform:uppercase;
            color:${g.color};
          ">Gate ${idx + 1}</div>
          <div style="
            margin-top:4px; font-size:21px; font-weight:600;
            color:${COLORS.text};
          ">${g.label}</div>
          <div style="
            margin-top:3px; font-size:21px; font-weight:400;
            color:${COLORS.textMuted};
          ">${g.sub}</div>
          <div style="
            margin-top:6px; font-family:${FONTS.mono}; font-size:23px; font-weight:600;
            color:${g.color};
          ">${g.drop}</div>
        </div>
      `;
    }).join('');

    const werCalloutA = easeOutCubic(invLerp(0.48, 0.62, u2)) * b2Vis;
    const morphA = easeOutCubic(invLerp(0.58, 0.74, u2)) * b2Vis;

    b2HTML = `
      <!-- Left input label -->
      <div style="
        position:absolute; left:64px; top:${244 + funnelShiftY}px;
        opacity:${b2Vis.toFixed(4)};
        font-family:${FONTS.mono};
      ">
        <div style="font-size:17px; color:${COLORS.textMuted}; letter-spacing:0.1em; text-transform:uppercase;">Raw</div>
        <div style="font-size:28px; font-weight:700; color:${COLORS.text};">489.9 h</div>
      </div>

      <!-- Four gate labels above the vertical filter lines -->
      ${gateLabelsHTML}

      <!-- Gate 3 inline micro-callout -->
      <div style="
        position:absolute; left:745px; top:${708 + funnelShiftY}px; width:460px;
        text-align:center;
        opacity:${werCalloutA.toFixed(4)};
        font-family:${FONTS.sans}; font-size:21px; color:${COLORS.textMuted};
      ">
        Held-out light WER:
        <span style="font-family:${FONTS.mono}; color:${COLORS.slate}; margin-left:6px;">0.341</span>
        <span style="color:${COLORS.textDim}; margin:0 6px;">→</span>
        <span style="font-family:${FONTS.mono}; font-weight:600; color:${COLORS.green};">0.301</span>
      </div>

      <!-- Right-side live animated hour counter -->
      <div style="
        position:absolute; left:1516px; top:${382 + funnelShiftY}px; width:340px;
        opacity:${b2Vis.toFixed(4)};
        font-family:${FONTS.sans};
      ">
        <div style="
          font-size:17px; font-weight:600; letter-spacing:0.15em;
          text-transform:uppercase;
          color:${settled > 0.5 ? COLORS.green : COLORS.textMuted};
        ">Clean training pool</div>
        <div style="
          margin-top:6px;
          font-family:${FONTS.mono}; font-size:66px; font-weight:700;
          letter-spacing:-0.02em;
          color:${settled > 0.4 ? COLORS.green : COLORS.text};
          text-shadow:0 0 28px ${hexToRgba(COLORS.green, 0.42 * settled)};
        ">${liveHours.toFixed(1)} h</div>
        <div style="
          margin-top:8px; font-size:23px; font-weight:500;
          color:${COLORS.text};
          opacity:${settled.toFixed(4)};
        ">202,497 pairs</div>
        <div style="
          margin-top:4px; font-family:${FONTS.mono}; font-size:22px; font-weight:700;
          color:${COLORS.green};
          opacity:${settled.toFixed(4)};
        ">15× baseline</div>
      </div>

      <!-- Live Romanization Lexicon morphing example below the funnel -->
      <div style="
        position:absolute; left:64px; right:64px; top:${840 + funnelShiftY}px;
        text-align:center;
        opacity:${morphA.toFixed(4)};
        font-family:${FONTS.sans};
      ">
        <div style="
          display:inline-flex; align-items:baseline; gap:24px;
          font-size:34px; line-height:1.35;
        ">
          <span style="font-family:${FONTS.deva}; color:${COLORS.textMuted};">
            <span style="color:${COLORS.orange};">टेबल</span> और <span style="color:${COLORS.orange};">कैश काउंटर</span>
          </span>
          <span style="color:${COLORS.blue}; font-size:28px;">→</span>
          <span style="font-family:${FONTS.sans}; color:${COLORS.text}; font-weight:500;">
            <span style="color:${COLORS.blue}; font-weight:600; text-shadow:0 0 18px ${hexToRgba(COLORS.blue, 0.4)};">table</span>
            <span style="font-family:${FONTS.deva}; margin:0 8px;">और</span>
            <span style="color:${COLORS.blue}; font-weight:600; text-shadow:0 0 18px ${hexToRgba(COLORS.blue, 0.4)};">cash counter</span>
          </span>
        </div>
        <div style="
          margin-top:14px; font-size:21px; color:${COLORS.textMuted};
        ">
          In-pool CER:
          <span style="font-family:${FONTS.mono}; color:${COLORS.slate}; margin-left:6px;">0.217</span>
          <span style="color:${COLORS.textDim}; margin:0 6px;">→</span>
          <span style="font-family:${FONTS.mono}; font-weight:600; color:${COLORS.green};">0.139</span>
        </div>
      </div>
    `;
  }

  let b3HTML = '';
  if (b3Vis > 0.01) {
    const shrinkProg = easeInOutCubic(invLerp(0.18, 0.56, u3));
    const livePct = lerp(1.1, 0.3, shrinkProg);
    const barIn = easeOutCubic(invLerp(0.0, 0.28, u3));
    const maxBarH = 290;
    const oursH = lerp(maxBarH, maxBarH * (0.3 / 1.1), shrinkProg) * barIn;
    const badgeA = easeOutCubic(invLerp(0.48, 0.72, u3)) * b3Vis;
    const rightTextA = easeOutCubic(invLerp(0.28, 0.62, u3)) * b3Vis;

    b3HTML = `
      <!-- Left takeaway: Severe Bhojpuri breakdown reduction -->
      <div style="
        position:absolute; left:130px; top:200px; width:760px;
        opacity:${b3Vis.toFixed(4)};
        font-family:${FONTS.sans};
      ">
        <div style="
          font-size:21px; font-weight:600; letter-spacing:0.15em;
          text-transform:uppercase; color:${COLORS.green};
        ">Severe Bhojpuri breakdowns</div>
        <div style="margin-top:8px; font-size:21px; color:${COLORS.textMuted};">
          Whisper CER &gt; 0.5 · 360 v4b items
        </div>
      </div>

      <!-- Bar values -->
      <div style="
        position:absolute; left:245px; top:${720 - maxBarH * barIn - 52}px; width:148px;
        text-align:center;
        opacity:${(b3Vis * barIn).toFixed(4)};
        font-family:${FONTS.mono}; font-size:36px; font-weight:700;
        color:${COLORS.slate};
      ">1.1%</div>

      <div style="
        position:absolute; left:515px; top:${720 - oursH - 52}px; width:148px;
        text-align:center;
        opacity:${(b3Vis * barIn).toFixed(4)};
        font-family:${FONTS.mono}; font-size:38px; font-weight:700;
        color:${COLORS.green};
        text-shadow:0 0 20px ${hexToRgba(COLORS.green, 0.45)};
      ">${livePct.toFixed(1)}%</div>

      <!-- ~4x fewer callout -->
      <div style="
        position:absolute; left:498px; top:432px; width:200px;
        text-align:center;
        opacity:${badgeA.toFixed(4)};
        font-family:${FONTS.mono}; font-size:24px; font-weight:700;
        color:${COLORS.green};
      ">~4× fewer</div>

      <!-- Bar x-axis labels -->
      <div style="
        position:absolute; left:245px; top:742px; width:148px;
        text-align:center; opacity:${b3Vis.toFixed(4)};
        font-family:${FONTS.sans}; font-size:23px; color:${COLORS.textMuted};
      ">Baseline<div style="font-size:21px; color:${COLORS.slate}; margin-top:3px;">24.2 h</div></div>

      <div style="
        position:absolute; left:515px; top:742px; width:148px;
        text-align:center; opacity:${b3Vis.toFixed(4)};
        font-family:${FONTS.sans}; font-size:23px; font-weight:600; color:${COLORS.text};
      ">Ours<div style="font-size:21px; color:${COLORS.green}; margin-top:3px;">374.3 h</div></div>

      <!-- Right takeaway: Rich native Bhojpuri donor bank -->
      <div style="
        position:absolute; left:1050px; top:200px; width:780px;
        opacity:${b3Vis.toFixed(4)};
        font-family:${FONTS.sans};
      ">
        <div style="
          font-size:21px; font-weight:600; letter-spacing:0.15em;
          text-transform:uppercase; color:${COLORS.gold};
        ">Speaker diversity unlocked</div>
        <div style="margin-top:8px; font-size:21px; color:${COLORS.textMuted};">
          202,497 clean native utterances across speakers
        </div>
      </div>

      <div style="
        position:absolute; left:1050px; top:796px; width:770px;
        text-align:center;
        opacity:${rightTextA.toFixed(4)};
        font-family:${FONTS.sans};
      ">
        <span style="
          font-size:26px; font-weight:600; color:${COLORS.gold};
          text-shadow:0 0 20px ${hexToRgba(COLORS.gold, 0.3)};
        ">Rich native Bhojpuri donor bank</span>
        <span style="
          margin-left:14px; font-family:${FONTS.mono}; font-size:23px; font-weight:600;
          color:${COLORS.blue};
        ">→ Part 2</span>
      </div>
    `;
  }

  ov.innerHTML = `
    ${headerHTML('Part 1', 'Data from almost nothing')}
    ${b1HTML}
    ${b2HTML}
    ${b3HTML}
  `;
}
