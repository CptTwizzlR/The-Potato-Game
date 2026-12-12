# The Potato Game – roadmap

**The Potato Game** är ett 3D-spel i webbläsaren där man driver en chipsfabrik, från potatis till färdig påse, med "How it's made"-känsla.
Man börjar med att göra allt för hand, säljer chipsen och köper maskiner som automatiserar ett steg i taget. Sedan bygger man ut med fler linjer, och längre fram kommer multiplayer och exportkedjor (management/tycoon).

Den här filen är arbetsordningen för Claude Code. Ta **ett Next-steg i taget**, i nummerordning. Ett steg är klart först när alla punkter under *Klart när* stämmer och spelet går att spela i webbläsaren utan fel i konsolen. Bocka av stegen här när de är klara och skriv en rad under *Logg* längst ned.

## Spelets grundregler

- **Produktionssteg (7):** Intag → Skalning → Skivning → Fritering → Kryddning → Påsning → Försäljning.
- **Handarbete först:** varje steg utan maskin görs av spelaren vid stationen med en interaktionsknapp (E). Fritering har timing: sänk ned med E och lyft med E. För kort tid ger blekt chips och för lång tid bränt.
- **Pengar:** kommer bara från sålda påsar. Priset beror på kvaliteten.
- **Maskiner:** varje steg kan automatiseras genom att man köper en maskin. Det finns tre nivåer: *Begagnad* (billig, går ofta sönder), *Ny* och *Industri* (dyr, går nästan aldrig sönder). Maskinens hastighet uppgraderas sedan med pengar.
- **Haverier:** en trasig maskin stoppar linjen. Spelaren måste gå dit och laga den (håll E).
- **Utbyggnad:** fler produktionslinjer köps via kontoret i fabriken.
- **Kamera:** första- och tredjeperson går att växla mellan (V). Otto har inte bestämt sig än, så båda behålls tills vidare.
- **Senare:** multiplayer (flera spelare hjälps åt i samma fabrik) och exportkedjor.

## Teknik och arkitektur

- Three.js, vanlig webbläsare. Prototypen ligger i `index.html` (en fil). När repot finns flyttas koden till moduler (Vite + ES-moduler).
- **Spelstatus skiljs från grafik:** all status ligger i ett serialiserbart objekt (`G`: pengar, linjer, maskinnivåer och så vidare). Status ändras bara via `act(typ, data)`. Det gör det enkelt att senare skicka samma handlingar över nätet för multiplayer och att spara spelet.
- Balansvärden (priser, tider, haverisannolikheter) ligger samlade i en konfigtabell och inte utspridda i koden.

## Steg

### Next 0 – Repo och struktur
- [x] Repo: `CptTwizzlR/The-Potato-Game`, Vite-projekt, Three.js som beroende.
- [x] Dela upp prototypen i moduler: `state` (G + act), `world` (hall, linjer), `stations`, `player` (rörelse + kamera), `ui` (HUD + paneler), `config`.
- **Klart när:** `npm run dev` startar spelet och det beter sig som prototyp 2.

### Next 1 – Handarbete i alla steg
- [ ] Spelaren börjar utan maskiner och med 0 kr.
- [ ] E vid station: häll potatis, skala (3 tryck), skiva (3 tryck), fritera (timing), krydda (2 tryck), påsa (3 tryck), sälj lådan.
- [ ] Synlig återkoppling vid varje tryck: animation på gubben, partiklar och föremålet ändrar utseende.
- **Klart när:** man kan tillverka och sälja en påse helt för hand och få pengar.

### Next 2 – Maskiner och uppgraderingar
- [ ] Köppanel per station (F): Begagnad, Ny, Industri, med pris och hur ofta maskinen går sönder.
- [ ] När en maskin köps byggs den i 3D där handarbetsbänken stod.
- [ ] Hastighetsuppgradering i fyra nivåer per maskin.
- [ ] Mål-ruta som guidar: sälj första påsen → köp första maskinen → automatisera alla steg.
- **Klart när:** en helt automatiserad linje går att köpa ihop och producerar utan att spelaren gör något, så länge inget går sönder.

### Next 3 – Haverier och reparation
- [ ] Haverisannolikhet per nivå. Blinkande lampa, varning i HUD och stoppad linje.
- [ ] Håll E för att laga och se en förloppsindikator.
- **Klart när:** billiga maskiner märkbart oftare kräver att man springer dit.

### Next 4 – Fler produktionslinjer
- [ ] Kontor med terminal: köp linje 2 och 3 (markerade platser på golvet).
- [ ] Varje linje har egna maskiner och en egen försäljningslåda. Pengarna är gemensamma.
- [ ] Spara framsteg i webbläsaren (localStorage) och lägg till en knapp för att börja om.
- **Klart när:** tre linjer kan gå samtidigt och framsteget finns kvar när sidan laddas om.

### Next 5 – Känsla och "How it's made"
- [ ] Ljud: band, maskiner, fritös och kassaljud. Musik av/på.
- [ ] Dokumentärläge (T) med kameraåkning och texter per steg. Eventuellt berättarröst.
- [ ] Bättre modeller eller texturer för maskiner och potatis.
- **Klart när:** Otto tycker att det känns som ett riktigt avsnitt av How it's made.

### Next 6 – Multiplayer (första version)
- [ ] Välj teknik (till exempel en WebSocket-server som Colyseus) och var den ska köras.
- [ ] Servern äger `G`. Klienterna skickar `act(...)` och visar andra spelares gubbar.
- [ ] Rum med kod eller länk så att vänner kan gå med.
- **Klart när:** två spelare i olika webbläsare kan jobba i samma fabrik samtidigt.

### Next 7 – Marknad och exportkedjor
- [ ] Kunder och ordrar (butiker, kiosker), varierande pris per smak.
- [ ] Lastbilar och export till andra marknader, med transporttid och kostnad.
- [ ] Inköp av potatis (råvarupris och kvalitet) i stället för gratis intag.
- **Klart när:** man måste planera produktionen mot efterfrågan för att tjäna mest.

## Öppna frågor till Otto
- Vilken kamera ska vara standard: första- eller tredjeperson?
- Ska ljud och berättarröst med i dokumentärläget?
- Balans: priser, tider och hur ofta maskiner går sönder (värdena i prototyp 2 är gissningar).

## Logg
- 2026-12-12: Prototyp 1 (automatisk linje, kameraväxling, dokumentärläge) publicerad som privat artifact.
- 2026-12-12: Prototyp 2 publicerad: täcker Next 1–4 i en fil (handarbete, maskiner i tre nivåer, haverier, tre linjer, sparning). Spelet heter nu The Potato Game. `prototyp1.html` är den gamla versionen.
- 2026-12-12: Next 0 klar: Vite-projekt med koden uppdelad i moduler under `src/`, plus CLAUDE.md för Claude Code. Spelet beter sig som prototyp 2, så Next 1–4 är i praktiken på plats och behöver bara finslipas.
