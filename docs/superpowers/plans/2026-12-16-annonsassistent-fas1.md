# Annonsassistent fas 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** En fungerande Annonsassistent utan Tradera-roboten: lägga in artiklar med bilder och pris från Android-telefonen, skriva/klistra in text per sajt, kopiera/spara/öppna för Tradera, Vinted och Blocket, statusöversikt och påminnelse vid såld.

**Architecture:** Ett npm-paket i `annonsassistent/`. En Express-server (TypeScript) lagrar artiklar i en JSON-fil och bilder som filer, och serverar det byggda React-gränssnittet. Textkällan är ett utbytbart gränssnitt; i fas 1 finns ingen källa, så användaren klistrar in text. Tradera-roboten byggs i fas 2 i en session på användarens Windows-dator.

**Tech Stack:** Node ≥ 22, TypeScript, Express 5, multer, React 19 + Vite, Vitest + supertest, tsx.

**Spec:** `docs/superpowers/specs/2026-12-16-annonsassistent-design.md`

## Global Constraints

- Allt användaren ser är på svenska.
- Körs på användarens Windows-dator; inga inbyggda (native) npm-beroenden, så att `npm install` fungerar på Windows utan byggverktyg. (Därför JSON-fil i stället för SQLite som specen föreslog; mitt val, ändrat från specen.)
- Servern lyssnar på port `5170` på alla nätverksgränssnitt (för att telefonen på hemmets wifi ska nå den) och loggar datorns lokala adress vid start.
- Appen nås över vanlig HTTP i fas 1: inga funktioner får kräva säker anslutning (Clipboard API, Web Share, service worker) utan reserv.
- Roboten finns inte i fas 1. Appen publicerar aldrig något själv.
- Priset sätts av användaren: heltal kronor, 0 eller mer.
- Sajterna och deras namn i gränssnittet: `tradera` = "Tradera", `vinted` = "Vinted", `blocket` = "Blocket".
- Data ligger i `annonsassistent/data/` (`items.json`, `images/<itemId>/`), som inte checkas in.

## Review Focus

1. **Kopiering över HTTP:** `navigator.clipboard` saknas utan HTTPS. Kopiera-knapparna måste ändå fungera (reserv med dold textarea + `document.execCommand('copy')`), och visa "Kopierat" eller ett tydligt fel. Test i Task 5.
2. **Stora mobilbilder:** 10–20 foton på 5–15 MB vardera från telefonen. Gräns 25 MB per bild och 20 bilder per artikel; över gränsen ger svensk felmeddelandetext, inte en krasch eller tyst tapp. Test i Task 3.
3. **Bildformat:** bara JPEG, PNG och WebP tas emot (HEIC m.fl. kan inte visas i webbläsaren); annat avvisas med "Bildformatet stöds inte (använd JPG, PNG eller WebP)". Test i Task 3.
4. **Prisinmatning:** tomt, negativt, decimaltal, "1 200" och "abc". "1 200" och "1200" blir 1200; tomt, negativt, decimal och text avvisas med "Ange priset i hela kronor". Test i Task 1.
5. **Bildadresser:** `/images/<itemId>/<fil>` får inte kunna läsa filer utanför bildmappen (`..`, kodade snedstreck). Svar 404. Test i Task 3.

---

## Filstruktur

```
annonsassistent/
  package.json, tsconfig.json, vite.config.ts, index.html, .gitignore
  starta.bat                     Windows: installera vid behov, bygg, starta
  README.md                      Svensk installations- och användarguide
  shared/
    types.ts                     Item, Site, SiteStatus, SiteText, SITES, SITE_LABELS
    domain.ts                    parsePrice, newItem, markSold, setStatus, sitesToRemoveFrom
  server/
    store.ts                     ItemStore: läs/skriv items.json atomiskt
    textSource.ts                TextSource-gränssnitt + NoTextSource
    app.ts                       createApp(opts): Express-app (API + bilder + klient)
    main.ts                      startar servern, loggar LAN-adress
  client/
    main.tsx, App.tsx            routing mellan listvy och artikelvy (hash-baserad)
    api.ts                       fetch-anrop mot /api
    copyText.ts                  kopiering med reserv
    ItemList.tsx                 startsida
    NewItem.tsx                  ny artikel
    ItemView.tsx                 texter per sajt, publicera-steg, status, såld
    siteLinks.ts                 adresser för "Öppna ny annons"
    styles.css
  tests/
    domain.test.ts, store.test.ts, app.test.ts, copyText.test.ts
```

