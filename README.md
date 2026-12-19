# The Potato Game

Ett 3D-spel i webbläsaren där du driver en chipsfabrik: från potatis till färdig påse, med "How it's made"-känsla.
Du börjar med att göra varje steg för hand, säljer chipsen och köper maskiner som tar över ett steg i taget. Sedan bygger du ut med fler produktionslinjer. Längre fram kommer multiplayer och exportkedjor.

- **Roadmap:** [ROADMAP.md](ROADMAP.md) – arbetsordningen, ett Next-steg i taget.
- **Prototyper:** `prototype/` – fristående HTML-filer som kan öppnas direkt i webbläsaren.

## Styrning
WASD gå · Shift spring · mus titta · E arbeta/laga · F köp och uppgradera · V byt kamera · T dokumentärläge

## Kom igång
```bash
npm install
npm run dev      # startar spelet på http://localhost:5173
npm run build    # bygger till dist/
```

## Kodstruktur (`src/`)
| Fil | Ansvar |
|---|---|
| `config.js` | Alla balansvärden: stationer, maskinnivåer, priser, tider |
| `state.js` | Spelstatus `G` (sparas) och lokal `session` |
| `logic.js` | Spelregler, bandet och `act()` – det enda stället som ändrar `G` |
| `world.js` | Hallen, linjerna, stationerna och handarbetsbänkarna |
| `machines.js` | 3D-modeller för maskinerna |
| `items.js` | Potatis, skivor och påsar på bandet |
| `player.js` | Spelarfiguren, rörelse och kameralägen |
| `input.js` | Tangentbord och mus |
| `ui.js` | HUD, uppmaningar och paneler |
| `particles.js` | Ånga, skal, kryddor och mynt |
| `engine.js` | Renderare, scen, ljus och hjälpfunktioner |
| `main.js` | Startpunkt och spelloop |

## Privat co-op (förhandsvisning)

Två spelare provar att göra en påse chips tillsammans i samma startskjul.
Välj **Host Co-op Preview**, kopiera inbjudan och öppna den i en annan
webbläsarprofil eller på en annan dator. En tredje spelare nekas. Med **Q**
lämnar man nästa arbetsmoment på bänken, med **E** jobbar man som vanligt.
Värden avgör alla spelhandlingar; en potatis som tagits kan inte tas en gång till.
Sparplatser, uppgraderingar, butikskunder och bestående progression används inte
i testet. När värdens flik döljs pausas fabriken; byt tillbaka till den
fliken för att fortsätta. Gästen kan tillfälligt byta flik och behåller sin
plats. Vid nätavbrott kan samma öppna flik komma tillbaka automatiskt.
Stängs värdens spel pausas fabriken; tryck och pågående arbete från
pausen spelas inte upp i efterhand.

### Lokalt

Kör `npm ci`, sedan `npm run dev -- --host 127.0.0.1`. Vite använder en
temporär lokal transport på loopback. Den fungerar med två oberoende
webbläsarprofiler på samma dator men inte över internet, och ingår inte i bygget.

### Vercel Preview

1. Skapa ett separat Supabase-projekt för testet och slå på anonyma inloggningar.
2. Kör `supabase/coop-preview.sql` endast där. Den ger autentiserade användare
   tillgång till Broadcast på privat kanal efter att ha fått den slumpade
   inbjudningen. Den innehåller inget register över rum eller spelare.
3. Lägg `VITE_SUPABASE_URL` och `VITE_SUPABASE_PUBLISHABLE_KEY` i Vercels
   **Preview**-miljö, inte i Production. Använd aldrig en hemlig API-nyckel
   i Vite; variabler med prefixet `VITE_` syns i klienten. Bygg om previewn.
4. Öppna previewn i två separata webbläsarprofiler och kör från säck till
   färdig påse. Kontrollera samtidigt att singleplayer-sparningar inte rörs.
   Om previewn är åtkomstskyddad behöver båda profilerna åtkomst till just den.
   Dela inte inbjudan öppet: länken är själva behörigheten till rummet.

Konton är tillfälliga gäster i ett separat testprojekt. Inga
sparningar eller återanslutningar från en ny webbläsarsession stöds.

### Regression: hela potatisflödet

Med devservern igång på `127.0.0.1:5187`, kör
`python tools/coop-visual-matrix.py` (Python Playwright + Chromium behövs).
Testet använder två nya browserprofiler med påhittad sparning och styr Q/E.
Det verifierar ägare, synliga scenobjekt och motsvarande utseendedata stegvis,
samt konkurrerande upptagning och återanslutning medan en vara flyttas.
Det testar inte en publik server, grafikprestanda eller verktyg bortom
startskjulet. Headless-testet granskar scenen och texturerna utan att rita
varje bildruta. Med `CHROMIUM_PATH` kan en egen Chromium-binär användas.
