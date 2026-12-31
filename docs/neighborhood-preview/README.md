# Kvarteret – bostäder och hotell

Utgångspunkt: kvartersgrenen `neighborhood-blockout-preview` och senaste main (`e39a8a0`, Machines Tier 2). Integrationsgrenen utgår från main, med skissens befintliga arbete bevarat.

## Starta

```sh
git fetch origin
git switch -c neighborhood-blockout-preview --track origin/neighborhood-blockout-preview
npm ci
npm run dev
```

Öppna Vites lokala adress (normalt `http://localhost:5173/`).

- `/neighborhood-preview/` – fristående översikt av kvarteret.
- `/home-preview/` – fristående förhandsvisning av referenshuset.
- `/` – starta en ny Worker-fabrik i Singleplayer; gå genom grinden till det röda referenshuset Home 2. Ta en rå skivad potatisportion med dig. Interagera med ugnens lucka (E), lägg portionen i ugnen (Q), stäng, vänta tills bakningen är klar, öppna och smaka (Q). Upptäckten låser upp en dold researchnod. V byter kameravy.

## Byggt i prototypen

- 15 tomter och 16 byggnadsvolymer med blandad placering, kullar/dalar, mindre branta vägar, tomtgränser, häckar och staket; spelarens tomt behåller sin storlek. Fem bostadshus, granngård, grönsaksfarm, lager, kontor, hotell, Country Pub, Millhaven Manufacturing och Obsidian Applied Science.
- Rött referenshus med två våningar, interiör och fungerande upptäcktsugn för skivad potatis. Dold upptäckt av ugnsbakade chips, sparning och research.
- Home 3–5 och hotellet är nu detaljerade modeller med besöksbara interiörer. Övriga verksamhetsbyggnader är i huvudsak blockout och dekor; NPC-liv, inbrott och questkedjor är inte byggda. Ingen ny fabriksugn eller försäljningsprodukt. Kvartersutforskning är inte aktiverad i multiplayer.

## Home 1 – snickarens timmerstuga

- Fristående vy: `/home-1-preview/`. Modellen ligger i `src/neighborhood-home1.js`, gång och dörr i `src/neighborhood-home1-walk.js`. I `neighborhood-world.js` finns bara inkopplingen.
- Ett plan, 6,5 × 6,2 m: kök och vardagsrum med öppet tak, sovrum, badrum. E öppnar dörren.
- Loftet syns men stegen är uppdragen. Motorsågen i skjulet är en egen grupp (`groups.chainsaw`). Båda är bara dekor, utan spelmekanik.

## Home 3–5 och hotellet
De nya husen använder de godkända 3D-prototyperna i `src/neighborhood-homes-detail.js`, hotellet i `src/neighborhood-hotel.js`. En gemensam adapter kopplar in nya dörrar, verkliga trappor och hotellhiss i singleplayer. E öppnar/stänger dörrar, Q väljer våning i hissen och E startar resan; gå ut när dörren öppnats. Tomter, höjd och infarter anpassade efter uppmätta modellmått; Home 1/2:s befintliga gånglogik och ugn bevaras.

## Verifiering
164 automatiska tester godkända, inklusive verkliga världsmått, placerade hus, entréer, trappor och hiss. Normal-, Admin Playtest- och bulk-preview-build godkända; Admin-bundlen byte-identisk med senaste main. Förhandsvisningen renderade alla sju kameravinklar i Chromium utan sidfel. Ny Worker-sparning skapades via ordinarie meny, gång och E vid Home 3 verifierades i Chromium med renderingen avstängd för logiktestet. Visuell fullspelskontroll och hosted multiplayer återstår; multiplayer-utforskning är inte aktiverad. Tidigare ugnskörning och sparlogik finns i tester, men fullständig ny ugnssession är inte verifierad på integrationsträdet.

## Skärmbilder

![Detaljerade bostäder och hotell i kvarteret](Neighborhood_Detailed_Overview.jpg)

![Kvarteret från fabriken](Neighborhood_Detailed_Landscape.jpg)

![Kvarter v12 – tidigare förhandsvisning](Neighborhood_v12_Overview.png)

![Home 2 – faktisk fristående förhandsvisning](Home_2_Exterior.png)

![Tidigare verifierad lokal ugnskörning](Oven_03_GoldenChips_Previous.png)

Se även [ROADMAP.md](../../ROADMAP.md). Ursprunglig v12-patch SHA256: `40c88ea75bc54a2f146ab04dabe6592e2f2de89673ed939fc2d117b712d12695`.

### Home 3 – kvalitetsreferens (granskningsgren 2026-12-30)

