// Scene 3: Part 3 — Code-mixed voice agent frontend + Live Demos + Proof + Fun Fact
// 3Blue1Brown-grade 1920x1080 animated scene for Team 8511 (Inter-IIT Track 1)

import {
  WIDTH,
  HEIGHT,
  COLORS,
  FONTS,
  clamp,
  lerp,
  invLerp,
  easeOutCubic,
  easeInOutCubic,
  easeOutQuart,
  prog,
  hexToRgba,
} from '../config/theme.mjs';
import {
  drawBackdrop,
  drawWaveform,
  drawSineWave,
  drawVoiceRing,
  roundRect,
  headerHTML,
  karaokeHTML,
} from './common.mjs';

const DEFAULT_BEATS = {
  b1: { start: 0.3, end: 15.0 },
  b2: { start: 15.4, end: 30.0 },
  intro_a_base: { start: 30.4, end: 33.8 },
  clip_a_base: { start: 34.1, end: 47.81 },
  intro_a_ours: { start: 48.2, end: 49.8 },
  clip_a_ours: { start: 50.1, end: 62.45 },
  intro_b_base: { start: 62.9, end: 65.8 },
  clip_b_base: { start: 66.1, end: 75.4 },
  intro_b_ours: { start: 75.8, end: 77.4 },
  clip_b_ours: { start: 77.7, end: 85.7 },
  clip_c_ours: { start: 86.75, end: 88.85 },
  proof: { start: 89.6, end: 95.3 },
  funfact: { start: 95.7, end: 101.5 },
};

const HI_BASE_WORDS = [
  'डॉक्टर', 'मीरा', 'ने', 'आपको', 'पैरासिटामोल', 'फाइव', 'हंड्रेड', 'मिलीग्राम',
  'दिन', 'में', 'तीन', 'बार,', 'खाने', 'के', 'आधे', 'घंटे', 'बाद', 'लेने', 'को',
  'कहा', 'है,', 'पांच', 'दिन', 'तक।', 'बुखार',
  'वन', 'हंड्रेड', 'एंड', 'फिफ्टीन',
  'डिग्री', 'फारेनहाइट', 'से', 'ज्यादा', 'हो', 'तो', 'तुरंत', 'क्लिनिक', 'आएं।',
];

const HI_OURS_WORDS = [
  'Doctor', 'मीरा', 'ने', 'आपको', 'Paracetamol',
  'पाँच', 'सौ', 'मिलीग्राम',
  'दिन', 'में', 'तीन', 'बार,', 'खाने', 'के',
  'आधा',
  'घंटे', 'बाद', 'लेने', 'को', 'कहा', 'है,', 'पाँच', 'दिन', 'तक।', 'बुखार',
  'साढ़े', 'एक', 'सौ', 'एक', 'डिग्री', 'फ़ारेनहाइट',
  'से', 'ज़्यादा', 'हो', 'तो', 'तुरंत', 'clinic', 'आयें',
];

const TA_BASE_WORDS = [
  'இரண்டு', 'மூன்று', 'ஐந்து', 'எட்டு', 'பூஜ்ஜியம்', 'மூன்று', 'ஏழு', 'ஆறு',
  'நான்கு', 'ஒன்று', 'இரண்டு', 'எட்டு',
  'என்ற', 'வங்கி', 'கணக்கு', 'எண்ணிற்கு', 'இரண்டாயிரம்', 'ரூபாய்', 'பணம்', 'வந்து', 'சேர்ந்தது.',
];

function beatAlpha(t, start, end, fadeIn = 0.45, fadeOut = 0.35) {
  if (t < start - 0.05 || t > end + 0.05) return 0;
  const aIn = fadeIn > 0 ? easeOutCubic(invLerp(start, start + fadeIn, t)) : 1;
  const aOut = fadeOut > 0 ? 1 - easeInOutCubic(invLerp(end - fadeOut, end, t)) : 1;
  return clamp(Math.min(aIn, aOut));
}