---

### Task 1: Projektgrund, typer och domänlogik

**Files:**
- Create: `annonsassistent/package.json`, `tsconfig.json`, `.gitignore`, `shared/types.ts`, `shared/domain.ts`
- Test: `annonsassistent/tests/domain.test.ts`

**Interfaces:**
- Produces (`shared/types.ts`):
  ```ts
  export type Site = 'tradera' | 'vinted' | 'blocket';
  export const SITES: readonly Site[] = ['tradera', 'vinted', 'blocket'];
  export const SITE_LABELS: Record<Site, string>;
  export type SiteStatus = 'ej_upplagd' | 'upplagd' | 'sald';
  export interface SiteText { title: string; description: string }
  export interface Item {
    id: string; createdAt: string;          // ISO-tid
    price: number; notes: string;
    images: string[];                        // filnamn i data/images/<id>/
    texts: Record<Site, SiteText>;
    status: Record<Site, SiteStatus>;
    soldOn: Site | null;
  }
  ```
- Produces (`shared/domain.ts`):
  - `parsePrice(input: string): number` – kastar `Error('Ange priset i hela kronor')`.
  - `newItem(fields: { id: string; createdAt: string; price: number; notes: string; images: string[] }): Item` – tomma texter, alla status `ej_upplagd`, `soldOn: null`.
  - `setStatus(item: Item, site: Site, status: 'ej_upplagd' | 'upplagd'): Item` – kastar om artikeln är såld.
  - `markSold(item: Item, site: Site): { item: Item; removeFrom: Site[] }` – `soldOn = site`, `status[site] = 'sald'`; `removeFrom` = övriga sajter med status `upplagd`, i ordningen `SITES`.
  - Alla funktioner returnerar nya objekt (muterar inte).

- [ ] **Step 1: Skapa package.json** med scripts `dev` (`tsx watch server/main.ts` + `vite`), `build` (`tsc --noEmit && vite build`), `start` (`tsx server/main.ts`), `test` (`vitest run`), `"engines": { "node": ">=22" }`. Beroenden: `express@5`, `multer@2`, `tsx`; dev: `typescript`, `vite`, `@vitejs/plugin-react`, `react`, `react-dom`, `@types/*`, `vitest`, `supertest`. `.gitignore`: `node_modules`, `dist`, `data`.
- [ ] **Step 2: Skriv de fallerande testerna** i `tests/domain.test.ts`:
  ```ts
  test('parsePrice', () => {
    expect(parsePrice('1200')).toBe(1200);
    expect(parsePrice(' 1 200 ')).toBe(1200);
    expect(parsePrice('0')).toBe(0);
    for (const bad of ['', '-5', '12.5', '12,5', 'abc'])
      expect(() => parsePrice(bad)).toThrow('Ange priset i hela kronor');
  });
  test('newItem har tomma texter och ej_upplagd överallt', ...)  // status för alla SITES = 'ej_upplagd', texts = {title:'',description:''}
  test('markSold returnerar övriga upplagda sajter', () => {
    let it = newItem({...});
    it = setStatus(it, 'tradera', 'upplagd'); it = setStatus(it, 'blocket', 'upplagd');
    const r = markSold(it, 'tradera');
    expect(r.item.soldOn).toBe('tradera');
    expect(r.item.status.tradera).toBe('sald');
    expect(r.removeFrom).toEqual(['blocket']);
  });
  test('setStatus på såld artikel kastar', ...)
  test('funktionerna muterar inte indata', ...)
  ```
- [ ] **Step 3: Kör** `npm test` i `annonsassistent/` – Expected: FAIL (modulerna saknas).
- [ ] **Step 4: Implementera** `shared/types.ts` och `shared/domain.ts` enligt Interfaces. `parsePrice`: ta bort alla blanksteg, kräv `/^\d+$/`.
- [ ] **Step 5: Kör** `npm test` – Expected: PASS.
- [ ] **Step 6: Commit** `git add annonsassistent && git commit -m "Annonsassistent: projektgrund och domänlogik"`

### Task 2: Lagring (ItemStore)

**Files:**
- Create: `annonsassistent/server/store.ts`
- Test: `annonsassistent/tests/store.test.ts`

