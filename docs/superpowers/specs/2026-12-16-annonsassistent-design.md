# Annonsassistent – design

Datum: 2026-12-16
Status: Godkänd av användaren 2026-12-16 ("vi testar").

## Syfte och varför

Användaren säljer egna saker på Vinted, Tradera och Blocket. Det som tar tid
är att skriva annonstexter och att lägga upp samma sak tre gånger. Appen ska
göra det snabbt: man lägger in bilder och pris en gång, AI skriver texten, och
annonsen blir redo för alla tre sajterna. Det ska kosta så lite som möjligt
att köra, helst inget.

## Mål

- Lägga in en artikel med bilder och pris (priset sätter användaren alltid
  själv).
- Rubrik och beskrivning skrivs av **Traderas egen AI**: appen styr en
  Chrome-webbläsare på användarens dator, lägger in bilderna i Traderas
  formulär för ny annons, låter Traderas AI skriva och hämtar texten.
  Gratis, ingen egen AI-tjänst behövs.
- Texten går alltid att redigera, och kan justeras per sajt, före
  publicering.
- Alla tre sajterna: appen förbereder allt (kopiera text, spara bilder,
  öppna sidan för ny annons) och användaren trycker själv på publicera.
- Översikt över alla artiklar med status per sajt: ej upplagd, upplagd, såld.
- När en artikel markeras som såld påminner appen om att ta bort annonsen på
  de andra sajterna, så samma sak inte säljs två gånger.
- Fungerar bra på användarens Android-telefon, så man kan fota och lägga in
  direkt.
- Kostar inget att köra: appen körs på användarens egen Windows-dator.

## Icke-mål

- Ingen automatisk prissättning eller prisförslag.
- Ingen hantering av köpare, meddelanden, frakt eller betalning.
- Inga flera användare eller konton, appen är för en person.
- Ingen betald server på internet och ingen app i Play Butik.
- Ingen egen AI-tjänst (t.ex. Anthropic) i första versionen. Kan läggas till
  senare som alternativ textkälla.

## Anti-mål (räknas som misslyckande även om det fungerar tekniskt)

- Att roboten publicerar något. Den får bara lägga in bilder och läsa av
  text på Tradera, aldrig trycka på publicera eller lägga upp en annons.
- Robotstyrning av Vinteds eller Blockets webbsidor. Där publicerar
  användaren själv.
- Att roboten körs utan att användaren bett om det: bara när användaren
  trycker på knappen, en artikel i taget, i normal mänsklig takt.
- Inloggningsuppgifter till Tradera i appens kod eller data. Användaren
  loggar in själv i robotens webbläsarfönster.

## Risker och begränsningar

- **Traderas villkor.** Att styra Traderas sajt med en robot strider troligen
  mot deras villkor och kan i värsta fall ge spärrat konto. Användaren känner
  till detta och valde 2026-12-16 att testa. Risken hålls nere genom
  reglerna under anti-mål.
- **Sajten ändras.** Om Tradera ändrar sitt formulär slutar textinhämtningen
  fungera tills appen uppdateras. Därför finns alltid en reserv: ett fält där
  användaren klistrar in eller skriver texten själv.
- **Utkast på Tradera.** Formuläret kan spara ett utkast på användarens konto
  när bilder läggs in. Beslutat 2026-12-16: roboten tar bort det utkast den
  själv skapade (Sälja → Utkast → Radera utkast) och rör aldrig andra utkast.

  Kartlagt 2026-12-16: på `/selling/new` skapas ett utkast direkt. När bilder
  lagts in i `input[name=imageInput]` visas knappen "Fortsätt"
  (`data-test-syi-continue-button`). Efter Fortsätt fyller Traderas AI i
  rubrik (`#shortDescription`), beskrivning (`#tip-tap-editor`) och kategori
  inom några sekunder.
- **Kartläggning kräver användarens dator.** Utvecklingsmiljön når inte
  tradera.com. Exakt hur formuläret fungerar (var bilder laddas upp, hur
  AI-texten startas och var den visas) måste tas fram på användarens dator,
  inloggad på Tradera, innan textinhämtningen byggs.
- Vinted och Blocket saknar öppet API för privatpersoners annonser.
- Traderas AI skriver för Tradera. Samma text används som utgångspunkt för
  Vinted och Blocket; användaren justerar vid behov.

## Vägar vi övervägde

För textens källa:

1. **Traderas AI via Chrome-styrning (vald).** Gratis och använder en AI som
   redan är anpassad för begagnatförsäljning. Nackdelar: risk mot Traderas
   villkor, går sönder när sajten ändras, kräver att datorn är på och
   inloggad på Tradera.
