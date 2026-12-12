"""Skalmaskin (station "skal"): tråg med åtta sliprullar i U-form som
skrubbar skalet av potatisen, kåpa med fönster, spolrör, matarskruv
och utkast på bandet. Servicelucka med sliprulle, kugghjul och drivrem.

Noder: Roller0..7 (snurrar runt X), Auger (snurrar runt X), HatchHinge,
Hatch, HatchHandle, Part_roller, Part_gear, Part_belt.
Animationer: Run, HatchOpen.
"""
import math

from lib import arc_shell, box, cyl, empty, material
from machine_kit import control_panel, frame, hopper, mats, motor, potatoes, service_hatch, spin

NAME = "peeler"
STATION = "skal"
PARTS = ["roller", "gear", "belt"]
PREVIEW = {"target": (0, 0, 1.7), "dist": 8.0}


def build():
    m = mats()
    paint = material("PeelerBlue", 0x2f5f9e, metal=0.35, rough=0.45)
    abrasive = material("Abrasive", 0x7d8288, rough=0.95)
    glass = material("HoodGlass", 0x9ec8e8, metal=0.0, rough=0.05, alpha=0.3)
    peeled = material("PotatoPeeled", 0xead8a4, rough=0.55)

    root = empty("Peeler")
    root["station"] = STATION
    root["model"] = NAME
    frame(root, paint, 1.45)

    # tråg (U-format av stålplåt) med rullar
    box("TroughBottom", (2.4, 1.1, 0.05), (0, 0, 1.55), m["brushed"], root)
    for y in (-0.56, 0.56):
        box("TroughSide", (2.4, 0.05, 0.6), (0, y, 1.85), m["brushed"], root)
    for x in (-1.2, 1.2):
        box("TroughEnd", (0.06, 1.17, 0.66), (x, 0, 1.85), m["dark"], root)
    for i in range(8):
        a = math.pi * (0.12 + 0.76 * i / 7)          # U-form
        y, z = -math.cos(a) * 0.42, 2.05 - math.sin(a) * 0.36
        r = empty(f"Roller{i}", (0, y, z), root)
        cyl("RollerCore", 0.055, 2.3, (0, 0, 0), abrasive, r, axis="X", seg=16)
        for k in range(10):
            cyl("RollerRidge", 0.063, 0.03, (-1.05 + k * 0.233, 0, 0), m["dark"], r, axis="X", seg=16, bevel=0)
        spin(r, 0, 4 if i % 2 else 4)
    potatoes(root, peeled, (0, 0), (0.9, 0.2), 14, 1.82, seed=9)

    # kåpa: halvcylinder med fönster mot framsidan
    # kåpan: stål baktill och upptill, glas framtill så att man ser rullarna
    arc_shell("Hood", 0.62, 2.4, math.radians(-10), math.radians(115), (0, 0, 2.15), m["steel"], root)
    arc_shell("HoodWindow", 0.62, 2.4, math.radians(115), math.radians(190), (0, 0, 2.15), glass, root, thickness=0.01)
    for x in (-1.21, 1.21):
        cyl("HoodEnd", 0.64, 0.05, (x, 0, 2.15), m["dark"], root, axis="X", seg=32)
    for a in (115, 152):
        box("HoodRib", (2.4, 0.04, 0.04), (0, math.cos(math.radians(a)) * 0.63, 2.15 + math.sin(math.radians(a)) * 0.63), m["dark"], root, bevel=0)
    cyl("SprayPipe", 0.04, 2.2, (0, 0.2, 2.72), m["steel"], root, axis="X", seg=12)

    # matarskruv in från vänster och liten tratt
    auger = empty("Auger", (-1.55, 0, 2.55), root)
    cyl("AugerTube", 0.16, 0.6, (0, 0, 0), m["brushed"], root, axis="X", seg=20).location = (-1.55, 0, 2.55)
    cyl("AugerShaft", 0.04, 0.7, (0, 0, 0), m["dark"], auger, axis="X", seg=10)
    spin(auger, 0, 2)
    hopper("Hopper", 0.6, 0.2, 0.55, (-1.55, 0, 3.22), paint, root)
    potatoes(root, peeled, (-1.55, 0), (0.12, 0.12), 4, 3.08, seed=11)
    box("HopperNeck", (0.3, 0.3, 0.3), (-1.55, 0, 2.8), paint, root)
    for x in (-1.75, -1.35):
        for y in (-0.2, 0.2):
            box("AugerLeg", (0.06, 0.06, 2.4), (x, y + (0.42 if y > 0 else -0.42), 1.2), paint, root)

    # utkast och drivning
    box("Chute", (0.6, 0.6, 0.04), (1.35, 0, 1.3), m["brushed"], root, rot=(0, math.radians(35), 0))
    motor(root, (0.6, 1.25, 1.1))
    box("BeltGuard", (0.3, 0.2, 0.9), (0.95, 1.18, 1.55), paint, root)

    service_hatch(root, PARTS, (-0.3, -1.12, 0.95), w=1.2, h=0.76)
    control_panel(root, (1.2, -1.12, 1.15))
    return root


EXTRA_PREVIEWS = {"hopper": {"target": (-1.55, 0, 3.05), "cam": (-0.6, -1.6, 4.6), "lens": 35, "res": (900, 700)}}
