"""Påsmaskin (station "pase"): vertikal form-fyll-förslut. Kombinationsvåg
överst, filmrulle baktill, formningsrör och svetsbackar i ett fönster,
pekskärm fram och en ränna där färdiga påsar glider ut.
Servicelucka med svetsback, kugghjul och drivrem.

Noder: Weigher (snurrar runt Z), FilmRoll (snurrar runt X), Jaws,
Screen (eget material "Screen"), HatchHinge, Hatch, HatchHandle,
Part_jaw, Part_gear, Part_belt.
Animationer: Run, HatchOpen.
"""
import math

from lib import box, cyl, empty, material
from machine_kit import frame, mats, service_hatch, spin

NAME = "bagger"
STATION = "pase"
PARTS = ["jaw", "gear", "belt"]
PREVIEW = {"target": (0, 0, 1.8), "dist": 8.0}


def build():
    m = mats()
    blue = material("BaggerBlue", 0x2b5fae, metal=0.3, rough=0.4)
    screen = material("Screen", 0x9ec8e8, rough=0.1, emit=0x4a8ac4, emit_strength=1.2)
    film = material("Film", 0xd8dde2, metal=0.8, rough=0.25)
    bag = material("BagFoil", 0xe0402a, metal=0.5, rough=0.3)
    glass = material("CabinetGlass", 0x9ec8e8, metal=0.0, rough=0.05, alpha=0.3)

    root = empty("Bagger")
    root["station"] = STATION
    root["model"] = NAME
    frame(root, m["dark"], 1.15, w=2.0, d=2.0)

    # skåp
    cab_x, cab_y, cab_z, cw, cd, ch = 0, 0.1, 1.85, 1.8, 1.5, 1.3  # lågt så att skylten på väggen syns
    box("CabinetBack", (cw, 0.06, ch), (cab_x, cab_y + cd / 2, cab_z), blue, root)
    for dx in (-cw / 2, cw / 2):
        box("CabinetSide", (0.06, cd, ch), (cab_x + dx, cab_y, cab_z), blue, root)
    box("CabinetTop", (cw + 0.06, cd + 0.06, 0.08), (cab_x, cab_y, cab_z + ch / 2), blue, root)
    box("CabinetBase", (cw, cd, 0.08), (cab_x, cab_y, cab_z - ch / 2), blue, root)
    box("CabinetWindow", (1.0, 0.02, 0.85), (-0.25, cab_y - cd / 2, cab_z + 0.1), glass, root, bevel=0.005)
    box("WindowFrame", (1.08, 0.03, 0.06), (-0.25, cab_y - cd / 2 - 0.01, cab_z + 0.55), blue, root)
    box("WindowFrameB", (1.08, 0.03, 0.06), (-0.25, cab_y - cd / 2 - 0.01, cab_z - 0.35), blue, root)
    box("FrontPanel", (0.7, 0.06, ch), (0.55, cab_y - cd / 2, cab_z), blue, root)
    box("Screen", (0.42, 0.02, 0.3), (0.55, cab_y - cd / 2 - 0.035, cab_z + 0.3), screen, root, bevel=0.005)
    for i in range(3):
        cyl("Btn", 0.03, 0.03, (0.43 + i * 0.12, cab_y - cd / 2 - 0.04, cab_z + 0.15), (m["green"], m["red"], m["yellow"])[i], root,
            axis="Y", seg=12)

    # formningsrör och svetsbackar (syns genom fönstret)
    cyl("FormingTube", 0.12, 0.75, (-0.25, -0.1, cab_z + 0.2), m["steel"], root, seg=24)
    cyl("FormingCollar", 0.22, 0.12, (-0.25, -0.1, cab_z + 0.52), m["steel"], root, seg=24, r2=0.13)
    jaws = empty("Jaws", (-0.25, -0.1, cab_z - 0.25), root)
    for y in (-0.12, 0.12):
        box("Jaw", (0.4, 0.06, 0.08), (0, y, 0), m["brushed"], jaws, bevel=0.01)
    box("BagForming", (0.26, 0.06, 0.38), (-0.25, -0.1, cab_z - 0.08), bag, root, bevel=0.03)

    # filmrulle baktill
    roll = empty("FilmRoll", (0, cab_y + cd / 2 + 0.3, cab_z + 0.35), root)
    cyl("Film", 0.28, 0.7, (0, 0, 0), film, roll, axis="X", seg=32)
    cyl("Core", 0.06, 0.9, (0, 0, 0), m["dark"], roll, axis="X", seg=12)
    spin(roll, 0, 0.5)
    for x in (-0.42, 0.42):
        box("RollArm", (0.05, 0.4, 0.05), (x, cab_y + cd / 2 + 0.15, cab_z + 0.35), m["dark"], root)

    # kombinationsvåg
    wz = cab_z + ch / 2 + 0.22
    cyl("WeigherBase", 0.3, 0.3, (-0.25, -0.05, wz - 0.05), m["steel"], root, seg=28, r2=0.18)
    wh = empty("Weigher", (-0.25, -0.05, wz + 0.2), root)
    wh.scale = (0.8, 0.8, 0.8)
    cyl("WeigherTop", 0.2, 0.3, (0, 0, 0.15), m["steel"], wh, seg=24, r2=0.05)
    for i in range(10):
        a = i / 10 * 2 * math.pi
        box("Bucket", (0.14, 0.16, 0.22), (math.cos(a) * 0.48, math.sin(a) * 0.48, 0), m["steel"], wh, bevel=0.02, rot=(0, 0, a))
        box("BucketArm", (0.34, 0.03, 0.03), (math.cos(a) * 0.25, math.sin(a) * 0.25, 0.12), m["dark"], wh, bevel=0, rot=(0, 0, a))
    spin(wh, 2, 0.25)

    # ränna med färdiga påsar
    box("BagChute", (0.9, 0.55, 0.04), (1.25, -0.1, 1.2), m["brushed"], root, rot=(0, math.radians(25), 0))
    for k in range(2):
        box("Bag", (0.22, 0.08, 0.3), (1.05 + k * 0.32, -0.1, 1.42 - k * 0.15), bag, root, bevel=0.04, rot=(0, math.radians(-65), 0))

    service_hatch(root, PARTS, (0.0, -0.75, 0.62), w=1.1, h=0.6, depth=0.22)
    return root
