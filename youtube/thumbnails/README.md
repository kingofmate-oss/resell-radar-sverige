# Miniatyrbilder och kanalgrafik

| Fil | Används till | Storlek |
|---|---|---|
| `film1-500-till-5000.png` | Film 1 – 500 → 5 000 kr | 1280×720 |
| `film2-saljer-alltid.png` | Film 2 – 10 saker som alltid säljer | 1280×720 |
| `film3-loppis-300.png` | Film 3 – Loppisrunda 300 kr | 1280×720 |
| `film4-vinted-vs-tradera.png` | Film 4 – Vinted vs Tradera | 1280×720 |
| `film5-samsta-kopen.png` | Film 5 – Mina 5 sämsta köp | 1280×720 |
| `profilbild.png` | Kanalens profilbild | 800×800 |
| `banner.png` | Kanalbanner (texten ligger inom YouTubes säkra yta) | 2560×1440 |

## Lägg till ditt ansikte (rekommenderas – ger högre klickfrekvens)

1. Ta en bild med tydlig reaktion (förvånad, glad, besviken).
2. Ta bort bakgrunden gratis i Canva eller remove.bg och spara som `ansikte.png` i den här mappen.
3. Kör `node youtube/thumbnails/generera.mjs` från repots rot – alla miniatyrer skapas om med ditt ansikte till vänster.

Ändra siffror och texter i `generera.mjs` så att de stämmer med dina riktiga resultat innan du publicerar.
