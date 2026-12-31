# Home 2: kvalitetslyft med hotellet som referens

- Ändrat: **Röda huset** – djupare fasadpaneler, sockel, takpannor, tät gavel, skärmtak, stuprör, fönster, blomlådor och spjälstaket. Inomhus varierat plankgolv, bröstpaneler, gardiner, textilier, köksfronter, porslin och vardagsdetaljer.
- Ändrat: **Möbler** – återanvänder hotellets befintliga Blender-GLB för sängar, stolar, bord, soffa, lampor och garderober, med bostadens egen färgskala. Ingen ny stor modellfil; komplett visuell reserv för de befintliga möblerna.
- Nytt: **Förvaring** – två garderober, två individuella lådor i sängbord och två köksskåp, öppnas/stängs med E från rätt våning och håll. Ihåliga, tomma; inga upptäckter, spar- eller ekonomiregler.
- Bevarat: **Provugnen, trappan, entréns dörrled, planlösningen och kollisionsvolymerna.** Testläge och ordinarie spel behåller respektive funktioner.

Status: 177 regeltester, normal/Admin/bulk-build godkända. Admin JS/CSS byte-identiska med main. Alla sex förvaringar har åtkomlig ståplats och öppnings-/stängningsprov i regeltest. Ordinarie Worker i Chromium: riktig entréinteraktion, trappnavigering, E öppnade/stängde garderoben, övre sängbordslådan (siktade om på det förflyttade handtaget), köksskåpet och ugnsluckan. 20 potatisar/$15 oförändrade. Inga JavaScript-sidfel, två resursladdningsfel i konsolen. Verkliga GLB-före/eftervyer genom Three.js. Fullt provbakningsflöde inte omspelat, men befintliga ugnsregeltester passerar. Separat gren, inväntar godkännande. Hosted multiplayer, fysisk kontroll och långtidsprestanda återstår.
