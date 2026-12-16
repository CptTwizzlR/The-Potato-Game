# The Potato Game – instruktioner för Claude Code

- Spelet är på engelska: alla texter som spelaren ser (UI, skyltar, meddelanden) skrivs på engelska.
- Kommentarer, dokumentation och commit-meddelanden skrivs på svenska.
- Arbeta efter `ROADMAP.md`: ta ett Next-steg i taget, i nummerordning. Bocka av punkterna och skriv en rad under *Logg* när ett steg är klart.
- Ett steg är klart när allt under *Klart när* stämmer, `npm run build` går igenom och spelet startar med `npm run dev` utan fel i konsolen.
- Spelstatus `G` (i `src/state.js`) får bara ändras via `act()` i `src/logic.js`. Det håller dörren öppen för multiplayer (Next 6).
- Balansvärden (priser, tider, haverichans) hör hemma i `src/config.js`, inte i spelkoden.
- `prototype/` är fristående referensversioner. Ändra dem inte, bygg vidare i `src/`.
- Ett steg per gren och pull request, till exempel `next-5-ljud`.

## Token-snålt arbete
- Utgå från `main`. Alla gamla staplade grenar är ihopslagna där; nya grenar görs från `main`, en gren och en PR per önskemål.
- Läs bara de filer och rader som rör uppgiften (`grep -n`, `sed -n 'a,bp'`), inte hela `src/logic.js`, `src/ui.js` eller `ROADMAP.md`. I ROADMAP: läs bara det aktuella Next-steget och de sista raderna i *Logg*.
- Artifacten byggs och publiceras från disk, aldrig genom att läsa eller skriva den färdiga HTML-filen (flera MB) i konversationen:
  1. `npm ci` (första gången), sedan `npm run artifact` → `dist-artifact/index.html`.
  2. Publicera med `publish_files` (`as: index.html`, `path: <repo>/dist-artifact/index.html`) och `base_version` från `get_artifact`. Artifact: https://claude.ai/artifact/3rtQN7816SvH4GUYrTmcFW
  3. Kopiera filen till `/mnt/project-files/chipsfabrik/index.html` med `cp`, inte via Read/Write.
- Testa headless med korta kontroller (konsolfel, ett värde ur `__game`), och ta skärmbild bara när något visuellt ska bedömas: en vy åt gången, liten upplösning, inte helsida.
- Håll svar och loggrader korta. En rad i *Logg* per klart steg räcker.
