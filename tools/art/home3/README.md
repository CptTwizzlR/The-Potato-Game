# Home 3 – Blender-källa
Godkänd blå stuga, Blender 4.3.2. Källmodellen `Home3_Blender.blend` innehåller packade texturer; skripten kan återskapa den. I spelmodellen ligger `Door_0` … `Door_3` kvar på exakt samma lokala leder som navigationsmodellen. Garagets sidor och högre bakkant är slutna med snedkapad vägg och innertak.

```sh
python textures.py # Python med Pillow och NumPy
blender -b -noaudio --python build_home3.py
# Kör från rotmappen; glTF Transform CLI 4.5.1
gltf-transform optimize tools/art/home3/Home3_Blender.glb public/models/home3.glb --compress meshopt --meshopt-level medium --flatten false --instance false --join false --palette false --simplify true --simplify-error 0.00025 --simplify-ratio 0.65 --texture-size 256 --texture-compress auto --sparse false
```

Husets spelkollisioner, planlösning och dörrdata finns fortsatt i `src/neighborhood-homes-detail.js`. Ändra inte dessa i Blender utan motsvarande granskning av spelreglerna.
