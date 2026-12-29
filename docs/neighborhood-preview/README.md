# Kvartersskissen v12 – separat förhandsvisning

Gren: `neighborhood-blockout-preview`. Återställd från den lokala v12-skissen och sammanförd med main (PR #183). Ingen ändring i main och ingen PR öppnas för denna överlämning.

## Starta

```sh
git fetch origin
git switch -c neighborhood-blockout-preview --track origin/neighborhood-blockout-preview
npm ci
npm run dev
```

Öppna Vites lokala adress (normalt `http://localhost:5173/`).

- `/neighborhood-preview/` – fristående översikt av kvarteret.
- `/home-preview/` – fristående förhandsvisning av referenshuset.
- `/` – starta en ny Worker-fabrik i Singleplayer; gå genom grinden till det röda referenshuset Home 2. Ta en rå skivad potatisportion med dig. Interagera med ugnens lucka (E), lägg portionen i ugnen (Q), stäng, vänta tills bakningen är klar, öppna och smaka (Q). Upptäckten låser upp en dold researchnod. V byter kameravy.

## Byggt i prototypen

- 15 tomter och 16 byggnadsvolymer med blandad placering, kullar/dalar, mindre branta vägar, tomtgränser, häckar och staket; spelarens tomt behåller sin storlek. Fem bostadshus, granngård, grönsaksfarm, lager, kontor, hotell, Country Pub, Millhaven Manufacturing och Obsidian Applied Science.
- Rött referenshus med två våningar, interiör och fungerande upptäcktsugn för skivad potatis. Dold upptäckt av ugnsbakade chips, sparning och research.
- Övriga byggnader är i huvudsak blockout och dekor; inte kompletta interiörer, NPC-liv, inbrott eller questkedjor. Ingen ny fabriksugn eller försäljningsprodukt. Kvartersutforskning är inte aktiverad i multiplayer.

## Home 1 – snickarens timmerstuga (gren `claude/project-thread-9k1aik`)

- Fristående vy: `/home-1-preview/`. Modellen ligger i `src/neighborhood-home1.js`, gång och dörr i `src/neighborhood-home1-walk.js`. I `neighborhood-world.js` finns bara inkopplingen.
- Ett plan, 6,5 × 6,2 m: kök och vardagsrum med öppet tak, sovrum, badrum. E öppnar dörren.
- Loftet syns men stegen är uppdragen. Motorsågen i skjulet är en egen grupp (`groups.chainsaw`). Båda är bara dekor, utan spelmekanik.

## Verifiering

131/131 automatiska tester godkända på sammanfört träd. Normal-, Admin Playtest- och bulk-preview-build godkända; Admin-bundlen byte-identisk med main. Båda fristående vyerna renderade i Chromium utan rapporterade sid- eller shaderfel. Tidigare lokal version verifierade husets ugn och upptäckt efter sparning/omladdning; en ny fullständig körning i den sammanförda spelversionen kunde inte verifieras eftersom testets spelstart timeoutade. Hosted multiplayer, fysisk kontroll och längre playtest är inte verifierade.

## Skärmbilder

![Kvarter v12 – faktisk fristående förhandsvisning](Neighborhood_v12_Overview.png)

![Home 2 – faktisk fristående förhandsvisning](Home_2_Exterior.png)

![Tidigare verifierad lokal ugnskörning](Oven_03_GoldenChips_Previous.png)

Se även [ROADMAP.md](../../ROADMAP.md). Ursprunglig v12-patch SHA256: `40c88ea75bc54a2f146ab04dabe6592e2f2de89673ed939fc2d117b712d12695`.
