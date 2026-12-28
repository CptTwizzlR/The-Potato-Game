# Industrial Production Line – isolerad prototyp

Öppna `/bulk-preview/` i utvecklingsversionen. Detta är ett fristående testlabb med egen ekonomi, inte Admin Playtest. Den integrerade produktionslinjen finns däremot i ordinarie spel i draft #163 och har verifierats lokalt i Factory Hall, både solo och signerad tvåspelar-co-op. Draften är inte mergad till main; The Inventor-uppdraget är framtida arbete.

- Load 48 potatoes lägger råpotatis från det egna testlagret i en vald intagsmodul.
- Start line kör hela kedjan. 12 portioner motsvarar en kartong i testmodellen. Maskiner och band har egna begränsade lager. Förbrukning debiteras när satsen påbörjas. Avhämtning och testförsäljning är separata.
- Build mode pausar fabriken. Välj modul, flytta den till en ledig ruta, koppla OUT till rätt efterföljande IN eller köp ytterligare moduler. Parallel fryer lägger automatiskt till en andra fritös och två anslutningar. Grid view är en fullt fungerande alternativvy.
- Kontrollera flaskhalsar, reserverade laster, lager, slitage, el och underhåll. Testpriser/tider/kapacitet är endast prototypvärden.
- Alla ändringar i prototypens spelstatus sker i `src/bulk-production.js`, avskilt från ordinarie spelstatus. Admin Playtest byggs byte-identiskt med main. Den vanliga spelbuilden i draften har integrerad bulkproduktion.

Verifiering: `node --test test/*.test.mjs`, `npm run build` och webbläsartest på den byggda testvyn.

## Integrerad byggförhandsvisning
Förhandsvisningens knapp **In-game Build Mode** skapar en ny namngiven Bulk Line Playtest-fabrik, inte en ändring av en befintlig sparning. Factory Hall har pengar, råpotatis och redan anlända provleveranser för att kunna prova installationen direkt. I draftens vanliga spel krävs Factory Hall, Industrial Line Design och Bulk Production Lines-research. Denna forskningsväg är provisorisk tills The Inventor-uppdraget byggs; en blueprintflagga i äldre sparningar bevaras.

- Hämta leveranserna vid kontoret (Hall har inte starttomtens brevlåda).
- Håll B eller tryck D-pad upp, gå till den fysiska Bulk Equipment-lådan. Q/A/✕ väljer en modul; 1/2 eller D-pad väljer mellan levererade typer, Backspace/L1 roterar och Q placerar på golvrutnätet.
- Sikta på en moduls OUT i byggläget, tryck E/R2, gå till nästa moduls IN, Q/A/✕ väljer och E/R2 bekräftar den förhandsvisade breda bandvägen. Bandsegment måste vara beställda och uppackade. Sikta på ett tomt band och Q för att koppla loss.
- Lämna byggläge. Vid intaget laddar Q upp till 48 Russet från verkligt potatislager, E startar eller pausar den gemensamma linjen. Vid övriga moduler kan E stoppa/starta och F serva. Q vid Dispatch överför hela kartonger till det ordinarie lagret för Sales.
- Förbrukning, el och servicekit beställs under Ordering → Equipment → Machines → Bulk supplies. Första produktvarianten är Classic Salted. Värden är preliminära för playtest; olika sorter och recept, uppdraget och full extern multiplayerverifiering återstår.

## Verifiering inför publicering

Lokal Chromium: lägg ut alla nio moduler, rotera, anslut OUT → IN, ladda 96 Russet och hämta exakt åtta kartonger. Testa separat omväg och parallell fritös, gästbehörighet, service med ett kit och återanslutning med samma fabrik. Verifiera den gemensamma 30-sekunders Research-noden i Factory Hall och att beställningen finns i Ordering → Equipment → Machines.

Vercel-förhandsvisningen laddades i en behörig session, men WebGL-kontexten kunde inte skapas i molnwebbläsaren. Hosted Supabase/Vercel i riktig spelvy, fler än två spelare och längre fysisk playtest är därför kvar. Använd en separat testfabrik på behörig WebGL-kompatibel dator, inte en befintlig live-sparning.

Lokal slutverifiering efter main #179: 92/92 Node-tester; normal-, Admin- och preview-build passerade. Admin är byte-identisk med main. Gäst köpte Research och slutförde den faktiska 30 s-timern, beställde en fritös genom nya katalogen och hämtade en anländ fritös med Q i ett separat test; värd/gäst hade exakt ett extra exemplar och tom orderlista. Två signerade klienter placerade nio maskiner, kopplade åtta band, lastade 96, hämtade åtta kartonger, servade en fritös med ett kit och återanslöt med samma sparning och resultat. Testerna använde separata testfabriker, inte personliga sparningar.
