# Country Hotel — möbelpaket i Blender
Home 3 är form- och materialreferens. Tolv möbeltyper: enkel- och dubbelsäng, soffa, stol, bord, sängbord, separat låda, garderobsstomme, garderobsdörr, lampa, receptionsdisk och krukväxt. Det finns 123 visuella möbelinstanser i hotellet. Varje låda har ihålig insida, separat draghandtag och en egen rörlig pivot i spelmodellen.

```sh
python tools/art/hotel/textures.py # Pillow + NumPy, återanvänder Home 3-material
blender -b -noaudio --python tools/art/hotel/build_furniture.py
cp tools/art/hotel/Hotel_Furniture.glb public/models/hotel-furniture.glb
```

Skriptet sparar en .blend med alla möbler utspridda i en rad, packade material och bakade vertexkontaktskuggor. GLB:n är cirka 1 MB och exporteras med samma namngivna rötter. Spelet placerar dem på sina procedurala reservmodeller, färgtonar textilier och instansierar återkommande statiska ytor per våning. Lådorna är individuella objekt och kan öppnas separat. Garderoben har en tom stomme med hyllor, klädstång och galgar; de två speglade Blender-dörrarna roterar på egna pivotpunkter och öppnas tillsammans. Kollisioner, rumsindelning, dörrar och hiss finns i spelkoden och ska inte ändras via Blender.
