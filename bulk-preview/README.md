# Industrial Production Line – isolerad prototyp

Öppna `/bulk-preview/` i utvecklingsversionen. Detta är ett fristående testlabb, inte en del av den riktiga fabriken eller Admin Playtest. En fabriksbyggd produktionslinje och The Inventor-questen återstår; multiplayer och riktiga sparfiler är inte kopplade.

- Load 48 potatoes lägger råpotatis från det egna testlagret i en vald intagsmodul.
- Start line kör hela kedjan. 12 portioner motsvarar en kartong i testmodellen. Maskiner och band har egna begränsade lager. Förbrukning debiteras när satsen påbörjas. Avhämtning och testförsäljning är separata.
- Build mode pausar fabriken. Välj modul, flytta den till en ledig ruta, koppla OUT till rätt efterföljande IN eller köp ytterligare moduler. Parallel fryer lägger automatiskt till en andra fritös och två anslutningar. Grid view är en fullt fungerande alternativvy.
- Kontrollera flaskhalsar, reserverade laster, lager, slitage, el och underhåll. Testpriser/tider/kapacitet är endast prototypvärden.
- Alla ändringar i prototypens spelstatus sker i `src/bulk-production.js`, avskilt från ordinarie spelstatus. Båda ordinarie distributionspaketen byggs oförändrade.

Verifiering: `node --test test/*.test.mjs`, `npm run build` och webbläsartest på den byggda testvyn.

## Integrerad byggförhandsvisning
Förhandsvisningens knapp **In-game Build Mode** skapar en ny namngiven Bulk Line Playtest-fabrik, inte en ändring av en befintlig sparning. Factory Hall har pengar, råpotatis och redan anlända provleveranser för att kunna prova installationen direkt. I det vanliga spelet krävs Hall, The Inventor:s upptäckt och Bulk Production Lines-research; uppdraget för The Inventor byggs senare.

- Hämta leveranserna vid kontoret (Hall har inte starttomtens brevlåda).
- Håll B eller tryck D-pad upp, gå till den fysiska Bulk Equipment-lådan. Q/A/✕ väljer en modul; 1/2 eller D-pad väljer mellan levererade typer, Backspace/L1 roterar och Q placerar på golvrutnätet.
- Sikta på en moduls OUT i byggläget, tryck E/R2, gå till nästa moduls IN, Q/A/✕ väljer och E/R2 bekräftar den förhandsvisade breda bandvägen. Bandsegment måste vara beställda och uppackade. Sikta på ett tomt band och Q för att koppla loss.
- Lämna byggläge. Vid intaget laddar Q upp till 48 Russet från verkligt potatislager, E startar eller pausar den gemensamma linjen. Vid övriga moduler kan E stoppa/starta och F serva. Q vid Dispatch överför hela kartonger till det ordinarie lagret för Sales.
- Förbrukning, el och servicekit beställs under Ordering → Equipment → Machines → Bulk supplies. Första produktvarianten är Classic Salted. Värden är preliminära för playtest; olika sorter och recept, uppdraget och full extern multiplayerverifiering återstår.
