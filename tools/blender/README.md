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
- `--preview` renderar `docs/models/<namn>.png` med Cycles på CPU (cirka en minut per bild,
  `PREVIEW_SAMPLES=32` ger snabbare och brusigare bilder).
- Om `gltfpack` finns (`npm i -g gltfpack`, eller `GLTFPACK=/sökväg`) packas filen efteråt till
  ungefär halva storleken. Den kräver `KHR_mesh_quantization`, som GLTFLoader i Three.js r128 klarar.

## Modeller

| Fil | Vad | Rörliga noder och animationer |
|---|---|---|
| `washer.glb` | Intake, potatistvätt | `Drum`, `Run`, `HatchOpen` |
| `peeler.glb` | Peeling, sliprullar | `Roller0..7`, `Auger`, `Run`, `HatchOpen` |
| `slicer.glb` | Slicing, centrifugalskärare | `Impeller`, `MotorFan`, `Run`, `HatchOpen` |
| `fryer.glb` | Frying, oljekar med huv | `Oil`, `Paddles0/1`, `Run`, `HatchOpen` |
| `seasoner.glb` | Seasoning, tumlingstrumma | `Drum`, `FlavorBand` (material `FlavorColor`), `Run`, `HatchOpen` |
| `bagger.glb` | Bagging, form-fyll-förslut | `Weigher`, `FilmRoll`, `Screen`, `Run`, `HatchOpen` |
| `van.glb` | Sales, skåpbil (front mot +X) | `Wheel0..3`, `RearDoorL/R`, `Run`, `HatchOpen` (motorhuven), `DoorsOpen` |
| `shed.glb` | Träskjulet | `Door`, `Lamp0..9`, `Window0..2`, `LoadingBay` |
| `shed_props.glb` | Rekvisita i skjulet | en rotnod per sak |
| `players.glb` | Spelarfigurer per klass | `Worker`/`Manager`/`Farmer` med `LegL/R`, `ArmL/R`, `Head` |
| `register.glb` | Antik kassaapparat i mässing (tangenter mot +Z) | `Drawer`, `Flag`, `Crank`, `WindowFront`, `WindowBack` (animeras i `shop.js`) |

Alla stationsmaskiner har en servicelucka fram (`HatchHinge`, `Hatch`, `HatchHandle`) och en nod
`Part_<id>` per reservdel i `STATIONS[].parts`, med eget material `Part_<id>`. Gemensamma mått och
regler (bandets fria zon, maxhöjd 4,0 m) står i `machine_kit.py`.

## Mått och riktningar

- 1 enhet = 1 meter, samma som i spelet. Blender är Z-upp, exporten vänder till Y-upp.
- Framsidan och serviceluckor pekar mot -Y i Blender, vilket blir +Z i Three.js (där spelaren står).
- Produktionslinjen går längs X. Bandytan ligger på 0,75 m (BELT_Y i spelet) och potatisen har radie cirka 0,11 m.
- Maskinerna står över bandet: |y| < 0,5 och z < 1,1 hålls fritt, och ingen maskin är högre än 4,0 m (skjulets bjälkar sitter på 4,3 m).

## Namn som spelkoden kan använda

Delar som ska röra sig eller gå att interagera med är egna noder med fasta namn
(se docstringen överst i varje modellskript). Custom properties i Blender följer med
som `userData` i Three.js, till exempel `part: "gear"` och `interact: "hatch"`.

Animationerna byggs som NLA-spår i Blender. Alla spår med samma namn blir en
animation i GLB-filen, till exempel `Run` och `HatchOpen` för tvätten.

## Ny modell

1. Kopiera `models/washer.py` till `models/<namn>.py` och ändra `build()`.
2. Använd hjälpfunktionerna i `lib.py` (`box`, `cyl`, `gear`, `sphere`, `dome`, `torus`, `arc_shell`, `empty`, `material`, `anim`, `merge`) och för maskiner `machine_kit.py` (`frame`, `service_hatch`, `spin`, `motor`).
3. Kör `build.py <namn> --preview` och titta på bilden.
