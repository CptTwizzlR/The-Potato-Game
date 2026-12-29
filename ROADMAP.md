# The Potato Game – roadmap

**The Potato Game** är ett 3D-spel i webbläsaren där du driver en chipsfabrik, från potatis till färdig påse, med "How it's made"-känsla.
Du börjar i ett litet träskjul och gör allt för hand. Du säljer chipsen, betalar hyra och räkningar och köper maskiner som tar över ett steg i taget. Med tiden växer skjulet till en fabrik med fler linjer, fler sorters chips, egen potatisodling och en hel försörjningskedja som du styr från kontorsdatorn. Multiplayer och export finns redan i main. Se respektive steg för kvarstående testning och utveckling.

Den här filen är arbetsordningen för utvecklingen. Ta **ett Next-steg i taget** enligt Ottos senaste prioritering under Nästa fokus; numren är historiska. Ett steg är klart först när alla punkter under *Klart när* stämmer och spelet går att spela i webbläsaren utan fel i konsolen. Bocka av stegen här när de är klara och lägg till en fil i `changelog/`.

## Arbetssätt (token-snålt)

Se *Token-snålt arbete* i `CLAUDE.md`: utgå från `main`, läs bara relevanta delar av filerna, bygg artifacten med `npm run artifact` och publicera från disk med `publish_files`, och ta skärmbilder bara när något visuellt ska bedömas.

## Spelets grundregler

- **Produktionssteg:** Intag → Skalning → Skivning → Fritering → Kryddning → Påsning → (Kartong) → Försäljning.
- **Handarbete först:** varje steg utan maskin gör spelaren själv vid stationen genom att **hålla in** en knapp (E) tills en mätare är full. Att bara klicka räcker inte.
- **Liten start:** spelet börjar i ett träskjul med plats för en kort linje. Man jobbar sig upp till en riktig fabrikshall.
- **Ekonomi:** potatis kostar pengar (billigare per styck i bulk) och måste få plats i ett lager. Hyra, el och vatten dras per speldag. Maskiner kostar underhåll och reservdelar kostar pengar.
- **Övergripande mål:** betala tillbaka bankskulden på $10 000 000. Arvets fortsatta berättelse är planerad, inte implementerad.
- **Pengar in:** sålda påsar, och senare kartonger till grossister. Priset beror på kvalitet och vilken sorts chips det är.
- **Maskiner:** varje steg kan automatiseras. Det finns tre nivåer (Begagnad, Ny, Industri) och hastighetsuppgraderingar. Billiga maskiner går oftare sönder.
- **Reparation med reservdelar:** när en maskin går sönder är en bestämd del trasig (till exempel ett kugghjul, en kniv eller en drivrem). Du öppnar luckan, tar ut den trasiga delen och sätter i en ny från lagret.
- **Kontorsdatorn** är navet för management: inköp, lager, ekonomi, recept, maskinbutik och supply chain.
- **Recept:** fler sorters chips låses upp med tiden (potatissorter, kryddor, snitt, friteringssätt, påsstorlekar). Recept upptäcks genom produktion; Research låser upp tekniker och Seasoning Lab låter spelaren utveckla egna kryddblandningar.
- **Tid:** en löpande klocka där en speldag är ungefär 10 minuter i verkligheten. Spelet stannar aldrig vid dagsskiftet, räknaren går bara över till "Day 2" och så vidare. Hyra och räkningar dras vid varje dagsskifte.
- **Konkurs:** man kan inte förlora av sig själv. Men om kassan är helt slut och man inte har råd med mer potatis kan man *välja* att gå i konkurs. Då är spelet slut, man ser sin statistik och kan börja om.
- **Språk:** spelet (alla texter i spelet) är på engelska. Dokumentation, kommentarer och commit-meddelanden får vara på svenska.
- **Kamera:** första- och tredjeperson går att växla mellan (V). Otto har inte bestämt sig än.

## Teknik och arkitektur

- Three.js och Vite, ES-moduler under `src/`. `prototype/` innehåller fristående referensversioner.
- **Spelstatus skiljs från grafik:** all status ligger i `G` och ändras bara via `act(typ, data)`. Det gör sparning enkel och öppnar för multiplayer.
- Balansvärden (priser, tider, haverichans, kostnader) ligger i `src/config.js`.
- Nytt i `G` ska vara bakåtkompatibelt med gamla sparningar, eller höja versionsnumret och börja om på ett tydligt sätt.

## Statusöversikt – main 2026-12-28
Granskat mot main vid `7febda9` och dess historik från 2026-12-16. **Byggt i main** betyder att kod finns där, inte att samtliga spellägen, hårdvara och balans har sluttestats. Tidigare loggrader är historiska; nyare status nedan gäller framför äldre beskrivningar.

