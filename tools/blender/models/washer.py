"""Potatistvätt (station "in"): matartratt, tvättrumma, spolrör och utkast
ned på linjens band. Servicelucka fram med filter, kugghjul och drivrem.

Noder: Drum (snurrar runt X), HatchHinge, Hatch, HatchHandle,
Part_filter, Part_gear, Part_belt.
Animationer: Run (2 s loop), HatchOpen (0,75 s).
Gemensamma regler för mått och bandets fria zon står i machine_kit.py.
"""
import math

from lib import box, cyl, empty, material
from machine_kit import control_panel, frame, hopper, mats, motor, potatoes, service_hatch, spin

NAME = "washer"
STATION = "in"
PARTS = ["filter", "gear", "belt"]
PREVIEW = {"target": (0, 0, 1.7), "dist": 8.0}


def build():
    m = mats()
    green = material("WasherGreen", 0x3d8a5a, metal=0.35, rough=0.45)
    water = material("Water", 0x6fb7e0, metal=0.0, rough=0.05)
    potato = material("Potato", 0xc9a063, rough=0.8)

    root = empty("Washer")
    root["station"] = STATION
    root["model"] = NAME

    frame(root, green, 1.5)
    box("Trough", (2.3, 1.6, 0.4), (0, 0, 1.75), m["brushed"], root)
    box("TroughWater", (2.2, 1.5, 0.02), (0, 0, 1.94), water, root, bevel=0)

    drum = empty("Drum", (0, 0, 2.4), root)
    cyl("DrumShell", 0.66, 2.3, (0, 0, 0), m["steel"], drum, axis="X", seg=40)
    for i in range(10):
        a = i / 10 * 2 * math.pi
        box("DrumRib", (2.32, 0.06, 0.09), (0, math.cos(a) * 0.67, math.sin(a) * 0.67), m["brushed"], drum, bevel=0.01, rot=(-a, 0, 0))
    for x in (-1.17, 1.17):
        cyl("DrumRing", 0.72, 0.1, (x, 0, 0), m["dark"], drum, axis="X", seg=40)
    cyl("DrumAxle", 0.07, 2.75, (0, 0, 0), m["dark"], drum, axis="X", seg=16)
    for x in (-1.32, 1.32):
        box("Bearing", (0.16, 0.26, 0.55), (x, 0, 2.08), m["dark"], root)
    spin(drum, 0, 1)

    # spolrör
    cyl("SprayPipe", 0.05, 1.5, (0.4, -0.32, 3.18), m["steel"], root, axis="X", seg=16)
    for i in range(4):
        cyl("Nozzle", 0.03, 0.1, (-0.2 + i * 0.4, -0.32, 3.11), m["dark"], root, seg=10)
    cyl("SprayRiser", 0.05, 1.3, (1.15, -0.32, 2.55), m["steel"], root, seg=16)
    cyl("Valve", 0.09, 0.1, (1.15, -0.32, 2.2), material("ValveBlue", 0x2f5f9e, rough=0.4), root, axis="Y", seg=20)

    # tratt
    box("HopperChute", (0.6, 0.75, 0.3), (-0.7, 0, 3.2), green, root)
    hopper("Hopper", 0.85, 0.38, 0.6, (-0.7, 0, 3.65), green, root)
    potatoes(root, potato, (-0.7, 0), (0.2, 0.2), 9, 3.42, seed=4)       # ligger nere i tratten

    # utkast ned på bandet
    box("Chute", (0.75, 0.6, 0.04), (1.32, 0, 1.3), m["brushed"], root, rot=(0, math.radians(40), 0))
    for y in (-0.31, 0.31):
        box("ChuteSide", (0.75, 0.03, 0.14), (1.32, y, 1.35), m["brushed"], root, rot=(0, math.radians(40), 0))

    # drivning: motor bak, kedjekåpa upp till trumman
    motor(root, (-0.9, 1.3, 1.2))
    box("ChainCover", (0.26, 0.26, 1.35), (-1.32, 0.55, 1.75), green, root)
    box("ChainCoverLow", (0.5, 0.26, 0.26), (-1.12, 0.95, 1.2), green, root)

    service_hatch(root, PARTS, (-0.25, -1.18, 0.98), w=1.2, h=0.76)
    control_panel(root, (1.2, -1.12, 1.15))
    return root


# närbild ovanifrån ned i tratten
EXTRA_PREVIEWS = {"hopper": {"target": (-0.7, 0, 3.45), "cam": (0.4, -1.9, 5.3), "lens": 35, "res": (900, 700)}}
