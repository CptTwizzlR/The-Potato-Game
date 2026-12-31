# Hotell – kvalitetslyft med Home 3 som referens

- Ändrat: **Fasad och entré** – tegel, skiffertak, mittgavel, snickerier, dubbla svitfönster, hängrännor, blomlådor och lanternor.
- Ändrat: **Interiörer** – elva nya Blender-möbeltyper med samma materialfamilj som Home 3, bakade kontaktskuggor, bröstpanel, möblerade hotellrum, restaurang, reception, badrum, trappa och hiss. GLB-paket cirka 1 MB, statiska möbler instansieras.
- Nytt: **Sängbord** – alla tio rum har ett riktigt sängbord med två individuellt öppningsbara lådor, mässingshandtag, gul fokusmarkering och E öppna/stäng. Lådorna är tomma, upptäckter och innehåll byggs senare.
- Rättat: **Översta våningen** – husets tak ansluter tätt ovanför de fyra riktiga rummen. Samma tre plan och tio gästrum.
- Rättat: **Rumsdörrar** – siktet väljer rumsdörren spelaren tittar på, även när motstående dörr är närmare.

Status: 175 regel-/geometritester, normal/Admin/bulk-build och fristående artifact godkända. Admin JS/CSS oförändrad från main. Tio lokala Three.js-vyer från den faktiska hotellmodellen renderade med Blender-möbler utan sidfel. Ny namngiven Worker-sparning i vanliga spelet: via entré och trappa till andra våningen med verklig navigering, E öppnade rum 201, siktet valde övre/nedre lådan separat, E öppnade båda och stängde båda. $15 och 20 potatisar oförändrade, inga sidfel. Samtliga 20 lådor verifierade i Node, trappa/hiss och dörrleder kvar. Hosted multiplayer, fysisk kontroll och långtidsprestanda återstår. Separat gransknings-PR #192, inväntar Ottos godkännande.
