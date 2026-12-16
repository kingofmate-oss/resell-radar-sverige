# Annonsassistent

Lägg in bilder och pris på det du ska sälja, en gång. Appen hjälper dig sedan
att lägga upp annonsen på Tradera, Vinted och Blocket: kopiera rubrik och
beskrivning, spara bilderna och öppna sidan för ny annons. Du trycker själv på
publicera på varje sajt. När något säljs påminner appen dig om var annonsen
ska tas bort.

Appen körs gratis på din egen Windows-dator. Du använder den från telefonen
när telefonen är på samma wifi som datorn.

## Installera (en gång)

1. Installera **Node.js** (version 22 eller senare) från https://nodejs.org.
   Välj "LTS" och klicka dig igenom installationen.
2. Lägg mappen `annonsassistent` där du vill ha den, t.ex. i `C:\Users\<du>\annonsassistent`.

## Starta

1. Dubbelklicka på **`starta.bat`**. Första gången installeras det som behövs,
   det kan ta några minuter.
2. Om Windows frågar om brandväggen: tillåt för **privata nätverk**.
3. I fönstret står en rad som `Öppna på telefonen: http://192.168.1.23:5170`.
   Skriv in den adressen i Chrome på telefonen.
4. Låt fönstret vara öppet. Stänger du det stängs appen av.

## Använda

- **Ny artikel:** fota eller välj bilder (JPG, PNG eller WebP, högst 20 bilder
  och 25 MB per bild), skriv priset i hela kronor och spara.
- **Text:** skriv rubrik och beskrivning på en flik och tryck
  "Använd den här texten för alla sajter". Ändra sedan per sajt om du vill.
- **Lägga upp:** "Kopiera rubrik", "Kopiera beskrivning", "Spara bild" och
  "Öppna ny annons". Klistra in på sajten och publicera. Tryck sedan
  "Jag har lagt upp den".
- **Såld:** tryck "Såld på …". Appen visar var du ska ta bort annonsen.

## Dina data

Allt sparas i mappen `annonsassistent\data` på datorn (`items.json` och
bilderna). Kopiera den mappen om du vill ha en säkerhetskopia.

## Kommer i fas 2

- Traderas egen AI skriver texten automatiskt ("Hämta text automatiskt").
- Tailscale, så att appen går att installera på hemskärmen, kan dela direkt
  till sajternas appar och nås även utanför hemmet.

## För utvecklare

`npm run dev` (server) och `npm run dev:client` (gränssnitt med hot reload),
`npm test`, `npm run build`, `npm start`. Server på port 5170.
