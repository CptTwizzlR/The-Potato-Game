"""Fritös (station "fry"): lång oljekar som bandet går in i, två
paddelhjul som trycker ned skivorna i oljan, huv med frånluft,
pump och värmeväxlare baktill. Servicelucka med värmeelement och oljepump.

Noder: Oil (oljeytan, eget material "Oil" som spelet kan ändra glöd på),
Paddles0/1 (snurrar runt Y), HatchHinge, Hatch, HatchHandle,
Part_heater, Part_pump.
Animationer: Run, HatchOpen.
"""
import math

from lib import box, cyl, empty, material
from machine_kit import control_panel, mats, service_hatch, spin

NAME = "fryer"
STATION = "fry"
PARTS = ["heater", "pump"]
PREVIEW = {"target": (0, 0, 1.6), "dist": 9.5}


def build():
    m = mats()
    body = material("FryerSteel", 0x9aa2aa, metal=0.7, rough=0.3)
    oil = material("Oil", 0xd99a2b, rough=0.12, emit=0xb0600c, emit_strength=0.8)
    chip = material("Chip", 0xe8b64a, rough=0.5)
    copper = material("Copper", 0xb86b3a, metal=0.9, rough=0.35)

    root = empty("Fryer")
    root["station"] = STATION
    root["model"] = NAME

    # karet (bandet går in i det)
    L, Wd, H = 4.2, 1.9, 1.35
    for y in (-Wd / 2, Wd / 2):
        box("TankSide", (L, 0.08, H), (0, y, H / 2 + 0.05), body, root)
    for x in (-L / 2, L / 2):
        box("TankEnd", (0.08, Wd, H - 0.55), (x, 0, H / 2 + 0.33), body, root)
    box("TankBottom", (L, Wd, 0.1), (0, 0, 0.9), body, root)
    box("Plinth", (L - 0.2, Wd - 0.2, 0.06), (0, 0, 0.03), m["dark"], root)
    box("Rim", (L + 0.1, 0.14, 0.05), (0, -Wd / 2, H + 0.06), m["steel"], root)
    box("RimBack", (L + 0.1, 0.14, 0.05), (0, Wd / 2, H + 0.06), m["steel"], root)
    o = box("Oil", (L - 0.1, Wd - 0.1, 0.02), (0, 0, H - 0.04), oil, root, bevel=0)
    o["surface"] = "oil"
    import random
    rnd = random.Random(3)
    for i in range(40):
        cyl("FloatingChip", 0.05, 0.008, (rnd.uniform(-1.9, 1.9), rnd.uniform(-0.8, 0.8), H - 0.025), chip, root, seg=10,
            bevel=0).rotation_euler = (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), 0)

    # paddelhjul
    for k, x in enumerate((-1.0, 0.8)):
        pw = empty(f"Paddles{k}", (x, 0, H + 0.2), root)
        cyl("PaddleShaft", 0.05, Wd + 0.1, (0, 0, 0), m["dark"], pw, axis="Y", seg=12)
        for i in range(6):
            a = i / 6 * 2 * math.pi
            box("Paddle", (0.06, Wd - 0.2, 0.42), (math.sin(a) * 0.2, 0, math.cos(a) * 0.2), m["brushed"], pw, bevel=0.005, rot=(0, a, 0))
        spin(pw, 1, -0.5)

    # huv med frånluft
    for x in (-L / 2 + 0.05, L / 2 - 0.05):
        for y in (-Wd / 2 + 0.05, Wd / 2 - 0.05):
            box("HoodPost", (0.08, 0.08, 1.2), (x, y, H + 0.65), body, root)
    box("Hood", (L + 0.2, Wd + 0.2, 0.45), (0, 0, H + 1.45), body, root, bevel=0.04)
    box("HoodLip", (L + 0.3, Wd + 0.3, 0.06), (0, 0, H + 1.22), m["steel"], root)
    cyl("Stack", 0.26, 1.0, (0.9, 0.2, H + 2.15), body, root, seg=24)
    cyl("StackCap", 0.36, 0.08, (0.9, 0.2, H + 2.7), m["dark"], root, seg=24)
    box("HoodLamp", (1.2, 0.08, 0.05), (-0.8, -Wd / 2 - 0.08, H + 1.3), material("HoodLight", 0xffffff, emit=0xfff4dc, emit_strength=2), root, bevel=0)

    # värmeväxlare och pump baktill
    for i in range(5):
        cyl("ExchangerTube", 0.05, 1.6, (0.4, Wd / 2 + 0.3, 0.6 + i * 0.13), copper, root, axis="X", seg=12)
    box("ExchangerFrame", (1.8, 0.2, 0.9), (0.4, Wd / 2 + 0.3, 0.85), m["dark"], root).scale = (1, 0.3, 1)
    cyl("PumpHousing", 0.2, 0.25, (-1.3, Wd / 2 + 0.35, 0.45), m["motor"], root, axis="Y", seg=24)
    cyl("Pipe", 0.05, 0.6, (-1.3, Wd / 2 + 0.2, 0.9), m["steel"], root, seg=12)

    service_hatch(root, PARTS, (1.1, -Wd / 2 - 0.06, 0.6), w=1.1, h=0.7)
    control_panel(root, (-1.4, -Wd / 2 - 0.05, 0.85))
    return root
