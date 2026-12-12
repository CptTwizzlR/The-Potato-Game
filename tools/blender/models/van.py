"""Skåpbil (station "salj") som hämtar fulla lådor. Fronten pekar mot +X.
Motorhuven fungerar som servicelucka: under den sitter drivremmen, och ett
reservhjul sitter på sidan.

Noder: Wheel0..3 (snurrar runt Y), RearDoorL/R (bakdörrar, roterar runt Z),
HatchHinge (motorhuvens gångjärn, roterar runt Y), Hatch, HatchHandle,
Part_tyre, Part_belt.
Animationer: Run (hjulen rullar), HatchOpen (huven fälls upp), DoorsOpen.
"""
import math

from lib import anim, box, cyl, empty, material, torus
from machine_kit import mats, part_mesh, spin

NAME = "van"
STATION = "salj"
PARTS = ["tyre", "belt"]
PREVIEW = {"target": (0, 0, 1.0), "dist": 8.0}


def build():
    m = mats()
    yellow = material("VanYellow", 0xf6c418, metal=0.3, rough=0.35)
    blue = material("VanBlue", 0x2b5fae, metal=0.3, rough=0.35)
    glass = material("VanGlass", 0x9ec8e8, metal=0.4, rough=0.08)
    chrome = material("Chrome", 0xd8dde2, metal=0.95, rough=0.15)
    light = material("Headlight", 0xfff6d0, emit=0xfff2c0, emit_strength=2)
    tail = material("Taillight", 0xd13a2f, emit=0xd13a2f, emit_strength=1.5)

    root = empty("Van")
    root["station"] = STATION
    root["model"] = NAME

    # lastutrymme och hytt
    box("Cargo", (3.0, 2.0, 1.9), (-0.6, 0, 1.45), yellow, root, bevel=0.08)
    box("CabLower", (1.3, 2.0, 0.9), (1.55, 0, 0.95), blue, root, bevel=0.08)
    box("CabUpper", (0.9, 1.94, 0.8), (1.3, 0, 1.75), blue, root, bevel=0.08)
    box("Windshield", (0.03, 1.7, 0.55), (1.76, 0, 1.78), glass, root, bevel=0.01)
    for y in (-0.98, 0.98):
        box("SideWindow", (0.6, 0.02, 0.5), (1.35, y, 1.78), glass, root, bevel=0.01)
        box("Stripe", (2.9, 0.01, 0.12), (-0.6, y * 1.01, 1.0), blue, root, bevel=0)
        box("Mirror", (0.06, 0.18, 0.14), (1.7, y * 1.1, 1.65), m["dark"], root, bevel=0.02)
    box("Bumper", (0.15, 2.05, 0.2), (2.22, 0, 0.55), chrome, root, bevel=0.03)
    box("Grille", (0.04, 1.2, 0.3), (2.2, 0, 0.9), m["dark"], root, bevel=0.01)
    for y in (-0.75, 0.75):
        box("Headlight", (0.04, 0.3, 0.16), (2.21, y, 0.95), light, root, bevel=0.02)
        box("Taillight", (0.04, 0.16, 0.3), (-2.11, y * 1.1, 1.0), tail, root, bevel=0.02)
    box("RearBumper", (0.15, 2.05, 0.2), (-2.12, 0, 0.55), m["dark"], root, bevel=0.03)

    # bakdörrar
    for side, y, sgn in (("L", -1.0, -1), ("R", 1.0, 1)):
        d = empty(f"RearDoor{side}", (-2.11, y, 1.45), root)
        box("RearDoorPanel", (0.05, 0.98, 1.8), (0, -sgn * 0.49, 0), yellow, d, bevel=0.03)
        box("RearDoorHandle", (0.05, 0.04, 0.16), (-0.04, -sgn * 0.9, 0), chrome, d, bevel=0.01)
        anim("DoorsOpen", d, "rotation_euler", [(1, 0.0), (19, sgn * math.radians(100))], index=2)

    # hjul
    for i, (x, y) in enumerate(((1.45, -1.0), (1.45, 1.0), (-1.3, -1.0), (-1.3, 1.0))):
        w = empty(f"Wheel{i}", (x, y, 0.38), root)
        torus("Tyre", 0.27, 0.11, (0, 0, 0), m["rubber"], w, rot=(math.pi / 2, 0, 0), seg=28, tseg=10)
        cyl("Hub", 0.2, 0.2, (0, 0, 0), chrome, w, axis="Y", seg=20)
        for k in range(5):
            a = k / 5 * 2 * math.pi
            cyl("Nut", 0.02, 0.22, (math.cos(a) * 0.1, 0, math.sin(a) * 0.1), m["dark"], w, axis="Y", seg=8, bevel=0)
        spin(w, 1, 2)
        box("WheelArch", (0.85, 0.06, 0.12), (x, y * 1.01, 0.75), m["dark"], root, bevel=0.03)

    # motorhuv som servicelucka, gångjärn vid vindrutan
    hinge = empty("HatchHinge", (1.75, 0, 1.42), root)
    hood = box("Hatch", (0.5, 1.96, 0.06), (0.25, 0, 0), blue, hinge, bevel=0.03)
    hood["interact"] = "hatch"
    empty("HatchHandle", (0.48, 0, -0.06), hinge)
    anim("HatchOpen", hinge, "rotation_euler", [(1, 0.0), (19, math.radians(-70))], index=1)
    box("EngineBay", (0.45, 1.6, 0.05), (2.0, 0, 1.18), m["dark"], root, bevel=0)
    belt = empty("Part_belt", (2.0, -0.3, 1.32), root)
    belt["part"] = "belt"
    part_mesh("belt", belt)
    belt.rotation_euler = (math.pi / 2, 0, 0)
    # reservhjul på sidan mot lådan (-Y)
    tyre = empty("Part_tyre", (-0.4, -1.08, 1.2), root)
    tyre["part"] = "tyre"
    part_mesh("tyre", tyre)
    tyre.scale = (2.2, 2.2, 2.2)
    return root
