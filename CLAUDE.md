# The Potato Game – instruktioner för Claude Code

- Spelet är på engelska: alla texter som spelaren ser (UI, skyltar, meddelanden) skrivs på engelska.
- Kommentarer, dokumentation och commit-meddelanden skrivs på svenska.
- Arbeta efter `ROADMAP.md`: ta ett Next-steg i taget, i nummerordning. Bocka av punkterna och skriv en rad under *Logg* när ett steg är klart.
- Ett steg är klart när allt under *Klart när* stämmer, `npm run build` går igenom och spelet startar med `npm run dev` utan fel i konsolen.
- Spelstatus `G` (i `src/state.js`) får bara ändras via `act()` i `src/logic.js`. Det håller dörren öppen för multiplayer (Next 6).
- Balansvärden (priser, tider, haverichans) hör hemma i `src/config.js`, inte i spelkoden.
- `prototype/` är fristående referensversioner. Ändra dem inte, bygg vidare i `src/`.
- Ett steg per gren och pull request, till exempel `next-5-ljud`.
