# Resell Radar Sverige

Dashboard för Vinted → Tradera-arbitrage: aktuella fynd, live-priskoll mot Traderas API och en vinstkalkylator. Finns som webbapp och som Android-app (via [Capacitor](https://capacitorjs.com)).

## Installera på Android

1. Varje push till GitHub bygger en APK-fil automatiskt (arbetsflödet **Bygg Android-app** under fliken *Actions*).
2. Öppna den senaste körningen och ladda ner artefakten **resell-radar-apk** (en zip med `app-debug.apk`).
3. Packa upp och öppna `app-debug.apk` på telefonen. Tillåt "installera okända appar" för webbläsaren/filhanteraren när Android frågar.

### Tradera-sökning i appen

Live-sökningen behöver Tradera-nycklar. Lägg in dem som repository secrets på GitHub (*Settings → Secrets and variables → Actions*):

- `VITE_TRADERA_APP_ID`
- `VITE_TRADERA_APP_KEY`

Nycklarna byggs in i appen, så dela inte APK-filen med andra.

## Utveckling

```bash
npm install
npm run dev            # webbversion med Vite-proxy mot Tradera (nycklar i .env.local)
npm run android:sync   # bygg webben och kopiera in i android/
npm run android:open   # öppna projektet i Android Studio
```

Fynd sparas lokalt på enheten (localStorage) och finns kvar när appen startas om.
