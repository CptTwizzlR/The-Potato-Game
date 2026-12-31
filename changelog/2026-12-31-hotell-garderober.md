# Öppningsbara garderober i hotellet

- Nytt: **Garderober** – alla tio gästrum och personalrummet har två verkliga dörrar som öppnas och stängs med E. Gul pulsmarkering visar målet.
- Ändrat: **Garderobsmodellen i Blender** – ihålig trästomme, hyllor, klädstång, galgar, mässingsknoppar och separata gångjärn. Tomt på fynd, inga nya quest- eller sparregler.
- Rättat: **Garderobernas riktning** – alla gästrumsfronter vända in i respektive rum, inte mot korridorväggen.

Status: 176 regeltester och normal/Admin/bulk-build godkända. Samtliga elva garderober verifierade via spelbara ståplatser och öppning/stängning; riktiga Three.js-vyer med GLB renderade utan sidfel. I ordinarie Singleplayer placerades en ny Worker i korridoren på andra våningen för QA. E öppnade rum 201, spelaren gick in, E öppnade och stängde garderoben; två dörrar nådde korrekt vinkel och HUD visade E close wardrobe. $15, 20 potatisar och sängbordens tillstånd oförändrade; inga JavaScript-sidfel (två ospecificerade resursladdningsfel i webbläsarkonsolen). Admin JS/CSS byte-identiska med main. Separat gren, inväntar godkännande; hosted multiplayer och fysisk kontroll återstår.