**Interfaces:**
- Consumes: `Item` från Task 1.
- Produces:
  ```ts
  export class ItemStore {
    constructor(dataDir: string);          // skapar dataDir och dataDir/images vid behov
    list(): Promise<Item[]>;               // nyast först (createdAt fallande)
    get(id: string): Promise<Item | undefined>;
    save(item: Item): Promise<void>;       // lägger till eller ersätter på id
    remove(id: string): Promise<void>;     // tar även bort data/images/<id>/
    imageDir(id: string): string;
  }
  ```

- [ ] **Step 1: Skriv de fallerande testerna** (temporär katalog via `fs.mkdtemp`):
  - `save` + `get` + `list` ger tillbaka samma artikel; `list` är nyast först.
  - Ny `ItemStore` på samma katalog läser tillbaka det sparade.
  - `remove` tar bort artikeln och dess bildkatalog.
  - Tio samtidiga `save` (`Promise.all`) på olika id ger tio artiklar i `list()` (inga förlorade skrivningar).
  - Om `items.json` innehåller ogiltig JSON kastar `list()` ett fel som innehåller `items.json` (filen skrivs inte över).
- [ ] **Step 2: Kör** `npx vitest run tests/store.test.ts` – Expected: FAIL.
- [ ] **Step 3: Implementera** `ItemStore`. Skrivningar serialiseras genom en intern promise-kö; varje skrivning går till `items.json.tmp` och sedan `fs.rename` till `items.json`. Saknas filen är listan tom.
- [ ] **Step 4: Kör** testerna – Expected: PASS.
- [ ] **Step 5: Commit** `"Annonsassistent: lagring av artiklar"`

### Task 3: Server-API, bilder och textkälla

**Files:**
- Create: `annonsassistent/server/textSource.ts`, `server/app.ts`, `server/main.ts`
- Test: `annonsassistent/tests/app.test.ts`

**Interfaces:**
- Consumes: `ItemStore` (Task 2), domänfunktioner (Task 1).
- Produces (`server/textSource.ts`):
  ```ts
  export interface TextSource {
    readonly name: string;
    generate(item: Item, imagePaths: string[]): Promise<SiteText>;
  }
  export class NoTextSource implements TextSource { /* generate kastar TextSourceUnavailable */ }
  export class TextSourceUnavailable extends Error {}
  ```
- Produces (`server/app.ts`): `createApp(opts: { store: ItemStore; textSource: TextSource; clientDir?: string }): express.Express`
- HTTP-API (JSON; fel som `{ error: string }` på svenska):
  | Metod och väg | Kropp | Svar |
  |---|---|---|
  | `GET /api/items` | – | `Item[]` |
  | `POST /api/items` | multipart: `images` (1–20 filer), `price`, `notes` | `201 Item` |
  | `GET /api/items/:id` | – | `Item` / 404 |
  | `PATCH /api/items/:id` | `{ price?: string; notes?: string; texts?: Partial<Record<Site, SiteText>> }` | `Item` |
  | `POST /api/items/:id/status` | `{ site: Site; status: 'ej_upplagd' \| 'upplagd' }` | `Item` |
  | `POST /api/items/:id/sold` | `{ site: Site }` | `{ item: Item; removeFrom: Site[] }` |
  | `DELETE /api/items/:id` | – | 204 |
  | `POST /api/items/:id/generate-text` | – | `SiteText` / `501 { error: 'Automatisk text är inte tillgänglig än. Klistra in texten själv.' }` |
  | `GET /images/:id/:file` | – | bildfilen / 404 |
- `main.ts`: `ItemStore(path.join(__dirname,'..','data'))`, `NoTextSource`, `clientDir = dist`, `listen(5170, '0.0.0.0')`, logga `Öppna på telefonen: http://<IPv4>:5170` för varje icke-intern IPv4 från `os.networkInterfaces()`.