function drawHairline(ctx, x1, y1, x2, y2, alpha = 0.14) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.strokeStyle = `rgba(240, 246, 252, ${alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawStopwatch(ctx, cx, cy, r, fillFrac, alpha, t) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);

  // Subtle tick marks
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2 - Math.PI / 2;
    const major = i % 9 === 0;
    const r1 = r - (major ? 14 : 9);
    const r2 = r - 3;
    ctx.strokeStyle = major ? 'rgba(240,246,252,0.28)' : 'rgba(240,246,252,0.10)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
    ctx.stroke();
  }

  // Base track
  ctx.strokeStyle = 'rgba(240, 246, 252, 0.10)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.stroke();

  // Animated red/orange progress arc
  const startAng = -Math.PI / 2;
  const sweep = clamp(fillFrac) * Math.PI * 2 * 0.92;
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.shadowColor = hexToRgba(COLORS.red, 0.55);
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, startAng, startAng + sweep);
  ctx.stroke();

  // Sweeping hand
  const handAng = startAng + sweep;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(handAng) * (r - 18), cy + Math.sin(handAng) * (r - 18));
  ctx.stroke();

  // Center pivot
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.red;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Subtle top crown
  ctx.strokeStyle = 'rgba(240,246,252,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - r - 18);
  ctx.lineTo(cx + 12, cy - r - 18);
  ctx.stroke();

  ctx.restore();
}

// Beat 1 look. 'plain' = flat, editorial styling (no glows, pills, pulsing, all-caps kickers);
// 'original' = the first neon version. Flip this one line to revert.
const BEAT1_STYLE = 'plain';

function renderBeat1(ctx, ov, t, b) {
  return BEAT1_STYLE === 'plain' ? renderBeat1Plain(ctx, ov, t, b) : renderBeat1Original(ctx, ov, t, b);
}

function renderBeat1Plain(ctx, ov, t, b) {
  const a = beatAlpha(t, b.start, b.end, 0.5, 0.4);
  if (a <= 0.005) return '';

  const lt = t - b.start;
  const pQuote = prog(lt, 0.0, 0.85);
  const pCols = prog(lt, 0.9, 1.0);
  const pBottom = prog(lt, 2.0, 0.9);
  const pBar = prog(lt, 2.2, 3.6, easeInOutCubic);
  const pDigits = prog(lt, 3.1, 1.1);
  const pLoss = prog(lt, 4.3, 0.9);

  const INK = '#E6EDF3';
  const MUTED = '#8B949E';
  const NUM = '#E3B341';   // muted amber for written numbers
  const ERR = '#E5534B';   // muted red for the failure

  drawHairline(ctx, 960, 262, 960, 440, 0.10 * a * pCols);
  drawHairline(ctx, 108, 492, 1812, 492, 0.10 * a * pBottom);

  // Flat latency bar: 0 -> 2,564 ms on a 3 s scale (no glow, no clock face)
  const barX = 108, barY = 742, barW = 700, barH = 10;
  if (pBottom > 0.01) {
    ctx.save();
    ctx.globalAlpha = a * pBottom;
    ctx.fillStyle = 'rgba(240,246,252,0.08)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = ERR;
    ctx.fillRect(barX, barY, barW * (2564 / 3000) * pBar, barH);
    ctx.fillStyle = 'rgba(240,246,252,0.25)';
    for (const s of [0, 1, 2, 3]) ctx.fillRect(barX + (barW * s) / 3 - 0.5, barY + barH + 4, 1, 6);
    ctx.restore();
  }
  const msVal = Math.round(lerp(0, 2564, pBar)).toLocaleString('en-US');

  const written = ['0', '0', '0', '0', '0', '0', '0', '0', '0', '9'];
  const spoken = ['0', '0', '0', '0', '0', '0', '0', '0', '', '9'];
  const cell = (d, color, border) =>
    `<span style="display:inline-flex; align-items:center; justify-content:center; width:46px; height:50px; border-radius:4px; font-family:${FONTS.sans}; font-variant-numeric:tabular-nums; font-size:28px; font-weight:500; color:${color}; border:1px solid ${border};">${d}</span>`;
  const writtenRow = written.map((d) => cell(d, INK, 'rgba(240,246,252,0.12)')).join('');
  const spokenRow = spoken
    .map((d, i) => (i === 8
      ? cell('', ERR, hexToRgba(ERR, 0.25 + 0.6 * pLoss)).replace('border:1px solid', 'border:1px dashed')
      : cell(d, MUTED, 'rgba(240,246,252,0.08)')))
    .join('');

  const num = (s) => `<span style="color:${NUM}; font-variant-numeric:tabular-nums; font-weight:500;">${s}</span>`;
  const label = (s, color = MUTED) =>
    `<div style="font-size:21px; font-weight:500; color:${color}; margin-bottom:16px;">${s}</div>`;

  return `
    <div style="position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans}; color:${INK};">
      <!-- Top: the reply as written -->
      <div style="
        position:absolute; top:112px; left:108px; right:108px; text-align:center;
        opacity:${pQuote}; transform:translateY(${(1 - pQuote) * 10}px);
      ">
        <div style="font-size:21px; color:${MUTED}; margin-bottom:14px;">A reply the agent has to speak</div>
        <div style="font-size:40px; font-weight:400; line-height:1.35;">
          Aapne ${num('0000000009')} PIN set kiya hai; ${num('₹9,09,090.09')} aur ${num('101.5°F')}
        </div>
      </div>

      <!-- Left column -->
      <div style="position:absolute; top:262px; left:108px; width:800px; opacity:${pCols};">
        ${label('Context needs a model', '#A5A0D6')}
        <div style="display:grid; grid-template-columns:auto 1fr; column-gap:24px; row-gap:12px; font-size:24px; line-height:1.35;">
          <span style="font-weight:600;">the</span><span style="color:${MUTED};">English, or Hindi <span style="font-family:${FONTS.deva}; color:${INK};">थे</span>?</span>
          <span style="font-weight:600;">Dr.</span><span style="color:${MUTED};">Doctor, or debit?</span>
          ${num('0000000009')}<span style="color:${MUTED};">A PIN, or a quantity?</span>
        </div>
      </div>

      <!-- Right column -->
      <div style="position:absolute; top:262px; left:1012px; width:800px; opacity:${pCols};">
        ${label('Arithmetic belongs to code', '#7FB685')}
        <div style="font-size:25px; line-height:1.55;">
          Once it is tagged as a PIN, ${num('0000000009')} has exactly one reading: nine zeros, then nine.
        </div>
        <div style="margin-top:14px; font-size:22px; color:${MUTED};">
          The rule always gives the same answer.
        </div>
      </div>

      <!-- Bottom heading -->
      <div style="position:absolute; top:526px; left:108px; right:108px; opacity:${pBottom};">
        <div style="font-size:21px; font-weight:500; color:${MUTED};">
          Baseline: Sarvam-M (24B LLM, Appendix C) rewrites the whole reply
        </div>
      </div>

      <!-- Left: latency -->
      <div style="position:absolute; top:610px; left:108px; width:760px; opacity:${pBottom};">
        <div style="font-size:64px; font-weight:600; font-variant-numeric:tabular-nums; line-height:1.05; color:${INK};">
          ${msVal}<span style="font-size:32px; font-weight:400; color:${MUTED}; margin-left:10px;">ms</span>
        </div>
      </div>
      <div style="position:absolute; top:770px; left:108px; width:760px; opacity:${pBottom};
        display:flex; justify-content:space-between; width:700px; font-size:21px; color:${MUTED};">
        <span>0 s</span><span>1 s</span><span>2 s</span><span>3 s</span>
      </div>
      <div style="position:absolute; top:810px; left:108px; width:760px; opacity:${pBottom};
        font-size:23px; color:${MUTED}; line-height:1.5;">
        Median wait before the caller hears anything (p90: 5,063 ms).
      </div>

      <!-- Right: digit alignment -->
      <div style="position:absolute; top:606px; left:980px; width:832px; opacity:${pDigits};">
        <div style="font-size:23px; color:${MUTED}; margin-bottom:10px;">Written PIN</div>
        <div style="display:flex; gap:6px; margin-bottom:26px;">${writtenRow}</div>
        <div style="font-size:23px; color:${MUTED}; margin-bottom:10px;">What Sarvam-M said</div>
        <div style="display:flex; gap:6px;">${spokenRow}</div>
        <div style="margin-top:20px; font-size:23px; color:${ERR}; opacity:${pLoss};">
          One zero is missing, and nothing flags it.
        </div>
      </div>
    </div>
  `;
}

function renderBeat1Original(ctx, ov, t, b) {
  const a = beatAlpha(t, b.start, b.end, 0.5, 0.4);
  if (a <= 0.005) return '';

  const lt = t - b.start;
  const pQuote = prog(lt, 0.0, 0.85);
  const pCols = prog(lt, 0.9, 1.0);
  const pBottom = prog(lt, 2.0, 0.9);
  const pClock = prog(lt, 2.2, 3.6, easeOutQuart);
  const pDigits = prog(lt, 3.1, 1.1);
  const pLoss = prog(lt, 4.3, 0.9);

  // Canvas hairlines & stopwatch
  drawHairline(ctx, 960, 256, 960, 444, 0.14 * a * pCols);
  drawHairline(ctx, 108, 492, 1812, 492, 0.12 * a * pBottom);
  drawStopwatch(ctx, 218, 756, 86, pClock, a * pBottom, t);

  const msVal = Math.round(lerp(0, 2564, pClock)).toLocaleString('en-US');

  // 10-digit alignment cells
  const writtenDigits = ['0', '0', '0', '0', '0', '0', '0', '0', '0', '9'];
  const sarvamDigits = ['0', '0', '0', '0', '0', '0', '0', '0', '×', '9'];

  const cellStyle = (color, bg = 'transparent', border = 'transparent', extra = '') =>
    `display:inline-flex; align-items:center; justify-content:center; width:48px; height:52px; border-radius:8px; font-family:${FONTS.mono}; font-size:30px; font-weight:600; color:${color}; background:${bg}; border:1px solid ${border}; ${extra}`;

  const writtenRow = writtenDigits
    .map((d, i) =>
      `<span style="${cellStyle(i === 9 ? COLORS.gold : COLORS.text, 'rgba(240,246,252,0.03)', 'rgba(240,246,252,0.08)')}">${d}</span>`
    )
    .join('');

  const sarvamRow = sarvamDigits
    .map((d, i) => {
      if (i === 8) {
        const pulse = 0.72 + 0.28 * Math.sin(t * 5.2);
        return `<span style="${cellStyle(
          COLORS.red,
          hexToRgba(COLORS.red, 0.18 * pLoss),
          hexToRgba(COLORS.red, 0.75 * pLoss * pulse),
          `box-shadow: 0 0 ${Math.round(18 * pLoss)}px ${hexToRgba(COLORS.red, 0.42 * pLoss)};`
        )}">${d}</span>`;
      }
      return `<span style="${cellStyle(
        i === 9 ? COLORS.gold : COLORS.textMuted,
        'rgba(240,246,252,0.02)',
        'rgba(240,246,252,0.06)'
      )}">${d}</span>`;
    })
    .join('');

  return `
    <div style="position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans};">
      <!-- Top bilingual reply -->
      <div style="
        position:absolute; top:104px; left:108px; right:108px; text-align:center;
        opacity:${pQuote}; transform:translateY(${(1 - pQuote) * 14}px);
      ">
        <div style="font-size:16px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase; color:${COLORS.textMuted}; margin-bottom:14px;">
          LIVE BILINGUAL AGENT REPLY
        </div>
        <div style="font-size:38px; font-weight:400; color:${COLORS.text}; letter-spacing:-0.01em; line-height:1.35;">
          Aapne
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-weight:600; background:${COLORS.goldSoft}; padding:2px 10px; border-radius:7px;">0000000009</span>
          PIN set kiya hai;
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-weight:600; background:${COLORS.goldSoft}; padding:2px 10px; border-radius:7px;">₹9,09,090.09</span>
          aur
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-weight:600; background:${COLORS.goldSoft}; padding:2px 10px; border-radius:7px;">101.5°F</span>
        </div>
      </div>

      <!-- Two clean columns separated by hairline -->
      <div style="
        position:absolute; top:256px; left:108px; width:800px;
        opacity:${pCols}; transform:translateY(${(1 - pCols) * 12}px);
      ">
        <div style="font-size:17px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase; color:${COLORS.violet}; margin-bottom:18px;">
          Context — needs a model
        </div>
        <div style="display:flex; flex-direction:column; gap:14px; font-size:24px; color:${COLORS.text}; line-height:1.35;">
          <div>
            <span style="font-family:${FONTS.mono}; color:${COLORS.violet}; font-weight:600;">the</span>
            <span style="color:${COLORS.textDim}; margin:0 10px;">→</span>
            English or Hindi <span style="font-family:${FONTS.deva}; color:${COLORS.orange}; font-weight:600;">थे</span>?
          </div>
          <div>
            <span style="font-family:${FONTS.mono}; color:${COLORS.violet}; font-weight:600;">Dr.</span>
            <span style="color:${COLORS.textDim}; margin:0 10px;">→</span>
            Doctor or Debit?
          </div>
          <div>
            <span style="font-family:${FONTS.mono}; color:${COLORS.gold}; font-weight:600;">0000000009</span>
            <span style="color:${COLORS.textDim}; margin:0 10px;">→</span>
            PIN or quantity?
          </div>
        </div>
      </div>

      <div style="
        position:absolute; top:256px; left:1012px; width:800px;
        opacity:${pCols}; transform:translateY(${(1 - pCols) * 12}px);
      ">
        <div style="font-size:17px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase; color:${COLORS.green}; margin-bottom:18px;">
          Arithmetic — belongs to code
        </div>
        <div style="font-size:25px; color:${COLORS.text}; line-height:1.55;">
          Once tagged as a PIN,
          <span style="font-family:${FONTS.mono}; color:${COLORS.gold}; font-weight:600;">0000000009</span>
          has <span style="color:${COLORS.green}; font-weight:600;">one exact reading</span>:
          nine zeros, then nine.
        </div>
        <div style="margin-top:16px; font-family:${FONTS.mono}; font-size:21px; color:${COLORS.textMuted};">
          zero × 9 · nine &nbsp;·&nbsp; deterministic, zero token drift
        </div>
      </div>

      <!-- Bottom half: Sarvam-M baseline failure -->
      <div style="
        position:absolute; top:522px; left:108px; right:108px;
        opacity:${pBottom};
      ">
        <div style="font-size:17px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase; color:${COLORS.slate};">
          Sarvam-M (24B LLM · Appendix C) — forced to rewrite the whole reply
        </div>
      </div>

      <!-- Left: Stopwatch readout -->
      <div style="
        position:absolute; top:660px; left:350px; width:560px;
        opacity:${pBottom};
      ">
        <div style="
          font-family:${FONTS.mono}; font-size:66px; font-weight:700; color:${COLORS.red};
          letter-spacing:-0.02em; line-height:1.05;
          text-shadow: 0 0 28px ${hexToRgba(COLORS.red, 0.32)};
        ">${msVal} ms</div>
        <div style="margin-top:12px; font-family:${FONTS.mono}; font-size:21px; color:${COLORS.textMuted};">
          median whole reply &nbsp;·&nbsp; p90 5,063 ms
        </div>
        <div style="margin-top:18px; font-size:23px; font-style:italic; color:${COLORS.text}; opacity:0.9;">
          “dead air before the voice can start”
        </div>
      </div>

      <!-- Right: Digit alignment -->
      <div style="
        position:absolute; top:606px; left:980px; width:832px;
        opacity:${pDigits}; transform:translateY(${(1 - pDigits) * 12}px);
      ">
        <div style="font-size:21px; font-weight:500; color:${COLORS.textMuted}; margin-bottom:10px; display:flex; justify-content:space-between; width:560px;">
          <span>Written PIN</span>
          <span style="font-family:${FONTS.mono}; color:${COLORS.textDim};">9 zeros + 9</span>
        </div>
        <div style="display:flex; gap:8px; margin-bottom:24px;">
          ${writtenRow}
        </div>

        <div style="font-size:21px; font-weight:500; color:${COLORS.textMuted}; margin-bottom:10px; display:flex; justify-content:space-between; width:560px;">
          <span>Sarvam-M spoken output</span>
          <span style="font-family:${FONTS.mono}; color:${COLORS.red}; opacity:${pLoss};">8 zeros + 9</span>
        </div>
        <div style="display:flex; gap:8px;">
          ${sarvamRow}
        </div>

        <div style="
          margin-top:22px; display:inline-flex; align-items:center; gap:10px;
          opacity:${pLoss};
          padding:7px 14px; border-radius:8px;
          background:${COLORS.redSoft}; border:1px solid ${hexToRgba(COLORS.red, 0.45)};
          font-size:21px; font-weight:600; color:${COLORS.red};
        ">
          <span>✕</span>
          <span>Silent digit loss — 1 zero dropped mid-PIN</span>
        </div>
      </div>
    </div>
  `;
}

