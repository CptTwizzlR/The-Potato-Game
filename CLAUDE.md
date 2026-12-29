# The Potato Game – instruktioner för Claude Code

- Spelet är på engelska: alla texter som spelaren ser (UI, skyltar, meddelanden) skrivs på engelska.
- Kommentarer, dokumentation och commit-meddelanden skrivs på svenska.
- Arbeta efter `ROADMAP.md`: ta ett Next-steg i taget, i nummerordning. Bocka av punkterna och lägg till en changelog-fil när ett steg är klart, se nedan.
- Ett steg är klart när allt under *Klart när* stämmer, `npm run build` går igenom och spelet startar med `npm run dev` utan fel i konsolen.
- Spelstatus `G` (i `src/state.js`) får bara ändras via `act()` i `src/logic.js`. Det håller dörren öppen för multiplayer (Next 6).
- Balansvärden (priser, tider, haverichans) hör hemma i `src/config.js`, inte i spelkoden.
- `prototype/` är fristående referensversioner. Ändra dem inte, bygg vidare i `src/`.
- Ett steg per gren och pull request, till exempel `next-5-ljud`.

## Gemensam regel för alla AI:er: roadmap och changelog

Gäller Claude, Codex och alla andra AI:er som ändrar spelet. En PR som ändrar spelet är inte klar, och får inte mergas, förrän båda är uppdaterade i samma PR:

1. **Roadmap:** uppdatera det berörda Next-steget i `ROADMAP.md` med status, avbockade punkter och vad som återstår. Berör ändringen inget Next-steg räcker changelogen. Ändra bara de avsnitt som hör till din uppgift, och ändra *Nästa fokus* bara när Otto ber om det.
2. **Changelog:** lägg till en egen fil i `changelog/` enligt `changelog/README.md`. Den ersätter nya rader under *Logg* i `ROADMAP.md`, som bara är historik.

Så arbetar flera AI:er samtidigt:

- Kontrollera öppna PR:er och grenar innan du börjar. Ta inte en uppgift som redan pågår; fråga Otto om två uppgifter rör samma del av spelet.
- Öppna en PR som utkast tidigt, så att andra ser vad du arbetar med. Högst tre PR:er får vara öppna samtidigt, räknat över alla AI:er.
- Hämta senaste `main` till din gren före merge. Vid konflikt i `ROADMAP.md`: behåll båda sidornas uppdateringar.

## Token-snålt arbete
- Utgå från `main`. Alla gamla staplade grenar är ihopslagna där; nya grenar görs från `main`, en gren och en PR per önskemål.
- Läs bara de filer och rader som rör uppgiften (`grep -n`, `sed -n 'a,bp'`), inte hela `src/logic.js`, `src/ui.js` eller `ROADMAP.md`. I ROADMAP: läs bara det aktuella Next-steget. Senaste ändringarna står i de nyaste filerna i `changelog/`.
- Artifacten byggs och publiceras från disk, aldrig genom att läsa eller skriva den färdiga HTML-filen (flera MB) i konversationen:
  1. `npm ci` (första gången), sedan `npm run artifact` → `dist-artifact/index.html`.
  2. Publicera med `publish_files` (`as: index.html`, `path: <repo>/dist-artifact/index.html`) och `base_version` från `get_artifact`. Artifact: https://claude.ai/artifact/3rtQN7816SvH4GUYrTmcFW
  3. Kopiera filen till `/mnt/project-files/chipsfabrik/index.html` med `cp`, inte via Read/Write.
- Testa headless med korta kontroller (konsolfel, ett värde ur `__game`), och ta skärmbild bara när något visuellt ska bedömas: en vy åt gången, liten upplösning, inte helsida.
- Håll svar och changelog-rader korta.
