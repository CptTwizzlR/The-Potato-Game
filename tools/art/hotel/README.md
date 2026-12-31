# Country Hotel — möbelpaket i Blender
Home 3 är form- och materialreferens. Elva möbeltyper: enkel- och dubbelsäng, soffa, stol, bord, sängbord, separat låda, garderob, lampa, receptionsdisk och krukväxt. Det finns 101 visuella möbelinstanser i hotellet. Varje låda har ihålig insida, separat draghandtag och en egen rörlig pivot i spelmodellen.

```sh
python tools/art/hotel/textures.py # Pillow + NumPy, återanvänder Home 3-material
blender -b -noaudio --python tools/art/hotel/build_furniture.py
cp tools/art/hotel/Hotel_Furniture.glb public/models/hotel-furniture.glb
```

Skriptet sparar en .blend med alla möbler utspridda i en rad, packade material och bakade vertexkontaktskuggor. GLB:n är cirka 1 MB och exporteras med samma namngivna rötter. Spelet placerar dem på sina procedurala reservmodeller, färgtonar textilier och instansierar återkommande statiska ytor per våning. Lådorna är individuella objekt och kan öppnas separat. Kollisioner, rumsindelning, dörrar och hiss finns i spelkoden och ska inte ändras via Blender.