function renderBeat2(ctx, ov, t, b) {
  const a = beatAlpha(t, b.start, b.end, 0.45, 0.4);
  if (a <= 0.005) return '';

  const lt = t - b.start;
  // reveals follow the narration (fractions of the line, so a tempo change keeps them in sync):
  // "A lightweight MuRIL tagger" ~17%, "Deterministic rules" ~49%, "grammar-locked fallback" ~69%,
  // "...ready in just twenty milliseconds" (the spoken "twenty") ~93%
  const D = b.end - b.start;
  const pInput = prog(lt, 0.0, 0.8);
  const pStep1 = prog(lt, 0.7, 0.9);
  const pStep2 = prog(lt, 0.17 * D, 1.0);
  const pStep3 = prog(lt, 0.485 * D, 1.2);
  const pBars = prog(lt, 0.68 * D, 0.14 * D, easeOutQuart);   // Sarvam-M bar counts up to 2,564 ms
  const t20 = 0.928 * D;                                       // the spoken "twenty"

  // Canvas divider + latency race bars
  drawHairline(ctx, 96, 568, 1824, 568, 0.12 * a * pStep3);

  const barX = 430;
  const maxBarW = 1140; // represents 2,564 ms
  const barAlpha = a * prog(lt, 0.66 * D, 0.6);

  if (barAlpha > 0.005) {
    ctx.save();
    ctx.globalAlpha = barAlpha;

    // Sarvam-M bar (2,564 ms)
    const baseY = 696;
    const baseH = 38;
    const baseW = Math.max(4, maxBarW * pBars);
    const baseGrad = ctx.createLinearGradient(barX, baseY, barX + baseW, baseY);
    baseGrad.addColorStop(0, '#3B434E');
    baseGrad.addColorStop(1, '#6E7681');
    ctx.fillStyle = baseGrad;
    roundRect(ctx, barX, baseY, baseW, baseH, 8);
    ctx.fill();

    // Our frontend bar (20 ms)
    const oursY = 816;
    const oursH = 38;
    const oursFullW = Math.max(10, (20 / 2564) * maxBarW);
    const oursW = Math.max(4, oursFullW * prog(lt, t20 - 0.15, 0.4, easeOutCubic));
    ctx.fillStyle = COLORS.green;
    ctx.shadowColor = hexToRgba(COLORS.green, 0.65);
    ctx.shadowBlur = 18;
    roundRect(ctx, barX, oursY, oursW, oursH, 5);
    ctx.fill();

    ctx.restore();
  }

  const tokens = [
    {
      written: 'Paracetamol',
      tag: 'en',
      tagColor: COLORS.violet,
      spoken: 'Paracetamol',
      spokenFont: FONTS.sans,
      spokenColor: COLORS.violet,
      isSpan: false,
      w: 250,
    },
    {
      written: '500 mg',
      tag: 'MEASURE',
      tagColor: COLORS.gold,
      spoken: 'पाँच सौ मिलीग्राम',
      spokenFont: FONTS.deva,
      spokenColor: COLORS.green,
      isSpan: true,
      w: 290,
    },
    {
      written: '1/2',
      tag: 'FRACTION',
      tagColor: COLORS.gold,
      spoken: 'आधा',
      spokenFont: FONTS.deva,
      spokenColor: COLORS.green,
      isSpan: true,
      w: 170,
    },
    {
      written: 'ghante',
      tag: 'hi',
      tagColor: COLORS.orange,
      spoken: 'घंटे',
      spokenFont: FONTS.deva,
      spokenColor: COLORS.textMuted,
      isSpan: false,
      w: 170,
    },
    {
      written: '101.5°F',
      tag: 'MEASURE',
      tagColor: COLORS.gold,
      spoken: 'साढ़े एक सौ एक डिग्री फ़ारेनहाइट',
      spokenFont: FONTS.deva,
      spokenColor: COLORS.green,
      isSpan: true,
      w: 490,
    },
  ];

  const tokenCols = tokens
    .map((tk) => {
      const pillBg = hexToRgba(tk.tagColor, 0.15);
      const pillBorder = hexToRgba(tk.tagColor, 0.45);
      return `
        <div style="display:flex; flex-direction:column; align-items:center; min-width:${tk.w}px;">
          <!-- Floating MuRIL tag pill -->
          <div style="
            height:30px; display:flex; align-items:center; justify-content:center;
            opacity:${pStep2}; transform:translateY(${(1 - pStep2) * 10}px);
            margin-bottom:14px;
          ">
            <span style="
              font-family:${FONTS.mono}; font-size:16px; font-weight:600; letter-spacing:0.08em;
              color:${tk.tagColor}; background:${pillBg}; border:1px solid ${pillBorder};
              padding:4px 11px; border-radius:999px;
            ">${tk.tag}</span>
          </div>

          <!-- Written span -->
          <div style="
            font-family:${tk.isSpan ? FONTS.mono : FONTS.sans};
            font-size:40px; font-weight:${tk.isSpan ? 600 : 400};
            color:${tk.isSpan ? COLORS.gold : COLORS.text};
            opacity:${lerp(1, 0.55, pStep3 * 0.7)};
            line-height:1.25;
            padding-bottom:12px;
            border-bottom:2px solid ${tk.isSpan ? hexToRgba(COLORS.gold, 0.35 * pStep2) : 'transparent'};
          ">${tk.written}</div>

          <!-- Downward morph indicator -->
          <div style="
            height:28px; display:flex; align-items:center; justify-content:center;
            color:${tk.isSpan ? COLORS.green : COLORS.textDim}; font-size:21px;
            opacity:${pStep3 * 0.85};
          ">↓</div>

          <!-- Exact spoken output -->
          <div style="
            font-family:${tk.spokenFont}; font-size:${tk.isSpan ? 29 : 25}px;
            font-weight:${tk.isSpan ? 600 : 400}; color:${tk.spokenColor};
            opacity:${pStep3}; transform:translateY(${(1 - pStep3) * 10}px);
            line-height:1.45; text-align:center; white-space:nowrap;
          ">${tk.spoken}</div>
        </div>
      `;
    })
    .join('');

  const sarvamMs = Math.round(lerp(0, 2564, pBars)).toLocaleString('en-US');

  return `
    <div style="position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans};">
      <!-- Eyebrow -->
      <div style="
        position:absolute; top:104px; left:96px; right:96px; text-align:center;
        opacity:${pInput};
      ">
        <div style="font-size:16px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase; color:${COLORS.blue};">
          OUR FRONTEND — TRANSFORMED IN PLACE
        </div>
      </div>

      <!-- In-place token transformation stage -->
      <div style="
        position:absolute; top:154px; left:88px; right:88px;
        display:flex; justify-content:center; align-items:flex-start; gap:36px;
        opacity:${pInput};
      ">
        ${tokenCols}
      </div>

      <!-- Clean 3-step inline summary strip (no heavy boxes) -->
      <div style="
        position:absolute; top:420px; left:96px; right:96px;
        display:grid; grid-template-columns:1fr 1fr 1.25fr; gap:44px;
      ">
        <div style="opacity:${pStep1}; border-left:2px solid ${COLORS.blue}; padding-left:18px;">
          <div style="font-size:23px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:${COLORS.blue}; margin-bottom:8px;">
            1 · Sanitizer
          </div>
          <div style="font-size:24px; color:${COLORS.textMuted}; line-height:1.4;">
            Strips markdown & chat noise
            <span style="font-family:${FONTS.mono}; color:${COLORS.text}; font-weight:600;">46.4% → 92.7%</span>
            <span style="color:${COLORS.textDim};"> (perturbed)</span>
          </div>
        </div>

        <div style="opacity:${pStep2}; border-left:2px solid ${COLORS.violet}; padding-left:18px;">
          <div style="font-size:23px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:${COLORS.violet}; margin-bottom:8px;">
            2 · MuRIL-large + LoRA Tagger
          </div>
          <div style="font-size:24px; color:${COLORS.textMuted}; line-height:1.4;">
            Tags language & span type —
            <span style="color:${COLORS.text}; font-style:italic;">never writes a digit</span>
          </div>
        </div>

        <div style="opacity:${pStep3}; border-left:2px solid ${COLORS.green}; padding-left:18px;">
          <div style="font-size:23px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; color:${COLORS.green}; margin-bottom:8px;">
            3 · Starlark Rule Book + Grammar-Locked Fallback
          </div>
          <div style="font-size:24px; color:${COLORS.textMuted}; line-height:1.4;">
            Deterministic rules expand every span;
            <span style="color:${COLORS.text};">Gemma 4 E4B</span> only if unparsed
          </div>
        </div>
      </div>

      <!-- Bottom Latency Comparison Labels -->
      <div style="position:absolute; top:602px; left:96px; right:96px; opacity:${barAlpha};">
        <div style="font-size:17px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase; color:${COLORS.textMuted};">
          MEDIAN END-TO-END LATENCY · SINGLE A100
        </div>
      </div>

      <!-- Row 1: Sarvam-M -->
      <div style="position:absolute; top:688px; left:96px; width:310px; opacity:${barAlpha};">
        <div style="font-size:23px; font-weight:500; color:${COLORS.textMuted};">Sarvam-M (24B LLM)</div>
        <div style="font-size:21px; color:${COLORS.textDim}; margin-top:4px;">50 test replies</div>
      </div>
      <div style="
        position:absolute; top:694px; left:1596px; opacity:${barAlpha};
        font-family:${FONTS.mono}; font-size:32px; font-weight:600; color:${COLORS.textMuted};
      ">${sarvamMs} ms</div>

      <!-- Row 2: Our frontend -->
      <div style="position:absolute; top:808px; left:96px; width:310px; opacity:${barAlpha};">
        <div style="font-size:24px; font-weight:600; color:${COLORS.text};">Our frontend</div>
        <div style="font-size:21px; color:${COLORS.textMuted}; margin-top:4px;">50 end-term replies</div>
      </div>
      <div style="
        position:absolute; top:808px; left:464px; opacity:${barAlpha * prog(lt, t20 - 0.1, 0.3)};
        transform:scale(${lerp(0.85, 1, prog(lt, t20 - 0.1, 0.45, easeOutCubic))}); transform-origin:left center;
        display:flex; align-items:baseline; gap:18px;
      ">
        <span style="
          font-family:${FONTS.mono}; font-size:40px; font-weight:700; color:${COLORS.green};
          text-shadow: 0 0 20px ${hexToRgba(COLORS.green, 0.4)};
        ">20 ms</span>
        <span style="
          font-family:${FONTS.mono}; font-size:23px; font-weight:600; color:${COLORS.green};
          background:${COLORS.greenSoft}; border:1px solid ${hexToRgba(COLORS.green, 0.4)};
          padding:4px 12px; border-radius:999px;
        ">different 50-reply sets</span>
      </div>
    </div>
  `;
}

