"""Potatistvätt (station "in"): matartratt, tvättrumma, spolrör,
transportband ut och en växellåda med lucka där kugghjulet kan bytas.

Noder som spelkoden kan leta upp med getObjectByName():
  Drum          snurrar runt X (Three.js X) när maskinen går
  Gear          kugghjulet som går sönder och byts (Next 4 reservdelar)
  GearDrive     drivhjulet bredvid
  HatchHinge    luckans gångjärn, roterar runt Y i Three.js
  Hatch         själva luckan
  HatchHandle   tom nod vid handtaget, bra plats för "Hold E"-prompten
  GearSlot      tom nod där kugghjulet sitter, för att visa ett nytt hjul
  BeltRoller0/1 bandets rullar
  Belt          bandytan (scrolla texturen i spelet om du vill)

Animationer i GLB-filen:
  Run        2 s loop: rumma, kugghjul och bandrullar snurrar
  HatchOpen  0,75 s: luckan svänger upp 110 grader
"""
import math
import random

from lib import anim, box, cyl, empty, gear, material, sphere

NAME = "washer"
PREVIEW = {"target": (0.7, 0, 2.5), "dist": 10.5}


def build():
    random.seed(4)
    green = material("WasherGreen", 0x3d8a5a, metal=0.35, rough=0.45)
    steel = material("Steel", 0xc3cad1, metal=0.85, rough=0.3)
    brushed = material("SteelBrushed", 0xa9b1b8, metal=0.8, rough=0.45)
    dark = material("Dark", 0x2e3236, rough=0.7)
    rubber = material("Rubber", 0x1c1e21, rough=0.85)
    yellow = material("SafetyYellow", 0xf6c418, rough=0.5)
    brass = material("GearBrass", 0xc8902e, metal=0.9, rough=0.35)
    potato = material("Potato", 0xc9a063, rough=0.8)
    water = material("Water", 0x6fb7e0, metal=0.0, rough=0.05)
    red = material("ButtonRed", 0xd13a2f, rough=0.4, emit=0xd13a2f, emit_strength=0.8)
    greenlight = material("ButtonGreen", 0x3ec46d, rough=0.4, emit=0x3ec46d, emit_strength=1.5)

    root = empty("Washer")
    root["station"] = "in"
    root["model"] = NAME

    # ---------------- ram
    for x in (-1.2, 1.2):
        for y in (-1.05, 1.05):
            box("Leg", (0.14, 0.14, 2.2), (x, y, 1.1), green, root)
            box("Foot", (0.3, 0.3, 0.05), (x, y, 0.025), dark, root)
    for y in (-1.05, 1.05):
        box("RailTop", (2.54, 0.14, 0.14), (0, y, 2.2), green, root)
        box("RailLow", (2.54, 0.1, 0.1), (0, y, 0.6), green, root)
    for x in (-1.2, 1.2):
        box("RailSide", (0.14, 2.24, 0.14), (x, 0, 2.2), green, root)

    # tråg under rumman som fångar vattnet
    box("Trough", (2.3, 1.7, 0.45), (0, 0, 2.45), brushed, root)
    box("TroughWater", (2.2, 1.6, 0.02), (0, 0, 2.64), water, root, bevel=0)

    # ---------------- rumma
    drum = empty("Drum", (0, 0, 3.15), root)
    cyl("DrumShell", 0.78, 2.4, (0, 0, 0), steel, drum, axis="X", seg=40)
    for i in range(10):
        a = i / 10 * 2 * math.pi
        box("DrumRib", (2.42, 0.07, 0.1), (0, math.cos(a) * 0.79, math.sin(a) * 0.79), brushed, drum,
            bevel=0.01, rot=(-a, 0, 0))
    for x in (-1.22, 1.22):
        cyl("DrumRing", 0.85, 0.1, (x, 0, 0), dark, drum, axis="X", seg=40)
    cyl("DrumAxle", 0.08, 2.9, (0, 0, 0), dark, drum, axis="X", seg=16)
    for x in (-1.38, 1.38):
        box("Bearing", (0.18, 0.3, 0.75), (x, 0, 2.72), dark, root)

    # ---------------- spolrör
    cyl("SprayPipe", 0.06, 1.6, (0.45, -0.35, 4.05), steel, root, axis="X", seg=16)
    for i in range(4):
        cyl("Nozzle", 0.035, 0.12, (-0.2 + i * 0.4, -0.35, 3.97), dark, root, seg=10)
    cyl("SprayRiser", 0.06, 1.0, (1.25, -0.35, 3.55), steel, root, seg=16)
    cyl("Valve", 0.1, 0.12, (1.25, -0.35, 3.3), material("ValveBlue", 0x2f5f9e, rough=0.4), root, axis="Y", seg=20)

    # ---------------- matartratt med potatis
    box("HopperChute", (0.7, 0.9, 0.5), (-0.75, 0, 4.15), green, root)
    cyl("Hopper", 0.95, 0.9, (-0.75, 0, 4.85), green, root, seg=4, r2=0.45, bevel=0.02).rotation_euler = (math.pi, 0, math.pi / 4)
    for i in range(30):
        sphere("Potato", 0.11, (-0.75 + random.uniform(-0.45, 0.45), random.uniform(-0.45, 0.45), 5.25 + random.uniform(0, 0.2)),
               potato, root, scale=(1.2, 0.9, 0.85)).rotation_euler = (random.uniform(0, 3), random.uniform(0, 3), random.uniform(0, 3))

    # ---------------- transportband ut åt +X
    belt_len, belt_z, x0 = 2.2, 0.91, 1.35  # bandytan på ca 1,0 m, samma som spelets band
    bx = x0 + belt_len / 2
    for y in (-0.42, 0.42):
        box("BeltSide", (belt_len + 0.2, 0.06, 0.22), (bx, y, belt_z), dark, root)
    belt = box("Belt", (belt_len, 0.78, 0.06), (bx, 0, belt_z + 0.06), rubber, root, bevel=0.01)
    belt["scroll"] = "x"
    for i in range(7):
        box("BeltCleat", (0.04, 0.74, 0.05), (x0 + 0.15 + i * 0.32, 0, belt_z + 0.115), rubber, root, bevel=0.005)
    for i, x in enumerate((x0, x0 + belt_len)):
        r = empty(f"BeltRoller{i}", (x, 0, belt_z + 0.03), root)
        cyl("RollerBody", 0.07, 0.84, (0, 0, 0), steel, r, axis="Y", seg=20)
        box("RollerMark", (0.02, 0.86, 0.02), (0, 0, 0.065), dark, r, bevel=0)
    for x in (x0 + 0.15, x0 + belt_len - 0.1):
        for y in (-0.42, 0.42):
            box("BeltLeg", (0.08, 0.08, belt_z - 0.1), (x, y, (belt_z - 0.1) / 2), dark, root)
    for (x, y) in ((x0 + 0.5, 0.1), (x0 + 1.2, -0.15), (x0 + 1.6, 0.2)):
        sphere("PotatoClean", 0.11, (x, y, belt_z + 0.19), material("PotatoClean", 0xe0c08a, rough=0.6), root,
               scale=(1.2, 0.9, 0.85))
    # ränna från rumman ner till bandet
    box("Chute", (1.45, 0.7, 0.05), (1.05, 0, 1.6), brushed, root, rot=(0, math.radians(52), 0))
    for y in (-0.36, 0.36):
        box("ChuteSide", (1.45, 0.04, 0.16), (1.05, y, 1.66), brushed, root, rot=(0, math.radians(52), 0))

    # ---------------- växellåda med lucka (framsidan = -Y)
    gb_x, gb_y, gb_z = -0.45, -1.32, 1.35
    gb_w, gb_d, gb_h = 1.1, 0.5, 0.95
    # låda med öppen framsida: bak, sidor, topp, botten
    box("GearboxBack", (gb_w, 0.05, gb_h), (gb_x, gb_y + gb_d / 2, gb_z), green, root)
    for dx in (-gb_w / 2, gb_w / 2):
        box("GearboxSide", (0.05, gb_d, gb_h), (gb_x + dx, gb_y, gb_z), green, root)
    for dz in (-gb_h / 2, gb_h / 2):
        box("GearboxLid", (gb_w, gb_d, 0.05), (gb_x, gb_y, gb_z + dz), green, root)
    box("GearboxInside", (gb_w - 0.1, 0.02, gb_h - 0.1), (gb_x, gb_y + gb_d / 2 - 0.035, gb_z), dark, root, bevel=0)
    # kåpa för kedjan upp till rumman
    box("ChainCover", (0.3, 0.3, 1.55), (-1.35, -0.55, 2.6), green, root)
    box("ChainCoverLow", (0.85, 0.3, 0.3), (-1.0, -0.95, 1.75), green, root)
    # motor på baksidan av lådan
    cyl("Motor", 0.22, 0.55, (gb_x + 0.2, gb_y + gb_d / 2 + 0.3, gb_z - 0.1), material("MotorBlue", 0x2f5f9e, metal=0.4, rough=0.4),
        root, axis="Y", seg=28)
    for i in range(8):
        a = i / 8 * 2 * math.pi
        box("MotorFin", (0.03, 0.5, 0.05), (gb_x + 0.2 + math.cos(a) * 0.22, gb_y + gb_d / 2 + 0.3, gb_z - 0.1 + math.sin(a) * 0.22),
            dark, root, bevel=0, rot=(0, -a, 0))

    gy = gb_y + 0.02
    slot = empty("GearSlot", (gb_x + 0.15, gy, gb_z + 0.05), root)
    slot["part"] = "gear"
    g1 = gear("Gear", 16, 0.34, 0.29, 0.08, (0, 0, 0), brass, slot)
    g1["part"] = "gear"
    cyl("GearHub", 0.08, 0.14, (0, -0.02, 0), dark, slot, axis="Y", seg=16)
    drive = empty("GearDrive", (gb_x - 0.33, gy, gb_z - 0.13), root)
    gear("GearDriveTeeth", 10, 0.225, 0.18, 0.08, (0, 0, 0), steel, drive)
    cyl("GearDriveHub", 0.06, 0.14, (0, -0.02, 0), dark, drive, axis="Y", seg=16)
    drive.rotation_euler = (0, math.radians(9), 0)  # så att kuggarna griper i varandra

    # luckan: gångjärn på vänsterkanten, luckan sticker ut åt +X
    hinge = empty("HatchHinge", (gb_x - gb_w / 2, gb_y - gb_d / 2 - 0.03, gb_z), root)
    hatch = box("Hatch", (gb_w, 0.04, gb_h), (gb_w / 2, 0, 0), yellow, hinge, bevel=0.012)
    hatch["interact"] = "hatch"
    for i in range(4):
        box("HatchStripe", (0.08, 0.01, gb_h * 0.9), (0.15 + i * 0.2, -0.025, 0), rubber, hinge, bevel=0,
            rot=(0, math.radians(30), 0)).scale = (1, 1, 0.38)
    for dz in (-0.3, 0.3):
        cyl("HingeKnuckle", 0.03, 0.18, (0, 0, dz), dark, hinge, seg=12)
    handle_x = gb_w - 0.12
    box("HatchHandleBar", (0.05, 0.05, 0.32), (handle_x, -0.08, 0), dark, hinge, bevel=0.01)
    for dz in (-0.14, 0.14):
        box("HatchHandleFoot", (0.05, 0.07, 0.04), (handle_x, -0.045, dz), dark, hinge, bevel=0.005)
    empty("HatchHandle", (handle_x, -0.12, 0), hinge)
    box("HatchLabel", (0.4, 0.01, 0.12), (0.5, -0.025, 0.36), material("Label", 0xf2f2ee, rough=0.6), hinge, bevel=0)

    # ---------------- kontrollpanel på höger frambén
    box("Panel", (0.4, 0.12, 0.5), (1.2, -1.15, 1.45), dark, root)
    cyl("BtnStart", 0.05, 0.05, (1.12, -1.22, 1.55), greenlight, root, axis="Y", seg=16)
    cyl("BtnStop", 0.05, 0.05, (1.28, -1.22, 1.55), red, root, axis="Y", seg=16)
    cyl("Gauge", 0.08, 0.03, (1.2, -1.22, 1.33), material("Gauge", 0xf2f2ee, rough=0.3), root, axis="Y", seg=20)

    # ---------------- animationer (24 bilder/s)
    anim("Run", drum, "rotation_euler", [(1, 0.0), (49, 2 * math.pi)], index=0, cyclic=True)
    anim("Run", slot, "rotation_euler", [(1, 0.0), (49, -2 * math.pi)], index=1, cyclic=True)
    anim("Run", drive, "rotation_euler", [(1, math.radians(9)), (49, math.radians(9) + 2 * math.pi * 1.6)], index=1, cyclic=True)
    for i in range(2):
        r = root.children_recursive and next(o for o in root.children if o.name == f"BeltRoller{i}")
        anim("Run", r, "rotation_euler", [(1, 0.0), (49, 2 * math.pi * 3)], index=1, cyclic=True)
    anim("HatchOpen", hinge, "rotation_euler", [(1, 0.0), (19, math.radians(-110))], index=2)
    return root
