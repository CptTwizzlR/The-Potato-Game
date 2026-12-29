# The Potato Game – instruktioner för Codex

The Potato Game är ett 3D-spel för webbläsaren, byggt med Three.js och Vite. Spelaren driver en chipsfabrik från potatis till färdig påse.

## Börja här

1. Läs `CLAUDE.md` för gemensamma arbetsregler, kodstruktur och byggflöde. Använd motsvarande Codex-verktyg när ett verktyg är specifikt för Claude.
2. Läs `ROADMAP.md` för aktuell uppgift, dess kriterier under **Klart när**, och de nyaste filerna i `changelog/` för de senaste ändringarna.
3. Läs `README.md` för översikt och startkommandon.

Vid överlämningen var **Next 29 – Skills och Research** senast klart. Använd roadmapen som källa för aktuell status, inte detta ögonblicksfoto.

## Arbetsregler

- Prata svenska med Otto. All text spelaren ser ska vara på engelska. Skriv kommentarer, dokumentation och commit-meddelanden på svenska.
- Bygg bara det Otto ber om. Arbeta med ett Next-steg i taget. Bygg inte poster under **Idéer**. Ändra inte beslut om balans eller design i roadmapen utan att fråga.
- Skapa en gren från aktuell `main` och en pull request per funktion. Inga staplade pull requests och högst tre öppna samtidigt.
- Varje PR som ändrar spelet ska uppdatera både `ROADMAP.md` och `changelog/` i samma PR. Följ **Gemensam regel för alla AI:er** i `CLAUDE.md`. Märk tydligt vad som är verifierat, byggt men otestat, respektive bara planerat.
- Bocka av ett färdigt Next-steg först när kriterierna under **Klart när** är uppfyllda.
- Ändra spelstatus `G` via `act()` i `src/logic.js`. Lägg balansvärden i `src/config.js`. Bygg vidare i `src/`; lämna referensfilerna i `prototype/` orörda.

## Test och leverans

- Installera med `npm ci`. För en funktion: kör `npm run build`, starta spelet med `npm run dev`, testa ändringen i webbläsaren och kontrollera att inga konsolfel uppstår. Merga en färdig och testad funktion till `main`; Vercel deployar `main` till [the-potato-game.vercel.app](https://the-potato-game.vercel.app).
- Om en fristående version behövs, bygg med `npm run artifact`. Den genererade HTML-filen ska hanteras på disk, inte klistras in i chatten.

## Kontroller

- Tangentbord: **Q** = plocka upp/lägg ned; håll **E** för att arbeta vid en station.
- DualSense: **L2** motsvarar Q, **R2** motsvarar E.
