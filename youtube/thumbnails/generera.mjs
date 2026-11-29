// Genererar miniatyrbilder, profilbild och banner för Resell Radar Sverige.
// Kör: node youtube/thumbnails/generera.mjs
// Lägg en urklippt bild av dig själv (PNG med transparent bakgrund) som
// youtube/thumbnails/ansikte.png så hamnar den till vänster i varje miniatyr.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const facePath = join(dir, 'ansikte.png');
const face = existsSync(facePath)
  ? `data:image/png;base64,${readFileSync(facePath).toString('base64')}`
  : null;

const base = `
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter';font-weight:900;color:#fff;overflow:hidden}
.emoji{font-family:'Noto Color Emoji';font-weight:400;line-height:1}
.stroke{-webkit-text-stroke:10px #0b1120;paint-order:stroke fill}
.tag{display:inline-block;background:#facc15;color:#0b1120;font-size:44px;padding:10px 26px;border-radius:14px;transform:rotate(-3deg);letter-spacing:1px}
.face{position:absolute;left:0;bottom:0;height:680px;filter:drop-shadow(0 0 18px rgba(0,0,0,.6))}
.radar{position:absolute;border-radius:50%;border:4px solid rgba(34,197,94,.18)}
`;

const rings = (x, y) =>
  [220, 400, 580, 760].map(r =>
    `<div class="radar" style="width:${r*2}px;height:${r*2}px;left:${x-r}px;top:${y-r}px"></div>`).join('');

const faceImg = () => (face ? `<img class="face" src="${face}">` : '');

const thumbs = {
  'film1-500-till-5000': `
  <div style="width:1280px;height:720px;background:radial-gradient(circle at 70% 50%,#14532d,#0b1120 70%);position:relative">
    ${rings(880, 380)}
    ${faceImg()}
    <div style="position:absolute;right:60px;top:60px;text-align:right">
      <div class="tag">VINTED-UTMANING</div>
    </div>
    <div style="position:absolute;right:50px;top:170px;text-align:right;line-height:.95">
      <div class="stroke" style="font-size:150px;color:#fff">500 kr</div>
      <div class="stroke" style="font-size:110px;color:#facc15">↓</div>
      <div class="stroke" style="font-size:190px;color:#22c55e">5 000 kr</div>
    </div>
    <div class="emoji" style="position:absolute;left:${face ? 330 : 70}px;bottom:50px;font-size:120px;display:flex;gap:6px;flex-wrap:wrap;width:330px">🎧🎮👟🧥</div>
  </div>`,

  'film2-saljer-alltid': `
  <div style="width:1280px;height:720px;background:#0b1120;position:relative">
    ${rings(1000, 360)}
    ${faceImg()}
    <div style="position:absolute;left:${face ? 400 : 60}px;top:60px;display:grid;grid-template-columns:repeat(2,200px);gap:22px">
      ${['🎧','🎮','📷','👟'].map(e => `<div style="width:200px;height:200px;background:#1e293b;border:6px solid #22c55e;border-radius:28px;display:flex;align-items:center;justify-content:center"><span class="emoji" style="font-size:130px">${e}</span></div>`).join('')}
    </div>
    <div style="position:absolute;right:50px;top:80px;width:520px;text-align:right">
      <div style="display:inline-block;background:#ef4444;font-size:110px;padding:0 30px;border-radius:24px;transform:rotate(4deg)">10</div>
      <div class="stroke" style="font-size:120px;line-height:1;margin-top:30px">SÄLJER</div>
      <div class="stroke" style="font-size:132px;line-height:1;color:#22c55e">ALLTID</div>
    </div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:90px;background:#22c55e;color:#0b1120;font-size:50px;display:flex;align-items:center;justify-content:center;letter-spacing:2px">PÅ TRADERA</div>
  </div>`,

  'film3-loppis-300': `
  <div style="width:1280px;height:720px;background:linear-gradient(135deg,#78350f,#0b1120 65%);position:relative">
    ${rings(330, 380)}
    ${faceImg()}
    <div class="emoji" style="position:absolute;left:${face ? 380 : 90}px;top:150px;font-size:300px;transform:rotate(-12deg)">🔍</div>
    <div style="position:absolute;right:60px;top:50px;text-align:right"><div class="tag">LOPPISRUNDA</div></div>
    <div style="position:absolute;right:50px;top:160px;text-align:right;line-height:.95">
      <div class="stroke" style="font-size:180px">300 kr</div>
      <div class="stroke" style="font-size:250px;color:#facc15">→ ?</div>
    </div>
    <div class="emoji" style="position:absolute;left:${face ? 400 : 80}px;bottom:40px;font-size:90px">🏺📻🧸</div>
  </div>`,

  'film4-vinted-vs-tradera': `
  <div style="width:1280px;height:720px;position:relative;display:flex">
    <div style="flex:1;background:#0e7c86;display:flex;flex-direction:column;align-items:center;padding-top:50px">
      <div class="stroke" style="font-size:96px">VINTED</div>
      <div class="emoji" style="font-size:220px;margin-top:40px">👕</div>
    </div>
    <div style="flex:1;background:#1d4ed8;display:flex;flex-direction:column;align-items:center;padding-top:50px">
      <div class="stroke" style="font-size:96px">TRADERA</div>
      <div class="emoji" style="font-size:220px;margin-top:40px">🎧</div>
    </div>
    <div style="position:absolute;left:550px;top:290px;width:180px;height:180px;border-radius:50%;background:#facc15;color:#0b1120;font-size:90px;display:flex;align-items:center;justify-content:center;border:10px solid #0b1120">VS</div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:120px;background:#0b1120;font-size:68px;display:flex;align-items:center;justify-content:center">VEM TAR <span style="color:#ef4444;margin-left:20px">MEST?</span></div>
    ${faceImg()}
  </div>`,

  'film5-samsta-kopen': `
  <div style="width:1280px;height:720px;background:radial-gradient(circle at 70% 50%,#7f1d1d,#0b1120 70%);position:relative">
    ${faceImg()}
    ${face ? '' : '<div class="emoji" style="position:absolute;left:40px;top:190px;font-size:330px">😩</div>'}
    <div style="position:absolute;right:60px;top:60px;text-align:right"><div class="tag">MINA 5 SÄMSTA KÖP</div></div>
    <div style="position:absolute;right:50px;top:200px;text-align:right">
      <div class="stroke" style="font-size:190px;color:#ef4444;line-height:1">−2 000</div>
      <div class="stroke" style="font-size:130px;line-height:1">KRONOR</div>
    </div>
    <div class="emoji" style="position:absolute;right:80px;bottom:40px;font-size:90px">📉💸</div>
  </div>`,
};

