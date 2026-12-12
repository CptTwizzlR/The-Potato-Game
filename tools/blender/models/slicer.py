"""Skivmaskin (station "skiv"): centrifugalskärare. Potatisen matas ned i
en röd trumma där ett snurrande hjul slungar den mot fasta knivar.
Ett skakbord matar in från vänster och skivorna faller ned på bandet.
Servicelucka med knivsats, kugghjul och drivrem.

Noder: Impeller (snurrar runt Z, syns genom inspektionsfönstret),
MotorFan (snurrar runt Z), HatchHinge, Hatch, HatchHandle,
Part_blade, Part_gear, Part_belt.
Animationer: Run, HatchOpen.
"""
import math

from lib import box, cyl, empty, material
from machine_kit import control_panel, frame, hopper, mats, potatoes, service_hatch, spin

NAME = "slicer"
STATION = "skiv"
PARTS = ["blade", "gear", "belt"]
PREVIEW = {"target": (0, 0, 1.7), "dist": 8.0}


def build():
    m = mats()
    red = material("SlicerRed", 0xc8352c, metal=0.3, rough=0.4)
    glass = material("InspectGlass", 0x9ec8e8, metal=0.0, rough=0.05, alpha=0.3)
    peeled = material("PotatoPeeled", 0xead8a4, rough=0.55)
    slice_m = material("Slice", 0xf3e2a6, rough=0.5)

    root = empty("Slicer")
    root["station"] = STATION
    root["model"] = NAME
    frame(root, m["dark"], 1.4)
    box("Deck", (2.5, 2.2, 0.08), (0, 0, 1.48), m["steel"], root)

    # skärhuvud: röd trumma med fönster, knivring och hjul inuti
    cx, cz = 0.25, 1.95
    cyl("CutterHousing", 0.62, 0.8, (cx, 0, cz), red, root, seg=40, open_wall=0.03)
    cyl("CutterFloor", 0.6, 0.04, (cx, 0, cz - 0.38), m["dark"], root, seg=40, bevel=0)
    cyl("KnifeRing", 0.56, 0.3, (cx, 0, cz - 0.1), m["steel"], root, seg=40, open_wall=0.02)
    for i in range(8):
        a = i / 8 * 2 * math.pi
        box("Knife", (0.02, 0.1, 0.26), (cx + math.cos(a) * 0.54, math.sin(a) * 0.54, cz - 0.1), m["brushed"], root,
            bevel=0, rot=(0, 0, a + 0.4))
    imp = empty("Impeller", (cx, 0, cz - 0.2), root)
    cyl("ImpellerHub", 0.12, 0.2, (0, 0, 0.05), m["steel"], imp, seg=20)
    for i in range(4):
        a = i / 4 * 2 * math.pi
        box("Paddle", (0.42, 0.04, 0.24), (math.cos(a) * 0.25, math.sin(a) * 0.25, 0.05), m["dark"], imp, bevel=0.01, rot=(0, 0, a))
    spin(imp, 2, 6)
    box("Window", (0.5, 0.02, 0.3), (cx, -0.63, cz + 0.05), glass, root, bevel=0.005)
    box("WindowFrame", (0.56, 0.03, 0.36), (cx, -0.62, cz + 0.05), m["dark"], root, bevel=0.005).scale = (1, 0.5, 1)
    potatoes(root, peeled, (cx, 0), (0.25, 0.25), 6, cz - 0.15, seed=2)
    cyl("Lid", 0.66, 0.06, (cx, 0, cz + 0.43), m["steel"], root, seg=40)
    cyl("FeedTube", 0.18, 0.4, (cx - 0.25, 0, cz + 0.66), m["steel"], root, seg=24, open_wall=0.015)
    hopper("Funnel", 0.42, 0.17, 0.42, (cx - 0.25, 0, cz + 1.07), m["steel"], root, seg=32, wall=0.015)
    potatoes(root, peeled, (cx - 0.25, 0), (0.08, 0.08), 3, cz + 0.98, seed=12)
    for k in range(3):
        cyl("Clamp", 0.05, 0.08, (cx + math.cos(k * 2.1) * 0.66, math.sin(k * 2.1) * 0.66, cz + 0.4), m["dark"], root, seg=10)

    # motor ovanpå med fläktkåpa
    cyl("MotorBody", 0.2, 0.45, (cx + 0.25, 0, cz + 0.7), m["motor"], root, seg=28)
    fan = empty("MotorFan", (cx + 0.25, 0, cz + 0.96), root)
    cyl("FanCover", 0.21, 0.06, (0, 0, 0), m["dark"], fan, seg=28)
    for i in range(6):
        box("FanSlot", (0.36, 0.02, 0.02), (0, 0, 0.035), m["steel"], fan, bevel=0, rot=(0, 0, i * math.pi / 6))
    spin(fan, 2, 3)

    # skakbord som matar in från vänster
    box("Shaker", (1.1, 0.5, 0.06), (-0.75, 0, 2.95), m["brushed"], root, rot=(0, math.radians(8), 0))
    for y in (-0.26, 0.26):
        box("ShakerSide", (1.1, 0.03, 0.14), (-0.75, y, 3.0), m["brushed"], root, rot=(0, math.radians(8), 0))
    for x in (-1.2, -0.45):
        box("ShakerPost", (0.06, 0.06, 1.5), (x, 0.3, 2.2), m["dark"], root)
    potatoes(root, peeled, (-0.85, 0), (0.35, 0.12), 5, 3.05, seed=5)

    # utkast med skivor ned på bandet
    box("SliceChute", (0.6, 0.5, 0.04), (0.95, 0, 1.2), m["brushed"], root, rot=(0, math.radians(40), 0))
    import random
    rnd = random.Random(8)
    for i in range(10):
        cyl("ChipSlice", 0.045, 0.006, (0.85 + rnd.uniform(-0.15, 0.2), rnd.uniform(-0.18, 0.18), 1.32 - rnd.uniform(0, 0.18)),
            slice_m, root, seg=12, bevel=0).rotation_euler = (rnd.uniform(-0.3, 0.3), 0.7, 0)

    service_hatch(root, PARTS, (-0.55, -1.12, 0.95), w=1.2, h=0.76)
    control_panel(root, (1.2, -1.12, 1.15))
    return root


EXTRA_PREVIEWS = {"hopper": {"target": (0.0, 0, 2.95), "cam": (0.9, -1.4, 4.3), "lens": 35, "res": (900, 700)}}