Kör `npm ci` och `npm run dev`, öppna `/docs/neighborhood-preview/home3-review.html`. Granskningsvyn laddar samma optimerade GLB och dörrleder som det ordinarie spelet. Otto godkände Blender-varianten och vi har tätat garagets tak. Sex kontrollstrålar verifierar stängd takanslutning. Den här sidan är lokal QA, inte ett nytt spelläge. De andra bostadshusen och hotellet är oförändrade. Källskript och bygginstruktioner finns i `tools/art/home3/`.

### Hotellet – kvalitetsreferens (2026-12-30)

Kör `npm ci`, `npm run dev` och öppna `/docs/neighborhood-preview/hotel-review.html`. Åtta fasta kameravinklar använder samma hotellmodell och geometribatchning som det ordinarie spelet. Tre plan, tio gästrum, trappa och hiss är oförändrade i navigeringen. Modellens materialkartor genereras deterministiskt; inga externa texturer eller nya nätverksanrop. Granskningsvyn är inte en extra spelmeny.

Fortsatt kvalitetslyft: Blenders materialfamilj och elva möbeltyper i `tools/art/hotel/`, samt extra kameraalternativ Nightstand och Open drawer. I vanliga spelvyn väljer spelaren låda med siktet och E. Förhandsvisningen har samma GLB/pivoter och kan visa en öppnad låda, men själva spelinteraktionen testas via vanlig start och verklig navigation.

### Home 2 – kvalitetsgranskning (31 december)
Starta `npm run dev` och öppna `/docs/neighborhood-preview/home2-review.html`. Samma kameravinklar kan växlas mellan föregående och förfinad modell. Testa garderob, sängbord, köksskåp och kommodlådor i ordinarie Singleplayer med E vid respektive handtag. Badrummet har granskningsvyer för kommod, dusch och utdragen kommodlåda. Provugnen använder oförändrad E/Q-logik.

### Home 4 – kvalitetsgranskning (31 december)
Starta `npm run dev` och öppna `/docs/neighborhood-preview/home4-review.html`. Växla mellan tidigare och förfinad modell vid samma kameravinklar. Uterum, veranda, kök, badrum, sovrum och öppningsbar förvaring har egna granskningsvyer. Ordinarie Singleplayer använder riktiga E-interaktioner och oförändrade dörrar/trappa.

### Home 1, Home 5, grönsaksgården och Country Pub (31 december)
De fyra byggnaderna har förfinats parallellt utifrån de godkända husen och hotellet. Starta `npm run dev`, öppna respektive granskningsvy och jämför samma kameravinklar:
- `/docs/neighborhood-preview/home1-review.html` – timmerstugan, veranda, kök, badrum, loft och verkstadsdetaljer.
- `/docs/neighborhood-preview/home5-review.html` – gula huset med verkstad, separat skjul, två våningar och öppningsbar förvaring.
- `/docs/neighborhood-preview/vegetable-farm-review.html` – växthus, odlingsrader och staket; interiör synlig genom glas, tidigare kollision kvar.
- `/docs/neighborhood-preview/pub-review.html` – bar, servering, uteservering och toalett; riktig entré och öppningsbar förvaring.
I ordinarie Singleplayer ligger de kvar på befintliga tomter. Ingen ny quest eller odlingsmekanik har lagts till. Gemensam utforskning i multiplayer återstår.

### Kontor, lager och gård (31 december)
Starta `npm run dev` och öppna:
- `/docs/neighborhood-preview/offices-review.html` – litet och högt kontor, före/efter, mötesrum, reception, arkiv och hiss.
- `/docs/neighborhood-preview/warehouse-review.html` – de båda lagerlokalerna, fasader, lastportar, pallställ och expedition.
- `/docs/neighborhood-preview/farmstead-review.html` – gården före/efter, boningshusets rum, lada och verkstad.
De sex modellerna använder riktiga dörrleder och lokal navigation i ordinarie Singleplayer. Högkontoret har fem plan med trappor och hiss; Q väljer våning och E startar. Förhandsvisningarna använder samma Three.js-modeller som spelet. Inga nya upptäcktsuppdrag.

### Millhaven Manufacturing (31 december)
Starta `npm run dev` och öppna `/docs/neighborhood-preview/millhaven-review.html`. Samma faktiska Three.js-modell som ordinarie Singleplayer: 23 × 13,5 m hall, 3,4 m breda gångar, övervåningens manager- och planeringskontor med galleri, verklig källare med sex personal- och teknikrum. Välj Ground, Upper och Basement för planlösning. I vanliga spelet finns stålstaket, separata infarter, personalentré, lastport och bakdörr. Gå i de fysiska U-trapporna mellan nivåerna. E öppnar entréer, rumsdörrar och enskilda plåtskåp vid handtaget. Maskiner är miljömodeller och ingen ny produktion eller quest har aktiverats.
