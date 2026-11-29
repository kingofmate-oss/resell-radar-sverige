// Renderar ett avsnitt till MP4.
// Användning:
//   node render.mjs ut/ep01                 -> ut/ep01/video.mp4
//   node render.mjs ut/ep01 --preview 3,12  -> stillbilder vid 3 s och 12 s
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const dir = resolve(process.argv[2]);
const tl = JSON.parse(readFileSync(join(dir, 'timeline.json'), 'utf8'));
const fps = tl.fps, total = Math.ceil(tl.duration * fps);
const sceneUrl = 'file://' + join(here, 'scene.html');

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(sceneUrl);
  await page.evaluate(t => window.init(t), tl);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const browser = await chromium.launch();
const pi = process.argv.indexOf('--preview');
if (pi > 0) {
  const page = await openPage(browser);
  for (const s of process.argv[pi + 1].split(',').map(Number)) {
    await page.evaluate(t => window.renderFrame(t), s);
    await page.screenshot({ path: join(dir, `preview-${s}.png`) });
    console.log('preview', s);
  }
  await browser.close();
  process.exit(0);
}

const workers = Math.max(1, Math.min(4, os.cpus().length));
const per = Math.ceil(total / workers);
const t0 = Date.now();
let done = 0;

async function renderSegment(w) {
  const from = w * per, to = Math.min(total, from + per);
  const out = join(dir, `seg${w}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const page = await openPage(browser);
  for (let f = from; f < to; f++) {
    await page.evaluate(t => window.renderFrame(t), f / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++done % 240 === 0) console.log(`${done}/${total} bilder (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await page.close();
  return out;
}

const segs = await Promise.all(Array.from({ length: workers }, (_, w) => renderSegment(w)));
await browser.close();
writeFileSync(join(dir, 'segs.txt'), segs.map(s => `file '${s}'`).join('\n'));
await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'segs.txt'),
  '-i', join(dir, 'audio.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', join(dir, 'video.mp4')],
  { stdio: 'inherit' }).on('close', c => c ? rej(c) : res()));
segs.forEach(s => rmSync(s)); rmSync(join(dir, 'segs.txt'));
console.log(`Klar: ${join(dir, 'video.mp4')} på ${((Date.now() - t0) / 1000).toFixed(0)} s`);
