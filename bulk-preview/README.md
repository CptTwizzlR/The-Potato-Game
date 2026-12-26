# Industrial Production Line – isolerad prototyp

Öppna `/bulk-preview/` i utvecklingsversionen. Detta är ett fristående testlabb, inte en del av den riktiga fabriken eller Admin Playtest. En fabriksbyggd produktionslinje och The Inventor-questen återstår; multiplayer och riktiga sparfiler är inte kopplade.

- Load 48 potatoes lägger råpotatis från det egna testlagret i en vald intagsmodul.
- Start line kör hela kedjan. 12 portioner motsvarar en kartong i testmodellen. Maskiner och band har egna begränsade lager. Förbrukning debiteras när satsen påbörjas. Avhämtning och testförsäljning är separata.
- Build mode pausar fabriken. Välj modul, flytta den till en ledig ruta, koppla OUT till rätt efterföljande IN eller köp ytterligare moduler. Parallel fryer lägger automatiskt till en andra fritös och två anslutningar. Grid view är en fullt fungerande alternativvy.
- Kontrollera flaskhalsar, reserverade laster, lager, slitage, el och underhåll. Testpriser/tider/kapacitet är endast prototypvärden.
- Alla ändringar i prototypens spelstatus sker i `src/bulk-production.js`, avskilt från ordinarie spelstatus. Båda ordinarie distributionspaketen byggs oförändrade.

Verifiering: `node --test test/*.test.mjs`, `npm run build` och webbläsartest på den byggda testvyn.