const profil = `
  <div style="width:800px;height:800px;background:#0b1120;position:relative;display:flex;align-items:center;justify-content:center">
    ${[120, 220, 320].map(r => `<div class="radar" style="width:${r*2}px;height:${r*2}px;left:${400-r}px;top:${400-r}px;border-color:rgba(34,197,94,.45);border-width:8px"></div>`).join('')}
    <div style="position:absolute;left:400px;top:80px;width:8px;height:320px;background:linear-gradient(#22c55e,transparent);transform-origin:bottom;transform:rotate(40deg)"></div>
    <div style="font-size:300px;letter-spacing:-12px;position:relative">R<span style="color:#22c55e">R</span></div>
  </div>`;

const banner = `
  <div style="width:2560px;height:1440px;background:radial-gradient(circle at 50% 50%,#14532d,#0b1120 60%);position:relative">
    ${rings(1280, 720)}
    <div style="position:absolute;left:507px;top:508px;width:1546px;height:423px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
      <div style="font-size:150px;line-height:1">RESELL <span style="color:#22c55e">RADAR</span></div>
      <div style="font-size:58px;font-weight:700;margin-top:22px">Köp billigt. Sälj smart. Varje krona redovisad.</div>
      <div style="font-size:42px;font-weight:600;margin-top:22px;color:#facc15">Ny film varje tisdag &amp; fredag</div>
    </div>
  </div>`;

const jobs = [
  ...Object.entries(thumbs).map(([n, h]) => [n, h, 1280, 720]),
  ['profilbild', profil, 800, 800],
  ['banner', banner, 2560, 1440],
];

const browser = await chromium.launch();
for (const [name, html, w, h] of jobs) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${base}</style><body>${html}</body>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(dir, `${name}.png`) });
  await page.close();
  console.log('skapade', `${name}.png`);
}
await browser.close();