function renderDemoA(ctx, ov, t, beats, clipsData) {
  const start = beats.intro_a_base.start;
  const end = beats.clip_a_ours.end;
  const a = beatAlpha(t, start, end, 0.4, 0.4);
  if (a <= 0.005) return '';

  const baseStart = beats.clip_a_base.start;
  const baseEnd = beats.clip_a_base.end;
  const oursStart = beats.clip_a_ours.start;
  const oursEnd = beats.clip_a_ours.end;

  const baseProg = t < baseStart ? 0 : t >= baseEnd ? 1 : invLerp(baseStart, baseEnd, t);
  const oursProg = t < oursStart ? 0 : t >= oursEnd ? 1 : invLerp(oursStart, oursEnd, t);

  const inBasePhase = t < beats.intro_a_ours.start;
  const baseLaneOp = inBasePhase ? 1 : 0.36;
  const oursLaneOp = inBasePhase ? 0.24 : 1;

  // Draw waveforms on canvas
  const baseBars = clipsData?.s4_A_base?.bars || [];
  const oursBars = clipsData?.s4_A_ours?.bars || [];
  drawWaveform(ctx, baseBars, 88, 326, 1744, 68, baseProg, COLORS.red, 'rgba(139,148,158,0.22)', a * baseLaneOp);
  drawWaveform(ctx, oursBars, 88, 690, 1744, 68, oursProg, COLORS.blue, 'rgba(139,148,158,0.22)', a * oursLaneOp);

  // Subtle horizontal separator between lanes
  drawHairline(ctx, 88, 616, 1832, 616, 0.10 * a);

  // Killer visual payoff at ~62% through clip_a_base
  const errReveal = easeOutCubic(invLerp(0.60, 0.68, baseProg));
  const errPulse = 0.78 + 0.22 * Math.sin(t * 7.0);

  if (errReveal > 0.01 && inBasePhase) {
    // Subtle red diagnostic glow centered behind the callout pill
    ctx.save();
    const g = ctx.createRadialGradient(440, 518, 16, 440, 518, 360);
    g.addColorStop(0, hexToRgba(COLORS.red, 0.14 * errReveal * errPulse * a));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(60, 440, 760, 150);
    ctx.restore();
  }

  // Karaoke text for Sarvam-M (indices 25..28 = वन हंड्रेड एंड फिफ्टीन)
  const baseHighlights = {};
  for (const idx of [25, 26, 27, 28]) {
    baseHighlights[idx] = { color: COLORS.red, alwaysShow: baseProg >= 0.62 };
  }
  const baseTextHTML = karaokeHTML(HI_BASE_WORDS, baseProg, {
    font: FONTS.deva,
    fontSize: 28,
    activeColor: COLORS.text,
    pastColor: '#C9D1D9',
    futureColor: 'rgba(139,148,158,0.34)',
    highlights: baseHighlights,
  });

  // Karaoke text for Ours
  const oursHighlights = {};
  for (const idx of [5, 6, 7, 14, 25, 26, 27, 28, 29, 30]) {
    oursHighlights[idx] = { color: COLORS.green, alwaysShow: oursProg >= 0.12 };
  }
  const oursTextHTML = karaokeHTML(HI_OURS_WORDS, oursProg, {
    font: FONTS.deva,
    fontSize: 28,
    activeColor: COLORS.text,
    pastColor: '#C9D1D9',
    futureColor: 'rgba(139,148,158,0.34)',
    highlights: oursHighlights,
  });

  // Verified green chips for Ours lane
  const chips = [
    { lhs: '500 mg', rhs: 'पाँच सौ मिलीग्राम', at: 0.12 },
    { lhs: '1/2', rhs: 'आधा', at: 0.34 },
    { lhs: '101.5°F', rhs: 'साढ़े एक सौ एक डिग्री फ़ारेनहाइट', at: 0.50 },
  ];
  const chipsHTML = chips
    .map((c) => {
      const lit = easeOutCubic(invLerp(c.at - 0.05, c.at + 0.06, oursProg));
      const op = lerp(0.32, 1.0, lit);
      return `
        <div style="
          display:inline-flex; align-items:center; gap:10px;
          padding:8px 16px; border-radius:999px;
          background:${hexToRgba(COLORS.green, lerp(0.05, 0.16, lit))};
          border:1px solid ${hexToRgba(COLORS.green, lerp(0.18, 0.55, lit))};
          opacity:${op};
        ">
          <span style="font-family:${FONTS.mono}; font-size:23px; font-weight:600; color:${COLORS.gold};">${c.lhs}</span>
          <span style="color:${COLORS.textDim}; font-size:21px;">→</span>
          <span style="font-family:${FONTS.deva}; font-size:23px; font-weight:600; color:${COLORS.green};">${c.rhs}</span>
          <span style="color:${COLORS.green}; font-weight:700; font-size:23px;">✓</span>
        </div>
      `;
    })
    .join('');

  const baseStatus =
    t >= baseStart && t <= baseEnd
      ? `<span style="font-family:${FONTS.mono}; font-size:16px; font-weight:600; color:${COLORS.red}; background:${COLORS.redSoft}; padding:3px 10px; border-radius:999px; letter-spacing:0.08em;">PLAYING</span>`
      : t > baseEnd
        ? `<span style="font-family:${FONTS.mono}; font-size:16px; color:${COLORS.textDim};">PLAYED</span>`
        : `<span style="font-family:${FONTS.mono}; font-size:16px; color:${COLORS.textMuted};">UP NEXT</span>`;

  const oursStatus =
    t >= oursStart && t <= oursEnd
      ? `<span style="font-family:${FONTS.mono}; font-size:16px; font-weight:600; color:${COLORS.blue}; background:${COLORS.blueSoft}; padding:3px 10px; border-radius:999px; letter-spacing:0.08em;">PLAYING</span>`
      : t >= beats.intro_a_ours.start && t < oursStart
        ? `<span style="font-family:${FONTS.mono}; font-size:16px; color:${COLORS.blue};">UP NEXT</span>`
        : '';

  return `
    <div style="position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans};">
      <!-- Top spotlight strip -->
      <div style="position:absolute; top:102px; left:88px; right:88px;">
        <div style="font-size:16px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase; color:${COLORS.gold}; margin-bottom:10px;">
          HINDI-ENGLISH &nbsp;·&nbsp; MEDICAL PRESCRIPTION
        </div>
        <div style="
          border-left:3px solid ${COLORS.gold}; padding-left:20px;
          font-size:26px; font-weight:400; color:${COLORS.text}; line-height:1.48;
        ">
          Doctor Meera ne aapko Paracetamol
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-weight:600; background:${COLORS.goldSoft}; padding:1px 8px; border-radius:6px;">500 mg</span>
          din mein 3 baar, khane ke
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-weight:600; background:${COLORS.goldSoft}; padding:1px 8px; border-radius:6px;">1/2</span>
          ghante baad lene ko kaha hai, 5 din tak. Bukhaar
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-weight:600; background:${COLORS.goldSoft}; padding:1px 8px; border-radius:6px;">101.5°F</span>
          se zyada ho to turant clinic aayein
        </div>
      </div>

      <!-- Lane 1: Sarvam-M -->
      <div style="position:absolute; top:276px; left:88px; right:88px; opacity:${baseLaneOp};">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:14px;">
            <span style="font-size:21px; font-weight:600; color:${COLORS.text};">Sarvam-M (24B LLM)</span>
            ${baseStatus}
          </div>
          <span style="font-family:${FONTS.mono}; font-size:21px; color:${COLORS.textMuted};">2,564 ms median</span>
        </div>

        <div style="margin-top:104px; line-height:1.62;">
          ${baseTextHTML}
        </div>

        <!-- Red diagnostic callout at ~65% -->
        <div style="
          margin-top:18px; opacity:${errReveal};
          transform:translateY(${(1 - errReveal) * 8}px);
          display:inline-flex; align-items:center; gap:16px;
          padding:9px 20px; border-radius:10px;
          background:${hexToRgba(COLORS.red, 0.16 * errPulse)};
          border:1px solid ${hexToRgba(COLORS.red, 0.72 * errPulse)};
          box-shadow: 0 0 24px ${hexToRgba(COLORS.red, 0.28 * errPulse)};
        ">
          <span style="font-size:23px; color:${COLORS.textMuted};">
            Written: <span style="font-family:${FONTS.mono}; color:${COLORS.gold}; font-weight:600;">101.5°F</span>
          </span>
          <span style="color:${COLORS.red}; font-size:24px; font-weight:700;">→</span>
          <span style="font-size:24px; font-weight:700; color:${COLORS.red};">
            Sarvam-M said: <span style="font-family:${FONTS.mono};">115°F</span>
          </span>
          <span style="font-size:23px; font-style:italic; color:${COLORS.text}; opacity:0.88;">
            (hallucinated fever threshold!)
          </span>
        </div>
      </div>

      <!-- Lane 2: Our frontend -->
      <div style="position:absolute; top:640px; left:88px; right:88px; opacity:${oursLaneOp};">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:14px;">
            <span style="font-size:21px; font-weight:600; color:${COLORS.blue};">Our frontend · same Part 2 voice</span>
            ${oursStatus}
          </div>
          <span style="font-family:${FONTS.mono}; font-size:21px; color:${COLORS.green};">20 ms median</span>
        </div>

        <div style="margin-top:104px; line-height:1.62;">
          ${oursTextHTML}
        </div>

        <!-- Green verified chips -->
        <div style="margin-top:20px; display:flex; flex-wrap:wrap; gap:14px; align-items:center;">
          ${chipsHTML}
        </div>
      </div>
    </div>
  `;
}