2. **Claude via Anthropics API.** Stabilt och anpassningsbart per sajt, men
   kostar per text. Valdes bort av kostnadsskäl. Kan bli alternativ senare.
3. **Bara manuell inklistring.** Gratis och utan risk, men användaren måste
   själv lägga upp bilderna på Tradera och kopiera texten. Finns kvar som
   reserv.

För appen:

4. **Webbapp med liten server på användarens dator (vald).** Servern håller
   bilder och data och styr webbläsaren. Samma app fungerar i mobil och dator.
5. **Ren webbapp utan server.** Kan inte styra en webbläsare eller spara
   bilder pålitligt. Förkastad.

## Hur användaren möter appen

- **Startsida:** lista över artiklar med miniatyrbild, pris och tre små
  statusmärken (Tradera / Vinted / Blocket). Knapp "Ny artikel".
- **Ny artikel:** ladda upp eller fota bilder (flera), pris i kronor,
  valfria anteckningar. Knapp "Hämta text från Tradera".
- **Hämta text:** appen visar att den arbetar ("Lägger in bilder på
  Tradera…", "Väntar på Traderas text…"). Robotens Chrome-fönster syns på
  datorn. När texten är hämtad visas rubrik och beskrivning. Om något går
  fel visas ett tydligt fel och fältet för att klistra in själv.
- **Granska:** en flik per sajt med rubrik och beskrivning, förifyllda med
  Traderas text, redigerbara var för sig.
- **Publicera (samma för alla tre sajterna):** "Kopiera rubrik",
  "Kopiera beskrivning", "Spara bilder" och "Öppna ny annons". Sedan
  "Jag har lagt upp den", som sätter status till upplagd.
- **Markera som såld:** väljer var den såldes. Appen listar de andra sajterna
  där den är upplagd, med en påminnelse om att ta bort dem.
- **Första gången:** appen öppnar robotens Chrome-fönster och ber användaren
  logga in på Tradera där. Inloggningen sparas i robotens egen
  webbläsarprofil.

## Var appen körs (beslutat 2026-12-16)

- Servern körs på användarens Windows-dator. Data och bilder ligger där.
- Första versionen: telefonen når appen via datorns adress på hemmets
  wifi. Fotografering och uppladdning fungerar. Installation på hemskärmen
  och Dela-knappen kräver HTTPS och fungerar därför inte i den här
  versionen, så kopiera och spara används.
- Senare, om användaren vill: Tailscale (gratis för privat bruk) ger en
  privat HTTPS-adress. Då går appen att installera på hemskärmen, Dela-knappen
  fungerar, och appen nås även utanför hemmet så länge datorn är på.
  Appen byggs så att detta bara är en inställning, ingen ombyggnad.
- Appen fungerar bara när datorn är påslagen. Textinhämtning kräver dessutom
  att robotens webbläsare är inloggad på Tradera.

## Dela till sajternas appar (senare, med HTTPS)

På Android kan appen dela bilder och text direkt till Vinted-, Tradera- eller
Blocket-appen via systemets Dela-funktion. Det är osäkert hur bra de apparna
tar emot det, så det testas när HTTPS finns. Kopiera och spara finns alltid
kvar.

## Tekniska val (mina val, kan ändras)

- Gränssnitt: React + TypeScript + Vite, samma som i Resell Radar,
  mobilanpassat, förberett som installerbar webbapp (PWA).
- Server: Node + TypeScript. Data i SQLite, bilder som filer på datorn.
- Webbläsarstyrning: Playwright med en egen, beständig Chrome-profil för
  roboten (inte användarens vanliga Chrome-profil, som är låst medan Chrome
  är öppet). Fönstret visas, inte dolt, så användaren ser vad som händer.
- Servern lyssnar bara på det lokala nätverket, inte mot internet.
- Textkällan byggs som ett utbytbart steg, så att Claude eller annan AI kan
  läggas till senare utan ombyggnad.
- Byggs i det här repot som ett nytt projekt i en egen mapp, eftersom
  utvecklingsmiljön bara kan pusha hit. Kan flyttas till ett eget repo
  senare.
- Start på Windows: ett enkelt startskript (dubbelklick) och en kort
  installationsguide.

## Lämnas till den som bygger

- Exakt databasschema och API mellan gränssnitt och server.
- Hur bilder skalas innan de laddas upp till Tradera.
- Felhantering, tidsgränser och omförsök för textinhämtningen.
- Hur Traderas formulär styrs i detalj, efter kartläggning på användarens
  dator.

## Öppna frågor till användaren

Inga kvar för designen. Kartläggningen av Traderas formulär kräver
användarens dator (se risker), och det tas upp i byggplanen.