- [ ] **Step 1: Skriv de fallerande testerna** med supertest mot `createApp` (temporär datakatalog, små testbilder genererade som buffertar med JPEG-/PNG-signatur):
  - `POST /api/items` med 2 JPEG + pris `"1 200"` ⇒ 201, `price === 1200`, `images.length === 2`, filerna finns i `store.imageDir(id)`.
  - Utan bilder ⇒ 400 `"Lägg till minst en bild"`; pris `"abc"` ⇒ 400 `"Ange priset i hela kronor"`.
  - En `.heic`/`image/heic`-fil ⇒ 400 `"Bildformatet stöds inte (använd JPG, PNG eller WebP)"`.
  - 21 bilder ⇒ 400 `"Högst 20 bilder per artikel"`; en bild > 25 MB ⇒ 413 `"Bilden är för stor (högst 25 MB)"`.
  - `PATCH` texter för `vinted` ändrar bara vinted.
  - `status` + `sold` ger `removeFrom` som i Task 1; `status` på såld artikel ⇒ 409.
  - `GET /images/:id/<fil>` ⇒ 200; `GET /images/:id/..%2Fitems.json` och `/images/..%2F..%2Fpackage.json/x` ⇒ 404.
  - `generate-text` med `NoTextSource` ⇒ 501 med texten ovan.
  - `DELETE` ⇒ 204, sedan `GET` ⇒ 404.
- [ ] **Step 2: Kör** `npx vitest run tests/app.test.ts` – Expected: FAIL.
- [ ] **Step 3: Implementera** `textSource.ts`, `app.ts`, `main.ts`. multer med diskStorage till `store.imageDir(id)` och filnamn `<löpnummer>.<ext>` utifrån mimetypen (`image/jpeg`→`jpg`, `image/png`→`png`, `image/webp`→`webp`); `limits: { fileSize: 25 * 1024 * 1024, files: 20 }`. Id: `crypto.randomUUID()`. Bildvägen: kräv att `id` är ett UUID och `file` matchar `/^\d+\.(jpg|png|webp)$/`, annars 404. Rensa bildkatalogen om skapandet misslyckas.
- [ ] **Step 4: Kör** testerna – Expected: PASS.
- [ ] **Step 5: Commit** `"Annonsassistent: server-API och bilder"`

### Task 4: Gränssnitt – lista och ny artikel

**Files:**
- Create: `annonsassistent/vite.config.ts`, `index.html` (`lang="sv"`, titel "Annonsassistent", viewport för mobil), `client/main.tsx`, `client/App.tsx`, `client/api.ts`, `client/ItemList.tsx`, `client/NewItem.tsx`, `client/styles.css`

**Interfaces:**
- Consumes: HTTP-API (Task 3), typer (Task 1).
- Produces (`client/api.ts`): `listItems(): Promise<Item[]>`, `getItem(id)`, `createItem(form: FormData): Promise<Item>`, `updateItem(id, patch)`, `setSiteStatus(id, site, status)`, `markItemSold(id, site): Promise<{item: Item; removeFrom: Site[]}>`, `deleteItem(id)`, `generateText(id): Promise<SiteText>`. Alla kastar `Error` med serverns `error`-text.
- Routing i `App.tsx` via `location.hash`: `#/` lista, `#/ny` ny artikel, `#/artikel/<id>` artikelvy (Task 5).
- Vite: `server.proxy` för `/api` och `/images` till `http://localhost:5170` i dev; bygger till `dist/`.

- [ ] **Step 1: Implementera listvyn:** kort per artikel med första bilden, pris "1 200 kr" (`toLocaleString('sv-SE')`), tre statusmärken (Ej upplagd / Upplagd / Såld) per sajt, knapp "Ny artikel". Tom lista: "Inga artiklar än. Tryck på Ny artikel."
- [ ] **Step 2: Implementera ny artikel:** `<input type="file" accept="image/jpeg,image/png,image/webp" multiple>` (ingen `capture`, så både kamera och galleri går), förhandsvisning, pris (textfält, `inputmode="numeric"`), anteckningar, knapp "Spara". Visar serverns fel. Efter sparande: gå till `#/artikel/<id>`.
- [ ] **Step 3: Verifiera:** `npm run build` – Expected: inga fel. Starta `npm start`, öppna i Playwright med `devices['Pixel 7']`, ladda upp två testbilder med pris 1200 ⇒ artikeln syns i listan med "1 200 kr" och tre "Ej upplagd".
- [ ] **Step 4: Commit** `"Annonsassistent: lista och ny artikel"`

### Task 5: Gränssnitt – texter, publicera och såld

**Files:**
- Create: `annonsassistent/client/ItemView.tsx`, `client/copyText.ts`, `client/siteLinks.ts`
- Test: `annonsassistent/tests/copyText.test.ts`