function renderDemoB(ctx, ov, t, beats, clipsData) {
  const start = beats.intro_b_base.start;
  const end = beats.clip_b_ours.end;
  const a = beatAlpha(t, start, end, 0.4, 0.4);
  if (a <= 0.005) return '';

  const baseStart = beats.clip_b_base.start;
  const baseEnd = beats.clip_b_base.end;
  const oursStart = beats.clip_b_ours.start;
  const oursEnd = beats.clip_b_ours.end;

  const baseProg = t < baseStart ? 0 : t >= baseEnd ? 1 : invLerp(baseStart, baseEnd, t);
  const oursProg = t < oursStart ? 0 : t >= oursEnd ? 1 : invLerp(oursStart, oursEnd, t);

  const inBasePhase = t < beats.intro_b_ours.start;
  const baseLaneOp = inBasePhase ? 1 : 0.34;
  const oursLaneOp = inBasePhase ? 0.24 : 1;

  // Waveforms
  const baseBars = clipsData?.s4_B_base?.bars || [];
  const oursBars = clipsData?.s4_B_ours?.bars || [];
  drawWaveform(ctx, baseBars, 88, 304, 1744, 68, baseProg, COLORS.orange, 'rgba(139,148,158,0.22)', a * baseLaneOp);
  drawWaveform(ctx, oursBars, 88, 668, 1744, 68, oursProg, COLORS.blue, 'rgba(139,148,158,0.22)', a * oursLaneOp);

  drawHairline(ctx, 88, 594, 1832, 594, 0.10 * a);

  // Sarvam-M Tamil karaoke (index 4 = பூஜ்ஜியம்)
  const baseHighlights = {
    4: { color: COLORS.red, alwaysShow: baseProg >= 0.18 },
  };
  const baseTextHTML = karaokeHTML(TA_BASE_WORDS, baseProg, {
    font: FONTS.tamil,
    fontSize: 28,
    activeColor: COLORS.text,
    pastColor: '#C9D1D9',
    futureColor: 'rgba(139,148,158,0.34)',
    highlights: baseHighlights,
  });

  const zeroNoteOp = easeOutCubic(invLerp(0.16, 0.28, baseProg));

  // Animated 4-digit split for Ours lane
  const splitProg = easeOutCubic(invLerp(beats.intro_b_ours.start, oursStart + 0.6, t));
  const chunkGap = Math.round(lerp(4, 34, splitProg));

  const chunks = [
    { digits: '2358', words: 'two three five eight', startP: 0.0, endP: 0.22 },
    { digits: '0376', words: 'zero three seven six', startP: 0.20, endP: 0.42 },
    { digits: '4128', words: 'four one two eight', startP: 0.40, endP: 0.62 },
  ];

  const chunksHTML = chunks
    .map((ch) => {
      const isActive = oursProg >= ch.startP && oursProg < ch.endP;
      const isPast = oursProg >= ch.endP;
      const activeGlow = isActive ? `box-shadow: 0 0 24px ${hexToRgba(COLORS.blue, 0.35)};` : '';
      const borderColor = isActive
        ? hexToRgba(COLORS.blue, 0.85)
        : isPast
          ? hexToRgba(COLORS.green, 0.55)
          : hexToRgba(COLORS.blue, 0.28);
      const digitColor = isActive ? '#FFFFFF' : isPast ? COLORS.green : COLORS.blue;
      return `
        <div style="
          display:flex; flex-direction:column; align-items:center;
          padding:12px 24px; border-radius:12px;
          background:${isActive ? COLORS.blueSoft : isPast ? hexToRgba(COLORS.green, 0.08) : 'rgba(240,246,252,0.03)'};
          border:1px solid ${borderColor};
          ${activeGlow}
        ">
          <span style="font-family:${FONTS.mono}; font-size:36px; font-weight:700; letter-spacing:0.12em; color:${digitColor};">${ch.digits}</span>
          <span style="font-family:${FONTS.sans}; font-size:22px; color:${isActive || isPast ? COLORS.text : COLORS.textMuted}; margin-top:6px;">${ch.words}</span>
        </div>
      `;
    })
    .join(`<span style="color:${COLORS.textDim}; font-size:26px; align-self:center; opacity:${splitProg};">·</span>`);

  const moneyLit = easeOutCubic(invLerp(0.58, 0.72, oursProg));

  const baseStatus =
    t >= baseStart && t <= baseEnd
      ? `<span style="font-family:${FONTS.mono}; font-size:16px; font-weight:600; color:${COLORS.orange}; background:rgba(255,171,64,0.16); padding:3px 10px; border-radius:999px; letter-spacing:0.08em;">PLAYING</span>`
      : t > baseEnd
        ? `<span style="font-family:${FONTS.mono}; font-size:16px; color:${COLORS.textDim};">PLAYED</span>`
        : `<span style="font-family:${FONTS.mono}; font-size:16px; color:${COLORS.textMuted};">UP NEXT</span>`;

  const oursStatus =
    t >= oursStart && t <= oursEnd
      ? `<span style="font-family:${FONTS.mono}; font-size:16px; font-weight:600; color:${COLORS.blue}; background:${COLORS.blueSoft}; padding:3px 10px; border-radius:999px; letter-spacing:0.08em;">PLAYING</span>`
      : t >= beats.intro_b_ours.start && t < oursStart
        ? `<span style="font-family:${FONTS.mono}; font-size:16px; color:${COLORS.blue};">UP NEXT</span>`
        : '';

  return `
    <div style="position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans};">
      <!-- Top spotlight strip -->
      <div style="position:absolute; top:102px; left:88px; right:88px;">
        <div style="font-size:16px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase; color:${COLORS.gold}; margin-bottom:10px;">
          TAMIL-ENGLISH &nbsp;·&nbsp; BANK ALERT
        </div>
        <div style="
          border-left:3px solid ${COLORS.gold}; padding-left:20px;
          font-family:${FONTS.tamil}; font-size:29px; font-weight:400; color:${COLORS.text}; line-height:1.55;
        ">
          <span style="color:${COLORS.gold}; font-family:${FONTS.mono}; font-weight:600; background:${COLORS.goldSoft}; padding:2px 10px; border-radius:6px;">235803764128</span>
          என்ற வங்கி கணக்கு எண்ணிற்கு
          <span style="color:${COLORS.gold}; font-weight:600; background:${COLORS.goldSoft}; padding:2px 10px; border-radius:6px;">2000 ரூபாய்</span>
          பணம் வந்து சேர்ந்தது.
        </div>
      </div>

      <!-- Lane 1: Sarvam-M -->
      <div style="position:absolute; top:254px; left:88px; right:88px; opacity:${baseLaneOp};">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:14px;">
            <span style="font-size:21px; font-weight:600; color:${COLORS.text};">Sarvam-M (24B LLM)</span>
            ${baseStatus}
          </div>
          <span style="font-family:${FONTS.mono}; font-size:21px; color:${COLORS.textMuted};">12 Tamil digits · unbroken flat block</span>
        </div>

        <div style="margin-top:104px; line-height:1.68;">
          ${baseTextHTML}
        </div>

        <div style="
          margin-top:16px; opacity:${zeroNoteOp};
          display:inline-flex; align-items:center; gap:12px;
          padding:8px 16px; border-radius:9px;
          background:rgba(255,171,64,0.12); border:1px solid ${hexToRgba(COLORS.orange, 0.45)};
          font-size:22px; color:${COLORS.orange};
        ">
          <span style="font-family:${FONTS.tamil}; font-weight:700; color:${COLORS.red};">பூஜ்ஜியம்</span>
          <span style="color:${COLORS.text}; opacity:0.9;">— zero blurs in continuous Tamil speech <span style="color:${COLORS.textMuted};">(ASR hears 11 digits)</span></span>
        </div>
      </div>

      <!-- Lane 2: Our frontend -->
      <div style="position:absolute; top:618px; left:88px; right:88px; opacity:${oursLaneOp};">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:14px;">
            <span style="font-size:21px; font-weight:600; color:${COLORS.blue};">Our frontend · same Part 2 voice</span>
            ${oursStatus}
          </div>
          <span style="font-family:${FONTS.mono}; font-size:21px; color:${COLORS.green};">chunked in groups of 4</span>
        </div>

        <!-- Luminous 4-digit chunks + money chip -->
        <div style="
          margin-top:108px; display:flex; align-items:center; justify-content:flex-start; gap:${chunkGap}px; flex-wrap:nowrap;
        ">
          ${chunksHTML}
          <div style="
            margin-left:20px; display:inline-flex; align-items:center; gap:10px;
            padding:12px 20px; border-radius:12px;
            background:${hexToRgba(COLORS.green, lerp(0.08, 0.16, moneyLit))};
            border:1px solid ${hexToRgba(COLORS.green, lerp(0.30, 0.65, moneyLit))};
          ">
            <span style="font-family:${FONTS.tamil}; font-size:24px; font-weight:600; color:${COLORS.green};">இரண்டாயிரம் ரூபாய்</span>
            <span style="color:${COLORS.green}; font-weight:700; font-size:23px;">✓</span>
          </div>
        </div>

        <!-- Subtle green callout -->
        <div style="
          margin-top:24px; display:inline-flex; align-items:center; gap:10px;
          font-size:22px; color:${COLORS.textMuted};
        ">
          <span style="color:${COLORS.green}; font-weight:700;">●</span>
          <span>
            English digit grouping:
            <span style="font-family:${FONTS.mono}; font-weight:700; color:${COLORS.green};">+21.8 pts</span>
            heard code/phone accuracy <span style="color:${COLORS.textDim};">(dev-R)</span>
          </span>
        </div>
      </div>
    </div>
  `;
}

