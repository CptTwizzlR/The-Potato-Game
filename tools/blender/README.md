# Blender-modeller

Modellerna byggs med Python-skript i Blender, utan att öppna Blenders gränssnitt.
Varje modell är ett skript i `models/`, och `build.py` gör om dem till GLB-filer
som Three.js läser med `GLTFLoader`.

## Kör

Med installerad Blender (4.2 eller senare, testat med 5.0.1):

```
blender -b -P tools/blender/build.py -- washer --preview
```

Utan Blender, med bpy-modulen från PyPI (kräver Python 3.11):

```
uv venv -p 3.11 .blenv && uv pip install --python .blenv/bin/python bpy
.blenv/bin/python tools/blender/build.py washer --preview
```

- Utan modellnamn byggs alla modeller i `models/`.
- `public/models/<namn>.glb` är filen spelet laddar.
- `--preview` renderar `docs/models/<namn>.png` med Cycles på CPU (cirka en minut per bild).

## Mått och riktningar

- 1 enhet = 1 meter, samma som i spelet. Blender är Z-upp, exporten vänder till Y-upp.
- Framsidan och serviceluckor pekar mot -Y i Blender, vilket blir +Z i Three.js (där spelaren står).
- Produktionslinjen går längs X. Bandytan ligger på 0,75 m (BELT_Y i spelet) och potatisen har radie cirka 0,11 m.

## Namn som spelkoden kan använda

Delar som ska röra sig eller gå att interagera med är egna noder med fasta namn
(se docstringen överst i varje modellskript). Custom properties i Blender följer med
som `userData` i Three.js, till exempel `part: "gear"` och `interact: "hatch"`.

Animationerna byggs som NLA-spår i Blender. Alla spår med samma namn blir en
animation i GLB-filen, till exempel `Run` och `HatchOpen` för tvätten.

## Ny modell

1. Kopiera `models/washer.py` till `models/<namn>.py` och ändra `build()`.
2. Använd hjälpfunktionerna i `lib.py`: `box`, `cyl`, `gear`, `sphere`, `empty`, `material`, `anim`.
3. Kör `build.py <namn> --preview` och titta på bilden.