**Interfaces:**
- Consumes: `client/api.ts` (Task 4).
- Produces:
  - `copyText(text: string, env?: { clipboard?: { writeText(t: string): Promise<void> }; execCopy: (t: string) => boolean }): Promise<boolean>` – använder `clipboard` om den finns och lyckas, annars `execCopy`; returnerar om det lyckades. Standard-`env` byggs från `navigator.clipboard` (kan vara `undefined`) och en `execCopy` som lägger texten i en dold `textarea`, markerar den och kör `document.execCommand('copy')`.
  - `NEW_LISTING_URL: Record<Site, string>` i `siteLinks.ts` = `{ tradera: 'https://www.tradera.com/selling/new', vinted: 'https://www.vinted.se/items/new', blocket: 'https://www.blocket.se/annonser/ny' }` med kommentaren `// Overifierade adresser: kontrollera i fas 2 på användarens dator.`

- [ ] **Step 1: Skriv de fallerande testerna** för `copyText`:
  - `clipboard` saknas ⇒ `execCopy` anropas med texten, resultat `true`.
  - `clipboard.writeText` avvisar ⇒ faller tillbaka till `execCopy`.
  - `clipboard` lyckas ⇒ `execCopy` anropas inte.
  - båda misslyckas ⇒ `false`.
- [ ] **Step 2: Kör** `npx vitest run tests/copyText.test.ts` – Expected: FAIL. Implementera. Kör igen – Expected: PASS.
- [ ] **Step 3: Implementera artikelvyn:**
  - Bilder i rad; under varje bild en länk "Spara bild" (`<a href=... download>`).
  - Pris och anteckningar redigerbara.
  - Knapp "Hämta text automatiskt" → `generateText`; vid 501 visas serverns text.
  - Flikar Tradera / Vinted / Blocket. Varje flik: rubrik- och beskrivningsfält (sparas med `updateItem` när fältet lämnas), knapp "Använd den här texten för alla sajter", knappar "Kopiera rubrik", "Kopiera beskrivning" (visar "Kopierat" eller "Kunde inte kopiera – markera texten och kopiera själv"), "Öppna ny annons" (`NEW_LISTING_URL`, ny flik), "Jag har lagt upp den" / "Ångra upplagd".
  - Knapp "Markera som såld" → välj sajt → visar "Ta bort annonsen på: Vinted, Blocket" för `removeFrom`, eller "Inga andra annonser att ta bort".
  - Knapp "Ta bort artikel" med bekräftelse.
- [ ] **Step 4: Verifiera** i Playwright med `devices['Pixel 7']` mot `http://<LAN-IP>:5170` (osäkert ursprung): skriv text på Tradera-fliken, "Använd för alla sajter" ⇒ Vinted-fliken har samma text; "Kopiera rubrik" visar "Kopierat"; markera Tradera och Blocket upplagda, sälj på Tradera ⇒ "Ta bort annonsen på: Blocket"; ladda om ⇒ allt kvar.
- [ ] **Step 5: Commit** `"Annonsassistent: texter, publicering och såld"`

### Task 6: Start på Windows och guide

**Files:**
- Create: `annonsassistent/starta.bat`, `annonsassistent/README.md`

- [ ] **Step 1: Skriv `starta.bat`:** kontrollera att `node` finns (annars skriv "Installera Node.js 22 eller senare från nodejs.org" och `pause`), `npm install` om `node_modules` saknas, `npm run build`, `npm start`. Fönstret ska stå kvar vid fel (`pause`).
- [ ] **Step 2: Skriv README.md (svenska):** installera Node.js, dubbelklicka `starta.bat`, tillåt i Windows-brandväggen (privata nätverk), öppna adressen som visas på telefonen (samma wifi), hur man använder appen, var data ligger och hur man säkerhetskopierar `data/`. Avsnitt "Kommer i fas 2": Tradera-text, Tailscale.
- [ ] **Step 3: Verifiera:** `npm test` och `npm run build` i `annonsassistent/` – Expected: alla tester PASS, bygget utan fel. (`starta.bat` kan inte köras i utvecklingsmiljön; testas av användaren.)
- [ ] **Step 4: Commit** `"Annonsassistent: start på Windows och guide"`

---

## Fas 2 (egen plan, i en session på användarens Windows-dator)

Kartlägga Traderas formulär för ny annons, bygga `TraderaTextSource implements TextSource` med Playwright och egen Chrome-profil, verifiera `NEW_LISTING_URL`, och testa Dela-funktionen om HTTPS läggs till.