- **Main:** Plan B-design, ordinarie spel och isolerat Admin Playtest, co-op, Build Mode, nya stationer och färdigheter, Prototype Bench, Seasoning Lab, The Rumour med källarkedja, Repairing/Farming, HD-01, bevattning, brevlåda och första ljudet.
- **Testning återstår:** riktiga nätverkssessioner med 3–5 samtidiga spelare, gästers hela sena progression, långtidssparningar/återanslutning, fysisk Xbox-kontroll, ekonomisk balans och Ottos playtest. Co-op-värdens webbläsare är auktoritet; bakgrundsklocka hjälper vid flikbyte men en stängd/suspenderad värd är ingen fristående spelserver.
- **Industriell bulkproduktion i main:** Factory Hall med nio individuellt beställda moduler, egna breda rullband, fysisk placering och manuell OUT→IN-koppling i Build Mode (PR #163). Lokal solo- och tvåspelarverifiering klar; hosted speltest återstår.
- **Inte i main:** kvarter, detaljerat referenshus och fungerande provugn endast i lokal prototyp (ej pushade). Gräsförhandsvisning i draft #160, inte main. The Lost Potato, The Inventor och The Inheritance är roadmap-idéer; brevuppdragen är ännu inte byggda.

### Fristående maskiner och Ordering i main (PR #180)
- **Ägande:** Ordering → Machines beställer en egen fysisk enhet (Used/New/Industrial/Robotics), även flera av samma typ och nivå. Tidigare maskin, handstation, köer, färdighet och slitage behålls. Stora paket levereras till brevlådan, eller den befintliga fysiska paketplatsen vid kontoret i äldre lokaler utan brevlåda; de hämtas med Q och blir synliga i utrustningsförvaringen. I vanligt Build Mode (B/D-pad) väljs, roteras, placeras och flyttas enheten på golvets rutnät; en tom frånkopplad enhet kan ställas tillbaka i förvaringen, med bibehållen identitet och skick. Försäljning/återköpspris beslutas separat. Äldre fasta automater och Dispatch behåller sina tidigare regler.
- **Teknik:** sex arbetsstationstyper får individuella maskin-ID:n, egna IN/OUT-portar, köer, uppgraderingar, skick, sparning och co-op-synk. Legacy-sparningar behåller originalstationerna; nya enheter läggs till utan att byta ut dem. Förfallna beställningar från före ändringen behandlas som separata leveranser. Dolda researchkrav och tillgänglig lokalarea gäller fortsatt. Ordinarie nya enheter måste ställas tillbaka i förvaringen innan större lokalbyte; sedan kan de placeras igen.
- **Flikar:** Hand Tools, Machines, Automation och när bulk är upptäckt Machines Tier 2. Gemensamma stationsflikar i de tre utrustningskatalogerna, med Intake/Carton Packing/Dispatch där relevant. Tier 2-banden finns enbart under Automation och förbrukningsvarorna enbart under Supplies. Tier 2-bilderna renderas från befintliga verkliga 3D-moduler. Used Bulk/New Bulk/Industrial Bulk/Robotics Bulk är beslutad framtida indelning för stora volymmaskiner, men nya varianter, ekonomi och kapacitet ingår inte i denna ägandeändring.
- **Verifiering:** lokal ordinarie Hall i Chromium: Crank, Used och New producerade självständigt, sparning och omladdning bevarade alla tre. Signerad lokal host/gäst: gästen beställde båda i kontoret, packade upp och placerade med B/Q, matade två individer, båda separata OUT-köer uppdaterades och bevarades vid ny anslutning; gamla Crank oförändrad. Fysisk upphämtning verifierad i utbyggt startskjul (0,74×0,72×0,90 m maskinpaket på brevlådans pall), samt Factory Halls kontorspaket utan automatisk upplockning. I separat Hall-smoke beställdes/placerades sju enheter (inklusive två Used av samma typ) och alla sex stationstyper producerade rätt output, sju separata OUT-portar och 14 gamla/nya slots bevarades vid omladdning. I Hall verifierades även faktisk B/Q-flytt, rotation, stuvning och återplacering av samma maskin-ID (ingen ghostmodell eller dubblett). Kvar: visuellt långtidstest, flytt/rotation/stuvning utanför Hall, verklig robotarmkedja, hosted multiplayer och fysisk handkontroll. Admin Playtest isolerat och oförändrat.

## Steg

### Next 0 – Repo och struktur ✅
- [x] Repo: `CptTwizzlR/The-Potato-Game`, Vite-projekt, Three.js som beroende.
- [x] Prototyp 2 uppdelad i moduler: `config`, `state`, `logic`, `world`, `machines`, `items`, `player`, `input`, `ui`, `particles`, `engine`, `main`.
- **Klart när:** `npm run dev` startar spelet och det beter sig som prototyp 2.

### Next 1 – Träskjulet och håll-in-interaktion ✅
- [x] Spelet startar i ett litet träskjul (trägolv, plankväggar, en glödlampa, en kort linje). Den stora hallen syns inte än.
- [x] Alla handarbetssteg kräver att man **håller in E** tills en mätare är full. Släpper man avbryts eller pausas momentet. Varje steg har en egen tid i `config.js`.
- [x] Fritering: håll E för att sänka ned korgen, släpp för att lyfta. Timingen avgör färgen som i dag.
- [x] Tydlig återkoppling medan man håller: mätare, animation och ljud-/partikeleffekt.
- **Klart när:** man kan göra en påse i skjulet bara med håll-in och det känns som arbete, inte som klickande.

### Next 2 – Ekonomi: inköp, lager och räkningar ✅
- [x] Löpande klocka i HUD: 1 speldag ≈ 10 minuter i verkligheten (värdet i `config.js`). Inget avbrott vid dagsskiftet, bara "Day N" och dagens räkningar.
- [x] Potatis har ett inköpspris. Bulkköp ger lägre styckpris (till exempel 10, 50 och 200 st).
- [x] Lager med begränsad plats. Intaget hämtar från lagret, och tomt lager betyder att linjen står still.
- [x] Hyra, el och vatten dras per speldag. El och vatten beror på hur många maskiner som går.
- [x] Maskiner har underhållskostnad per dag.
- [x] Ekonomiöversikt: intäkter och kostnader per dag. Varning när kassan blir negativ.
- [x] Konkurs: när kassan är slut och man inte har råd med potatis får man välja "Declare bankruptcy". Då visas en slutskärm med statistik och knapp för att börja om. Spelet tar aldrig slut av sig självt.
- **Klart när:** man måste tänka på kassaflödet, och det går att gå med vinst genom att jobba effektivt.

### Next 3 – Kontorsdatorn ✅
- [x] Ett kontorshörn med en dator (i skjulet: ett enkelt skrivbord).
- [x] Datorn får en egen skärm-UI med flikar: Inköp, Lager, Ekonomi, Maskinbutik.
- [x] Inköp av potatis och reservdelar sker här, med leveranstid. (Reservdelar får en plats i Inköp men säljs först i Next 4.)
- [x] Köp av maskiner flyttar från stationspanelen till datorns Maskinbutik. Maskinen levereras och installeras vid stationen.
- **Klart när:** all management sköts från datorn och stationerna används bara till själva arbetet.

### Next 3b – Spelarklasser ✅
- [x] Spelaren väljer klass när ett nytt spel startar: **Worker**, **Manager** eller **Farmer**. Klassen går inte att byta i samma spel och visas i HUD:en.
- [x] Worker gör allt arbete i fabriken 15 % snabbare (handarbete vid stationerna och reparationer).
- [x] Manager får 10 % bättre priser: allt man köper är 10 % billigare och försäljning ger 10 % mer.
- [x] Farmer jobbar 10 % snabbare med allt som har med odling att göra och betalar 10 % mindre för frön. Bonusen finns i koden (`farmSpeed`, `seedPrice`) och börjar användas i Next 8.
- [x] Värdena ligger i `CLASSES` i `config.js`. Klassen sparas per spelare i `G.players`, så att varje spelare kan ha sin egen klass i multiplayer.
- **Klart när:** man väljer klass vid start och märker skillnaden: snabbare händer som Worker, billigare inköp och bättre försäljning som Manager.

### Next 4 – Reservdelar och reparation ✅
- [x] Varje maskin har 2–3 delar som kan gå sönder (till exempel skalmaskinen: kugghjul, slipvals, drivrem). Billiga maskiner går oftare sönder.
- [x] Haveri visar vilken del som är trasig. Spelaren går dit, **öppnar luckan** (håll E), plockar ut den trasiga delen och sätter i en ny.
- [x] Reservdelar köps på datorn och ligger i lagret. Saknas delen står maskinen still tills den levereras.
- [x] Maskinmodellerna får synliga luckor och delar inuti, till exempel en skalmaskin med ett band där potatisen åker igenom. (Nu: en servicelucka med delarna synliga på varje maskin, den trasiga lyser rött.)
- **Klart när:** ett haveri är ett litet uppdrag (hämta del, öppna, byt) som kostar tid och pengar.

### Next 4b – Skala, band och bärstart ✅ (banden ersatta)
Historisk etapp; dagens band är rutnätsband enligt Next 30.
Ottos feedback 2026-12-12: potatisen ska vara mindre bredvid spelaren, bandet lägre, varje stopp på bandet ska ha en station, och i början finns inget band.
- [x] Potatis, skivor och påsar krympta till ungefär verklig storlek (lite större så att de syns). Bandet sänkt från 1,0 till 0,75 m och smalare.
- [x] Med band: en gul spärr före varje station visar var varorna stannar och väntar.
- [x] Utan band: en hylla före och efter varje station. Stationen tar varor från hyllan före sig och lägger färdiga på hyllan efter sig.
- [x] Spelet börjar utan band. Spelaren bär varorna (Q plockar upp och ställer ned): först en i taget, sedan med korg (5) och trälåda (12) som köps på datorn.
- [x] Tidigare fasta band per linje har ersatts av flyttbara rutnätsband. IN/OUT-ytor finns kvar som buffert.
- [x] Mått: 1 enhet = 1 meter, spelaren cirka 1,9 m. Samma mått gäller för Blender-modellerna i `public/models`.
- **Klart när:** man börjar med att bära potatis mellan borden, och känner att korg och band är riktiga uppgraderingar.

### Next 5 – Utbyggnad: från skjul till fabrik ✅
- [x] Köp större lokaler i steg: träskjul → verkstad → fabrikshall.
- [x] Större lokal ger plats för längre linjer, fler linjer och större lager, men högre hyra.
- [x] Flytt eller ombyggnad sker via datorn. Maskinerna följer med.
- **Klart när:** man känner att man har jobbat sig upp från skjulet, och det finns ett tydligt nästa mål.

### Next 6 – Fler sorters chips och recept ✅
- [x] **Potatissorter** med olika inköpspris och egenskaper (till exempel mjölig, fast, söt).
- [x] **Snitt:** tunna, vanliga, räfflade. Kräver rätt kniv eller maskin.
- [x] **Friteringssätt:** vanlig och deep fried/kettle med annan tid och textur.
- [x] **Kryddor:** fler smaker (8 st). Kryddorna låses upp med recepten; att köpa in och lagra dem kommer med supply chain i Next 9.
- [x] **Påsstorlekar:** vanlig och maxipåse.
- [x] **Recept** kombinerar sort, snitt, fritering, krydda och påse. Varje recept har ett försäljningspris.
- [x] Recept köps på datorn. Efter ett tag kan man ta fram egna recept i ett testkök och se vad marknaden tycker.
- **Klart när:** man väljer vad linjen ska tillverka, och olika recept lönar sig olika mycket.

### Next 7 – Kartonger och grossister ✅
- [x] Nytt steg efter påsning: packa påsar i kartonger (för hand först, sedan maskin). Packningen sker vid ett packbord bredvid lådan, inte som en åttonde station på bandet.
- [x] Grossister köper hela kartonger till bättre pris och betalar mot order.
- [x] Ordrar med recept, antal och leveransdag. Missad leverans ger sämre rykte.
- **Klart när:** det lönar sig att producera mot grossistordrar i stället för att bara sälja lådan.

### Next 7b – Sparplatser ✅
Otto 2026-12-12: man ska kunna ha tre olika sparningar.
- [x] Tre sparplatser. Startskärmen visar varje plats med dag, kassa, lokal, klass och sålda påsar, eller "Empty".
- [x] Byte av plats laddar om spelet med den platsens sparning. En plats kan raderas (klicka två gånger).
- [x] Spelet sparar automatiskt i vald plats. I Esc-menyn finns "Save" (manuell sparning) och "Save and exit to menu". Konkurs och "Start over" rensar bara den egna platsen.
- [x] Daglig autosparning (Otto 2026-12-15): varje ny speldag sparas en kopia per plats (`autoKey`, `AUTOSAVES = 3`). Under Load game kan man gå tillbaka till början av någon av de tre senaste dagarna (klicka två gånger). Dagar efter den laddade tas bort.
- [x] Tidigare sparningar hamnar i plats 1.
- **Klart när:** man kan ha tre företag igång och växla mellan dem utan att något skrivs över.

### Next 7c – Fria föremål och Q/E-loopen ✅
Otto 2026-12-12: varje potatis ska vara ett eget föremål. Q = plocka upp och lägg ned, E = interagera. Samma loop vid varje station.
- [x] Inventory för varor (senare även reservdelar): 1 i händerna från start, korg (5), trälåda (12). HUD visar "Hands 1/1".
- [x] Q vid säcken på golvet vid intaget tar en potatis ur lagret.
- [x] Q vid en station lägger varan på bänken, håll E bearbetar den, Q tar upp den färdiga varan. Fritösen: Q i korgen, håll E i oljan, släpp för att lyfta, Q tar upp.
- [x] Q vid försäljningen lägger påsarna i lådan, håll E säljer lådan.
- [x] Q någon annanstans plockar upp det närmaste på golvet, eller lägger ned det man håller.
- [x] IN- och OUT-borden (blå och grön skylt) finns bara vid maskiner utan band.
- [x] Spelarens armar pekar framåt när man bär något.
- **Klart när:** man kan ta en potatis ur säcken och föra den genom alla stationer med bara Q och E, och sälja påsen.

### Next 7d – Fysiskt lager ✅
Otto 2026-12-12: potatisen i lagret ska synas. Har man 10 potatisar i lager ska 10 potatisar ligga där.
- [x] Varje potatis i lagret syns på en lagerplats längs bakväggen (säck, pall eller hylla), i sortens färg (`src/storage.js`).
- [x] Lagerkapaciteten är summan av förvaringen: säck 25 ($20), pall 60 ($60), hyllställ 150 ($160), köps under Storage på datorn och levereras efter 30 s. De placeras automatiskt på fasta platser. Skjulet har 6 platser, verkstaden 10 och hallen 16. När platserna är fulla ersätter ny förvaring den minsta.
- [x] Man börjar med tre säckar (75 potatisar). Gamla sparningar får förvaring som motsvarar det gamla lagret.
- [x] Leveranser och skörd fyller på synligt, och potatisen försvinner ur lagret när man tar ur säcken vid intaget.
- **Klart när:** man ser hur mycket potatis man har genom att titta i lagret, och måste köpa förvaring för att kunna lagra mer.

### Next 7e – Ett trängre, levande skjul ✅
Otto 2026-12-12: skjulet ska kännas trängre, stationerna ska stå mot väggen och inte mitt i rummet, och det ska finnas saker som gör det levande.
- [x] Skjulet är 40 × 9 m (tidigare 42 × 13). Linjen står tätt mot bakväggen och stationsskyltarna sitter på väggen, så att de inte skymmer kameran.
- [x] Lagret står längs framväggen till höger om dörren. Kontoret står i främre vänstra hörnet.
- [x] Lastport i bakväggen bakom försäljningen, där skåpbilen står utanför.
- [x] Rekvisita: skurhink med mopp och kvast i hörnet, pall med termos, jacka på krok vid dörren, potatisaffisch, vägghylla med burkar och staplade lådor.
- [x] Ljuset: dämpat dagsljus och varma glödlampor med skärm över varje station, vid kontoret och över gången, plus blått ljus vid fönstren. Ute på fältet tonar ljuset över till dagsljus.
- **Klart när:** skjulet känns trångt och bebott, och allt går fortfarande att nå.

### Next 8 – Egen potatisodling ✅ (utökad 25–26 dec)
Den tidigare enkla så/skörda-loopen har ersatts av skötsel och personlig teknik; se Next 33.
- [x] Fältet köps på datorn (Supply chain, $500) och ytterdörren öppnas ut mot ett inhägnat fält med 6 rutor. Utbyggnad till 12 rutor.
- [x] Håll E vid en tom ruta för att sätta en sättpotatis, vänta (4 min) och håll E för att skörda 12 potatisar till lagret. Sättmaskin och skördemaskin gör det själva.
- [x] Egen potatis kostar runt $0,17 styck mot $0,60–1 för inköpt, men tar tid, plats och lagerutrymme. Egen potatis har lite bättre kvalitet (105 %).
- [x] Farmer-bonusen är inkopplad: allt växer 10 % snabbare, handarbetet på fältet går 10 % snabbare (`farmSpeed`) och sättpotatis är 10 % billigare (`seedPrice`).
- **Klart när:** odlingen sänker styckpriset märkbart men kräver planering.

### Next 9 – Kontorsuppgradering och supply chain ✅
- [x] Uppgradera kontoret (fliken Supply chain): Desk → Planning desk (andra skärm, prognos och kontrakt) → Purchasing clerk (anställd inköpare med lön per dag). Uppgraderingarna syns vid skrivbordet.
- [x] Automatiska inköp med regler (till exempel köp 200 potatis när lager + på väg är under 50). Inköparen tittar var 10:e sekund.
- [x] Tre leverantörer med olika pris, kvalitet och leveranstid (`SUPPLIERS` i config.js). Potatisens kvalitet följer med i lagret per sort och påverkar påsens kvalitet. Kontrakt ger daglig leverans varje morgon med rabatt.
- [x] Prognos: potatisåtgång per dag, vad kontrakten levererar och hur länge lagret räcker.
- **Klart när:** man kan driva en stor fabrik mest från kontoret, som i ett tycoon-spel.

### Next 10 – Känsla och "How it's made" – delvis byggt
- [x] Första ljuddesignen i main: band, maskiner, stationer, fotsteg, väder och kassaljud; individuell volym och av/på i pausmenyn (#162).
- [ ] Musik och eventuell berättarröst; Ottos ljudplaytest återstår.
- [ ] Dokumentärläge (T) med kameraåkning och texter per steg. Eventuellt berättarröst.
- [ ] Bättre modeller och texturer för maskiner, potatis och lokaler.
- **Klart när:** Otto tycker att det känns som ett riktigt avsnitt av How it's made.

### Next 11 – Multiplayer (första version) – byggt i main, uppföljning kvar
- [x] Co-op använder Supabase för upptäckt/synk och värdens webbläsare som auktoritet för gemensam spelstatus; klienter skickar handlingar och ser varandras avatarer.
- [x] Direktanslutning med sex tecken, återanvändbar kod per namngiven fabrik; äldre länkar stöds. Samma fabrik kan fortsättas i singleplayer eller multiplayer.
- [x] Upp till fem spelare (en värd och fyra gäster), gemensamma pengar, lager, research, kunder och byggstatus; individuell XP, Skills och sparad gästprogression. Gäster har tillgång till kontorets Ordering, Research, Sales och Supply chain samt Build Mode, vanliga maskiner/band/armar, Repairing, Farming och källaren.
- [x] Pausmeny med rumskod och avslut; bakgrundsklocka minskar frysning vid flikbyte. Värden initierar större lokalflytt.
- [x] Lokala tvåklienttester har körts för centrala flöden, bl.a. leverans, kassa, byggläge, reparation och källare. Första versionen är byggd, men inte slutverifierad.
- [ ] Gäster får fortfarande Worker; valfri klass vid anslutning och avsedd gemensam Manager-bonus återstår att verifiera/bygga.
- [ ] Hosted verkligt 3–5-spelartest, längre sessioner, återanslutning och hela kedjan med stora maskiner, robotarmar, flytt/utbyggnad och ny bulkproduktion utan desynk/dubletter. En stängd eller suspenderad värd kan fortfarande stoppa simuleringen.
- **Klart när:** två spelare kan arbeta i samma fabrik i olika webbläsare (grundversion lokalt verifierad); först efter verkliga flerspelartest kan utökad co-op betraktas som slutverifierad.

### Next 12 – Export ✅
- [x] Exportavtal på datorn (fliken Export, $800, första lastbilen ingår). Upp till tre lastbilar, 10 kartonger per lastbil.
- [x] Fem marknader (Norden, Tyskland, Storbritannien, USA, Japan) med restid, transportkostnad och prisnivå. Betalning när lastbilen kommer fram, lastbilen är tillbaka efter dubbla tiden.
- [x] Varje marknad vill ha egna recept och har ett favoritrecept per dag som ger 30 % extra. Lastningen sker automatiskt med de mest värda kartongerna.
- **Klart när:** export är ett eget lönsamt spår som kräver planering.

### Next 13 – Handkontroll (PS5 DualSense och Xbox) ✅
Otto 2026-12-12: spelet ska gå att spela med handkontroll, i första hand PS5 DualSense.
- [x] Gamepad API i webbläsaren: vänster spak går, höger spak tittar, knappar för E (håll), Q, G, F, V och T. Datorn och menyer går att styra med kontrollen.
- [x] Knappikoner i prompter och hjälptext byts till DualSense-symboler (kryss, cirkel, fyrkant, triangel) när en kontroll används.
- [x] Vibration vid till exempel haveri och färdig påse, om webbläsaren stöder det.
- [x] Xbox-stöd i ordinarie spel och Admin Playtest (#145), egna knappsymboler; syntetisk Xbox-kontroll testad i Chromium. Fysisk Xbox-kontroll återstår.
- **Klart när:** man kan spela en hel dag med bara en handkontroll ansluten (USB eller Bluetooth).

### Next 14 – Färdigheter och research tree ✅ (ersatt av Next 29)
Historisk första implementation, inte aktuella regler för poäng eller research.
Otto 2026-12-12: recepten och liknande ska bli ett skill/research tree. Otto 2026-12-13: erfarenheten kommer från att man gör saker många gånger, "learn by doing" (som färdigheterna i Skyrim). Byggt 2026-12-13.
- [x] Varje steg i fabriken är en färdighet: tvätt, skalning, skivning, fritering, kryddning, paketering, försäljning, reparation och odling. Man får erfarenhet (XP) i en färdighet varje gång man gör det steget för hand, till exempel när man skalar en potatis.
- [x] Färdigheterna går upp i nivå. Varje nivå kräver lite mer XP än den förra, så de första nivåerna kommer snabbt och de sista tar tid.
- [x] Nivåerna ger små fördelar i den färdigheten, till exempel att man skalar snabbare, får jämnare skivor (bättre kvalitet) eller lagar maskiner snabbare.
- [x] I den historiska versionen gav varje nivå också en poäng att lägga i trädet på kontorsdatorn (egen flik). Noderna sitter i grenar per färdighet: skivningens gren låser upp tunna och räfflade snitt, friteringens gren kettle-chips, kryddningens gren nya kryddor, paketeringens gren maxipåsar och så vidare. Vissa noder kräver en viss nivå i färdigheten.
- [x] Maskiner ger mindre XP än handarbete men inte noll, så att man kan fortsätta utvecklas när fabriken är automatiserad. Exakta tal i `config.js`.
- [x] Erfarenheten är per spelare (G.players), så att varje spelare i multiplayer har sina egna färdigheter. Worker-klassens bonus kan ge lite mer XP i fabriken och Farmer mer i odlingen.
- [x] Dagens receptköp och testköket flyttas in i trädet. Gamla sparningar får de noder som motsvarar det man redan äger.
- **Klart när:** man blir märkbart bättre på det man gör ofta, och val i trädet styr vad fabriken kan tillverka.

### Next 15 – Förbrukning: krydda och frityrolja ✅
Otto 2026-12-12: krydda ska köpas och fyllas på, och frityroljan ska bytas eller rengöras. Byggt 2026-12-13.
- [x] Kryddor köps på datorn och ligger i lagret. Kryddtrumman har en behållare som töms för varje påse, och en tom behållare stoppar stationen.
- [x] Påfyllning: håll E vid trumman så fylls den från lagret (förenklat, ingen säck att bära). Behållarens nivå syns i prompten och i stationens info (F).
- [x] Frityroljan slits för varje omgång och blir synligt mörkare. Gammal olja sänker kvaliteten och ger till slut brända chips.
- [x] Ny olja köps på datorn. Vid fritösen kan man byta oljan eller filtrera den (billigare, men räcker kortare) med håll E.
- [ ] Senare: automatisk påfyllning och oljefilter som uppgradering i större lokaler. Förbrukningstal och priser i `config.js`.
- **Klart när:** kryddtrumman och fritösen måste skötas regelbundet, och det märks i ekonomin och kvaliteten om man slarvar.

### Next 16 – Marknad: utbud och efterfrågan ✅
Otto 2026-12-13: en utbuds- och efterfrågegraf ska styra säljpriset. Vissa chips är dyrare redan från början, men säljer man industriella mängder sjunker priset.
- [x] Varje recept har ett grundpris från början, som i dag (sort, snitt, fritering, krydda och påse ger receptets värde och marknadsbetyg).
- [x] Varje recept har en efterfrågan per dag, men den är STOR (Otto 2026-12-13): skjulet och verkstaden märker inget, det är först med industriella volymer senare i spelet som priset börjar falla. Ju mer över efterfrågan, desto lägre pris, men aldrig under ett golvpris.
- [x] Mättnaden klingar av över tid, så priset hämtar sig om man säljer mindre eller byter recept. Lite slumpmässig variation per dag så att marknaden lever.
- [x] Ett diagram på kontorsdatorn (flik Market) per recept: pris och efterfrågan de senaste dagarna, och hur mycket man har sålt. Det visar var gränsen går innan priset faller.
- [x] Gäller både försäljning i skåpbilen, grossister och export. Varje exportmarknad har en egen efterfrågan, så att det lönar sig att sprida försäljningen.
- [x] Alla tal (efterfrågan per recept, hur snabbt priset faller, hur snabbt det hämtar sig, golvpris) i `config.js`.
- **Klart när:** man ser i diagrammet hur priset faller när man säljer stora mängder av samma chips, och det lönar sig att ha flera recept och marknader.

### Next 17 – Köpare och säljavtal ✅
Otto 2026-12-13: man ska kunna välja vilka företag man säljer chipsen till och knyta sig till olika säljare.
- [x] Namngivna köpare med egen profil: butikskedjor, grossister, bensinstationer, kiosker, restauranger och biografer. De betalar olika, vill ha olika recept och volymer och ställer olika krav på kvalitet och leveranstid.
- [x] Man väljer själv vilka köpare man säljer till. Skåpbilens försäljning går till den köpare man har valt, i stället för till en anonym butik.
- [x] Säljavtal: man knyter sig till en köpare eller säljare under en period (till exempel 7 dagar) med fast pris och daglig volym. Bättre pris och säker försäljning, men straff eller sämre rykte om man inte levererar.
- [x] Exklusivitet: vissa köpare betalar extra om man bara säljer till dem, vilket stänger andra köpare under avtalet.
- [x] Ryktet per köpare växer med leveranser i tid och låser upp större avtal och bättre villkor.
- [x] Säljare/agenter man kan anlita (mot provision) som hittar nya köpare och sköter avtal automatiskt, som inköparen gör för potatis.
- [x] Köparna köper på samma marknad som i Next 16: deras volymer räknas in i utbud och efterfrågan.
- [x] Köparna kräver en lägsta kvalitetsnivå (Next 19): små butiker i början, restaurangkoncerner för lyxchips.
- [x] Alla tal (köpare, priser, volymer, provision, straff) i `config.js`.
- **Klart när:** man kan välja och byta köpare på datorn, skriva ett avtal med en köpare och leverera mot det, och det spelar roll vem man knyter sig till.

### Next 18 – Säsonger och väder ✅
Otto 2026-12-13: säsonger och väder, absolut.
- [x] Året har fyra säsonger med ett bestämt antal speldagar var. Säsong och väder syns på HUD:en och på datorn.
- [x] Potatispriset svänger med skördarna: billigt efter skörden på hösten, dyrt på våren när lagren tar slut. Dålig skörd (torka, regn) ger högre priser ett tag.
- [x] Efterfrågan på chips toppar på sommaren och på helger och högtider, och är lägre mitt i veckan och på vintern. Påverkar efterfrågan från Next 16.
- [x] Vädret påverkar det egna fältet (Next 8): regn och sol ger snabbare växt, frost och torka ger sämre skörd. Man kan bara sätta potatis under vissa säsonger.
- [x] Synligt väder utanför fönstren och vid fältet (regn, snö, sol), och en enkel prognos på datorn så att man kan planera inköp.
- [x] Alla tal (säsongslängd, prissvängningar, väderchanser) i `config.js`.
- **Klart när:** man märker skillnad mellan säsongerna i både potatispris och försäljning, och det lönar sig att planera inköp och odling efter dem.

### Next 19 – Kvalitetsnivåer ✅
Otto 2026-12-13: ju bättre chipsen är, desto högre kvalitet i procent, med en nivå per 10 %. Högre kvalitet ger mer betalt och bättre köpare. Byggdes före Next 17 eftersom köparnas krav bygger på nivåerna.
- [x] Chipsens kvalitet anges i procent och delas in i nivåer, en per 10 % (nivå 1–10), som syns som streck eller stjärnor på påsen, i HUD:en och på datorn.
- [x] Man börjar lågt, runt 10 %. Kvaliteten byggs av allt i kedjan: potatissort och potatisens kvalitet, maskinernas nivå, frityroljans skick, rätt fritering, kryddning, färdigheter (Next 14) och receptet. I dag ligger kvaliteten ofta nära 100 %, så skalan räknas om.
- [x] Högre kvalitet ger högre pris per påse.
- [x] Köparna i Next 17 har ett lägsta krav: små butiker tar allt, kedjor kräver en viss nivå, lyxchips kan säljas till restaurangkoncerner och delikatessbutiker som betalar mest.
- [x] Kartonger och lager håller isär kvalitetsnivåer, så att man kan välja vilken nivå som går till vilken köpare.
- [x] Alla gränser och prisfaktorer i `config.js`.
- **Klart när:** man börjar på en låg nivå, ser kvaliteten stiga när man förbättrar fabriken, och en högre nivå låser upp bättre köpare och märkbart bättre betalt.

### Next 20 – Köra ut och sälja
Otto 2026-12-13: ett segment där man själv kör från fabriken med en bil till en försäljningsplats i närheten och säljer där. Byggs när Otto säger kör.
- [ ] Man lastar påsar och kartonger i skåpbilen vid lastporten (Q, eller automatiskt från lådan) och sätter sig i den (E).
- [ ] En kort tur (Otto: inte så långt bort): fabriken ligger i ett industriområde, och man kör ut därifrån längs en liten väg med några svängar förbi andra fabriker och lager, till försäljningsplatsen strax utanför. Man styr själv (WASD eller spakarna på handkontrollen), och kamera och fart känns som att köra.
- [ ] Några försäljningsplatser i närheten: torget, en bensinmack, en kiosk och senare en köpgata. Varje plats hör ihop med en köpare från Next 17 och har samma kvalitetskrav och recept.
- [ ] På platsen säljer man själv (håll E vid ståndet eller disken). Kunder kommer fram, och man får bättre betalt än när skåpbilen åker själv, eftersom man säljer direkt.
- [ ] Dagstid och väder (Next 18) påverkar: fler kunder på torget på helger och sommar, färre när det regnar.
- [ ] Att köra själv är valfritt. Skåpbilen kan fortfarande sälja automatiskt, men till ett lägre pris än när man säljer på plats själv.
- [ ] Alla tal (avstånd, kundtakt, prisbonus för egen försäljning) i `config.js`.
- **Klart när:** man kan lasta bilen, köra till en försäljningsplats, sälja där och köra tillbaka, och det lönar sig ibland att göra det själv.

### Next 21 – Handverktyg före maskinerna ✅ (utökad, se Next 29)
Otto 2026-12-13: bättre verktyg innan man kan köpa maskinerna. Arbetet är fortfarande manuellt, men man hinner mer. Ottos beslut: man ska interagera med verktyget (veva i takt, inte bara hålla E), verktygen slits och byts, och de är valfria (inget krav för att köpa maskin).
- [x] Tre steg per station: händer → handverktyg → maskin. Verktyget köps i Machine shop (ungefär halva priset av en Used-maskin), syns på bänken och kan hoppas över.
- [x] Intag: tvättbalja med galler (~$8). Häll i 3 potatisar från säcken i stället för 1 och tvätta dem.
- [x] Skalning: vevad skalslunga (~$12). Upp till 3 potatisar, man vevar. Ungefär dubbelt så mycket per minut som för hand.
- [x] Skivning: skärmaskin med spak (~$18). Två potatisar i taget, varje tryck drar ner spaken. Jämnare skivor, +5 % kvalitet mot kniv.
- [x] Fritering: extra frityrkorgar (~$15 st, max 3 korgar totalt, alltså 2 extra). Korgarna sänks och lyfts tillsammans (Split Load kan sänka halva satsen). Lyft med E-släpp eller Q; sedan töms färdiga chips automatiskt till OUT när utrymme finns (Frying PR #187).
- [x] Kryddning: Batch Shaker ($14) tre portioner/30 kryddor, Carousel Shaker ($75) sex portioner och tre separata 60-portionsbehållare. Efter första butiksmålet krävs explicit dos/sweep, se Seasoning nedan.
- [x] Påsning: våg och handsvets (~$20). 2 påsar per gång.
- [x] Veva i takt: man trycker E i en jämn rytm (en mätare visar takten). Rätt takt ger full fart, för snabbt eller för långsamt går trögare. Vev och spak rör sig på bänken, med ljud per varv. På handkontrollen kan man även snurra höger spak. *(Byggt: takt, mätare och rörelse. Det första ljudpaketet finns nu i main; stödet för höger spak i detta moment är inte slutverifierat.)*
- [x] Slitage: verktyget slits med användning (till exempel att bladet blir slött), går långsammare och ger sämre kvalitet när det är slitet, och byts billigt på datorn. Det går inte sönder som en maskin.
- [x] När man köper en maskin flyttas verktyget till lagret. Säljer man maskinen kommer verktyget tillbaka. *(Verktyget ligger kvar i stationens data och används igen om maskinen försvinner. Maskiner går inte att sälja än.)*
- [x] Samma erfarenhet per potatis som för hand (Next 14), så man levlar snabbare med verktyg.
- [x] Alla tal (pris, antal per sats, takt, slitage) i `config.js`.
- **Klart när:** man kan köpa ett verktyg för varje station, veva eller dra i takt för att använda det, märkbart hinna mer än med händerna och byta det när det är slitet, utan att verktygen krävs för att köpa maskiner.

- **Inspection – förbättrad utrustning i main (PR #184, 2026-12-29):** fyra manuella nivåer: Basic (analog våg, sliten borste, enkel balja), Improved (styvare borste, digital våg), Washing Tub (större balja, en potatis i taget), Rinse Trough (rostfri ränna, rinnande vatten, två borstade potatisar först med befintliga personliga Batch Rinse). Otto godkände de fyra faktiska bänkmodellerna: framtida stationsuppgraderingar bör utveckla hela stationens arbetsmiljö, inte bara byta ett verktyg på bordet (designprincip, ingen annan station ändrad här). Nivå 2 behåller sin tidigare tidsfaktor 0,8; nivå 3–4 behåller den förbättrade grundtiden och ger preliminärt 1,25× respektive 1,5× sköljhastighet jämfört med nivå 2. Kvalitetsfaktorer, research, priser, IN/OUT och spelarens teknikregler oförändrade, inklusive separat 1/2-beslut på vågen och kumulativ Brush Turn + Rinse Angle. Ordinarie Used/New/Industrial/Robotics har också förfinade, separata visuella former: sliten öppen blå tvättflume, ren låg grön kåpa, förstärkt rostfritt hölje med genomsikt och futuristisk vit/teal ram med befintliga robotgripare och enbart dekorativa sensorer. Samma IN/OUT/transferbanor, priser, cykeltider, slitage, research och äganderegler som före ändringen; inga nya optiska sorteringsfunktioner. 109 regeltester, alla tre byggen och byteidentisk Admin verifierade; riktiga Hall-vyer visar fyra modeller, två verkliga potatisar i aktiv ränna och korrekt 79% kvalitet på vågen. Lokal solo har verifierat alla fyra sköljhastigheter, Q-skydd och Batch Rinse-grind; faktiska Ordering-köp och Q-leverans till alla tre uppgraderingar. Signerad lokal host/gäst verifierade två separata beslut och personlig XP. Solo sparning/omladdning bevarade delvis sköljd potatis, verktyg och research; riktiga B/Q/R/Q flyttade och roterade stationen med alla tre siktbara portar. Signerad gäst återanslöt med samma exakta tvättdata, personliga XP/skill, verktygsslitage och gemensam research. Kombinationsteknikerna additivt verifierade i faktisk spelinteraktion. Ordinarie automater köpta och hämtade med Q via verkligt kontors-UI (Robotics förblir låst tills Industrial ägs), fyra unika katalogmodeller samt fyra individuella placeringar i Hall, tidigare manuella stationen oförändrad. Faktiskt automatiskt produktionstest: 20 lagerpotatisar gav 4/4/6/6 separata OUT på fyra maskiner, exakt 20 förbrukade, inga dubbletter och inga nya varor efter lagerbrist. Hostad multiplayer, fysisk handkontroll, långtidsekonomi och specifikt flerspelarprov med automaterna återstår.

- **Peeling – hela stationen utvecklas i main (PR #185, 2026-12-29):** enligt Ottos godkända modellriktning och princip från Inspection. Basic: sliten träbänk, manuell skalare och putsbräda; Improved: robustare oliv/stålbänk, komfortgrepp och skaluppsamling; Crank Peeler (3 potatisar) och Big Crank Peeler (6 potatisar): mänskligt drivna vevtrummor med transparent böjd front, faktisk vevrotations-/utmatningsanimation, separat fångbricka för skal och tydligare bänkförvaring. Befintliga IN/WORK/OUT-koordinater, arbetsinteraktioner, slot/port-identiteter, priser ($6/$12/$70), forskning, Spot Trim, Quick Turn, vevtakt, XP, slitage och kapaciteter oförändrade. Ordinarie automater förfinas visuellt i samma Used blå/sliten/New oliv/Industrial förstärkt stål/Robotics vit och teal profil: Used behåller originalets animerade GLB och servicelucka; New faktisk synlig sliptrumma, Industrial synliga valsar, Robotics faktiska befintliga robotgripare. Samma IN/OUT/service, separata köp, research och produktionsvärden. Visuell arbetsvaras pose följer stationens rotation; inga nya automatiserings- eller sorteringsfunktioner. 109 regeltester och alla tre byggen passerar; Admin byteidentisk main. Faktiska fyra Hall-modeller med aktiva 1/1/3/6 potatisar och verklig vevrörelse, riktiga Ordering-modellkort, faktiska order/Q-leveranser av alla tre manuella uppgraderingar, solo-progression, vevmiss/green/same-pass, individuell XP/slitage, B/Q/R/Q flytt/rotation av alla siktytor samt sparning/omladdning verifierad. Signerad gäst återanslöt med samma exakta partial crank och tre varu-ID, research, verktyg och personlig XP/skill. Automater: fyra reala order/Q-leveranser, Industrial ägandegate för Robotics, fyra placeringar i Hall, 12 lagerpotatisar → exakt 12 skalade OUT (tre var), egna portar och serviceluckor/roller/gear/belt på alla, ursprunglig handstation oförändrad. Inga sidfel. Signerat slutprov: gäst med återansluten partial crank avslutade exakt tre skalade varor, +33 personlig XP (host oförändrad), tog en exakt vara med Q efter att båda klienter sett alla tre färdiga; två kvar på OUT, ingen dubblett. Signerad gäst beställde, Q-hämtade, placerade Used/New separat i Hall, matade båda via Q och återanslöt med två separata OUT-köer och ursprunglig Crank/skick bevarade. Inspection-regression med verkliga L2/3/4 order, Q-hämtning, modellkort och Robotics ägandegate PASS. Hostad multiplayer och fysisk handkontroll återstår.

- **Slicing – hela stationen utvecklas i main (PR #186, 2026-12-29):** Basic Knife och Chef’s Knife får egna brädor, verkliga knivmodeller, trä/stålbänk och förvaring. Lever Slicer (2 potatisar) och Multi-blade Slicer (5 potatisar) får tydliga manuella pressar med verkligt rörlig spak och tryckgaller, separat fångbricka och skyddade gavlar på den större pressen. Inga ändrade tider, teknikval, snitt, kvalitetsregler, XP, slitage, research, priser ($8/$18/$90), varuspår, siktbara portar eller sparformat. Ordinarie automater: Used öppen blå rundskärare, New rundad olivgrön kåpa, Industrial dubbelkanal med starkare stålram, Robotics vit/teal dubbelkanal och befintliga robotgripare; synliga skärrotorer, faktisk processanimation och skivränna. Samma IN/OUT/service, separata köp, research och produktionsvärden. 109 regeltester, alla tre byggen och byteidentisk Admin verifierade. Fyra aktiva Hall-modeller med verkliga 1/1/2/5 varor och kniv/pressrörelser; Ordering använder samma faktiska modellbyggare. Solo: verkliga $8/$18/$90-order och Q-leverans, regular/thin/crinkle, Thin-Cut Grip/Steady Start, Even Slices .903 → Second Pass .978 och Clean Batch trim2 utan extra XP, miss/green/same-pass, 2/5 varor med +22/+55 XP och slitage 2/150 samt 5/150, faktiskt OUT Q. B/Q/R/Q flyttade och roterade alla tre siktbara portar; named-save-omladdning bevarade läge, verktygsskicks-, research- och XP-data. Signerad lokal host/gäst: återansluten partial Multi-blade batch med samma fem varu-ID, research och personlig XP/skill; gäst färdigställde fem, +55 egen XP utan host-XP, faktiskt OUT Q tog en med fyra kvar på båda. Fyra automater beställda och upphämtade via verkligt UI/Q, Robotics låst till Industrial ägs, varsin plats och ingång/utgång; solo 7 faktiska matade stage1 → 1/2/2/2 stage2, dubbelkanaler 2/2, identiska varu-ID, regular cut, inga extra varor efter köerna tömts och handstationen orörd. Signerad gäst beställde, Q-hämtade, placerade samtliga fyra och matade var och en via Q; fyra separata stage2-utgångar synkade, originalets Lever Slicer kvar med .17 slitage. Återanslutning bevarade fyra maskin-ID, separata OUT-köer och originalverktyg; faktisk gäst-Q tog en stage2 från Used, andra tre utgångar kvar. Inspection och Peeling regression: verkliga L2/3/4-köp, Q-hämtning, produktkort och Robotics ägandegate PASS. Inga sidfel i slutproven. Hostad multiplayer och fysisk handkontroll återstår; ej main. Otto godkände denna första version; en senare visuell översyn av ordinarie automatmodeller är planerad som separat polish, utan att fördröja releasen.

- **Frying – hela stationen utvecklas i main (PR #187, 2026-12-29):** Basic Fryer och Easy-lift Basket får trä/stålbänk, förbättrat kort grepp, tätare synligt korgnät och reglage; Double/Triple Fry Basket har tydliga två-/trekorgars rostfria bänkar och egna visuella reglage med samma befintliga gemensamma oljetid. Ordinarie automater förfinas till Used blå/analog, New oliv, Industrial kraftig stålram, Robotics vit/teal; samma olja, kapacitet, portar, service, priser/research/ägande och automatiska rörelser. Modellkort byggs av de verkliga stationerna. Otto ersätter uttryckligen tidigare Q-tömning (#167): lyft alltid med E-släpp eller Q, färdiga chips får kvalitet/XP/oljeslitage vid lyft en gång; töm automatiskt till OUT när det finns plats. Full OUT håller korgar upplyfta och säkra, därefter FIFO när utrymme frigörs. Ingen ny sats sänks medan upplyft innehåll väntar; gammal Q-hämtning på OUT och IN-kö bevarade. Tilt Drain väljs före lyft i stationspanelen, korgens val och Pull and Rest-vila sparas även i väntande batch. Övriga befintliga skills, research/priser ($6/$15/$80), mängder 1/1/2/3 och stektider är oförändrade. 109 regeltester, alla tre byggen och byteidentisk Admin PASS. Faktiska fyra Hall-modeller med aktiva 1/1/2/3 korgar vid ideal 3.5 s, synlig 85% oljemätare, verkligt lyft och automatiskt OUT, modellkort. Slutlig solo: alla fyra nivåer via faktiska UI-order och Q-leverans, både fri och full OUT, Basket Shake/Check a Chip, E-släpp och explicit Q-lyft. Trippel med valda Tilt Drain/Pull and Rest: tre upplyfta portioner exakt kvalitet .94908996 och 0.75 s vilotid över 10 s+ och sparning/omladdning, inga extra poäng, olja eller potato count. OUT Q frigjorde tre platser en i taget och automatisk FIFO gav [41,42,50] → [42,50,51] → [50,51,52], inga dubbletter. Second Dip avsiktlig OUT 1 efter tilt färdig (Q/1 lyfter), kvalitet .215568→.424644, exakt .25/120 olja utan XP/count. Basket Swap avsiktlig OUT 2 medan dränering aktiv, rå 63 lastades först efter input; Split Load 2/3, tredje rå; Quick Skim/Filter Control/Full Flush exakt förbrukning. B/Q/R/Q flytt/rotation med två råa och två färdiga, portar. Signerad lokal host/gäst: full OUT + tre upplyfta, +33 gäst-XP, +3 processed och +3/120 oil en gång, samma IDs/kvalitet/olja/XP efter rejoin. Host utan Tilt-skill frigjorde första OUT; gästens tidigare valda tilt bevarades; två följande gäst-Q gav FIFO, ingen ny belöning eller olja. Automater solo: fyra separata UI-order/Q/placering, Robotics ägandegate, 4 stage2 → 4 stage3 med samma IDs och normal 1/120 olja per maskin, inga extra varor, gammal handstation kvar. Signerad gäst köpte, Q-hämtade och placerade alla fyra separat; separat isolerad signerad testfabrik med samma fyra placerade ID/lägen körde verklig Q-inmatning/produktion, fyra stage3-output, rejoin och faktisk gäst-Q från Used med övriga tre output och tidigare Double Fry Basket kvar. Inspection/Peeling Ordering-regression L2/3/4 och Robotics ägandegate, Slicing L1–4 teknik/quality/XP/rytm, Q-leverans, flytt och reload PASS. Inga JS-sidfel i slutproven. Hostad multiplayer, fysisk handkontroll, långtidsekonomi samt senare automatpolish återstår; ej main.

- **Seasoning – hela stationen utvecklas i main (PR #188, 2026-12-29):** Salt Shaker (1 portion, 12 kryddor) liten ströare och enkel skål; Large Salt Shaker (1, 24) större greppbar ströare och stålbänk; Batch Shaker (3, 30) egen bred reservoar med ett fack, dockstöd och bred arbetsbricka; Carousel Shaker (6, 3×60) tre tydligt separerade synliga roterande behållare med riktig selektor och indikator för valt fack samt större arbetsbricka. Samma befintliga verkliga IN/OUT/work/refill/dial-siktytor, fyllnings-, skak- och dosrörelser, priser ($5/$14/$75), research, batcher/stock, skill-, kvalitets-, XP- och sparregler. Första påsen har fortsatt den enkla tutorial-processen; därefter krävs explicit start av dos/sweep, full OUT blockerar, Separate Doses/Double Season fortsatt manuella och förblandning från Seasoning Lab separat. Ordinarie automater förfinas till Used blå/öppen, New oliv, Industrial förstärkt stål, Robotics vit/teal med befintliga rörelser, 3 kar, service, portar och ägande. Modellkort byggs av de verkliga stationerna. 109 regeltester, alla tre byggen och byteidentisk Admin PASS. Fyra faktiska Hall-modeller med separata 1/1/3/6 varor, 12/24/30/60 respektive kapacitet, synliga tre reservoarer med faktiska fyllnadsnivåer 100/75/50%, verkliga E-dosrörelser, faktiska dial-ray och Digit2 -> fack 2 (−2.091rad och synlig 2). Solo: faktisk tutorial Seasoning vid sold=0, enkel håll E -> stage4 utan timed-round; senare alla fyra nivåer via verkliga UI-order/Q-leverans, explicit dos .60/100% sweep, exakt spice −n och +11n XP, utebliven autostart, full OUT-block, missad sweep sänker kvalitet. Taste Test ändrar inte kvalitet, Pinch Finish 0→33% coverage/.8096→.8513 och nästa försök no-op; Blend Back förbrukade exakt en okryddad reservportion, .95→.75 dos och .8659→.9041 kvalitet utan extra XP/slitage/krydda. Feel the Dial hoppar över tomt fack. Double Season/Separate Doses två avsiktliga doser, varsin basbehållare −1; faktisk Seasoning Lab UI 65:35 sparad 100% sample, två baslager 20→19, syntetisk förblandad leveransburk från den faktiska sparade ratio65-blueprinten E-fyllde tredje facket till60; vanlig en dos .60/100% sweep -> q .9279, basbehållare båda kvar59, premix60→59. B/Q/R/Q flytt/rotation, verkliga nya work/refill/dial/OUT-mål och named reload PASS. Signerad lokal host/gäst: faktisk E refill till60, sex Q-matade, E timed dos .591427, 3/3 hit 100%, exakt sex stage4 q .936, stock54, +66 XP endast gästen; same-guest rejoin bevarade sex varu-ID, stock och personliga XP, verklig Q tog en så fem OUT kvar. Automater solo: fyra separata UI-order/Q/placering, Robotics ägandegate, Q från verklig kryddhylla 4 × 10, service E till varje eget kar, 4 stage3 → 4 stage4/flavor0 med samma varu-ID, 40 spice = 36 kvar + 4 använda, inga extra varor, gammal handstation oförändrad. Signerad gäst köpte/Q-hämtade/BQ-placerade alla fyra, original Batch Shaker kvar. Separat signerad testfabrik med samma fyra oberoende maskin-ID i rymligare Hall: verklig gäst-Q i alla fyra med stage3, host/gäst fyra stage4-output och varje eget kryddlager 30→29; rejoin behöll fyra maskiner, stock29, original Batch Shaker .17 slitage och Q tog Used-output, övriga tre kvar. Inspection/Peeling verkliga L2/3/4-köp/Q/modellkort och Robotics ägandegate PASS; Slicing full nivå1–4 teknik, snitt, XP, slitage, takt, flytt/reload PASS; Frying full nivå1–4 inklusive clear/full OUT, 10s+ safe raised, save/reload, FIFO auto-tömning, Tilt/Pull Rest, Second Dip/Basket Swap, oljeskötsel och flytt PASS. Tutorialens Seasoning-steg verifierat före första försäljning; komplett första försäljningen genom hela butiken har inte körts i detta prov. Inga JS-sidfel i slutproven. Hostad multiplayer, fysisk handkontroll, långtidsekonomi och senare automatpolish återstår; ej main.

- **Bagging – hela stationen utvecklas i förhandsversion (2026-12-29):** Basic Packing med liten skopa och rostfri arbetsbricka, Wide Packing Scoop med större skopa och professionell bänk, Scale and Heat Sealer med en handdriven svets och två portioner, Double Heat Sealer med två svetsar och fyra portioner. Påsarnas form/tryck och chipstillförsel följer faktiska varor och arbetsförloppet; inga dekorativa färdiga varor. Skalan visar fyllnadsgrad, inte en ny viktmekanik. Befintliga research, Bag Holder/Next Bag, IN/OUT/WORK, 1/1/2/4, priser ($7/$20/$95), recept, maxi, skill-, kvalitets-, XP- och sparregler oförändrade. Ordinarie automater förfinas till Used blå/öppen, New oliv, Industrial förstärkt stål, Robotics vit/teal, med samma matning/tätning/portar/service och separata ägande. Kartongpackning, hyllor och Tier 2 orörda. 109 regeltester, alla tre byggen och Admin byteidentisk main PASS. Faktiska fyra Hall-modeller med Q-matade 1/1/2/4 varor vid kontrollerad arbetscheckpoint, två respektive fyra synliga individuella påsar, modeller i verkliga Ordering-katalogen. Solo: första tutorialpåsen (även veckad form) stage5 utan svag fog; verkliga order/Q-leveranser $7/$20/$95, normal håll-E respektive E-rytm med +11 XP per portion, 1/1/2/4, full OUT blockerar utan bonus, Steady Pour överfyllning/short seam, Seal Check, Reseal exakt en gång, Tray Recovery/Flat Fold, Next Bag kräver skills/research och separat ny seal, Grade Check väljer sämst, Bag Swap rätt recept och fel recept avvisat, Order Match med syntetiskt accepterad orderrecord, namngiven sparning/omladdning av pågående söm, B/Q/R/Q flytt/rotation med samtliga portar siktbara. Automater solo: fyra verkliga UI-order/Q/placering, Robotics ägandegate, Q-matade 4 stage4 → exakt 4 stage5 original shape-ID, flavor0, inga extra efter tömd kö, handstation oförändrad. Signerad lokal host/gäst: fyra individuella köp/Q-leveranser/BQ-placeringar i första isolerade fabriken; kameratest i tät rad nådde inte alla Q-mål. Separat rymlig signerad Hall med samma fyra IDs och original Heat Sealer: verkliga gäst-Q i alla fyra, fyra separata stage5-utgångar på båda, canonical save och rejoin bevarade fyra maskiner samt gammalt handverktyg, gäst-Q tog Used-output och övriga tre kvar. Signerad manuell gäst på L4: verklig Q, överfyllning med korrekt spill, queued Next Bag, host kan inte ändra den gästägda rundan; återanslutningen återställde exakt pågående söm/varu-ID/spill. Spaced Digit1/2 (befintlig 30ms inputgräns) gav återhämtning + Flat Fold, faktisk E-försegling gav q .9000 stage5 utan weak seam och original-ID, Next Bag primed, +11 endast gäst-XP, host oförändrad; verklig gäst-Q OUT tog exakt en påse. Den signerade manuella kontrollen avser en avancerad portion, inte rytmbatch 4 (alla fyra batchnivåer verifierade solo). Inga JS-sidfel i slutproven. Inspection/Peeling verkliga L2/3/4-order/Q/modellkort och Robotics ägandegate PASS; Slicing alla fyra nivåer, snitt, XP, slitage, takt, flytt/reload PASS; Frying alla fyra inklusive full OUT, 10s+ safe raised, FIFO efter save/reload, tidigare skill/olja och flytt PASS; Seasoning alla fyra, dos/sweep, refill, recipes, fack, flytt/reload PASS. Komplett första försäljning, hostad multiplayer, fysisk handkontroll, långtidsekonomi och senare normal automatpolish återstår; ej main.

### Next 22 – Råvaruindex (potatis, ost och kryddor) ✅
Otto 2026-12-14: först ett "ost-index", sedan utökat: potatisen och varje krydda har ett eget index. När en råvara blir dyr blir chipsen gjorda av den också värda mer, och tvärtom. Klart 2026-12-14 (Otto: kör).
- [x] Ny krydda Cheese (ostchips), upplåst i R&D som de andra smakerna. Ostchips upptäcks som andra recept (t.ex. "Crinkle Cut Cheese").
- [x] Ett potatisindex och ett eget index per krydda (Salt, Paprika, Cheese och så vidare). Varje index är ett tal runt 100 som ändras från dag till dag (en mjuk kurva med slump, påverkad av säsong). Indexen rör sig var för sig.
- [x] Inköpspriset följer indexet: potatis och varje krydda kostar index/100 × grundpris (bulkrabatt och leverantör räknas som i dag ovanpå).
- [x] Chipsens säljpris följer råvarorna: potatisindexet påverkar alla chips, kryddans index påverkar chipsen med den kryddan (Unsalted följer bara potatisen). Råvaran som köptes billigt kan alltså säljas som chips när indexet är högt.
- [x] Indexen visas i Potatozon-huvudet (pil upp/ned per råvara) och som grafer under Sales, och dagens pris syns vid köpknapparna under Ordering → Supplies.
- [x] Alla tal (startvärden, svängning, hur mycket varje index påverkar inköps- och säljpris) i `config.js`.
- **Klart när:** potatis och varje krydda har ett eget index som ändras, inköpspriset och chipsens säljpris följer dem, och man kan tjäna på att köpa råvaror när indexet är lågt och sälja chipsen när det är högt.

### Next 23 – Riktigt skill tree med noder ✅
Otto 2026-12-14: ett riktigt skill tree med noder, för upptäckter. Bygger vidare på Next 14 (forskningsträdet) och de upptäckta recepten (recept-upptack). Byggs när Otto säger kör.
- [x] Trädet ritas som en graf på datorn (R&D): noder som rutor, linjer mellan dem som visar vad som leder till vad, och man kan panorera och zooma (mus, styrkors, spakar).
- [x] Noderna har tre lägen: låst (grå), kan låsas upp (lyser), upplåst (fylld). Man låser upp med poäng från färdigheterna som i dag.
- [x] Upptäckter är egna noder: när man gör en ny kombination (t.ex. "Crinkle Cut Paprika") dyker den upp i trädet, kopplad till delarna den består av (snitt, krydda, sort).
- [x] Okända upptäckter syns som ??? på sin plats i trädet, så man ser att det finns något att hitta och vilka delar som leder dit.
- [x] Vissa upptäckter ger en bonus när de hittas (t.ex. extra poäng eller ett nytt recept med bättre pris).
- [x] Alla tal och nodernas placering i `config.js`.
- **Klart när:** R&D visar ett träd med noder och linjer, man kan låsa upp noder i det och nya upptäckter dyker upp som noder kopplade till sina delar.

### Next 24 – Kryddlager och förråd ✅
Otto 2026-12-14: kryddor ska kunna lagras på hyllor, och fabriken ska kunna få ett extra rum som förråd/lager. Hänger ihop med Next 22: man vill kunna köpa på sig råvaror när indexet är lågt. Byggs när Otto säger kör.
- [x] Kryddhyllor: kryddor lagras som synliga burkar eller säckar på hyllor, i kryddans färg, på samma sätt som potatisen i lagret (Next 7d). Kapaciteten köps som hyllor som placeras på fasta platser.
- [x] Kryddan hämtas med Q från hyllan och fylls i kryddtrumman som i dag.
- [x] Förrådsrum: ett extra rum som köps eller hyrs till (dörr från fabriken). Där får fler potatissäckar, pallar och kryddhyllor plats än i själva fabriken. Kostar hyra per dag.
- [x] Lagret har en gräns: man kan inte köpa mer än det finns plats för, och Inventory på datorn visar vad som ligger var.
- [x] Alla tal (hyllornas kapacitet, rummets pris och hyra) i `config.js`.
- **Klart när:** kryddor står synligt på hyllor och hämtas därifrån, och man kan skaffa ett förrådsrum som rymmer mer potatis och krydda.

### Next 25 – Världshändelser och nyheter ✅
Otto 2026-12-14: det ska "hända" saker i världen som påverkar priserna, till exempel torka som ger dåliga skördar eller ett lastskepp som fastnat. Man läser om dem på en nyhetssida på datorn. Bygger på Next 22 (råvaruindex). Byggs när Otto säger kör.
- [x] Händelser dyker upp då och då och påverkar ett eller flera index (Next 22) och efterfrågan under några dagar: torka eller regnig sommar (potatis dyrare), fast lastskepp eller strejk i hamnen (kryddor dyrare, leveranser försenade), en ostfestival eller en viral trend (efterfrågan på en smak ökar), en bra skörd (potatis billigare).
- [x] Nyhetssida på kontorsdatorn (t.ex. "Spud News") med rubrik, kort text och vilka råvaror eller smaker som påverkas. Ny händelse visas som en notis i HUD.
- [x] Kontorsuppgradering: från början ser man nyheten först när den händer. Med ett bättre kontor (prenumeration eller marknadsanalytiker) får man varningar några dagar innan, så man hinner köpa på sig råvaror eller bygga lager (Next 24).
- [x] Händelserna har en början, en topp och ett slut, så indexet går tillbaka mot det normala efteråt.
- [x] Alla händelser (text, sannolikhet, längd, vilka index och hur mycket) i `config.js`.
- **Klart när:** händelser dyker upp i spelet, syns på nyhetssidan, flyttar index och efterfrågan märkbart under några dagar, och ett uppgraderat kontor ger förvarning.

### Next 26 – Fler produkter av potatisen ✅ (historiskt, källaren ersätter vodkaspåret)
Pommes frites finns sedan tidigare men ska ligga högt i progressionen. Vodkaspåret för nya fabriker är nu hemligt via The Rumour (Next 31); äldre sparningar har kompatibilitetsväg. Äldre beskrivning nedan dokumenterar den ursprungliga implementationen.
Otto 2026-12-14: potatisen ska kunna bli mer än chips, till exempel pommes frites och destillerad alkohol. Varje produkt är en egen linje med egna stationer och egen marknad. Byggs när Otto säger kör.
- [x] Pommes frites: tvätt och skalning som i dag, sedan stavskärare i stället för skivning, förfritering, frysning och påsar eller kartonger till restauranger och grossister.
- [x] Destilleri (potatisvodka): potatisen kokas och mosas, jäser i kar under några speldagar, destilleras och buteljeras. Långsam men värdefull, och kräver en egen lokal eller licens som köps på datorn.
- [ ] (Byggs inte nu) Fler idéer att välja bland senare: potatismjöl/stärkelse, rösti eller klyftpotatis, och att sälja skal och spill som djurfoder eller kompost till odlingen (Next 8).
- [x] Varje produkt låses upp i R&D och har egna recept, egen efterfrågan (Next 16) och följer potatisindexet (Next 22).
- [x] Linjer kan ställas om mellan produkter, eller byggas som egna linjer i större lokaler (Next 5).
- [x] Alla tal (stationstider, värde, jästid, licenspris) i `config.js`.
- **Klart när:** man kan låsa upp och köra minst pommes frites och potatisvodka som egna linjer och sälja dem på egna marknader.

### Next 27 – Framtidsmaskiner (high-tech) – delvis byggt
Stationernas nya futuristiska modeller och utrustningsnivåer finns i main (Next 29). Alla specifika idéer nedan är inte verifierade eller byggda, och bulkproduktionslinjen är nu integrerad i main (PR #163). Hosted multiplayer återstår.
Otto 2026-12-15: mer avancerade maskiner som känns futuristiska och tar fler potatisar åt gången, till exempel en laserskärare. Det ska finnas en motsvarighet för alla stationer. Byggs när Otto säger kör.
- [ ] Ny maskinnivå efter Industrial (i spelet t.ex. "Hi-Tech"): händer → handverktyg → Used → New → Industrial → Hi-Tech. Den tar flera gånger fler potatisar per sats än Industrial, går fortare och ger lite bättre kvalitet.
- [ ] Mycket dyr, låses upp i R&D (en egen nod per station i skill tree, Next 23) och kräver fabrikshallen (Next 5). Drar mer el per dag än andra maskiner.
- [ ] Egen look: blankt stål och glas, blått eller cyan sken, skärmar med siffror och synliga strålar eller ånga, så att man ser skillnaden direkt.
- [ ] Inspektion: optisk sorterare. Kameror och AI scannar varje potatis och luftdysor blåser bort ruttna och gröna, med ultraljudstvätt.
- [ ] Skalning: laserskalare. Potatisarna snurrar i en laserstråle som bränner bort skalet, nästan inget spill.
- [ ] Skivning: laserskärare (Ottos exempel). Laserstrålar skär hela potatisar i perfekt lika tjocka skivor, flera i taget, och snittet (tunt, räfflat) ställs in på skärmen.
- [ ] Fritering: vakuumfritös med induktion. Lägre temperatur och sensorer som lyfter i exakt rätt ögonblick, så chipsen aldrig bränns. Oljan filtreras automatiskt (Next 15).
- [ ] Kryddning: elektrostatisk kryddare. Kryddan laddas så att den fastnar jämnt på varje chip, går åt mindre krydda per påse. Fylls på automatiskt från kryddhyllan (Next 24).
- [ ] Påsning: robotarmar som fyller, svetsar och kontrollerar flera påsar samtidigt, med kamera som sorterar bort dåliga påsar.
- [ ] Kartong: robotarm som packar kartonger och lastar pall.
- [ ] Försäljning: självkörande skåpbil som kör ut och säljer själv (Next 20), eller drönarleverans.
- [ ] Transportband: magnetband (svävande lameller) som går snabbare än vanligt band.
- [ ] Pommes frites (Next 26): vattenstråleskärare för stavarna och kryotunnel med flytande kväve för frysningen.
- [ ] Vodka (Next 26): tryckkokare med automatisk enzymdosering, bioreaktor som jäser på 1 speldag i stället för 2, vakuumkolonn för destilleringen och robotlinje för buteljeringen.
- [ ] Haverier är sällsynta men dyra: egna reservdelar som laserdiod, lins, sensor och kretskort (Next 4). Efter bytet måste maskinen kalibreras med ett kort moment vid stationen.
- [ ] Alla tal (sats, fart, kvalitet, pris, el, delar) i `config.js`.
- **Klart när:** varje station, även pommes frites- och vodkastationerna, har en Hi-Tech-maskin som går att låsa upp och köpa, tar märkbart fler potatisar åt gången än Industrial och ser och låter futuristisk.

### Next 28 – Spårbara potatisar på bandet – delvis byggt
Fysiska föremål och individuella behållare samt rutnätsband finns. Hela spårbarhetskedjan från lager till påse och kameraföljning är ännu inte verifierad.
Otto 2026-12-15: man ska kunna följa varje potatis på bandet, så att det verkligen är just den potatisen som åker vidare genom linjen. I dag räknas lagret som ett antal, och potatisen som hamnar på bandet skapas ny med slumpad form, vrids om vid varje steg och försvinner in i maskinen. Byggs när Otto säger kör.
- [ ] Varje potatis är ett eget föremål med id från det att den levereras (eller skördas på fältet, Next 8) tills den ligger i en påse. Lagret räknar inte längre bara antal, utan håller de faktiska potatisarna.
- [ ] Potatisen man ser i säcken, på pallen eller i hyllan (Next 7d) är samma som läggs på bandet: samma form av de tio, samma storlek, sort och kvalitet. Den som tas ur lagret försvinner därifrån.
- [ ] Potatisen behåller sin form och sitt läge när den byter steg. Skalad potatis är samma potatis med skalet borta, och skivorna kommer från just den potatisen (antal och storlek efter dess storlek).
- [ ] Maskinerna döljer den inte: man ser den gå in i tratten, genom maskinen (genom fönster eller lucka där det går) och ut på andra sidan, i samma ordning som den kom in.
- [ ] Ruttna och gröna potatisar (inspektionen) är också egna föremål som syns hela vägen tills de sorteras bort.
- [ ] Följ en potatis: titta på en potatis (eller välj den på bandet) och tryck en knapp, så följer kameran den genom hela linjen. En liten etikett visar sort, kvalitet och vilket steg den är på. Passar ihop med dokumentärläget (Next 10).
- [ ] Påsen minns vilka potatisar den gjordes av, och påsens kvalitet (Next 19) räknas från just dem.
- [ ] Sparning: potatisarna sparas med id, form, sort, kvalitet och steg. Gamla sparningar får potatisar skapade ur sitt lagersaldo.
- [ ] Prestanda: många potatisar på flera linjer får inte göra spelet segt (samma mesh delas, bara läget ändras).
- **Klart när:** man kan välja en potatis i lagret, följa den med kameran över bandet och genom varje maskin, och se att det är samma potatis (samma form) hela vägen till påsen.

### Next 29 – Skills och Research ✅
Otto 2026-12-16: dagens träd (Next 23) är otydligt, en stor graf där receptlinjerna korsar allt. Dela på det som *du kan* (Skills, lärs genom att göra) och det som *företaget vet* (Research, kostar pengar och tid). Att bli bra på något öppnar nya möjligheter: dolda Research-projekt dyker upp först när en färdighet når en viss nivå. Man ska lära sig under spelets gång, inte kunna läsa på bästa vägen.

**Skills (personliga)**
- [x] Ett träd per station, personliga färdigheter och XP genom arbete. Fem uppnådda färdighetsnivåer ger en huvudnivå och en gemensam skillpoint för spelaren (Skyrim-liknande progression); gamla oanvända poäng och upplåsta noder migreras.
- [x] Sju uppdaterade produktionsträd: Washing 6, Peeling 12, Slicing 12, Frying 12, Seasoning 9, Bagging 9 och Selling 4 (64 noder); teknik, kontroll, hantering och återhämtning snarare än enbart snabbhet. Repairing och Farming har vardera 12 nya noder (Next 32–33); källarens fem stationer har sammanlagt 45 noder (Next 31).
- [x] Noder/låsstatus och nivåkrav visas i träden utan att avslöja framtida hemligheter. Admin Playtest har separat testläge med synliga och billiga upplåsningar i huvudmenyn.
- [x] Ny visuell Skills-karta (Otto 2026-12-28) med runda ikonnoder, sammanhängande guldlinjer för upplåsta färdigheter, drag/zoom, detaljpanel och tydligt personligt saldo “Available skill points”. Samtliga nio ordinarie träd använder den nya vyn; befintlig XP, poäng, synlighetsregler och forskningskrav bevarade. Admin Playtest och Research oförändrade. Lokal Chromium, båda byggen och personlig poängplånbok med signerad värd/gäst verifierade; fysisk handkontroll och hostad flerspelarverifiering återstår.
- [x] Tvätt med borste och partiell rengöring, skalning/spot trim, skivteknik, fritösens timing/korg/olja, kryddans mängd och jämnhet, packning/reparation av påse samt butik/grossist-teknik. Separat personlig XP för värd och gäster.
- [x] Kryddspelets nästa omgång väntar i ett redo-läge även när IN-kön matar fram chips. Ett nytt E-, RT- eller R2-tryck startar omgången; en gammal hållsignal gör det inte. Mängd, timing, förbrukning och personlig XP beräknas som tidigare.

**Research (fabrikens kunskap)**
- [x] Samma visuella konstellation som Skills, med egen blå blueprint-bakgrund: runda ikonnoder, guld för färdig forskning, tydlig tillgänglig/pågående/låst status, drag/zoom och detaljpanel. Kontorsdatorns tio grupper samt Experimental på Prototype Bench använder vyn; befintliga villkor, dolda projekt, pengar och forskningstid bevarade. Admin Playtest och Backroom Bench oförändrade; lokal Chromium och båda byggen verifierade. Hostad flerspelarverifiering och fysisk handkontroll återstår.
- [x] Research-projekt kostar pengar/tid och kan kräva färdighetsnivå, köpt skill, tidigare projekt och antal bearbetade/sålda varor; delas i co-op.
- [x] Maskinnivåer och handverktyg kopplade till research; basverktyg och första uppgradering utan nya krav. Ordering har passiv låsstatus, ingen genväg till dolda Research-noder (#144, #146).
- [x] Prototype Bench är separat adminstation för Experimental: robotics, transportband, längre räckvidd och sortering. Receptboken ligger under Production, inte Skills.
- [x] Seasoning Lab: blanda ingredienser i procent, provsmaka och få feedback; bättre personlig smakfärdighet ger tydligare ledtrådar. Spara egna recept som blueprint och beställ från separat Seasoning-flik. Dubbelkryddning och färdig blandning är separata möjligheter.
- [x] Lås upp Wholesale Orders först efter 50 butikssålda påsar. Hemlig källarforskning visas inte i normala träden före The Rumour.
- [ ] Finbalans, full uppföljning i båda lägena och playtest av alla tekniker och krav.
- **Klart när:** spelaren utvecklar egna tekniker medan fabriken upptäcker ny kunskap; grundsystemet finns i main, balans och komplett progression återstår.

### Next 30 – Build Mode, rutnätsband, robotarmar och golv – byggt i main
- [x] Byggläge i förstaperson/tredjeperson med golvrutnät. Håll B/aktivera med D-pad, flytta möbler, arbetsstationer, säckar, adminbord och annan interaktiv förvaring direkt, placera/rotera med förhandsvisning; inte via en planritning på datorn.
- [x] Rutnätsband ersätter de gamla förbebyggda transportbanden. Beställ band och armar via Ordering, ta emot leveransen och placera fysiskt i byggläge. Bandens IN/OUT har gula siktringar på ytan.
- [x] Programmera robotarmars pickup/dropoff i vanlig spelvy på giltiga IN/OUT-ytor, med 1/2-markeringar och räckvidd. Grundräckvidd 9 rutor, Extended Arm Reach 12; Robotics/Sorting-forskning låser upp avancerad hantering.
- [x] Golvuppgraderingar med tre golvnivåer och rörelsebonus. Delad byggstatus i co-op; enskilda lagerbehållare och återläggning av obearbetade potatisar.
- [ ] Verkligt längre multiplayer-/byggtest och den nya separata bulklinjen i Next fokus 1.
- **Klart när:** spelaren kan forma en egen fungerande produktionskedja i byggläget utan att fysiska varor försvinner; första versionen finns i main.

### Next 31 – The Rumour och den hemliga källaren – byggt i main
- [x] Efter Field Shed och 500 sålda chipspåsar kan en mystisk kund vid besök dyka upp med chans 1/100. Ledtråden leder till hemlig källare, som inte visas normalt i research före upptäckt.
- [x] Level 1-källare med jordväggar/träbalkar, fem Work Stations (Cook & Mash, Conversion Tank, Fermentation Vat, Distillation Station, Bottling Bench) i spelkedja; Backroom Bench och Backroom Computer (två Admin Stations) för research/ordering.
- [x] Fem stationer med spelbaserade arbetsmoment, skills och utrustningsprogression. 45 personliga färdigheter, separata research-/beställningsvägar och flaskor/kartonger i sparad fabriksstatus.
- [x] Backroom-ordrar och upphämtning av Special Flavor-kartonger av kumpaner; utbetalning när en beställning hämtas. Delad progression och lokala tvåklienttester.
- [ ] Källare level 2–3, djupare story/ekonomibalans och sluttest i hosted multiplayer.
- **Klart när:** hela spelkedjan fungerar från upptäckt till färdig flaska och beställning; första versionen finns i main.

### Next 32 – Slitage, service och Repairing – byggt i main
- [x] Gradvis slitage på verktyg och komponenter, skick/varningar innan haveri; reservdelar, förebyggande service, reparationsmoment och synlig återkoppling.
- [x] 12 personliga Repairing-skills i Diagnostics, Repair Technique och Maintenance; Diagnostic Meter, Workshop Tools, Precision Tools, Service Kit och Service Equipment som fabrikens research.
- [x] Testat lokalt för reparation/service och separat aktörs-XP, gemensamt skick och pengar i tvåklients-co-op; sparning/omladdning av skick.
- [ ] Balans och full service av alla senare maskinnivåer i hosted co-op.
- **Klart när:** skick, underhåll och förbrukning påverkar fabrikens ekonomi och arbetet märkbart utan godtyckliga haverier.

### Next 33 – Farming, bevattning och skördedrönare – byggt i main
- [x] Sådd, jordfukt/skötsel och skörd med personliga timingmoment, resultat/variation och nya visuella stadier. Odlingsrutorna visar jordrader, plantor och mognad/skörd. Egen odling är billig i råvarupengar men tar tid/energi; främst attraktiv i co-op eller vid automation.
- [x] 12 Farming-skills i Planting, Crop Care och Harvesting; forskningsbara Planting Fork, Watering Can, Harvest Fork och automatisk bevattning med rör/pump/sprinklers.
- [x] HD-01 (Harvest Robotics) med kort griparm hämtar mogen skörd och levererar till mottagarlåda. Delat skördejobb, sparbart, utan dubbel skörd i lokala tester (#157–159).
- [ ] Mer specialiserade odlingsrobotar, heltäckande automatisering, balans och verkligt hosted nätverkstest. Gräsförhandsvisningen är fortsatt separat (#160).
- **Klart när:** odlingen är ett begripligt, frivilligt alternativ till inköp och fungerar ihop med fabriken och andra spelare; första versionen finns i main.

## Nästa fokus (Otto 2026-12-28)
**Beslut:** Pausa vidare stadsbygge och fokusera på fabrikens huvudloop innan vi utökar omvärlden. Detta ersätter ordningsföljden 2026-12-26, inte de tidigare besluten om innehållet.
1. **Stora industriella produktionslinjer – implementerade; hosted verifiering återstår.** Integrera bulkprototypen i spelets vanliga förstapersons-/tredjepersonsvy och Build Mode. Beställ stora moduler, breda band och förbrukningsvaror via Ordering på kontorsdatorn; hämta leveransen, välj fysisk placering i golvrutnätet, rotera, flytta och koppla OUT till rätt IN. Modulerna arbetar med hela batcher: intag → tvätt → skalning → skivning → fritering → kryddning → påspackning → kartongpackning → utleverans. Parallella maskiner, t.ex. två fritöser, ska kunna avlasta flaskhalsar. Använd verkligt potatislager, fabrikens pengar och vanlig kartongförsäljning; se till att material inte försvinner eller dupliceras. Sen progression via Factory Hall och The Inventor, som avslöjar ny research för bulkproduktion; prototypspåret testas med en separat namngiven testfabrik utan att bygga hela uppdraget nu. Befintliga vanliga stationer, band och armar bevaras. **Status (2026-12-28):** separat testlabb i PR #163 verifierat. Integrerat lokalt i Factory Hall: beställning och mottagning, samtliga nio moduler placerade och en roterad modul, åtta bandsträckor kopplade i vanliga Build Mode. Testet laddade 96 Russet från det verkliga potatislagret och gav exakt åtta Classic Salted-kartonger i det vanliga kartonglagret, utan dubbletter. Parallell fritös verifierad i den integrerade regelmodellen. Lokalt test bekräftar dessutom sparning/omladdning av nio moduler och åtta kartonger samt en renderad bildruta utan sidfel; 76/76 tester och normal/Admin/preview-build passerade. Lokal signerad co-op med två webbläsarprofiler: gästen kunde ansluta till Factory Hall, beställa en extra fritös via den delade datorn och hämta leveransen med Q. Ett fel där värden ignorerade gästens bygg- och driftkommandon är åtgärdat. Gästen placerade nio moduler och kopplade åtta band; båda profilerna såg samma layout. Gästen laddade 96 Russet från det delade lagret, körde linjen och hämtade exakt åtta kartonger utan materialförlust eller dubbletter. Gästen servade fritösen och ett kit drogs av. Värdens sparning innehöll åtta kartonger. Samma gäst återanslöt med oförändrad layout och kartonglager. Uppdaterad mot vidare main-fixar i draft PR #163, inte mergad till main. 80/80 regeltester och lokal normal-, Admin- och preview-build passerade; Admin är identisk med main. Hosted Supabase/Vercel, 3–5 spelare, längre visuell kontroll och balans återstår. **Fortsättning 2026-12-28:** nio distinkta industrimodeller med gemensamt chassi, standardiserade ståldockor och band i samma höjd; skaltrumma, öppet tvättkar, fritöskorg, kryddtrumma, påsfilm och kartongtejpning har egna synliga funktioner. Geometrin håller sig inom reserverad 3 × 3 m maskinruta. Ny lokal Factory Hall-verifiering i ordinarie spel: nio fysiskt placerade moduler, roterad tvätt, åtta OUT→IN-band, 96→8 kartonger och sparning/omladdning. Gemensam Research via Factory Hall + Industrial Line Design är en uttryckligen provisorisk upplåsning tills The Inventor-uppdraget är färdigbyggt; då blir dess upptäckt slutlig gate. Ingen quest eller ekonomibalans ändrad. Lokal signerad gäst köpte och slutförde projektets 30 sekunders timer via Research-konstellationen, därefter beställdes extra fritös via nya Ordering-katalogen. 92 regel-/geometritester, normal/Admin/preview-build; Admin fortsatt identisk med main. Efter synkning till #179 passerade också en ny full signerad co-op: två separata Chromium-klienter, gäst placerade nio moduler (roterad tvätt) och kopplade åtta band, startade från verkligt delat lager, 96→8 utan dubbletter, service drog exakt ett kit, checkpoint sparade 8 kartonger och gäst återanslöt till samma layout/utdata. Vercel Preview är byggd; i behörig molnwebbläsare laddas rätt deployment men Three.js WebGL-kontexten kan inte skapas, så hostad tvåspelarverifiering återstår. Separat signerad kontroll med en faktisk anländ fritösleverans: gästen riktade mot den levande kontorsmöbeln och hämtade den med Q, båda klienterna fick exakt ett extra exemplar och tom orderlista. Därmed är research, order, leverans, bygg, drift, service och återanslutning lokalt verifierade. Hostad tvåspelarverifiering återstår. **Publiceringsbeslut 2026-12-28:** Otto valde att publicera efter godkända lokala tester trots kvarstående hosted WebGL-verifiering. Varje fabrik börjar utan förplacerad industrilinje: moduler beställs, packas upp och placeras individuellt. Breda rullbandssegment beställs separat; varje OUT→IN-länk skapas av spelaren i Build Mode och förbrukar segment. Utan länk stannar varorna vid föregående moduls utgång. Det separata testlabbet är endast en referensförhandsvisning, inte den ordinarie spelstarten.
2. **Progression och multiplayer – nästa.** Testa vägen från handarbete och skills/research via handverktyg, industrimaskiner och robotics till sammanhängande bulklinje. Kontrollera att värd och gäster kan beställa, ta emot, bygga, köra, serva och hämta färdiga varor samt spara och återansluta utan desynk eller dubbla överföringar. Faktisk host-/guest- och save/reload-testning framför att anta att systemen fungerar.
3. **Ekonomi och balans – efter playtest.** Jämför verkliga kostnader, kapacitet, flaskhalsar, åtgång, efterfrågan, grossistpriser och återbetalning av bankskulden på $10 000 000. Balansvärden i prototyper är tillfälliga.
4. **Levande omvärld och hemliga sidouppdrag – pausat tills grundspelet håller.** Kvarterets layout med större tomter, kullar/dalar, flackare vägar, häckar och staket har tagits fram lokalt. Ett rött referenshus med två våningar går att besöka i first-/third-person i lokal singleplayer; ugnen tar en portion råa potatisskivor, bakar dem och avslöjar dold research för Oven-Baked Chips när spelaren smakar. Upptäckten överlever omladdning. Inget av detta är pushat eller publicerat i vanliga spelet; co-op, nya hus och fabrikens egna ugnsmaskiner återstår. Bevara The Lost Potato, The Inventor och The Inheritance som gradvisa upptäckter.
5. **Övriga senare etapper:** Egna leveranser med skåpbil (Next 20), källare level 2–3 och fler specialrobotar till Farming. Exakta layout-, kostnads- och balansbeslut senare.
- **Ljuddesign – publicerat 26 december:** aktivitet/avstånd, stationer, maskiner, transport, fotsteg på olika underlag och omgivningsljud; volym/mute i pausmenyn. Ingen ny musik. Playtest av ljudet återstår. Se Next 10.

## Idéer (inte Next-steg)
Idéer som Otto vill spara men som inte ska byggas än. Flytta en idé till ett Next-steg först när Otto säger det.
- **Levande omvärld runt fabriken** (Otto 2026-12-27): Bygg ett litet sammanhängande, blandat kvarter utanför den ägda tomten (förtydligat av Otto 2026-12-28), inte enbart en lantlig samling gårdar. Kvarteret har vanliga bostadshus där folk bor, ett antal kontorsbyggnader och industrilokaler/verkstäder samt lador, grönområden, trädgårdar och vägar som knyter ihop byggnaderna. Varierade byggnadstyper och storlekar gör att området känns som ett riktigt samhälle. Fabriken ska kännas som en del av en större, bebodd värld, inte stå ensam på en gräsyta. Börja med visuell omgivning i samma 3D-stil, synlig i både first- och third-person. Behåll nuvarande tomtstorlek, framtida markköp, kundväg och brevlåda; inga nya spelkrav eller tillgängliga grannhus i första etappen. Samma omgivning i singleplayer och multiplayer. Senare kan vi överväga trafik, NPC:er i omgivningen och nya besöksplatser.
  - **Hemliga besök och inbrott (senare etapp, Otto 2026-12-27):** Inspiration från UPWASH ([videoklippet](https://www.instagram.com/reel/DhddV1ztmDZ/)). Vardagen i chipsfabriken kan övergå i frivilliga små äventyr där spelarna tar sig in i utvalda bostadshus, kontor, industrilokaler, lador eller övergivna byggnader via fiktiva spelinteraktioner. Inuti finns t.ex. pussel, gamla dokument, gömda föremål och ledtrådar till The Inheritance, Zuul Molag och The Lost Potato. Spänning och överraskningar ska byggas upp gradvis, inte avslöjas i menyerna från start. Kontrasten mellan vardagligt fabriksarbete och det oväntade ska vara central, inspirerad av UPWASH; obehagliga, övernaturliga möten eller monster kan förekomma längre fram som idéer, med exakt utformning kopplad till Zuul Molag att besluta senare. Besöksplatser, risker och belöningar designas senare, med stöd för co-op och sparad upptäcktsstatus; produktionen förblir spelets kärna.
  - **Namngivna platser i lokal förhandsvisning (Otto 2026-12-28):** Millhaven Manufacturing (fabrik), Obsidian Applied Science (OAS; robotiklaboratorium), en separat grönsaksgård med växthus och två odlingsfält samt en liten Country Pub. Fyra separata tomter med infarter, visuella blockout-volymer enbart; ännu inte pushade eller publicerade i vanliga spelet. Namnen är beslutade, inte nya spelmekaniker.
  - **Obsidian Applied Science – visuell riktning (Otto 2026-12-28):** Futuristiskt, kliniskt och industriellt forskningslaboratorium, med teknik som ligger flera generationer före samhället i övrigt. Inglasade forskningsrum, avancerade robotarmar, autonoma jordbruksrobotar och en mystisk upplyst testkammare. Mörka metallstrukturer, vita paneler, cyan och varma orange ljusdetaljer; tydlig kontrast mot den lantliga, mysiga gården. En känsla av forskning som allmänheten inte känner till. Konceptbild godkänd; interiör, besök, eventuella upptäckter och uppdrag är ännu bara planerade.
  - **Reverse Engineering (idé, Otto 2026-12-28):** Som frivilligt fiktivt sidouppdrag kan spelaren få med sig en teknisk prototyp från OAS, exempelvis en experimentell robotarm, och undersöka den vid Prototype Bench. Upptäckten avslöjar en annars dold Research-gren; ritningar och vidare forskning behövs innan den nya tekniken kan beställas eller användas i fabriken. Fabrikens kunskap delas i co-op och sparas per fabrik. Inga konkreta uppdrag, krav eller tekniska mekaniker byggda än.
  - **Trasig hiss (idé, Otto 2026-12-28):** En hiss i hotellet eller en av kontorsbyggnaderna är ur funktion. Den kan bli en del av ett senare utforskningsuppdrag, där spelaren upptäcker varför den inte fungerar och eventuellt får tillgång till tidigare otillgängliga våningar. Exakt byggnad, uppdrag och mekanik bestäms när kvarteret utvecklas vidare.
  - **Upptäckter som låser upp research (Otto 2026-12-28):** Utforskning ska kunna avslöja nya tekniker, verktyg och produktionsmetoder. Nya grenar och noder är helt dolda tills spelaren har hittat och provat föremålet eller upptäckt kunskapen i världen. Upptäckten låser upp möjligheten till research, inte automatiskt köp av all utrustning. Research är fabrikens gemensamma kunskap, medan skills fortsatt är spelarens personliga färdigheter. Upptäckter är frivilliga, sparas per fabrik och fungerar i co-op; grundproduktionen kan fortsätta utan dem. Exakta krav och balans utformas senare.
    - **Oven-Baked Chips (bekräftad idé):** I referenshusets kök kan spelaren lägga potatisskivor på en ugnsplåt och baka dem. En lyckad provsats avslöjar ugnsbakade chips, en ny researchgren och möjlighet att senare beställa egna ugnar till fabriken. En separat produktionsmetod som alternativ till fritering, med egna varianter och maskiner.
    - **Chainsaw (bekräftad idé, förtydligad av Otto):** En motorsåg kan upptäckas i ett skjul eller en lada. Upptäckten hör till Slicing: den inspirerar en ny, oväntad potatisskärteknik i spelet och öppnar en tidigare dold researchgren för ett specialiserat skärverktyg eller en maskin. Exakta snitt, utrustning och spelmekanik bestäms senare. Inte en gren för skogs- eller markarbete.
    - **Air-Dried / Dehydrated Potato Snacks (förslag):** I hotellets kök kan en torkapparat avslöja en annan sorts potatissnacks och en ny torkstation; en långsammare specialprodukt som skiljer sig från vanliga chips.
    - **Pallet Handling (förslag):** En palltruck i lagerlokalen introducerar hantering av hela pallar med kartonger, och kan öppna research för större lager och logistik när produktionen växer.
    - **Seed Selection (förslag):** Utrustning för utsädessortering på granngården visar hur man kan välja och föröka utsäde för framtida odling. En egen farming-gren; The Lost Potato förblir ett separat hemligt äventyr.
    - **Precision Workshop (förslag):** I industriverkstaden kan en provbänk eller mätutrustning avslöja avancerad felsökning och kalibrering. Låser upp nya researchmöjligheter inom Repairing, utan att ersätta spelarfärdigheter.
    - **Custom Packaging (förslag):** Ett litet tryckeri eller en etikettmaskin i kontorsbyggnaden avslöjar egna påsdesigner och etiketter som en ny typ av produktprofilering. Kopplas senare till Bagging och försäljning.
- **Särskilda farmingrobotar (late game)** (Otto 2026-12-25): Ta fram egna robottyper och 3D-modeller för odlingen, anpassade för arbetet mellan odlingsrutorna (t.ex. sättning, skötsel, skörd och transport av potatis). Fabrikens vanliga robotarmar räcker inte för detta. Ett konkret designförslag är små odlingsdrönare som flyger mellan rutorna och har en kort robotarm med gripklo för att plocka upp potatis. Specialrobotarna ska bli en senare, researchbaserad investering som kan ta över större delen av det manuella odlingsarbetet. Exakta modeller, funktioner, krav och priser beslutas senare. Ska fungera i både singleplayer och multiplayer.
- **Berättelse: The Inheritance och Zuul Molag** (Otto 2026-12-12, förtydligat 2026-12-26): Spelaren har ärvt chipsfabriken, tomten och en synlig bankskuld på $10 000 000 från en avlägsen släkting. Det var släktingen, inte spelaren, som ingick ett avtal med den onda varelsen Zuul Molag. Banklånet är den synliga förklaringen; det dolda avtalet avslöjas först efter att bankskulden betalats. Namnet och berättelsen syns inte i menyer eller research innan upptäckterna. Zuul Molags godkända sigill är den symmetriska gotiska symbolen med öga och fullständiga dubbla inre/yttre cirklar, utan Z; det förekommer på brev och dokument, inte som inristningar i fabriken. Referens: `Zulu_Molag_Sigill_komplett_inre_cirkel.png` (godkänd 2026-12-26).
  - **Tio brev, preliminär berättelseordning:**
    1. **The Inheritance:** Ett vanligt arvbrev introducerar fabriken och bankskulden, utan att nämna varelsen.
    2. **An Old Photograph:** Ett gammalt fotografi visar släktingen och en okänd person.
    3. **A Warning:** Släktingen varnar kryptiskt för brev märkta med ögat.
    4. **The Missing Ledger:** En gammal bokföring visar märkliga transaktioner.
    5. **The Lost Potato:** Släktingens brev leder till en gammal odlare och ett hemligt skattjaktsäventyr för att hitta en nästan försvunnen potatissort (se sidouppdrag nedan).
    6. **The Inventor:** En märklig uppfinnare känner till släktingens experiment; ett hemligt prototypspår öppnas.
    7. **The Agreement:** Ett ofullständigt avtalsfragment, utan att avslöja hela sanningen.
    8. **The Watcher:** Ett brev med Zuul Molags sigill från en okänd avsändare.
    9. **One Last Payment:** Ett brev när bankskulden nästan är betald.
    10. **Paid in Full?:** Efter bankens bekräftelse på att $10 miljoner betalats kan spelaren läsa det förseglade avtalet och upptäcka vem Zuul Molag är och vad släktingen gick med på.
  - **Spelupplägg:** Flera brev leder till verkliga upptäckter och uppgifter (t.ex. hitta en nyckel eller ett dokument, eller prata med en NPC), inte enbart notiser eller tio fasta skuldtrösklar. Brevlådan blir brevplatsen; exakta progressionskrav och brevtexter beslutas när berättelsespåret byggs. Spara leverans-, läs- och queststatus per fabrik, gemensamt i multiplayer; undvik dubbla brev och avslöjanden av kommande steg. Inga nya obligatoriska tutorialmål; Potato Vodka-/Rumour-spåret är valfritt och ska inte vara ett krav för arvets berättelse. Den befintliga Rumour-gaten (Field Shed + 500 sålda chipspåsar + chans vid kundbesök) ändras inte. Ingen automatisk ny skuld vid payoff; slutbeslut/post-game utformas senare.
- **The Lost Potato – hemligt äventyr** (Otto 2026-12-26; idé, inte byggstart): Ett frivilligt skattjaktsäventyr i Indiana Jones-/National Treasure-anda, kopplat till arvets femte brev. Tyngdpunkten är att tolka historiska ledtrådar, dokument och koder som leder vidare till nästa fynd. Brevet från släktingen nämner en gammal odlare som vet mer. Efter brevet kan odlaren dyka upp som NPC/kund och inleda en skattjakt, snarare än att bara ge bort sättpotatisar. Utforska, följ gamla kartor och ledtrådar, lös gåtor och hitta ett gömt fynd av sättpotatisar. Exakta miljöer, gåtor, villkor och questordning beslutas senare.
  - **Belöning:** En nästan utdöd premiumsort (arbetsnamn: Golden Heirloom) med högre kvalitetspotential och försäljningspris än vanliga sorter, men längre odlingstid. Sorten blir en anledning att investera i Farming även senare. Den går inte att köpa från ordinarie leverantörer; spelaren måste odla och föröka den själv. Exakta balansvärden beslutas vid playtest.
  - **Spelregler vid framtida implementation:** Avslöja inte sorten, uppdraget eller förutsättningarna i Research/Ordering före upptäckten. Questfyndet ger separat rätt att plantera sorten utan att låsa upp leverantörsköp. Säkerställ en möjlighet att återhämta sig från en misslyckad första odling utan att få obegränsat med gratis utsäde. Queststatus, fynd och odling sparas per fabrik och synkas i multiplayer; även gäster ska kunna delta. Bevara övriga sorter och progression.
- **Mystiska kunduppdrag** (Otto 2026-12-17): En NPC eller butikskund kan inleda ett samtal och ge spelaren ett sidouppdrag. Dialogen är kryptisk och ger en ledtråd snarare än att förklara vad uppdraget egentligen handlar om.

## Inte med (förslag, Otto bekräftar)
- Riktiga varumärken, butiker eller logotyper.
- Köp med riktiga pengar.
- Mobilstyrning, tills Next 12 är klar.

## Öppna frågor till Otto
- Vilken kamera ska vara standard: första- eller tredjeperson?
- Ska ljud och berättarröst med i dokumentärläget?
- Multiplayer och export finns i main; återstående co-op-verifiering enligt Next 11.

## Logg

Historik till och med 2026-12-29. Nya ändringar skrivs i `changelog/`, en fil per PR, se *Gemensam regel för alla AI:er* i `CLAUDE.md`.

- 2026-12-12: Prototyp 1 (automatisk linje, kameraväxling, dokumentärläge) publicerad som privat artifact.
- 2026-12-12: Prototyp 2 publicerad: handarbete, maskiner i tre nivåer, haverier, tre linjer, sparning. Spelet heter nu The Potato Game.
- 2026-12-12: Next 0 klar: Vite-projekt med koden uppdelad i moduler under `src/`, plus CLAUDE.md för Claude Code.
- 2026-12-12: Roadmap v2 efter Ottos nya önskemål: träskjulsstart, håll-in-interaktion, ekonomi med inköp, lager och räkningar, kontorsdator, reservdelar, utbyggnad, recept, kartonger och grossister, egen odling och supply chain. Det som fanns i prototyp 2 (maskinnivåer, haverier, fler linjer) byggs vidare inom de nya stegen.
- 2026-12-12: Otto bestämde: spelet ska vara på engelska, en speldag är ungefär 10 minuter med löpande klocka, och konkurs är ett frivilligt val som avslutar spelet. Spelets texter översatta till engelska.
- 2026-12-12: Next 1 klar: spelet startar i ett träskjul (plankgolv, sadeltak, glödlampor, skrivbord som kontor) med en kortare linje, och allt handarbete görs genom att hålla in E med en mätare. Fritering: håll för att sänka ned, släpp för att lyfta. Sparningar från prototyp 2 börjar om (sparversion 3).
- 2026-12-12: Next 2 klar: löpande klocka (Day N, 10 min per dag), potatis köps i paket med bulkrabatt och ligger i ett lager på 100 st, hyra, el, vatten och maskinunderhåll dras vid varje dagsskifte, dagens ekonomi visas på kontoret, och frivillig konkurs med slutskärm. Inköp görs tills vidare direkt vid skrivbordet; Next 3 flyttar det till datorn med leveranstid. Startkassa $60 och 20 potatisar, påspris $4–10 beroende på kvalitet, maskinpriserna halverade.
- 2026-12-12: Next 3 klar: E vid skrivbordet öppnar kontorsdatorn (SpudOS) med flikarna Purchasing, Storage, Finances, Machine shop och Production. Potatis levereras cirka 45 s efter beställning och maskiner installeras vid stationen cirka 60 s efter köp. Stationspanelen (F) visar bara information. Leveranstider ligger i `DELIVERY` i config.js.
- 2026-12-12: Next 3b klar: Otto ville ha tre spelarklasser. Worker jobbar 15 % snabbare i fabriken, Manager får 10 % bättre inköps- och försäljningspriser och Farmer får 10 % snabbare odling och billigare frön (förberett till Next 8). Fritering räknas inte som arbete som går snabbare, eftersom det handlar om rätt timing.
- 2026-12-12: Next 4 klar: varje maskin har 2–3 delar (`parts` i STATIONS, priser i `PARTS`). Vid haveri går en slumpad del sönder och sparas i `G.lines[].st[].broken`. Reparation: håll E för att öppna luckan, håll sedan E för att byta delen, om den finns i lagret. Delar beställs under Purchasing på datorn och levereras efter cirka 30 s.
- 2026-12-12: Next 4b klar (Ottos feedback): mindre potatis, lägre band, spärr före varje station, start utan band med hyllor och bärande (Q), korg och trälåda som bärredskap, transportband att köpa per linje. Äldre sparningar behåller sitt band.
- 2026-12-12: Next 5 klar: tre lokaler i `PREMISES` (Wooden shed, Workshop $600 med 2 linjer och plåtväggar, Factory hall $3000 med 3 långa linjer och betonggolv). Flytten görs i Machine shop på datorn; spelet sparar och laddar om i den nya lokalen. Maskiner, band och linjer följer med, och varor i produktion blir potatis igen. Nästa mål visas i målrutan.
- 2026-12-12: Next 6 klar: recept = potatissort (Russet, Yukon Gold, Sweet potato) + snitt (regular, thin, crinkle) + fritering (regular, kettle) + krydda (8) + påse (regular, maxi). Varje del ger en värdefaktor och påverkar tiden på sin station. Varje linje väljer recept i Production-fliken, recept köps i receptbutiken, och efter 60 sålda påsar öppnar testköket där man kombinerar kända delar och får marknadens betyg. Potatis köps per sort. Krydd-lager skjuts till Next 9.
- 2026-12-12: Next 7 klar: packbord bredvid lådan (håll E för att packa 12 påsar av samma recept), kartongmaskin per linje ($250), lådan kan sättas i läge "Keep for cartons" så att lastbilen låter den vara. Ny flik Wholesale: grossister ger erbjudanden med recept, antal och sista dag; man accepterar, packar och levererar via datorn och får betalt vid leverans. Rykte 0–100: +4 per leverans i tid, −12 per missad, och bättre rykte ger bättre pris och större ordrar. Värden i `CARTON` och `WHOLESALE`.
- 2026-12-12: Next 7b klar: tre sparplatser på startskärmen (`SLOTS`, `slotKey` i config.js). Aktiv plats sparas i `potatogame-slot`, och plats 1 använder den gamla nyckeln så att tidigare sparningar finns kvar.
- 2026-12-12: Next 7c klar: varor är fria föremål. Q plockar upp, G lägger ned (bord eller golv), handarbete tar varan ur handen. Lösa föremål på golvet sparas inte än, de försvinner vid omladdning.
- 2026-12-12: Next 7c: Otto valde att behålla borden men göra dem tydligare (blå IN- och grön OUT-skylt, tydligare prompter).
- 2026-12-12: Next 9 klar: fliken Supply chain med kontorsnivåer, leverantörer, kontrakt, prognos och inköpsregler. Kryddlager är fortfarande inte byggt.
- 2026-12-12: Next 8 klar: fält utanför ytterdörren (farm.js), sätt och skörda med håll E, sätt- och skördemaskin, sättpotatis per sort och Farmer-bonus.
- 2026-12-12: Next 7c ändrad efter Ottos önskemål: Q plockar upp och lägger ned, E bearbetar det som ligger på bänken. G-tangenten är borttagen.
- 2026-12-12: Next 12 klar: fliken Export med lastbilar, fem marknader, dagens favoritrecept och betalning vid framkomst (`EXPORT` i config.js).
- 2026-12-12: Next 7d klar: fysiskt lager med säckar, pallar och hyllställ längs bakväggen. `PLACE.storage` är ersatt av `storageCap()` och lokalerna har `slots`.
- 2026-12-12: Next 7e klar: trängre skjul med linjen mot bakväggen, lastport, lager vid framväggen och rekvisita (`buildShedProps` i world.js).
- 2026-12-12: Next 7e: nytt ljus i skjulet (`lights` i engine.js tonar mellan inne och ute). Next 14 research tree inlagt i roadmapen på Ottos begäran, inte byggt.
- 2026-12-12: Next 7f: skjulet och rekvisitan är nu Blender-modeller (`public/models/shed.glb`, `shed_props.glb`) som laddas i `src/models.js`. De procedurella delarna finns kvar som reserv och krockrutorna är oförändrade.
- 2026-12-12: Next 7f: alla sju stationsmaskiner (washer, peeler, slicer, fryer, seasoner, bagger, van) är Blender-modeller. Luckan styrs av klippet HatchOpen, Run går i maskinens takt och trasig del lyser via materialet Part_<id>.
- 2026-12-12: Next 15 förbrukning (krydda och frityrolja) inlagt i roadmapen på Ottos begäran, inte byggt.
- 2026-12-12: Next 7f: potatisarna har tio Blender-former (`potatoes.glb`, slumpas per potatis, även i lagret) och spelaren är klassfiguren från `players.glb` (Worker, Manager, Farmer). Trattarna i tvätt, skalare och skärare är ihåliga.
- 2026-12-12: Ljuset i skjulet omgjort för Blender-modellerna: varmt miljöljus (PMREM i engine.js), glödlampor som spotlights med mjuka skuggor och snett dagsljus genom bakväggens fönster.
- 2026-12-12: Next 13 klar: handkontroll i `src/gamepad.js`. Knapparna skickar samma tangenthändelser som tangentbordet (✕ = E, □ = Q, △ = F, ○ = Esc, R3/pekplatta = V, Create = T), spakarna ger analog gång och kamera, styrkorset styr menyerna och L1/R1 byter flik. Prompter visar DualSense-symboler när kontrollen används. Vibration vid haveri och såld påse. Inställningar i `PAD` i config.js.
- 2026-12-13: Next 16 marknad med utbud och efterfrågan inlagt i roadmapen på Ottos begäran, inte byggt.
- 2026-12-13: Next 14 omskriven på Ottos begäran: erfarenhet per färdighet från att göra saker (learn by doing), nivåer ger poäng till trädet på datorn. Inte byggt.
- 2026-12-13: Next 14 klar: färdigheter med XP per steg (`src/skills.js`, `SKILLS`, `SKILL` och `SKILL_TREE` i config.js). Ny flik Skills på datorn. Receptbutiken är ersatt av trädet: ett recept är ditt när alla delar är upplåsta. Gamla sparningar får noder för de recept de redan äger.
- 2026-12-13: Next 15 klar: kryddbehållare per kryddtrumma (en portion per påse, fylls med håll E), frityrolja som slits och sänker kvaliteten, byts eller filtreras med håll E. Krydda, olja och filter köps under Purchasing. Värden i `CONSUME` i config.js. Automatisk påfyllning är kvar till senare.
- 2026-12-13: Next 16 klar: marknaden i `src/market.js` och `MARKET` i config.js. Efterfrågan 1 500 påsar om dagen för Classic (mindre för dyrare recept), priset faller först när man säljer mer än så och hämtar sig på ungefär en dag. Gäller skåpbilen, grossister och export (egen efterfrågan per land). Ny flik Market med diagram över sålda påsar mot efterfrågan och priset per dag.
- 2026-12-13: Next 17 köpare och säljavtal inlagt i roadmapen på Ottos begäran, inte byggt.
- 2026-12-13: Next 18 säsonger och väder och Next 19 kvalitetsnivåer inlagda i roadmapen på Ottos begäran, inte byggda.
- 2026-12-13: Next 19 klar (byggd före 17 och 18, eftersom köparna behöver nivåerna): kvalitet i procent per påse i `src/quality.js` och `QUALITY` i config.js. Fyra delar: hantering, maskiner, färdigheter och recept. Start för hand ger runt 10 %. Nivå 1–10 syns på HUD:en, i fliken Production och på kartongerna, och priset går från 80 % till 135 %. Kartonger sparas per nivå. Köparnas krav kommer i Next 17.
- 2026-12-13: Next 17 klar: sju köpare i `BUYERS` (från hörnbutik till restaurangkoncern) med kvalitetskrav, pris, volym och recept. Ny flik Buyers där man väljer vem skåpbilen säljer till, skriver 7-dagarsavtal (vanliga eller exklusiva) och anlitar en säljagent. Logik i `src/sales.js`, värden i `SALES`. Grossisternas kartongordrar finns kvar som förut.
- 2026-12-13: Next 18 klar: fyra säsonger à 3 speldagar i `src/season.js` och `SEASON` i config.js. Potatispriset följer skörden (−20 % på hösten, +25 % på våren, dålig skörd vissa år), efterfrågan på chips toppar på sommaren och helger, vädret styr växtfarten på fältet och på vintern går det inte att sätta potatis. Regn och snö syns utomhus (`src/weather.js`) och dagsljuset genom fönstren följer vädret. HUD:en visar säsong och väder, prognosen ligger under Supply chain.
- 2026-12-13: Next 20 köra ut och sälja inlagt i roadmapen på Ottos begäran, inte byggt.
- 2026-12-13: Fix efter Ottos test: spelet laggade av 15 skuggkastande ljus och 26 ljus totalt. Lamporna vid stationerna kastar inte längre egna skuggor och punktljusen är borta, skuggorna ritas varannan bildruta med billigare filter, upplösningen är högst 1,5× och sänks automatiskt om bildfrekvensen är under 40. Startskärmen är omgjord i tre steg (sparplats, klass, kamera) med en tydlig startknapp, och klassen kan ändras tills man trycker Start.
- 2026-12-13: Startmenyn har nu Continue, New game och Load game (Ottos önskemål). New game väljer sparplats (en använd plats ersätts efter en extra bekräftelse) och sedan klass och kamera. Load game listar sparade företag och kan ta bort dem.
- 2026-12-13: Next 21 handverktyg (skärmaskin, vevad skalare, flera frityrkorgar, vevad kryddslunga) inlagt i roadmapen på Ottos begäran.
- 2026-12-13: Next 21 utvecklad med Otto: verktyg per station med priser och satsstorlek, vevning i takt, slitage och byte, och verktygen är valfria.
- 2026-12-13: Bära (Ottos önskemål): korgen och trälådan syns i händerna med potatisarna i. Nya ryggsäckar (`BACKPACKS` i config.js: +5, +10, +20) köps under Purchasing och går att kombinera med korg eller låda. Det som inte får plats i händerna ligger i ryggsäcken.
- 2026-12-13: Kamera och handarbete (Ottos önskemål): first person-kameran skakar inte längre när man arbetar. Bänkarna har synliga verktyg (`src/benchfx.js`): skalaren drar längs potatisen som vrids, kniven hackar och skivorna läggs upp, ny detaljerad fritös med trådkorg som sänks i oljan, rattar, termometer och lampa, och kryddströaren skakas över en öppen skål där chipsen vänds.
- 2026-12-13: Next 21 klart (Otto: "Kör next 21"). Handverktyg per station (`TOOLS`, `CRANK` i config.js) köps under Machine shop: tvättbalja (3 potatisar per Q), vevad skalslunga och kryddslunga (3 åt gången), skärmaskin med spak (2, +5 % kvalitet), våg och handsvets (2 påsar) och upp till två extra frityrkorgar som lyfts var för sig med Q. Man trycker E i takt med en mätare, verktygen slits och får nya delar på datorn. Logik i logic.js (crank, finishBatch, fryQ), modeller och animering i benchfx.js.
- 2026-12-13: Ottos önskemål efter Next 21:
  - Packbordet steg för steg: vik kartongen, en påse i taget, stäng flikarna och tejpa (håll eller tryck E).
  - Kamerasväng i tredjeperson: L1 + höger spak, eller C + mus.
  - Uppe till höger finns nu en räknare för vad man bär och laddningsstaplar för beställningar.
  - Småsaker (delar, krydda, olja, frön, korgar, ryggsäckar, handverktyg) levereras som paket till kontoret och plockas upp med Q.
  - Ny layout för handkontrollen: R2 plockar upp, L2 utför, ✕ interagerar, ◯ backar och □ hoppar (mellanslag på tangentbordet).
- 2026-12-13: Startmenyn går att styra med DualSense. Vänster spak och styrkorset flyttar markeringen, som syns tydligt. ✕ väljer, ◯ backar och Options startar, och knapptips visas.
- 2026-12-13: L2 och R2 har bytt plats (Otto): L2 plockar upp och lägger ned, R2 utför.
- 2026-12-13: Första bordet är nu kontrollstationen (Otto). Håll E så vägs och kontrolleras en potatis i taget, och dåliga potatisar (`INSPECT.bad` 10 %) kastas i hinken REJECTS (`G.stock.rejects`, kan bli djurfoder senare). Bra potatisar läggs på brickan med +4 % kvalitet. Q tar de kontrollerade. En okontrollerad potatis ur lagret kan vara dålig och ger då sämre kvalitet.
- 2026-12-13: Bärutrustningen går att köpa nivå för nivå (Otto): korg och trälåda och alla tre ryggsäckar har egna rader i inköpsfliken (Owned / On its way / At the office / Buy). Tidigare stoppades nästa nivå så länge en beställning väntade vid kontoret.
- 2026-12-13: Påsbordet för hand är interaktivt (Otto). Håll E i fyra steg: ta en påse från högen och veckla ut den på vågen, skopa i chipsen (tre skopor), väg påsen och vik och svetsa toppen. Prompten visar steget (1/4–4/4), och allt står still där man släpper E.
- 2026-12-13: Taktmätaren är omgjord (Otto). Strecket pendlar fram och tillbaka (`CRANK.sweep` 0,75 s per väg) och man trycker E när det är i det gröna fältet, med en träff per väg. Takten är lugnare men lika mycket arbete blir gjort per träff. Hur nära mitten man träffar ger satsen kvalitet, från `CRANK.missQ` till `hitQ`.
- 2026-12-13: Fritösen har en mätare från rått till bränt med ett grönt fält (`FRY_ZONE` ±0,6 s). Den som släpper E i det gröna får bäst chips.
- 2026-12-13: Varje potatis har en egen kvalitet, 0–100 % (`itemPct`, `POTATO_SPREAD` ±8 %). Den visas när man tar upp något, i prompten och per vara i bärrutan uppe till höger. Man sorterar själv: Q på en bänk lägger den bästa först, och Q på golvet släpper den sämsta först.
- 2026-12-13: Det syns tydligare att kartongerna säljs via kontorsdatorn: en skylt vid kartongstapeln, en rad vid packbordet och ett tips när en kartong är packad.
- 2026-12-13: Okontrollerade potatisar kan kontrolleras i efterhand (Otto): Q (L1) vid kontrollbordet lägger tillbaka dem på bänken (`s.back`), och håll E för att kontrollera dem först.
- 2026-12-13: Upplockning och nedläggning är uppdelade på handkontrollen (Otto). L2 tar bara upp och L1 lägger bara ned. Håll L1 och rör höger spak för att svänga kameran i tredjeperson. Släpps L1 utan att spaken rörts räknas det som lägg ned. Q på tangentbordet gör båda.
- 2026-12-13: Man plockar upp exakt det man tittar på: en gul ring visar föremålet (`session.look`), och prompten visar vad det är och dess kvalitet. Vid stationer med "ta alla" gäller det som förut.
- 2026-12-13: I förstaperson syns händerna och korgen/lådan nere till höger i bild, med varorna i. Kameravalet i startmenyn är borttaget: spelet startar i förstaperson, och V eller R3 byter.
- 2026-12-13: Ny knappdelning att testa (Otto). L2 sköter stationerna som förut: ta upp, lägga ned och ta alla. L1 plockar upp det man tittar på, och om man inte tittar på något lägger den ned den sämsta varan där man tittar på golvet (`session.aim`). Vid kontrollbordet lägger L1 tillbaka okontrollerade potatisar. L2 och Q gör det också, men bara med potatisar som inte nyss tagits ur säcken (`it.fresh`), så att man fortfarande kan ta flera i rad.
- 2026-12-13: Kamerasvängen i tredjeperson ligger nu på R1 + höger spak (Otto). L1 plockar bara upp eller lägger ned det man tittar på.
- 2026-12-13: Chipsen byter utseende vid varje station (Otto). Skivorna är blanka och platta. Efter fritösen blir de gyllene, böjda chips i en hög (fritösfärgen räknas nu om från sRGB och blir djupare). Efter kryddningen syns kryddkorn i smakens färg. På kryddbänken hoppar och vänds varje chips för sig. På påsbordet tas chipsen ett i taget och läggs synligt i påsen i stället för att högen krymper och ser mosad ut.
- 2026-12-13: Potatozon.com (gren potatozon): kontorsdatorn omgjord efter Ottos genomgång flik för flik. Flikar Ordering (Supplies/Equipment/Deliveries), Inventory, Factory, Production, R&D (färdigheter, forskningsträd som grenar, recept, testkök), Sales (Daily Sales/Orders/Export), Supply chain, Farm, Finances. Grön CRT-stil. Esc/Options-meny för sparning. Marknaden: köparnas lager säljs av över några dagar (MARKET.shelf), prisdiagram i realtid. Aktiva ordrar i HUD med nedräkning och varning.
- 2026-12-13: lager-hamtning (Otto): potatisarna hämtas med Q från lagret längs väggen och läggs på vågbänken (ingen säck vid intaget, bänken rymmer INSPECT.bench = 12), ingen osynlig vägg längs linjerna (kollision bara på bord, maskiner, låda och band). Maskinerna kostar tusentals dollar (MACHINE_PRICE 40, band 4 000, packare 3 500). Handverktygen har en bättre variant var (TOOLS.up). Fritösens korgar går ned tillsammans med samma tid.
- 2026-12-13: arbetsytor (Otto): IN-yta till vänster och OUT-yta till höger om varje handarbetsbänk, köps i nivåer under Ordering → Equipment (SURFACES i config). IN matar bänken själv när den är ledig, de färdiga hamnar på OUT-plåten. Kontrollbordet: bänken och brickan växer med samma ytor. Låtsaspotatisarna på kontrollbordet är borttagna.
- 2026-12-14: skrivbord (Otto): kontorsdatorn är en Blender-modell (tools/blender/models/desk.py → public/models/desk.glb): träskrivbord med lådor, beige CRT-dator med grön Potatozon-skärm, tangentbord, mus, lampa, mugg och papper, stolen ställd åt sidan. Recepttips: när man låser upp en receptdel säger spelet vilka delar som saknas för standardreceptet (t.ex. Sharp Salt & Vinegar = Yukon Gold + Thin cut + Salt & vinegar), Production visar upplåsta smaker som inte ingår i något recept än, och R&D-noderna visar "Part of".
- 2026-12-14: gång bakom linjen (Otto): i träskjulet står linjen nu på z -2,0 i stället för -2,95, så det blir en ca 1,5 m bred gång mellan stationerna och bakväggen.
- 2026-12-14: recept-upptack (Otto): recepten upptäcks i stället för att låsas upp. Varje linje ställs in del för del under Production (potatis, snitt, fritering, krydda, påse). Smaken kommer från det som ligger i kryddtrumman: är den valda kryddan slut fylls trumman med den man har mest av, och en tom trumma ger osaltade chips (Unsalted, säljs alltid men billigare). En ny kombination blir ett upptäckt recept med namn av delarna (t.ex. "Crinkle Cut Paprika"), de kända recepten i RECIPES visas som ??? i receptboken (R&D) tills man gör dem. Demand-grafen under Sales visas först när man sålt en påse av receptet. Testköket är borttaget.
- 2026-12-14: lasthylla (Otto): en hylla för färdiga påsar framför linjen, mellan påsningen och lådan (BAG_SHELF i config, 24 påsar). Q ställer påsarna man bär på hyllan, Q med tomma händer tar dem igen. Påsarna sparas (G.lines[].shelf) och syns på hyllplanen, så man kan vänta med att sälja. Roadmapen har fått Next 22 Ost-index och Next 23 Riktigt skill tree med noder (Ottos idéer).
- 2026-12-14: efterfragan (Otto): efterfrågan räknas fram ur en tabell (DEMAND i config) i stället för ur priset. Varje del har en andel köpare (smak, snitt, fritering, sort, påse) som multipliceras, kända recept får +50 %, och korsningar i DEMAND.pairs (t.ex. crinkle + paprika, thin + kettle, sweet + bara salt) gör kombinationer bättre eller sämre. Receptboken visar tabellen "What people want" och efterfrågan per recept, Production visar den för linjens recept.
- 2026-12-14: sorter-leverantorer (Otto): potatissorterna ligger inte i trädet längre. De låses upp med sålda påsar, rykte och kontrollerade potatisar, där varje sort har ett huvudkrav och två mindre (VARIETY_UNLOCK: Yukon främst kontrollerade, Sweet främst rykte). Framstegen visas under R&D → New potatoes. Leverantörerna låses upp med total försäljning och rykte (SUPPLIERS[].need). Två nya specialister: Golden Valley Farms (billigare Yukon) och Sunbelt Imports (billigare sweet potato).
- 2026-12-14: pase-design (Otto): chipspåsen är en riktig kuddpåse med svetsade kanter (src/bags.js) i stället för en låda. Varje recept får ett eget tryck: smaken ger färgen, snittet ger mönstret (prickar, ränder, sicksack), och påsen säger smak och snitt (t.ex. PAPRIKA / CRINKLE CUT). Kettle, sort och maxi syns som märken, baksidan har namnet och en innehållsruta.
- 2026-12-14: lager-hylla-saljbord (Otto): potatisarna i lagret har samma storlek som de man bär (säcken är högre och pallbacken djupare så att högarna får plats). Påshyllan står mot framväggen på den främsta linjen (bagShelfZ i config). Säljlådan är nu ett öppet säljbord med låg kant så att man ser påsarna, och texterna säger sales table.
- 2026-12-14: Roadmap (Otto): Next 22 utökat från Ost-index till Råvaruindex, med eget index för potatis och för varje krydda som styr både inköpspris och chipsens säljpris. Nytt Next 24 Kryddlager och förråd (kryddhyllor och ett extra förrådsrum).
- 2026-12-14: Roadmap (Otto): nytt Next 25 Världshändelser och nyheter (torka, fast lastskepp m.m. som flyttar index och efterfrågan, nyhetssida på datorn, förvarning med uppgraderat kontor).

- 2026-12-14: Roadmap (Otto): nytt Next 26 Fler produkter av potatisen (pommes frites, destilleri, fler idéer).
- 2026-12-14: Next 22 klar: råvaruindex. Potatisen och varje krydda har ett eget index runt 100 (src/rawindex.js, värden i `RAW_INDEX`), räknat ur speldagen med mjuk slumpkurva och säsong, så det sparas inte och är lika för alla spelare. Potatisindexet ersätter säsongsfaktorn i potatispriset. Inköpspriset följer indexet, och chipsens säljpris följer potatisindexet (alla chips) och kryddans index (chipsen med den kryddan). Index syns i Potatozon-huvudet, under Sales → Index som grafer och vid köpknapparna. Ny krydda Cheese (FLAVORS index 9, R&D-nod f9), ost-indexet svänger mest. FLAVORS har nu id-fält.
- 2026-12-14: Next 25 klar: världshändelser (src/events.js, EVENTS i config) räknas fram ur speldagen, byggs upp, toppar och klingar av, och flyttar råvaruindexen (Next 22), efterfrågan och leveranstider. Nyhetssidan Spud News är en egen flik på datorn, nya nyheter visas som notis och i en ruta i HUD. Nyhetsabonnemang under Ordering → Equipment: Spud News Insider (1 dags förvarning) och Market analyst (3 dagar, med hur mycket priserna rör sig).
- 2026-12-14: Next 24 klar: kryddan står som burkar i smakens färg (en burk = 10 portioner) på kryddhyllor längs framväggen (src/storeroom.js, SPICE_RACKS/SPICE_JAR i config). Man börjar med en liten hylla (10 burkar) och köper fler under Ordering → Equipment; kryddbeställningar spärras när hyllorna är fulla. Q vid hyllan tar en burk (Q igen byter smak, efter sista ställs den tillbaka), håll E vid kryddtrumman häller i den; burken sparas på spelaren. Förrådsrummet (ANNEX: $450, hyra $20/dag) byggs bakom en dörr i högra gaveln och ger 3 platser till för potatisförvaring och 4 för kryddhyllor; det följer med vid flytt. Inventory visar vad som ligger var. Dörrhålet skärs ur skjulets väggar med clipping-plan (clipShell i world.js).
- 2026-12-14: Next 23 klar: forskningsträdet i R&D är en graf (src/tree.js) med noder som rutor och böjda linjer mellan dem. Panorera genom att dra, zooma med hjulet eller +/−/Fit; handkontrollen flyttar mellan noderna med styrkorset, panorerar med höger spak och zoomar med L2/R2. Noderna är låsta (grå), kan låsas upp (lyser) eller upplåsta (fyllda); första klicket väljer, andra låser upp. Grenarna kräver föräldern (t.ex. Crinkle cut efter Thin cut). Upptäckta recept är egna noder under delarna, kopplade med streckade linjer till snitt, krydda, sort, fritering och påse; okända kända recept syns som ??? med sin bonus. Bonusar i DISCOVERY (extra poäng i G.bonusPts, pengar, högre pris) och en poäng var femte upptäckt. Placeringen i TREE_MAP.
- 2026-12-14: Next 26 klar: varje linje gör en produkt (`G.lines[].product`): chips, Frozen fries eller Potato vodka. Produkten väljs under Production när linjen är tom, och stationerna får nya namn och steg (`PRODUCTS` i config, src/products.js). Pommes frites: stavskärning, förfritering (kortare ideal), frysning, 2,5 kg-påsar till restauranger. Vodka: kokning och mos, jäskar på fritösens plats (fyll med upp till 12 hinkar, håll E för att försegla, jäser 2 speldagar och sparas i `st[3].tank`), destillering, buteljering. Fries låses upp i R&D (Slicing 3), vodka i R&D (Frying 4) plus bränneritillstånd för $2 500 under Production. Båda har egen marknad (600 påsar och 120 flaskor per dag), egna köpare utanför chipsköparna, följer potatisindexet men inte chipsnyheterna. Egna 3D-föremål i src/productfx.js. Stationerna använder ännu chipsens maskinmodeller.
- 2026-12-15: Roadmap (Otto): nytt Next 27 Framtidsmaskiner (Hi-Tech-nivå efter Industrial för alla stationer, t.ex. laserskärare, som tar fler potatisar åt gången).
- 2026-12-15: Försäljning vid skjulet (Otto): säljbordet är en disk där kunder kommer in genom lastporten, köar bakom bordet och köper 1–3 påsar själva (src/customers.js, WALKIN i config). Bättre kvalitet på påsarna ger tätare kunder; inga kunder när bordet är satt till Keep for cartons. Skåpbilen står längre åt höger i porten så att kön får plats. Kartonger utan order kan säljas under Sales → Orders till bensinmackar och restauranger (LOOSE_CARTON: lägre pris än en order, 6 kartonger per speldag, sämsta först). Den grå lådan ovanför säljbordet är borttagen.
- 2026-12-15: Daglig autosparning: vid varje ny speldag (efter hyran) sparas en kopia under `potatogame-…-auto`. Load game visar de tre senaste dagarna under varje plats med dag, kassa och hur många dagar bakåt. Blir lagringen full sparas färre dagar. Radering, ny start och konkurs rensar platsens autosparningar.
- 2026-12-15: Roadmap (Otto): nytt Next 28 Spårbara potatisar på bandet (varje potatis är samma föremål från lagret, genom maskinerna och till påsen, och kameran kan följa den).
- 2026-12-16: Handkontroll (Otto): L2 plockar upp och lägger ned som Q, både vid stationerna och det man tittar på. L1 i spelet är borttaget (L1/R1 byter fortfarande flik i menyerna).
- 2026-12-16: Gul placeringsring (Otto): när man bär något som kan läggas på stationen man står vid visar en pulserande gul ring exakt var Q lägger det (bänken, vågens bänk, IN-bordet eller maskinens IN-bord). `putSpot()` i logic.js speglar lägg-grenarna i qAction.
- 2026-12-16: Titta på bordet (Otto): stationerna, packbordet och lasthyllan fungerar bara när man tittar mot bordet (LOOK_AT i config.js), annars visas "Look at the table to work here". Placeringsringen på bordet är tjockare, fylld och har en våg som pulserar utåt.
- 2026-12-16: Trängre startskjul (Otto): skjulet är 34 m i stället för 40, stationerna står tätare (kortare avstånd till IN/OUT-hyllorna och smalare hyllor, `entry`/`shelfW` i PREMISES.shed), kontor, lager och kryddhyllor flyttade, shed.glb ombyggd.
- 2026-12-16: Packa direkt i kartongen (Otto): vid packbordet läggs påsarna man bär med Q direkt ned i kartongen (ett recept, 12 påsar, sparas i G.benches som `box`), Q utan påsar tar tillbaka dem. E viker, stänger och tejpar. Säljhyllan används inte längre för handpackning, så kunderna kan handla samtidigt. Kartongmaskinen packar fortfarande från hyllan i läget Keep for cartons.
- 2026-12-16: Smidigare menyer med DualSense (Otto): man kan stega till alla knappar, även de man inte har råd med (✕ gör inget på dem). Upp/ned går till närmaste raden och stannar i datorns lista innan flikarna. Hållet styrkors upprepar som spaken (PAD.repeatDelay/repeatRate), mjuk skrollning.
- 2026-12-16: Next 29 klart: datorn har Skills (ett träd per färdighet, bläddra med ◀ ▶/A/D/pilar, dolda noder, poäng per träd, noderna sparas per spelare) och Research (dolda projekt som väcks av färdighetsnivåer, kostar pengar och speldagar, ett i taget). Receptboken ligger under Production. Gamla sparningar: receptdelar blir klar Research, Clean peel m.fl. blir Skills-noder. Tight seal ger +5 % kvalitet (det finns inget kvalitetstapp på hyllan), Steady hand ger ibland en extra portion.
- 2026-12-16: Tydligare skill points (Otto): överst i Skills står "Skill points: N" i en ram som lyser gult när det finns poäng att lägga.
- 2026-12-17: Handkryddning: ströare med ett fack från start, uppgraderad ströare med tre större fack och ett vred. Håll E vid ströaren för påfyllning och vid skålen för att krydda en hel sats med den valda smaken. Maskiner och transportband är oförändrade.
- 2026-12-17: Packbordet får samma orange, pulserande siktring som övriga handstationer. Påsarna syns falla ned en i taget och färdiga kartonger får en smaketikett vid tejpning och på lagret. Leveransen via Sales och kapaciteten är oförändrade.
- 2026-12-17: Tidiga bärredskap kostar nu $20 (korg), $95 (trälåda), $70 (liten ryggsäck) och $110 (vandringsryggsäck). Med startkassan $60 går korgen att köpa direkt, men spelaren behöver tjäna mer för nästa steg även med Manager-rabatt. Kapaciteterna är oförändrade.
- 2026-12-17: Nya spel startar med $15 och fortfarande 20 potatisar. Kassan räcker till en liten potatisbeställning, men inte till korgen, inte ens med Manager-rabatt. Befintliga sparningar ändras inte.
- 2026-12-17: Nya spel får tre startuppdrag: beställ 10 Russet på kontorsdatorn, sälj första chipspåsen med stationsvis hjälp, beställ korgen. Guiden visar även hur mycket pengar som saknas till korgen. Butiken visar bara köp för aktuellt uppdrag. Leveranser går att läsa hela tiden. Äldre sparningar behåller tidigare mål.
- 2026-12-17: Potatissäckarna får veckad jute, rullad kant och gårdstryck. Bärkorgen får flätad yta, kantband och bygel i båda kameravyerna. Lager, kapacitet och inköpspriser är oförändrade. Q vid lagerplatser hanteras före arbetsstationer.
- 2026-12-17: Butikskunderna får varierade silhuetter, frisyrer, kläder och skor. De håller påsarna närmare handen, tittar ned när de plockar och använder samma kö- och kassaflöde som tidigare.
- 2026-12-17: Potatissäcken markeras med en gul pulserande siktring. Q/L2 tar en potatis; håll för att plocka fler en i taget med förloppsindikator.
- 2026-12-17: IN- och OUT-ytorna flyttar en vara med Q/L2. Håll knappen för flera i följd med förloppsindikator; att släppa eller byta siktyta avbryter.
- 2026-12-17: Kontorsdatorns ram tar mer plats men lämnar spelet synligt runt skärmen. Flikarna delar samma ramstorlek.
- 2026-12-17: Daily Sales visar bara köp i den egna butiken. Corner Shop, FuelStop och övriga externa köpare ger kartongordrar i Sales → Orders, med kvalitetskrav och permanenta etapper via grossistrykte. Gamla kartongordrar bevaras; skåpbilens tidigare försäljningsavtal avslutas utan avgifter.
- 2026-12-17: Wholesale Orders visas under Research → Selling efter 50 chipspåsar sålda över disken, räknat över alla dagar. Efter forskningen öppnas externa kartongordrar; redan accepterade ordrar kan fortfarande levereras.
- 2026-12-18: Nya spel börjar med att hämta en potatis ur säcken och göra en färdig chipspåse. Den första potatisen går alltid igenom vågen. Därefter beställer spelaren 10 Russet, säljer första påsen och beställer korgen. Äldre sparningar behåller sina mål.
- 2026-12-18: HUD visar ett gregorianskt datum vid klockan, från måndag 1 mars 2027. Datorns Calendar-flik visar månaden och dagens datum. Datumet följer speltiden över midnatt; ekonomi, säsonger och sparningar ändras inte.
- 2026-12-18: Nya spel börjar i ett 19×15 m träskjul med handstationer längs två sidor och fri mittgång. Efter korgen kan Shed extension forskas fram och byggas på plats: kortväggen öppnas till 27×15 m, med kvarvarande stolpar och genomgående golv. Den begagnade skärmaskinen matas för hand i utbyggnaden. Större maskiner och band får plats i Workshop. Gamla skjul ändras inte vid laddning.
- 2026-12-19: Startskjulet är 18×13,6 m. Station 1–3 står i ordning längs vänsterväggen och pekar mot gången, följda av fritering, kryddning och påsning längs bakväggen. Utbyggnaden lägger fortfarande till 8 m. Äldre 34×9-skjul behålls.
- 2026-12-19: Handbänken för skärning flyttas ur hörnet. Bakre påsbänken får fri arbetsgång, kartongbordet sin egen yta och kassan flyttar till motsatt vägg med separat kunddörr. Skjulets mått är oförändrade.
- 2026-12-19: Handbänkarna för kontroll, skalning och skärning flyttas in mot vänsterväggen. Arbetsordningen, hörnplatsen och övriga stationer behålls.

- 2026-12-23: Xbox-kontroll: samma standardmappning som DualSense, egna knappsymboler i HUD och byggläge, Menu för paus och säkert knappsläpp vid frånkoppling. Även Admin Playtest.

- 2026-12-23: Låsta uppgraderingar i Ordering visar en passiv låsstatus. Forskning och dess dolda noder upptäcks via Research, inte genom produktlänkar.

- 2026-12-23: Startskjulet och utbyggnaden har en sammanhängande gångbar tomt, grusgång från tomtgränsen till butiken och separat arbetsyta. Potatisfältet förblir ett frivilligt köp med oförändrade odlingsvärden.

- 2026-12-23: En sparning kan raderas från Your factories efter separat bekräftelse. Bara vald fabrik, dess autosparningar och tillhörande kod tas bort; aktivt skrivlås stoppar radering.

- 2026-12-23: Starttomten minskas till cirka 24,5 × 24,1 m. Staketet växer först vid markköp, potatisfält och förråd. Kundentrén och dess korta grusgång ligger kvar. Gamla sparade positioner utanför ägd mark flyttas till närmaste användbara plats.

- 2026-12-25: Harvest Drone HD-01: den godkända Blender-modellen ersätter den gamla automatiska skördemaskinen. Research och pris behålls; drönaren hämtar en mogen rutas skörd och levererar till mottagarlådan, med gemensamt skördejobb i multiplayer. Fler särskilda odlingsrobotar är fortfarande en framtida idé.

- 2026-12-26: Odlingsrutorna får kupade jordrader, synliga såmärken, sammansatta potatisblad som växer och gulnar samt potatis som blottas vid skörd. Samma skörde- och sparlogik gäller för spelare och HD-01.

- 2026-12-26: Bevattningssystemet får runda matarrör, kopplingar, pump och vridbara sprinklers. Vattenstrålar och droppar visas vid faktisk automatisk påfyllning; jordfukt, pris och forskningskrav är oförändrade.

- 2026-12-26: Ljuddesign, första etappen: egenproducerade arbets-, maskin-, steg-, väder-, kassa- och paketljud med avstånd och stereoplats, individuell volym och av/på i pausmenyn. Inga ändringar i ekonomi eller sparningar. Dokumentärläge och musik är separata framtida beslut.


### Statusavstämning 2026-12-28 (historik 16–28 dec, faktiskt main)
- 2026-12-16–19: Next 29 första Skills/Research (#89–91) och fortsatt revision av nodträd, stationer, siktringar, bärredskap, startuppdrag, sortupplåsning, kalender och det mindre startskjulet (#75–130). Tidiga ljusprovet återställdes 17 dec (#117–118); ej kvar som ny design.
- 2026-12-21: Hela Plan B integrerad i ordinarie spelet (`7e3a786`): nya skyltar/meny och stationsdesign, skuldmål och fysiska ytor, progression och logistik.
- 2026-12-22: Isolerat Admin Playtest i huvudmenyn (#133); Build Mode med flyttbara möbler, rutnätsband och robotarmar (#134–137, `264a78e`). Äldre fasta band och förbyggd Admin-linje borttagna.
- 2026-12-22: Multiplayer i ordinarie spelet (`5254f83`, `5c2372c`, `af13fed`, `427225e`, `95641c3`): femspelarkapacitet, direkt rumskod, namngivna fabriker, persistent gästprogression och delad sparning mellan spellägen; gästfixar för kunder/kassa, kryddor, kontor, byggläge och bakgrundsklocka (`6b34f17`, `d394717`). Tutorial förenklad till första påsen, potatisbeställning och korg; ingen framtvingad skjulutbyggnad.
- 2026-12-23: Separat Seasoning-flik och nya stationer, tvätt, färdigheter för fritering/kryddning/packning/försäljning i båda lägena (`aad7c60`, `f2beca3`, `d3a450e`, `da1891b`, `9d4c5da`). Research kopplad till utrustning (#144, `8370af7`). Xbox (#145), passiv låsstatus Ordering (#146), gångbar starttomt, sparradering, mindre starttomt (#147–149). Nya Worker-, Manager- och Farmer-modeller (#152–153); äldre Worker-prototyp #150 är stängd och ej mergad, kund-NPC:er använder inte de nya spelarmodellerna.
- 2026-12-25: The Rumour och komplett källarkedja i main (`21ef1c4`), därefter Repairing, Farming och utökad multiplayer (`809aeb4`, #154). Specialiserade farmingrobotar tillagda som idé; HD-01 mergad 26 dec.
- 2026-12-26: #157 HD-01, #158 plantstadier, #159 bevattningsutseende; #161 brevlåda/leveranspunkt och plan för brev, #162 första ljuddesignen. The Lost Potato dokumenterad som skattjakt, inte utvecklad.
- 2026-12-27–28: Planering av levande landsbygdskvarter, husäventyr, hotell/kontor, trasig hiss och upptäcktsbaserad research i roadmap; kvarterets blockout och rött tvåvåningshus med provugn är lokala prototyper, ej pushade/mergade. Bulkproduktion är åter prioritet ett; draft #163 innehåller både testlabb och integrerad Factory Hall-prototyp, ingen av dem i main.
- 2026-12-28: Fritöskorgen går alltid att lyfta (Otto), även när OUT-brickan är full. De färdiga chipsen hänger kvar i korgen ovanför oljan och slutar steka. Q på korgen tömmer den på OUT när det finns plats, och först därefter kan nästa sats läggas i. Testat i singleplayer, ej i multiplayer.
- 2026-12-28: Rörelsetangenter (Otto: fördröjning på A och S efter flikbyten): senast nedtryckta av två motsatta tangenter vinner, och hållna tangenter släpps vid flikbyte och efter Cmd-genvägar. Verifierat med simulerade tangenthändelser i Chromium, ej på Ottos Mac.
- 2026-12-28: Spelet frös när man tittade på Bag Shelf (`sk` lästes före sin lokala deklaration i `stationPrompt`), rättat. Bag Shelf står nu mot högerväggen, till vänster om kontorsdatorn, och kaffebordet mellan hyllan och datorn (Otto). I det utbyggda skjulet är platserna oförändrade eftersom väggen är öppnad där.
- 2026-12-28: Halvfyllda kartonger syns igen efter laddning (Otto). Påsarna sparades redan, men packbordet ritades tomt tills man rörde det. Testat i webbläsare: 5 påsar lades i, sparades och syntes efter laddning.
- 2026-12-28: Soptunna utanför skjulet, till höger om entrén (Otto). Q slänger den sämsta varan man bär, håll Q slänger allt skalat, friterat, kryddat och påsat; hela potatisar går inte att slänga. Varorna försvinner utan ersättning. Äldre lokaler får tunnan vid fältdörren när fältet är köpt. Testat i singleplayer, ej i multiplayer.
- 2026-12-28: Vågen vid tvätten visar potatisens kvalitet i procent när den är tvättad, på en skala från rött (0 %) till grönt (100 %) med en egen färg per procent (Otto). Spelaren accepterar (1) eller slänger (2) varje potatis och kan inte längre ta den direkt från vågen med Q. Skadade potatisar är nu olika dåliga (14–26 % sämre i stället för alltid 40 %). Ej testat i multiplayer.

- 2026-12-28: Draft #163 synkad med main. Löst att värden inte hanterade gästens bulkkommandon och lagt dem i den ordnade utrustningskön; lokal tvåspelarverifiering och återstående kontroller dokumenterade i Next fokus 1.
- 2026-12-28: Visuell Skills-konstellation i ordinarie kontorsvy: alla nio träd, drag/zoom, dold nod, tydligt Available skill points-saldo och verkligt köp (15 → 13 poäng) samt smal skärm verifierade i lokal Chromium; ingen spelprogression ändrad. 72/72 regeltester, normal/Admin-bygg. Lokal signerad tvåklients-co-op: gästens köp sänkte saldot 5 → 4, samma saldo efter trädbyte, värdens saldo 11 oförändrat. Otto godkände publicering; Admin Playtest behåller sin tidigare design.

- 2026-12-28: Research-konstellationen med blå blueprint-bakgrund i ordinarie spel, enligt Ottos önskemål. Kontorsdatorns alla tio grupper, separat Prototype Bench, dolda projekt, drag/zoom, smal skärm samt faktiskt köp av Crinkle cut för $80 med 15 sekunders nedräkning verifierade. Ett pågående projekt blockerar andra projekt. 73/73 tester, normal/Admin-bygg; inga regel- eller balansändringar och inget sidfel. Otto godkände publicering i vanliga spelet och Prototype Bench.

- 2026-12-28: Handfritösen i ordinarie spel har kompaktare hölje och kortare handtag (Otto); höljet anpassas för en, två eller tre korgar och oljemätaren sitter ovanför korgarna. Korglägen, IN/OUT, bänkens kollision, sparningar och spelregler för fritering är oförändrade. 73/73 tester och normal/Admin-bygg. Otto godkände publicering; Admin Playtest behåller sin tidigare modell.
- 2026-12-28: Ordering → Equipment omarbetad i lokal förhandsvisning: Station upgrades (nivå 2), Hand tools (nivå 3–4), Machines, Automation (enbart band och robotarmar), Carrying & storage och Expansion. Låsta verktyg visar neutralt lås utan produktbild, och upplåsta verktyg får bilder från de faktiska 3D-stationerna. 18 unika stationsbilder, verkliga köp, väntande leverans, lås och maskinfilter verifierade i Chromium. 76/76 tester och normal/Admin-bygg; Admin oförändrat. Otto godkände publicering i vanliga spelet.

- 2026-12-28: Manuella kryddspelet väntar redo när nästa portion matas fram från IN. En ny hållning av E, RT eller R2 startar omgången; att hålla kvar eller bara släppa knappen räcker inte. Verifierat i lokal Chromium med tangentbord, emulerad Xbox/DualSense samt som både värd och gäst i signerad loopback-co-op (två portioner på IN, två avräknade kryddportioner, rätt personlig XP). 77/77 isolerade tester; efter integration med nya Ordering och fritösen 80/80, normal/Admin-bygg; Admin oförändrat. Fysisk handkontroll och publik multiplayer ej verifierade. Otto godkände publicering i vanliga spelet.

- 2026-12-28: Otto valde namnen Millhaven Manufacturing och Obsidian Applied Science (OAS) i kvarterets lokala förhandsvisning; grönsaksgård och Country Pub finns också som visuella blockout-volymer. Kvarteret är fortsatt inte i main.

- 2026-12-28: Bag Shelf, Chip Shelf och Carton Packing får centrerade namnskyltar på samma höjd som stationerna i startskjulet, med fysiska stolpar som följer möbeln även när den vrids eller flyttas. Stil, funktionsetiketter, arbetsytor, placering och spelregler oförändrade. 80/80 tester, normal/Admin-bygg (Admin oförändrat), verkliga lokala WebGL-vyer före/efter för alla tre och roterad kartongstation verifierade. Otto godkände publicering i vanliga spelet.

- 2026-12-28: Otto godkände den futuristiska visuella riktningen för Obsidian Applied Science. Konceptbild framtagen och Reverse Engineering föreslaget som upptäcktsbaserad research vid Prototype Bench; ingen spelkod eller publicerad miljö ändrad.

- 2026-12-28: Draft #163 synkad med #172–179; industrimodeller och band förfinade, gemensamma dockor och geometrikontroller, provisorisk Hall/Industrial Line Design-research. Verifierat i lokal Hall och lokal signerad research; ännu ej mergad.

- 2026-12-28: Otto godkände att PR #163 publiceras i vanliga spelet efter lokal singleplayer, signerad tvåspelarverifiering, 92/92 tester och godkänt Vercel Preview-bygge, utan att invänta hostad multiplayer. Spelaren beställer och placerar varje industrimodul och bygger egna breda rullband mellan OUT och IN; ingen förbyggd kedja i den ordinarie fabriken. Hosted WebGL/multiplayer, längre sessioner, 3–5 spelare och balans återstår.

- 2026-12-29: Brush Turn och Rinse Angle läggs ihop på samma potatis (cirka 6–7 procentenheter på vågen i stället för 4). Var för sig ger de samma som förut. Admin Playtest är oförändrat.

- 2026-12-29: Förhandsvisning för fristående ordinarie maskiner: beställ nya enheter utan att förlora gamla, leverans och fysisk Build Mode-placering, egen identitet, läge, skick och portar. Separata Machines/Bulk Machines-flikar. Lokal solo och signerad tvåspelar-pilot (Crank/Used/New) inklusive sparning/återanslutning verifierade; nya bulktiers och återförsäljning är separat arbete. Ingen publicering i main.

- 2026-12-29: Otto förtydligade Ordering i draft #180: Hand Tools, Machines, Machines Tier 2; samma stationskategorier och val över flikarna. Banden i Automation, resurser i Supplies, verkliga bulkmodeller som katalogbilder. Ingen balansändring eller nya bulktiers, fortfarande ej i main.

- 2026-12-29: Otto godkände publicering av fristående maskiner och Ordering i PR #180. 106/106 tester samt Vercel Preview godkända; lokal solo och signerad tvåspelarverifiering klar. Headless/hostad multiplayer, längre robotarmkedjor, fysisk handkontroll och balans återstår. De fyra bulkvarianterna är planerade, inte färdigbyggda.
