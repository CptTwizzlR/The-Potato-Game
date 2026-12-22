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

## Multiplayer för två

Välj **Multiplayer → Host New** och dela inbjudan till en vän. Värden går in
med **Enter factory**; gästen öppnar länken eller klistrar in den under
**Join**. Läget har det gemensamma startskjulet och butikens chipsloop.
Utbyggnad, extra produktionslinjer och fritt byggläge är fortfarande solo.

Värden sparar fabriken separat på sin enhet. Gästen använder samma
inbjudan och webbläsarprofil igen för att behålla sitt XP, sin nivå och
sina färdigheter. Det är ingen molnsparning mellan enheter; rensa inte
webbläsarens speldata. Värden måste vara inne för att gästen ska kunna spela.
Båda kan öppna sina personliga färdigheter med **Skills** i multiplayerpanelen.

Lokalt fungerar två oberoende browserprofiler med `npm run dev` på loopback.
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
