"""Kryddmaskin (station "krydd"): lutande tumlingstrumma i orange, en
kryddbehållare med skakränna och en färgring som visar aktuell smak.
Servicelucka med kryddmunstycke, kugghjul och drivrem.

Noder: Drum (snurrar runt sin egen axel; sitter i DrumTilt som lutar
trumman), FlavorBand (eget material "FlavorColor", byt färg efter smak),
HatchHinge, Hatch, HatchHandle, Part_nozzle, Part_gear, Part_belt.
Animationer: Run, HatchOpen.
"""
import math

from lib import box, cyl, empty, material
from machine_kit import control_panel, frame, mats, motor, service_hatch, spin

NAME = "seasoner"
STATION = "krydd"
PARTS = ["nozzle", "gear", "belt"]
PREVIEW = {"target": (0, 0, 1.7), "dist": 8.0}


def build():
    m = mats()
    orange = material("SeasonerOrange", 0xe6a11e, metal=0.3, rough=0.4)
    flavor = material("FlavorColor", 0xd9b55a, rough=0.45)
    chip = material("Chip", 0xe8b64a, rough=0.5)
    powder = material("Powder", 0xc9843a, rough=1.0)

    root = empty("Seasoner")
    root["station"] = STATION
    root["model"] = NAME
    frame(root, m["dark"], 1.35)

    tilt = empty("DrumTilt", (0, 0, 2.15), root)
    tilt.rotation_euler = (0, math.radians(6), 0)          # utloppet (+X) lägre
    drum = empty("Drum", (0, 0, 0), tilt)
    cyl("DrumShell", 0.62, 2.5, (0, 0, 0), orange, drum, axis="X", seg=40, open_wall=0.025)
    for k in range(3):
        cyl("DrumBand", 0.67, 0.12, (-0.9 + k * 0.9, 0, 0), m["steel"], drum, axis="X", seg=40)
    for i in range(6):
        a = i / 6 * 2 * math.pi
        box("Flight", (2.3, 0.03, 0.14), (0, math.cos(a) * 0.53, math.sin(a) * 0.53), m["brushed"], drum, bevel=0, rot=(-a, 0, 0))
    spin(drum, 0, 0.5)
    import random
    rnd = random.Random(6)
    for i in range(18):
        cyl("Chip", 0.05, 0.008, (rnd.uniform(-1.1, 1.1), rnd.uniform(-0.3, 0.3), -0.45 + rnd.uniform(0, 0.08)), chip, tilt, seg=10,
            bevel=0).rotation_euler = (rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), 0)
    # stödrullar under banden
    for x in (-0.9, 0.9):
        for y in (-0.45, 0.45):
            cyl("SupportWheel", 0.1, 0.1, (x, y, 1.6 - x * 0.1), m["dark"], root, axis="X", seg=16)
            box("WheelBlock", (0.16, 0.16, 0.2), (x, y, 1.47 - x * 0.1), m["dark"], root)

    # kryddbehållare med skakränna in i trumman
    hx = -0.9
    cyl("SpiceHopper", 0.45, 0.55, (hx, 0, 3.4), m["steel"], root, seg=28, r2=0.15).rotation_euler = (math.pi, 0, 0)
    band = cyl("FlavorBand", 0.465, 0.12, (hx, 0, 3.62), flavor, root, seg=28)
    band["flavor"] = "band"
    cyl("HopperLid", 0.47, 0.04, (hx, 0, 3.7), m["dark"], root, seg=28)
    cyl("Doser", 0.12, 0.2, (hx, 0, 3.03), m["motor"], root, seg=16)
    box("Tray", (0.9, 0.3, 0.04), (hx + 0.2, -0.1, 2.85), m["brushed"], root, rot=(0, math.radians(18), 0))
    for y in (-0.25, 0.05):
        box("TraySide", (0.9, 0.02, 0.08), (hx + 0.2, y, 2.88), m["brushed"], root, rot=(0, math.radians(18), 0))
    cyl("PowderPile", 0.1, 0.04, (hx + 0.35, -0.1, 2.83), powder, root, seg=12, r2=0.02)
    for x in (hx - 0.3, hx + 0.3):
        box("HopperLeg", (0.05, 0.05, 1.0), (x, 0.38, 3.2), m["dark"], root)

    # utlopp och drivning
    box("Chute", (0.5, 0.5, 0.04), (1.4, 0, 1.4), m["brushed"], root, rot=(0, math.radians(45), 0))
    motor(root, (-0.7, 1.2, 1.05))
    box("BeltGuard", (0.25, 0.2, 0.8), (-1.0, 1.15, 1.5), m["dark"], root)

    service_hatch(root, PARTS, (0.0, -1.12, 0.95), w=1.2, h=0.76)
    control_panel(root, (1.2, -1.12, 1.15))
    return root
