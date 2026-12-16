#!/usr/bin/env node
/**
 * Render keyframe PNGs of any scene module for visual QA inspection.
 * Usage: node inspect_keyframes.mjs <scene_path> <out_dir> <t1,t2,t3,...> [timeline_json]
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright-core';

const [, , sceneArg, outDir, timesArg, timelineArg] = process.argv;
if (!sceneArg || !outDir || !timesArg) {
  console.error('Usage: node inspect_keyframes.mjs <scene_mjs> <out_dir> <t1,t2,...> [timeline_json]');
  process.exit(1);
}

const ROOT = process.env.DEMO_ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sceneRel = path.relative(ROOT, path.resolve(sceneArg)).replaceAll('\\', '/');
const times = timesArg.split(',').map(Number);
fs.mkdirSync(outDir, { recursive: true });

const clipsData = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/clips_data.json'), 'utf8'));
const timeline = timelineArg && fs.existsSync(timelineArg)
  ? JSON.parse(fs.readFileSync(timelineArg, 'utf8'))
  : {};

// Minimal static server so ES modules load cleanly in headless Chrome
const MIME = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (urlPath === '/harness.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html><head><meta charset="utf-8"><style>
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
page.on('pageerror', (e) => console.error('PAGEERROR:', e));
await page.goto(`http://127.0.0.1:${port}/harness.html`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true);
await page.evaluate(() => document.fonts.ready);

const sceneName = path.basename(sceneArg, '.mjs');
for (const t of times) {
  await page.evaluate(({ t, clipsData, timeline }) => {
    window.__scene.renderFrame(window.__ctx, window.__ov, t, { clipsData, timeline });
  }, { t, clipsData, timeline });
  const outPath = path.join(outDir, `${sceneName}_t${t.toFixed(1).padStart(5, '0')}.png`);
  await page.screenshot({ path: outPath, type: 'png' });
  console.log('Saved', outPath);
}

await browser.close();
server.close();
