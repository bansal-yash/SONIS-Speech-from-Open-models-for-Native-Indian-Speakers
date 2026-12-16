#!/usr/bin/env node
/**
 * Render an entire scene module to 1920x1080 H.264 MP4 via headless Chrome + ffmpeg pipe.
 * Usage: node render_scene.mjs <scene_mjs> <duration_sec> <out_mp4> [fps=30] [timeline_json]
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const [, , sceneArg, durArg, outMp4, fpsArg = '30', timelineArg] = process.argv;
if (!sceneArg || !durArg || !outMp4) {
  console.error('Usage: node render_scene.mjs <scene_mjs> <duration_sec> <out_mp4> [fps=30] [timeline_json]');
  process.exit(1);
}

const ROOT = process.env.DEMO_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sceneRel = path.relative(ROOT, path.resolve(sceneArg)).replaceAll('\\', '/');
const duration = Number(durArg);
const fps = Number(fpsArg);
const totalFrames = Math.ceil(duration * fps);
// DEMO_T0 (seconds, optional): render only frames from t0 on (to re-render the end of a scene and join it to the
// untouched start of an earlier render, cut at a keyframe); default 0 = the whole scene
const firstFrame = Math.round(Number(process.env.DEMO_T0 || 0) * fps);

const clipsData = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/clips_data.json'), 'utf8'));
const timeline = timelineArg && fs.existsSync(timelineArg)
  ? JSON.parse(fs.readFileSync(timelineArg, 'utf8'))
  : {};

const MIME = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.ttf': 'font/ttf' };

// Optional: machines without Inter / Noto Sans Devanagari / Noto Sans Tamil / Fira Code installed (e.g. Windows)
// can point DEMO_FONTS_DIR at a folder holding Inter.ttf, Inter-Italic.ttf, NotoSansDevanagari.ttf,
// NotoSansTamil.ttf, FiraCode.ttf (Google Fonts variable TTFs). Unset = system fonts, as before.
const FONTS_DIR = process.env.DEMO_FONTS_DIR || '';
const FONT_FACES = [
  ['Inter', 'Inter.ttf', 'normal'], ['Inter', 'Inter-Italic.ttf', 'italic'],
  ['Noto Sans Devanagari', 'NotoSansDevanagari.ttf', 'normal'], ['Noto Sans Tamil', 'NotoSansTamil.ttf', 'normal'],
  ['Fira Code', 'FiraCode.ttf', 'normal'],
];
const fontFaceCSS = FONTS_DIR
  ? FONT_FACES.filter(([, f]) => fs.existsSync(path.join(FONTS_DIR, f)))
    .map(([fam, f, style]) => `@font-face{font-family:'${fam}';src:url('/__fonts/${f}') format('truetype');font-weight:100 900;font-style:${style};}`)
    .join('\n')
  : '';

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (FONTS_DIR && urlPath.startsWith('/__fonts/')) {
    const fp = path.join(FONTS_DIR, path.basename(urlPath));
    if (!fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'font/ttf' });
    fs.createReadStream(fp).pipe(res);
    return;
  }
  if (urlPath === '/harness.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html><head><meta charset="utf-8"><style>
      ${fontFaceCSS}
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #0D1117; }
      #c { position: absolute; inset: 0; width: 1920px; height: 1080px; }
      #ov { position: absolute; inset: 0; width: 1920px; height: 1080px; pointer-events: none; }
    </style></head><body>
      <canvas id="c" width="1920" height="1080"></canvas>
      <div id="ov"></div>
      <script type="module">
        import * as scene from '/${sceneRel}';
        window.__scene = scene;
        window.__ctx = document.getElementById('c').getContext('2d');
        window.__ov = document.getElementById('ov');
        window.__ready = true;
      </script>
    </body></html>`);
    return;
  }
  const filePath = path.join(ROOT, urlPath);
  if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  headless: true,
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--font-render-hinting=none'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => { console.error('PAGEERROR:', e); process.exit(1); });
await page.goto(`http://127.0.0.1:${port}/harness.html`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true);
await page.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); await document.fonts.ready; });

fs.mkdirSync(path.dirname(path.resolve(outMp4)), { recursive: true });
const ff = spawn('ffmpeg', [
  '-y', '-v', 'error',
  '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
  '-vf', 'scale=out_range=tv', '-color_range', 'tv',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'fast',
  '-movflags', '+faststart',
  outMp4,
], { stdio: ['pipe', 'inherit', 'inherit'] });

const t0 = Date.now();
for (let f = firstFrame; f < totalFrames; f++) {
  const t = f / fps;
  await page.evaluate(({ t, clipsData, timeline }) => {
    window.__scene.renderFrame(window.__ctx, window.__ov, t, { clipsData, timeline });
  }, { t, clipsData, timeline });
  const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
  if (!ff.stdin.write(buf)) {
    await new Promise((r) => ff.stdin.once('drain', r));
  }
  if ((f + 1) % 150 === 0 || f + 1 === totalFrames) {
    const dt = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`[${path.basename(sceneArg)}] ${f + 1}/${totalFrames} frames (${dt}s)`);
  }
}

ff.stdin.end();
await new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`)))));
await browser.close();
server.close();
console.log('Rendered', outMp4);
