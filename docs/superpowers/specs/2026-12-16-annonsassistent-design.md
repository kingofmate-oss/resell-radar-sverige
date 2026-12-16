# Annonsassistent – design

Datum: 2026-12-16
Status: Väntar på användarens godkännande av den här versionen.

## Syfte och varför

Användaren säljer egna saker på Vinted, Tradera och Blocket. Det som tar tid
är att skriva annonstexter och att lägga upp samma sak tre gånger. Appen ska
göra det snabbt: man lägger in bilder och pris en gång, AI skriver texten, och
annonsen blir redo för alla tre sajterna.

## Mål

- Lägga in en artikel med bilder, valfria stödord och pris (priset sätter
  användaren alltid själv).
- AI-genererad rubrik och beskrivning utifrån bilderna och stödorden,
  anpassad per sajt. Texten går alltid att redigera före publicering.
- Alla tre sajterna (Tradera, Vinted, Blocket): appen förbereder allt
  (kopiera text, spara bilder, öppna sidan för ny annons) och användaren
  trycker själv på publicera. Användaren valde 2026-12-16 att inte publicera
  direkt på Tradera via API.
- Översikt över alla artiklar med status per sajt: ej upplagd, upplagd, såld.
- När en artikel markeras som såld påminner appen om att ta bort annonsen på
  de andra sajterna, så samma sak inte säljs två gånger.
- Fungerar bra på användarens Android-telefon, så man kan fota och lägga in
  direkt.
- Kostar inget att köra: appen körs på användarens egen dator. (AI-texterna
  kostar fortfarande en liten summa per text hos Anthropic.)

## Icke-mål

- Ingen automatisk prissättning eller prisförslag.
- Ingen hantering av köpare, meddelanden, frakt eller betalning.
- Inga flera användare eller konton, appen är för en person.
- Ingen betald server på internet och ingen app i Play Butik.

## Anti-mål (räknas som misslyckande även om det fungerar tekniskt)

- Robotstyrning av Vinteds eller Blockets webbsidor. Det bryter mot deras
  villkor och kan få användarens konto avstängt. Användaren har godkänt att
  publicera själv där.
- API-nycklar som syns i webbläsaren (felet från Resell Radar).
- AI-text som hittar på saker som inte syns på bilderna eller står i
  stödorden, t.ex. märke, storlek eller "oanvänd". Hellre en kortare text.
- Att publicera något användaren inte har sett och godkänt.

## Begränsningar

- Vinted och Blocket saknar öppet API för privatpersoners annonser.
- AI-texter kostar en liten summa per anrop och kräver en API-nyckel hos
  Anthropic.

## Vägar vi övervägde

1. **Webbapp med liten server (vald).** Ett mobilanpassat gränssnitt och en
   server som håller API-nyckeln, bilder och data, och som pratar med Claude. Nycklarna stannar på servern, och samma app fungerar i mobil
   och dator.
2. **Ren webbapp utan server.** Enklare att driftsätta, men API-nycklarna
   hamnar i webbläsaren. Förkastad av samma skäl som Resell Radar fick
   problem.
3. **Webbläsarautomatisering för Vinted och Blocket.** Skulle ge "allt
   automatiskt", men bryter mot villkoren, riskerar kontot och går sönder när
   sajterna ändras. Förkastad, se anti-mål.

## Hur användaren möter appen

- **Startsida:** lista över artiklar med miniatyrbild, pris och tre små
  statusmärken (Tradera / Vinted / Blocket). Knapp "Ny artikel".
- **Ny artikel:** ladda upp eller fota bilder (flera), välj kategori och skick,
  valfria stödord, pris i kronor. Knapp "Skapa text".
- **Granska:** en flik per sajt med rubrik och beskrivning, redigerbara.
  "Skapa ny text" kan köras om.
- **Publicera (samma för alla tre sajterna):** "Kopiera rubrik",
  "Kopiera beskrivning", "Spara bilder" och "Öppna ny annons". Sedan
  "Jag har lagt upp den", som sätter status till upplagd.
- **Markera som såld:** väljer var den såldes. Appen listar de andra sajterna
  där den är upplagd, med en påminnelse om att ta bort dem.

## Var appen körs (beslutat 2026-12-16)

Användaren vill köra gratis på sin egen dator och använda appen från sin
Android-telefon.

- Servern körs på användarens dator. Data och bilder ligger där.
- Första versionen: telefonen når appen via datorns adress på hemmets
  wifi. Användaren vill testa så först (beslutat 2026-12-16). Fotografering
  och uppladdning fungerar. Installation på hemskärmen och Dela-knappen
  kräver HTTPS och fungerar därför inte i den här versionen, så kopiera och
  spara används.
- Senare, om användaren vill: Tailscale (gratis för privat bruk) ger en
  privat HTTPS-adress. Då går appen att installera på hemskärmen, Dela-knappen
  fungerar, och appen nås även utanför hemmet så länge datorn är på.
  Appen byggs så att detta bara är en inställning, ingen ombyggnad.
- Appen fungerar bara när datorn är påslagen.

## Dela till sajternas appar

(Gäller när appen nås via HTTPS, se ovan.) På Android försöker appen dela bilder och text direkt till Vinted-,
Tradera- eller Blocket-appen via systemets Dela-funktion. Det är osäkert hur
bra de apparna tar emot det, så det ska testas tidigt. Kopiera rubrik,
kopiera beskrivning och spara bilder finns alltid kvar som reserv.

## Tekniska val (mina val, kan ändras)

- Gränssnitt: React + TypeScript + Vite, samma som i Resell Radar, som
  installerbar webbapp (PWA) för Android.
- Åtkomst från telefonen via hemmets wifi i första versionen. Servern
  lyssnar bara på det lokala nätverket, inte mot internet.
- Server: Node + TypeScript. Data i SQLite, bilder som filer på servern.
- AI: Claude via Anthropics API, en modell som kan läsa bilder. Exakt modell
  väljs i planen. En prompt per sajt med regler om längd och ton, och att
  bara beskriva det som syns eller står i stödorden.
- Anthropic-nyckeln bara i serverns miljövariabler.
- Byggs i den här katalogen som ett nytt projekt i en egen mapp, eftersom
  utvecklingsmiljön bara kan pusha till det här repot. Kan flyttas till ett
  eget repo senare.

## Lämnas till den som bygger

- Exakt databasschema och API mellan gränssnitt och server.
- Hur bilder komprimeras och skalas innan de skickas till AI.
- Felhantering och omförsök mot Claude.

## Öppna frågor till användaren

Inga kvar. Vilket operativsystem datorn har (Windows eller Mac) behövs
till installationsguiden och frågas i planen.
