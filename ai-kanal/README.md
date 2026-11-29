# Lowkey Tales – AI-animerad storytime-kanal

Engelskspråkig kanal med animerade, påhittade "storytime"-berättelser för tonåringar (13–19 år). Allt görs med AI och kod: manus, röster, animation, undertexter och miniatyrbilder.

| Fil/mapp | Innehåll |
|---|---|
| [kanalstrategi.md](kanalstrategi.md) | Koncept, namn, grafik, regler från YouTube, intäkter |
| [storyideer.md](storyideer.md) | 30 färdiga storyidéer + Shorts-idéer |
| `avsnitt/` | Ett JSON-manus per avsnitt (scener, repliker, uttryck, miniatyrbild) |
| `motor/` | Animationsmotorn: `tts.py` (röster), `scene.html` (figurer och bakgrunder), `render.mjs` (video), `thumb.mjs` (miniatyrbild) |

## Så skapas ett avsnitt (ca 5 minuter datortid)

```bash
cd ai-kanal
./motor/setup.sh                      # en gång: installerar AI-rösten (Kokoro, gratis, öppen licens)
./motor/bygg.sh avsnitt/ep01-french.json
# -> ut/ep01-french/video.mp4 och ut/ep01-french/thumbnail.png
```

Krav: Python 3.10+, Node 18+, `ffmpeg`, samt Playwright med Chromium (`npm i -D playwright && npx playwright install chromium`).

## Nytt avsnitt med Claude

Be Claude: *"Skriv avsnitt 2 av Lowkey Tales från storyideer.md nr 4"*. Claude skriver JSON-manuset i samma format, renderar filmen och miniatyren och skickar dem till dig. Du laddar upp.

### Manusformat (kort)

```json
{ "bg": "classroom", "cast": [ { "id": "maya", "x": 0.3 }, { "id": "jordan", "x": 0.7 } ],
  "lines": [ { "who": "jordan", "expr": "shocked", "text": "No way.", "react": { "maya": "happy" } } ] }
```

- **Bakgrunder:** `classroom`, `hallway`, `cafeteria`, `auditorium`
- **Uttryck:** `neutral`, `happy`, `laugh`, `shocked`, `nervous`, `sad`, `confused`, `angry`
- **Rekvisita:** `{"type":"phone","top":"...","bottom":"..."}` eller `{"type":"badge","text":"..."}`
- **Röster:** valfri Kokoro-röst per figur (`af_heart`, `am_puck`, `bf_emma`, `ff_siwis` …), språk per replik med `"lang"`