// Demo C: "What still fails": end-term Hindi-English reply where 4'10" (feet/inches)
// is read as "चार और दस" by our frontend. Visual window spans the pads around clip_c_ours.
function demoCWindow(beats) {
  if (gridFirst(beats)) return { start: gridRareTimes(beats).d1 - 0.3, end: beats.clip_c_ours.end + 1.1 };  // fades in as the dive ends
  return { start: beats.clip_b_ours.end + 0.12, end: beats.clip_c_ours.end + (BRIDGE_TRANSITION ? 1.3 : 1.1) };
}

function downsampleBars(bars, n) {
  if (!bars.length) return bars;
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = Math.floor((i * bars.length) / n);
    const e = Math.max(s + 1, Math.floor(((i + 1) * bars.length) / n));
    let m = 0;
    for (let k = s; k < e; k++) m = Math.max(m, bars[k]);
    out.push(m);
  }
  return out;
}

function renderDemoC(ctx, ov, t, beats, clipsData) {
  const w = demoCWindow(beats);
  const a = beatAlpha(t, w.start, w.end, 0.4, 0.35);
  if (a <= 0.005) return '';

  const cs = beats.clip_c_ours.start;
  const ce = beats.clip_c_ours.end;
  const p = t < cs ? 0 : t >= ce ? 1 : invLerp(cs, ce, t);

  const bars = downsampleBars(clipsData?.s5_ours?.bars || [], 40);
  drawWaveform(ctx, bars, 119, 646, 339, 76, p, COLORS.blue, hexToRgba(COLORS.blue, 0.26), a);

  const outA = easeOutCubic(invLerp(cs - 0.25, cs + 0.3, t));
  const outY = (1 - outA) * 10;
  // Failure reveal once "चार और दस" has been heard (~70% into the clip)
  const errA = easeOutCubic(invLerp(cs + 0.7 * (ce - cs), cs + 0.7 * (ce - cs) + 0.35, t));
  const footA = easeOutCubic(invLerp(ce + 0.2, ce + 0.6, t));
  const errColor = errA > 0.5 ? COLORS.red : COLORS.text;

  return `
    <div style="position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans};">
      <!-- Source reply -->
      <div style="
        position:absolute; left:676px; top:156px; width:1131px; text-align:center;
        font-size:22px; color:${COLORS.textMuted};
      ">Hindi-English reply, end-term set</div>
      <div style="
        position:absolute; left:676px; top:208px; width:1131px; height:161px;
        display:flex; align-items:center; justify-content:center;
        background:${COLORS.surface}; border:2px solid rgba(240,246,252,0.42); border-radius:24px;
        font-size:58px; font-weight:500; color:${COLORS.text}; word-spacing:0.22em;
      ">
        Form mein height&nbsp;<span style="color:${COLORS.gold};">4'10"</span>&nbsp;bhariye;
      </div>

      <!-- Ours lane -->
      <div style="
        position:absolute; left:240px; top:563px;
        font-size:35px; font-weight:700; color:${COLORS.green};
      ">Ours</div>
      <div style="
        position:absolute; left:590px; top:548px;
        opacity:${outA}; transform:translateY(${outY}px);
        font-family:${FONTS.sans}; font-size:50px; font-weight:500; color:${COLORS.text};
        word-spacing:0.22em; white-space:nowrap;
      ">Form <span style="font-family:${FONTS.deva};">में</span> height <span style="
          position:relative; display:inline-block; font-family:${FONTS.deva}; color:${errColor};
          border-bottom:3px solid ${hexToRgba(COLORS.red, errA)}; line-height:1.15;
        "><span style="
            position:absolute; left:50%; top:-58px; transform:translateX(-50%) scale(${lerp(0.6, 1, errA)});
            opacity:${errA}; font-family:${FONTS.sans}; font-size:46px; font-weight:700; color:${COLORS.red};
            text-shadow:0 0 18px ${hexToRgba(COLORS.red, 0.5)};
          ">✕</span>चार और दस<span style="
            position:absolute; left:50%; top:calc(100% + 14px); transform:translateX(-50%);
            opacity:${errA}; white-space:nowrap; word-spacing:normal;
            font-family:${FONTS.sans}; font-size:22px; font-weight:400; color:${COLORS.textMuted};
          ">“four and ten”: feet and inches lost</span></span> <span style="font-family:${FONTS.deva};">भरिये;</span></div>

      <!-- Same gap in Tamil-English -->
      <div style="
        position:absolute; left:0; right:0; top:800px; text-align:center;
        opacity:${footA}; font-size:24px; color:${COLORS.textMuted};
      ">Same in Tamil-English:
        <span style="font-family:${FONTS.mono}; font-weight:600; color:${COLORS.gold}; margin:0 10px;">5'2"</span>
        <span style="color:${COLORS.textDim};">→</span>
        <span style="color:${COLORS.red}; margin-left:10px;">“five two”</span>
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------------------------------
// Bridge from the failure slide to the metrics: zoom out to the whole clean test set (511 replies,
// 93% -> ~36 tiles red), then the tiles fly into the "Clean test / Ours" bar and become it.
// The 4'10" example is from the end-term set, so the grid is NOT claimed to contain it.
// Set BRIDGE_TRANSITION = false to go back to the plain cut.
const BRIDGE_TRANSITION = true;
// 'rare'   : the grid comes BEFORE the failure slide, under "We rarely fail" (needs the 'rare' beat from assemble.py),
//            then the camera dives into one red tile, which opens into the failure slide; metrics follow with a plain fade.
// 'metrics': v7 layout, grid AFTER the failure slide, tiles fly into the Ours bar.
const BRIDGE_MODE = 'rare';
const gridFirst = (beats) => BRIDGE_TRANSITION && BRIDGE_MODE === 'rare' && !!beats.rare;
const BRIDGE = (() => {
  const N = 511, COLS = 37, STEP = 37, TILE = 28;   // ~1370 x 520 px: fills the frame
  const nRed = Math.round(N * (1 - 0.93));             // 36
  const gx0 = 960 - (COLS * STEP) / 2 + (STEP - TILE) / 2, gy0 = 290;
  let s = 851104 >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
  const red = new Set();
  while (red.size < nRed) red.add(Math.floor(rnd() * N));
  const tiles = [];
  let gi = 0, ri = 0;
  for (let i = 0; i < N; i++) {
    const col = i % COLS, row = Math.floor(i / COLS);
    const x = gx0 + col * STEP, y = gy0 + row * STEP;
    const isRed = red.has(i);
    // targets on the Ours clean bar: x 560 .. 560+0.93*1040 for green, the 7% gap after it for red
    const tx = isRed ? 1527.2 + (ri++ + 0.5) * (72.8 / nRed) : 560 + (gi++ + 0.5) * (967.2 / (N - nRed));
    tiles.push({ x, y, isRed, tx, ty: 286, dist: Math.hypot(x + TILE / 2 - 960, y + TILE / 2 - (gy0 + 7 * STEP)), delay: rnd() * 0.12 });
  }
  const maxDist = Math.max(...tiles.map((q) => q.dist));
  // the red tile the camera dives into in 'rare' mode: the one nearest the grid centre
  const focus = tiles.filter((q) => q.isRed).reduce((m, q) => (q.dist < m.dist ? q : m));
  return { tiles, TILE, maxDist, gy0, rows: Math.ceil(N / COLS), STEP, focus };
})();

function bridgeTimes(beats) {
  const ce = beats.clip_c_ours.end;
  const ts = ce + 0.9;                                  // failure slide starts fading out
  const pStart = beats.proof.start;
  const c1 = pStart + 0.55;                             // tiles land = the Ours bar is complete
  const c0 = Math.max(ts + 0.5, pStart - 0.45);         // collapse begins
  const gIn = Math.min(ts + 0.9, c0);                   // grid fully in
  return { ts, gIn, c0, c1 };
}

// 'rare' mode: grid builds before "We rarely fail", then dives into a red tile on "but here is one case"
function gridRareTimes(beats) {
  const ts = beats.clip_b_ours.end + 0.2;               // demo B has faded; tiles start cascading in
  const d0 = beats.rare.end + 0.05;                     // dive starts in the pause after "fail"
  const d1 = beats.intro_fail.start + 0.75;             // focus tile fills the screen
  return { ts, d0, d1 };
}

function renderGridRare(ctx, t, beats) {
  const { ts, d0, d1 } = gridRareTimes(beats);
  if (t < ts || t > d1 + 0.35) return '';
  const { tiles, TILE, maxDist, gy0, rows, STEP, focus } = BRIDGE;
  const tail = 1 - clamp((t - d1) / 0.3);              // full-screen red dissolves into the failure slide
  const GREEN = hexToRgba(COLORS.green, 0.85), RED = '#E5534B';
  const pd = clamp(invLerp(d0, d1, t));
  const z = Math.exp(Math.log(75) * easeInOutCubic(pd));  // zoom 1x -> 75x (a 28 px tile -> full screen), even pace in log scale
  const e = easeOutCubic(clamp(pd * 1.4));
  const fx = focus.x + TILE / 2, fy = focus.y + TILE / 2;
  const cx = lerp(fx, 960, e), cy = lerp(fy, 540, e);  // focus tile drifts to the screen centre
  ctx.save();
  for (const q of tiles) {
    const k = ts + 0.1 + 0.55 * (q.dist / maxDist);
    const appear = easeOutCubic(clamp(invLerp(k, k + 0.3, t)));
    if (appear <= 0.01) continue;
    const isF = q === focus;
    let alpha = appear * (isF ? 1 - 0.75 * clamp(invLerp(0.75, 1, pd)) : 1 - clamp(pd * 1.6));
    if (alpha <= 0.01) continue;
    const s = TILE * lerp(0.4, 1, appear) * z;
    const x = cx + (q.x + TILE / 2 - fx) * z - s / 2, y = cy + (q.y + TILE / 2 - fy) * z - s / 2;
    if (x > 1920 || y > 1080 || x + s < 0 || y + s < 0) continue;
    ctx.globalAlpha = alpha * tail;
    ctx.fillStyle = q.isRed ? RED : GREEN;
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();
  const labA = easeOutCubic(clamp(invLerp(ts + 0.2, ts + 0.6, t))) * (1 - clamp(invLerp(d0, d0 + 0.25, t)));
  return `
    <div style="position:absolute; left:0; right:0; top:${gy0 - 66}px; text-align:center; opacity:${labA};
      font-family:${FONTS.sans}; font-size:28px; color:${COLORS.textMuted};">Clean test set: 511 replies</div>
    <div style="position:absolute; left:0; right:0; top:${gy0 + rows * STEP + 22}px; text-align:center; opacity:${labA};
      font-family:${FONTS.sans}; font-size:26px; color:${COLORS.textMuted};">
      <span style="color:${COLORS.green};">■</span> read right &nbsp;&nbsp; <span style="color:#E5534B;">■</span> not</div>
  `;
}

function renderBridge(ctx, t, beats) {
  if (!BRIDGE_TRANSITION || !beats.clip_c_ours) return '';
  if (gridFirst(beats)) return renderGridRare(ctx, t, beats);
  const { ts, gIn, c0, c1 } = bridgeTimes(beats);
  if (t < ts || t > c1 + 0.2) return '';
  const { tiles, TILE, maxDist, gy0, rows, STEP } = BRIDGE;
  const GREEN = hexToRgba(COLORS.green, 0.85), RED = '#E5534B';
  const pc = easeInOutCubic(clamp(invLerp(c0, c1, t)));
  ctx.save();
  for (const q of tiles) {
    const appear = easeOutCubic(clamp(invLerp(ts + 0.1 + 0.55 * (q.dist / maxDist), ts + 0.1 + 0.55 * (q.dist / maxDist) + 0.3, t)));
    if (appear <= 0.01) continue;
    const p = easeInOutCubic(clamp(invLerp(c0 + q.delay, c1 - 0.12 + q.delay, t)));
    const w = lerp(TILE, q.isRed ? 2 : 3, p) * lerp(0.4, 1, appear);
    const h = lerp(TILE, 26, p) * lerp(0.4, 1, appear);
    const x = lerp(q.x + (TILE - w) / 2, q.tx - w / 2, p);
    const y = lerp(q.y + (TILE - h) / 2, q.ty, p);
    let alpha = appear * (q.isRed ? 1 - 0.85 * p : 1);
    if (t > c1) alpha *= 1 - clamp((t - c1) / 0.15);   // hand over to the drawn bar
    if (alpha <= 0.01) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = q.isRed ? RED : GREEN;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
  const labA = easeOutCubic(clamp(invLerp(ts + 0.2, ts + 0.6, t))) * (1 - clamp(invLerp(c0, c0 + 0.3, t)));
  return `
    <div style="position:absolute; left:0; right:0; top:${gy0 - 66}px; text-align:center; opacity:${labA};
      font-family:${FONTS.sans}; font-size:28px; color:${COLORS.textMuted};">Clean test set: 511 replies</div>
    <div style="position:absolute; left:0; right:0; top:${gy0 + rows * STEP + 22}px; text-align:center; opacity:${labA};
      font-family:${FONTS.sans}; font-size:26px; color:${COLORS.textMuted};">
      <span style="color:${COLORS.green};">■</span> read right &nbsp;&nbsp; <span style="color:#E5534B;">■</span> not</div>
  `;
}

function renderProof(ctx, ov, t, b, bridgeLand = null) {
  const a = beatAlpha(t, b.start, b.end, 0.45, 0.4);
  if (a <= 0.005) return '';

  const lt = t - b.start;
  const pHeader = prog(lt, 0.0, 0.7);
  const pBars = prog(lt, 0.35, 1.85, easeOutQuart);

  const chartX = 560;
  const chartW = 1040; // 0% -> 100%
  const chartTop = 258;
  const chartBot = 920;

  const groups = [
    {
      title: 'Clean test',
      sub: '511 replies · text',
      delta: '+26.2 pts',
      y: 286,
      bars: [
        { label: 'Ours', val: 93, color: COLORS.green, bold: true },
        { label: 'Rules-only', val: 92.1, color: '#6488B4', bold: false },
        { label: 'Sarvam-M', val: 66.8, color: COLORS.slate, bold: false },
      ],
    },
    {
      title: "Heard in Part 2's voice",
      sub: '511 replies · IndicConformer',
      delta: '+23.9 pts',
      y: 518,
      ceiling: 94.4,
      bars: [
        { label: 'Ours', val: 90.1, color: COLORS.green, bold: true },
        { label: 'Sarvam-M', val: 66.2, color: COLORS.slate, bold: false },
      ],
    },
    {
      title: 'Hand-written',
      sub: '100 replies · zero LLM overlap',
      delta: '+31.9 pts',
      y: 726,
      bars: [
        { label: 'Ours', val: 90.8, color: COLORS.green, bold: true },
        { label: 'Rules-only', val: 82.0, color: '#6488B4', bold: false },
        { label: 'Sarvam-M', val: 58.9, color: COLORS.slate, bold: false },
      ],
    },
  ];

  // Draw clean coordinate gridlines & bars on canvas
  ctx.save();
  ctx.globalAlpha = a;

  for (const pct of [0, 25, 50, 75, 100]) {
    const gx = chartX + (pct / 100) * chartW;
    ctx.strokeStyle = pct === 0 ? 'rgba(240,246,252,0.18)' : 'rgba(240,246,252,0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx, chartTop);
    ctx.lineTo(gx, chartBot);
    ctx.stroke();
  }

  // With the bridge, the Clean-test "Ours" bar is built by the flying tiles: hidden until they land, then full.
  const landed = bridgeLand == null ? null : clamp((t - bridgeLand) / 0.12);
  const barProg = (g, idx) => (landed != null && g === groups[0] && idx === 0 ? (landed > 0 ? 1 : 0) : pBars);

  for (const g of groups) {
    const rowH = 38;
    const barH = 26;
    g.bars.forEach((bar, idx) => {
      const by = g.y + idx * rowH;
      if (barProg(g, idx) === 0) return;
      const bw = Math.max(4, (bar.val / 100) * chartW * barProg(g, idx));
      ctx.fillStyle = bar.color;
      if (bar.bold) {
        ctx.shadowColor = hexToRgba(bar.color, 0.38);
        ctx.shadowBlur = 12;
      } else {
        ctx.shadowBlur = 0;
      }
      roundRect(ctx, chartX, by, bw, barH, 5);
      ctx.fill();
    });

    // Gold-text ceiling dashed marker for Heard group
    if (g.ceiling) {
      const cx = chartX + (g.ceiling / 100) * chartW;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = hexToRgba(COLORS.gold, 0.85 * pBars);
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(cx, g.y - 14);
      ctx.lineTo(cx, g.y + g.bars.length * rowH + 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();

  // Build HTML labels for crisp typography
  const groupsHTML = groups
    .map((g) => {
      const rowH = 38;
      const valueLabels = g.bars
        .map((bar, idx) => {
          const by = g.y + idx * rowH;
          const bp = barProg(g, idx);
          if (bp === 0) return '';
          const bw = (bar.val / 100) * chartW * bp;
          const valStr = (bar.val * bp).toFixed(Number.isInteger(bar.val) ? 0 : 1) + '%';
          // Place inside bar on the ceiling row so the 94.4% dashed line stays 100% unobstructed
          if (g.ceiling && idx === 0) {
            return `
              <div style="
                position:absolute; top:${by + 3}px; left:${Math.round(chartX + bw - 78)}px;
                font-family:${FONTS.mono}; font-size:21px; font-weight:700;
                color:#080B10; white-space:nowrap;
              ">${valStr}</div>
            `;
          }
          return `
            <div style="
              position:absolute; top:${by + 2}px; left:${Math.round(chartX + bw + 14)}px;
              font-family:${FONTS.mono}; font-size:${bar.bold ? 20 : 18}px;
              font-weight:${bar.bold ? 700 : 500};
              color:${bar.bold ? COLORS.green : COLORS.textMuted};
              white-space:nowrap;
            ">${valStr}</div>
          `;
        })
        .join('');

      const ceilingHTML = g.ceiling
        ? `
          <div style="
            position:absolute; top:${g.y - 36}px; left:${Math.round(chartX + (g.ceiling / 100) * chartW - 150)}px;
            width:220px; text-align:right;
            font-family:${FONTS.mono}; font-size:17px; font-weight:600; color:${COLORS.gold};
            opacity:${pBars};
          ">gold-text ceiling: 94.4%</div>
        `
        : '';

      const groupMidY = g.y + ((g.bars.length - 1) * rowH) / 2;

      return `
        <!-- Left group title -->
        <div style="position:absolute; top:${groupMidY - 18}px; left:96px; width:430px; text-align:right;">
          <div style="font-size:23px; font-weight:600; color:${COLORS.text};">${g.title}</div>
          <div style="font-size:21px; color:${COLORS.textMuted}; margin-top:4px;">${g.sub}</div>
        </div>

        ${valueLabels}
        ${ceilingHTML}

        <!-- Right delta callout -->
        <div style="
          position:absolute; top:${groupMidY - 12}px; left:1710px;
          font-family:${FONTS.mono}; font-size:26px; font-weight:700; color:${COLORS.green};
          opacity:${pBars}; white-space:nowrap;
        ">${g.delta}</div>
      `;
    })
    .join('');

  const ticksHTML = [0, 25, 50, 75, 100]
    .map(
      (pct) => `
        <div style="
          position:absolute; top:934px; left:${Math.round(chartX + (pct / 100) * chartW - 24)}px;
          width:48px; text-align:center;
          font-family:${FONTS.mono}; font-size:17px; color:${COLORS.textDim};
        ">${pct}%</div>
      `
    )
    .join('');

  return `
    <div style="position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans};">
      <!-- Title & Legend -->
      <div style="
        position:absolute; top:104px; left:96px; right:96px;
        opacity:${pHeader};
        display:flex; justify-content:space-between; align-items:flex-end;
      ">
        <div>
          <div style="font-size:16px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase; color:${COLORS.green}; margin-bottom:8px;">
            END-TO-END REPLY SCORE
          </div>
          <div style="font-size:34px; font-weight:600; color:${COLORS.text}; letter-spacing:-0.01em;">
            Deterministic arithmetic + learned context beats 24B LLM by +24 to +32 pts
          </div>
        </div>
      </div>

      <!-- Inline legend -->
      <div style="
        position:absolute; top:198px; left:560px;
        display:flex; align-items:center; gap:34px; font-size:22px; color:${COLORS.textMuted};
        opacity:${pHeader};
      ">
        <span style="display:inline-flex; align-items:center; gap:9px;">
          <span style="width:14px; height:14px; border-radius:3px; background:${COLORS.green}; display:inline-block;"></span>
          <span style="color:${COLORS.text}; font-weight:600;">Ours</span>
        </span>
        <span style="display:inline-flex; align-items:center; gap:9px;">
          <span style="width:14px; height:14px; border-radius:3px; background:#6488B4; display:inline-block;"></span>
          Rules-only control
        </span>
        <span style="display:inline-flex; align-items:center; gap:9px;">
          <span style="width:14px; height:14px; border-radius:3px; background:${COLORS.slate}; display:inline-block;"></span>
          Sarvam-M (Appendix C)
        </span>
      </div>

      ${groupsHTML}
      ${ticksHTML}
    </div>
  `;
}

function renderFunFact(ctx, ov, t, b, clipsData) {
  // b.start = the hit (end of the silence), b.end = end of the scene: snap in, hold through the music's resolve
  const a = beatAlpha(t, b.start, b.end, 0.12, 1.0);
  if (a <= 0.005) return '';

  const lt = t - b.start;
  const pRing = prog(lt, 0.0, 0.35, easeOutCubic);
  const pMain = prog(lt, 0.35, 0.9);
  const pSub = prog(lt, 1.3, 1.0);
  const pSign = prog(lt, 2.2, 1.0);
  const scale = 1 + 0.06 * (1 - easeOutCubic(clamp(lt / 0.45)));   // 1.06 -> 1.00 on the hit

  // Subtle harmonic wave behind the voiceprint ring
  drawSineWave(ctx, 260, 340, 1400, 26, 2.5, t * 1.4, COLORS.blue, 2, 0.14 * a * pRing, 0.35);

  // Gently pulsing voiceprint ring
  const pulseR = 88 + 4 * Math.sin(t * 2.2);
  const ringBars = Array.from({ length: 48 }, (_, i) =>
    0.32 + 0.30 * Math.sin(i * 0.65 + t * 2.4) + 0.18 * Math.cos(i * 1.15 - t * 1.7)
  );
  drawVoiceRing(ctx, 960, 340, pulseR, ringBars, t, COLORS.blue, a * pRing);

  return `
    <div style="
      position:absolute; inset:0; opacity:${a}; font-family:${FONTS.sans};
      display:flex; flex-direction:column; align-items:center; justify-content:flex-start;
      padding-top:508px; text-align:center; transform:scale(${scale}); transform-origin:960px 540px;
    ">
      <div style="
        font-size:21px; font-weight:600; letter-spacing:0.2em; text-transform:uppercase;
        color:${COLORS.gold}; opacity:${pRing}; margin-bottom:22px;
      ">Fun fact</div>

      <div style="
        max-width:1240px; font-size:44px; font-weight:600; color:${COLORS.text};
        line-height:1.35; letter-spacing:-0.015em; text-wrap:balance;
        opacity:${pMain}; transform:translateY(${(1 - pMain) * 14}px);
      ">
        This entire narration was generated using our voice cloning system
      </div>

      <div style="
        margin-top:30px; font-size:21px; color:${COLORS.textMuted};
        letter-spacing:0.01em;
        opacity:${pSub}; transform:translateY(${(1 - pSub) * 10}px);
      ">
        Cloned from a 20-second clip of the original narrator
        <span style="color:${COLORS.textDim}; margin:0 12px;">·</span>
        374 h Bhojpuri
        <span style="color:${COLORS.textDim}; margin:0 12px;">·</span>
        4 languages
        <span style="color:${COLORS.textDim}; margin:0 12px;">·</span>
        20 ms frontend
      </div>

      <div style="
        margin-top:62px; font-family:${FONTS.mono}; font-size:28px; font-weight:600;
        letter-spacing:0.22em; color:${COLORS.blue};
        text-shadow: 0 0 24px ${hexToRgba(COLORS.blue, 0.35)};
        opacity:${pSign};
      ">TEAM 8511</div>
    </div>
  `;
}

export function renderFrame(ctx, ov, t, { clipsData = {}, timeline = {} } = {}) {
  const beats = { ...DEFAULT_BEATS, ...(timeline?.scene3?.beats || {}) };

  // Choose subtle ambient accent color per active beat
  let accentHex = COLORS.blue;
  let accentAlpha = 0.06;
  if (t <= beats.b1.end + 0.1) {
    accentHex = COLORS.red;
    accentAlpha = BEAT1_STYLE === 'plain' ? 0.0 : 0.05;
  } else if (t <= beats.b2.end + 0.1) {
    accentHex = COLORS.green;
    accentAlpha = 0.055;
  } else if (t <= beats.clip_a_base.end + 0.2) {
    accentHex = COLORS.red;
    accentAlpha = 0.045;
  } else if (t <= beats.clip_a_ours.end + 0.1) {
    accentHex = COLORS.blue;
    accentAlpha = 0.06;
  } else if (t <= beats.clip_b_base.end + 0.2) {
    accentHex = COLORS.orange;
    accentAlpha = 0.045;
  } else if (t <= beats.clip_b_ours.end + 0.1) {
    accentHex = COLORS.blue;
    accentAlpha = 0.06;
  } else if (t <= demoCWindow(beats).end + 0.1) {
    accentHex = COLORS.blue;
    accentAlpha = 0.05;
  } else if (t <= beats.proof.end + 0.1) {
    accentHex = COLORS.green;
    accentAlpha = 0.055;
  } else {
    accentHex = COLORS.blue;
    accentAlpha = 0.085;
  }

  drawBackdrop(ctx, accentHex, accentAlpha);

  const hit = beats.hit ? beats.hit.start : beats.funfact.start - 0.15;
  const silenceStart = beats.silence ? beats.silence.start : beats.proof.end;
  const sceneEnd = timeline?.scene3?.duration ?? beats.funfact.end + 0.85;
  const inFunFact = t >= hit;
  const dc = demoCWindow(beats);
  const inDemoC = t >= dc.start - 0.05 && t <= dc.end + 0.05;
  const inGridRare = gridFirst(beats) && t >= gridRareTimes(beats).ts && t < dc.start;
  const header = inFunFact
    ? headerHTML('Team 8511', 'Fun fact')
    : inDemoC || inGridRare
      ? headerHTML('Part 3', 'What still fails')
      : headerHTML('Part 3', 'Code-mixed voice agent frontend');

  let body = '';
  if (t >= beats.b1.start - 0.05 && t <= beats.b1.end + 0.05) {
    body += renderBeat1(ctx, ov, t, beats.b1);
  }
  if (t >= beats.b2.start - 0.05 && t <= beats.b2.end + 0.05) {
    body += renderBeat2(ctx, ov, t, beats.b2);
  }
  if (t >= beats.intro_a_base.start - 0.05 && t <= beats.clip_a_ours.end + 0.05) {
    body += renderDemoA(ctx, ov, t, beats, clipsData);
  }
  if (t >= beats.intro_b_base.start - 0.05 && t <= beats.clip_b_ours.end + 0.05) {
    body += renderDemoB(ctx, ov, t, beats, clipsData);
  }
  if (inDemoC) {
    body += renderDemoC(ctx, ov, t, beats, clipsData);
  }
  if (BRIDGE_TRANSITION && beats.clip_c_ours) {
    body += renderBridge(ctx, t, beats);
  }
  if (t >= beats.proof.start - 0.05 && t <= beats.proof.end + 0.05) {
    body += renderProof(ctx, ov, t, beats.proof,
      BRIDGE_TRANSITION && beats.clip_c_ours && !gridFirst(beats) ? bridgeTimes(beats).c1 : null);
  }
  if (t >= hit - 0.05) {
    body += renderFunFact(ctx, ov, t, { start: hit, end: sceneEnd }, clipsData);
  }

  // climax: near-black during the silence (covers the header too), then a soft flash on the hit
  let fx = '';
  if (t >= silenceStart && t < hit + 0.12) {
    const dark = t < hit ? 0.92 * easeOutCubic(clamp((t - silenceStart) / 0.25)) : 0.92 * (1 - clamp((t - hit) / 0.12));
    fx += `<div style="position:absolute; inset:0; background:#05070A; opacity:${dark};"></div>`;
  }
  if (t >= hit && t < hit + 0.7) {
    const flash = 0.45 * Math.exp(-(t - hit) / 0.12);
    fx += `<div style="position:absolute; inset:0; opacity:${flash};
      background:radial-gradient(circle at 50% 32%, rgba(220,236,255,0.95) 0%, ${hexToRgba(COLORS.blue, 0.5)} 28%, rgba(13,17,23,0) 65%);"></div>`;
  }

  ov.innerHTML = header + body + fx;
}
