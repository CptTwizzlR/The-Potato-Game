# The Potato Game

Ett 3D-spel i webbläsaren där du driver en chipsfabrik: från potatis till färdig påse, med "How it's made"-känsla.
Du börjar med att göra varje steg för hand, säljer chipsen och köper maskiner som tar över ett steg i taget. Sedan bygger du ut med fler produktionslinjer. Längre fram kommer multiplayer och exportkedjor.

- **Roadmap:** [ROADMAP.md](ROADMAP.md) – arbetsordningen, ett Next-steg i taget.
- **Prototyper:** `prototype/` – fristående HTML-filer som kan öppnas direkt i webbläsaren.

## Styrning
WASD gå · Shift spring · mus titta · E arbeta/laga · F köp och uppgradera · V byt kamera · T dokumentärläge

Xbox (standardmappning i webbläsaren): vänster spak gå, höger spak titta, LT plocka upp/lägg ned, RT arbeta (håll), A interagera/välj, B tillbaka, X hoppa, Y stationsinfo, styrkors upp byggläge, vänster/höger välj alternativ, LB rotera, LB/RB byt flik, Menu paus, View dokumentärläge, LS spring, RS byt kamera. DualSense och tangentbord behåller befintliga mappningar; knappetiketter växlar automatiskt när en kontroll används.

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

## Multiplayer för upp till fem

Öppna **Your factories**, ge fabriken ett namn och välj **Singleplayer**
eller **Multiplayer** på samma sparning. Aktiva fabriker kan inte skrivas från
två flikar samtidigt. Befintliga solo- och multiplayerfabriker visas separat;
ingen äldre sparning ersätts när den först öppnas i den nya menyn.

Varje fabrik får en egen sex tecken lång **Join code** första gången den är
värd i multiplayer. Dela den med upp till fyra vänner. De anger den under
**Join a friend’s factory**. Samma kod fungerar nästa gång värden öppnar
fabriken i multiplayer. Om värden inte är online går det inte att ansluta.
Inbjudningslänkar fungerar också. Dela koden enbart med dem du vill spela med.

Bara anslutna spelare tar plats. Att lämna rummet frigör platsen; om
anslutningen bryts tar det några sekunder. Gästen har kvar sitt XP, sin nivå
och sina skills när samma webbläsarprofil ansluter till samma fabrik igen.
Värdens värld sparas i samma webbläsare oavsett spelläge; det är ingen
molnsparning mellan enheter.

Multiplayer gäller startfabriken och butikens chipsloop. Build Mode är
tillgängligt direkt för alla: håll **B** eller tryck **D-pad upp**, sikta på
själva möbeln (inte en arbetscirkel) och använd **Q / ✕** för att lyfta
och ställa ned. Bag Shelf, kartongbordet och Stock Bags-bordet kan också
flyttas. Även vid kryddhyllan räcker det att sikta på hyllan och välja
**Q / L2** för att ta nästa burk. **R / L1** roterar. Ändringar skickas till alla och sparas i
värdens fabrik. Fabriksutbyggnad och extra produktionslinjer är fortfarande
solo. Spelarna öppnar sina egna färdigheter på **kontorsdatorn**. Under **Esc / Options** finns
rumskod, deltagarantal och Exit Multiplayer; fabriken fortsätter köra.
Alla spelare ser kunderna och kassans förlopp, kan fylla på handkryddaren
och använda Ordering och Research på kontorsdatorn. Kassa, ordrar och
forskning är gemensamma, medan färdigheter och det spelaren bär är personliga.

Lokalt fungerar oberoende browserprofiler med `npm run dev` på loopback.
Migreringen för fasta rumskoder i `supabase/` behöver vara på plats före den här versionen.
För att aktivera onlinebygget krävs ett godkänt Supabase-projekt med privat
Realtime Broadcast och anonyma sessioner, samt dess **publika** projekt-URL
och publishable key som `VITE_SUPABASE_URL` och
`VITE_SUPABASE_PUBLISHABLE_KEY` i rätt Vercel-miljö. Kontrollera transporten
med två riktiga webbläsarsessioner i Preview före Production. Lägg aldrig
en service-role-nyckel i klienten. En build utan onlinekonfiguration visar
att Multiplayer inte är tillgängligt; solo påverkas inte.

## Gemensam spelversion

Ordinarie spelet samlar de speltestade Plan B-miljöerna och byggsystemet,
Peeling och Slicing (Skills och Research), stationernas fyra manuella nivåer,
tre fabriksgolv och maskinfamiljerna Used, New, Industrial och Robotics.
Var femte färdighetsnivå ger en spelarnivå och en gemensam poäng. Gamla
oanvända poäng och redan köpta färdigheter migreras i både solo och co-op.
Admin Playtest behåller egna sparningar och har testpriser; de följer inte
med till ordinarie spel.

Multiplayer delar startfabriken och de manuella momenten, inklusive
skalputsning och skivningstekniker. Golv och Level 2-verktyg köps av värden
och synkas. Byggläge och utbyggnad till fler produktionslinjer ligger
fortfarande i Singleplayer; välj Singleplayer för den stora fabriken.
