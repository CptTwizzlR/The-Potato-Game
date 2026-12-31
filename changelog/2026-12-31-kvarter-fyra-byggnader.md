# Kvarterets fortsatta kvalitetslyft

- Ändrat: **Home 1** – rustik timmerstuga, skiffertak, detaljerat kök och badrum med träbadkar, nio öppningsbara förvaringar.
- Ändrat: **Home 5** – gul träfasad och grönt plåttak, transparent glas, förfinad verkstad och skjul, två våningar och sexton öppningsbara förvaringar.
- Nytt: **Country Pub** – detaljerad landsbygdsbar med inredd bardisk, sittplatser, uteservering, fungerande entré, WC och tre öppningsbara lådor.
- Ändrat: **Grönsaksgården** – transparent växthus, planteringsbänkar, tomatspaljéer och tolv detaljmodellerade odlingsrader på två fält, förfinat staket. Samma befintliga kollision, inte besöksbar interiör ännu.
- Rättat: **Home 1 förvaringsval** – sikte kan inte välja kommoden från andra sidan innerväggen. Befintliga rum, tomtgränser, trappor och provugn bevaras. Ingen ny quest, odlingsmekanik eller spelbalans.

Status: 190 regeltester och normal/Admin/bulk-build godkända; Admin JS/CSS byte-identiska med main. Fyra byggnader renderade i riktiga Three.js-före/eftervyer. Ordinarie Singleplayer: Home 1 entré, sovrumsnavigation och E-öppna garderob (stängning/låda regeltestade, ej nyverifierade i UI efter screenshot-timeout), Home 5 entré/verkstad/trappa/garderob öppna/stäng, Country Pub entré/bardisk/WC/tre regeltestade lådor (övre lådan öppnad/stängd med E), integrerat Worker-spel med alla byggnader samt verklig E och navigering in i baren. Inga JS-sidfel, två resursladdningsfel i webbläsarkonsol. $15 och 20 potatisar oförändrade. Otto godkände publicering i main 2026-12-31 (PR #196); hosted multiplayer, fysisk kontroll och långtidsprestanda återstår.
