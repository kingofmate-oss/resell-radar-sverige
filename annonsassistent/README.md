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
2. Hämta koden: öppna repot på GitHub, välj rätt gren, tryck **Code → Download ZIP**
   och packa upp filen. Lägg mappen `annonsassistent` där du vill ha den,
   t.ex. i `C:\Users\<du>\annonsassistent`.

## Starta

1. Dubbelklicka på **`starta.bat`**. Första gången installeras det som behövs,
   det kan ta några minuter.
2. Om Windows frågar om brandväggen: kryssa i **privata nätverk** och tillåt.
3. I fönstret står en rad som `Öppna på telefonen: http://192.168.1.23:5170`.
   Skriv in den adressen i Chrome på telefonen.
4. Låt fönstret vara öppet. Stänger du det stängs appen av.

## Telefonen når inte appen

- Kontrollera att telefonen och datorn är på **samma wifi**, inte ett gästnätverk.
- Windows 11 markerar ofta nya wifi-nätverk som **Offentligt**, och då stoppar
  brandväggen telefonen. Ändra till **Privat**: Inställningar → Nätverk och
  Internet → Wi-Fi → ditt nätverk → Nätverksprofiltyp → **Privat**.
- Står det "Appen körs redan" i fönstret: stäng det andra fönstret och starta igen.

## Uppdatera

Ladda ner den nya versionen, ersätt alla filer **utom mappen `data`**, ta
bort mappen `node_modules` och dubbelklicka på `starta.bat` igen.

## Använda

- **Ny artikel:** fota eller välj bilder, en eller flera åt gången (JPG, PNG
  eller WebP, högst 20 bilder och 25 MB per bild), skriv priset i hela kronor
  och spara.
- **Skapa text:** tryck "Skapa text". Appen öppnar ett eget Chrome-fönster på
  datorn, lägger in bilderna på Traderas sida för ny annons, trycker
  "Fortsätt" och hämtar rubriken och beskrivningen som Traderas AI skriver.
  Sedan tar den bort utkastet den skapade på Tradera och stänger fönstret.
  Texten fylls i för Tradera, Vinted och Blocket. Det tar ungefär 20 sekunder.
  Roboten trycker aldrig på Publicera. Bara JPG- och PNG-bilder skickas till
  Tradera.
- **Första gången** du trycker "Skapa text" visas Traderas inloggning i
  robotens Chrome-fönster. Logga in där och tryck "Skapa text" igen.
  Inloggningen sparas i `data\chrome-profil` och delas inte med din vanliga
  Chrome.
- **Text för hand:** skriv rubrik och beskrivning på en flik och tryck
  "Använd den här texten för alla sajter". Ändra sedan per sajt om du vill.
- **Lägga upp:** "Kopiera rubrik", "Kopiera beskrivning", "Spara bild" och
  "Öppna ny annons". Klistra in på sajten och publicera. Tryck sedan
  "Jag har lagt upp den".
- **Såld:** tryck "Såld på …" och bekräfta. Appen visar var du ska ta bort
  annonsen. När du tagit bort den, gå till den sajtens flik och tryck
  "Jag har tagit bort annonsen".

## Dina data

Allt sparas i mappen `annonsassistent\data` på datorn (`items.json` och
bilderna). Kopiera den mappen om du vill ha en säkerhetskopia.

## Kommer senare

- Tailscale, så att appen går att installera på hemskärmen, kan dela direkt
  till sajternas appar och nås även utanför hemmet.

## För utvecklare

`npm run dev` (server) och `npm run dev:client` (gränssnitt med hot reload),
`npm test`, `npm run build`, `npm start`. Server på port 5170.
