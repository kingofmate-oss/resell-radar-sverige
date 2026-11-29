// Skapar miniatyrbild (1280x720) för ett avsnitt utifrån fältet "thumbnail" i avsnittets JSON.
// Användning: node thumb.mjs avsnitt/ep01-french.json ut/ep01/thumbnail.png
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const ep = JSON.parse(readFileSync(resolve(process.argv[2]), 'utf8'));
const th = ep.thumbnail;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto('file://' + join(here, 'scene.html'));
await page.evaluate(o => window.renderThumb(o), { ...th, characters: ep.characters });
await page.evaluate(() => document.fonts.ready);
const buf = await page.screenshot({ type: 'png' });
// skala ned till YouTubes rekommenderade 1280x720
const small = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await small.setContent(`<body style="margin:0"><img style="width:1280px;height:720px" src="data:image/png;base64,${buf.toString('base64')}">`);
await small.screenshot({ path: resolve(process.argv[3]) });
await browser.close();
console.log('skapade', process.argv[3]);
