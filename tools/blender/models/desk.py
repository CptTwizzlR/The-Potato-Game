"""Kontorshörnans skrivbord med dator (Ottos önskemål 2026-12-14).

Ett gammalt träskrivbord med lådhurts, en beige CRT-dator med grön skärm, tangentbord,
mus på musmatta, skrivbordslampa, pappershög, kaffemugg och en pennburk. Stolen är en
egen nod så att spelet kan ställa den åt sidan (spelaren står där stolen annars skulle stå).

Framsidan (där man sitter) är -Y i Blender, alltså +Z i Three.js.
Skrivbordsskivans ovansida ligger på 0,89 m, samma som det procedurella bordet.

Noder: Desk (sammanslagen), Screen (skärmglaset, eget material "CrtScreen" som spelet
kan ge en textur), Lamp (lampan, egen nod för ljuset), Chair (sammanslagen).
"""
import math

from lib import box, cyl, empty, material, merge, sphere, torus

NAME = "desk"
PREVIEW = {"target": (0, 0, 0.8), "dist": 3.6}

TOP = 0.89   # skivans ovansida
W, D = 1.8, 0.8


def build():
    wood = material("DeskWood", 0x8a5a34, rough=0.55)
    wood_dark = material("DeskWoodDark", 0x5e3b22, rough=0.6)
    brass = material("Brass", 0xc9a24a, metal=0.9, rough=0.3)
    beige = material("CrtBeige", 0xd9cfb4, rough=0.45)
    beige_dk = material("CrtBeigeDark", 0xb5ab90, rough=0.5)
    bezel = material("CrtBezel", 0x2a2b26, rough=0.6)
    screen = material("CrtScreen", 0x0a1a10, rough=0.15, emit=0x33ff88, emit_strength=1.2)
    led = material("PowerLed", 0x3ec46d, emit=0x3ec46d, emit_strength=3)
    key = material("Keycap", 0xe9e2cc, rough=0.5)
    pad = material("MousePad", 0x1f3a5c, rough=0.9)
    paper = material("Paper", 0xf3f0e6, rough=0.9)
    mug = material("MugRed", 0xb8352b, rough=0.35)
    coffee = material("Coffee", 0x2b170b, rough=0.1)
    lamp_g = material("LampGreen", 0x1f5a3a, metal=0.5, rough=0.35)
    bulb = material("Bulb", 0xfff2c0, emit=0xffe6a0, emit_strength=4)
    dark = material("Dark", 0x2e3236, rough=0.7)
    fabric = material("ChairFabric", 0x3b4652, rough=0.95)
    chrome = material("Chrome", 0xd8dde2, metal=0.95, rough=0.15)

    # ---------------- skrivbordet
    d = empty("Desk")
    box("Top", (W, D, 0.045), (0, 0, TOP - 0.0225), wood, d, bevel=0.012)
    box("TopEdge", (W + 0.01, D + 0.01, 0.02), (0, 0, TOP - 0.055), wood_dark, d, bevel=0.006)
    # lådhurts till vänster (sett från stolen) med tre lådor
    px = -W / 2 + 0.25
    box("Pedestal", (0.46, D - 0.06, TOP - 0.07), (px, 0.01, (TOP - 0.07) / 2), wood, d, bevel=0.01)
    for i, (h, z) in enumerate(((0.16, 0.73), (0.22, 0.52), (0.3, 0.24))):
        box("Drawer", (0.42, 0.02, h - 0.02), (px, -D / 2 + 0.035, z), wood_dark, d, bevel=0.008)
        box("Pull", (0.12, 0.025, 0.018), (px, -D / 2 + 0.01, z + h * 0.18), brass, d, bevel=0.005)
    # högra sidan: en gavel och en rygg (modesty panel)
    box("SidePanel", (0.04, D - 0.06, TOP - 0.07), (W / 2 - 0.04, 0.01, (TOP - 0.07) / 2), wood, d, bevel=0.008)
    box("Back", (W - 0.2, 0.025, 0.45), (0.02, D / 2 - 0.06, TOP - 0.3), wood_dark, d, bevel=0.006)
    box("Foot", (0.08, D - 0.06, 0.03), (W / 2 - 0.04, 0.01, 0.015), wood_dark, d, bevel=0.006)
    # tunn mittlåda under skivan
    box("CenterDrawer", (0.6, 0.02, 0.08), (0.25, -D / 2 + 0.04, TOP - 0.1), wood_dark, d, bevel=0.006)
    box("CenterPull", (0.1, 0.02, 0.015), (0.25, -D / 2 + 0.025, TOP - 0.1), brass, d, bevel=0.004)

    # ---------------- datorn: låda, skärm, tangentbord, mus
    cx, cy = 0.05, 0.12
    box("CaseBase", (0.48, 0.42, 0.13), (cx, cy, TOP + 0.065), beige, d, bevel=0.015)
    box("FloppySlot", (0.15, 0.01, 0.012), (cx + 0.1, cy - 0.212, TOP + 0.08), bezel, d, bevel=0.002)
    box("PowerLed", (0.015, 0.01, 0.01), (cx - 0.18, cy - 0.212, TOP + 0.08), led, d, bevel=0)
    for k in range(4):
        box("Vent", (0.006, 0.01, 0.06), (cx - 0.03 + k * 0.02, cy - 0.212, TOP + 0.065), beige_dk, d, bevel=0)
    mz = TOP + 0.13
    box("Neck", (0.18, 0.16, 0.04), (cx, cy + 0.02, mz + 0.02), beige_dk, d, bevel=0.01)
    # CRT: bred front, smal bakdel som en avhuggen pyramid
    box("CrtFront", (0.46, 0.12, 0.38), (cx, cy - 0.06, mz + 0.24), beige, d, bevel=0.025)
    cyl("CrtTube", 0.13, 0.26, (cx, cy + 0.13, mz + 0.235), beige, d, axis="Y", seg=4, r2=0.25, bevel=0.02).rotation_euler = (
        math.pi / 2, math.pi / 4, 0)
    box("Bezel", (0.38, 0.012, 0.3), (cx, cy - 0.121, mz + 0.25), bezel, d, bevel=0.01)
    box("Brand", (0.06, 0.006, 0.012), (cx - 0.16, cy - 0.124, mz + 0.075), brass, d, bevel=0)
    box("Knob", (0.02, 0.008, 0.02), (cx + 0.18, cy - 0.124, mz + 0.075), beige_dk, d, bevel=0.003)
    sc = empty("Screen", (cx, cy - 0.129, mz + 0.25), None)
    box("ScreenGlass", (0.33, 0.006, 0.25), (0, 0, 0), screen, sc, bevel=0.012)
    # tangentbord med fem rader tangenter
    kb = (cx, -0.2)
    box("Keyboard", (0.46, 0.17, 0.025), (kb[0], kb[1], TOP + 0.0125), beige, d, bevel=0.006).rotation_euler = (
        math.radians(-4), 0, 0)
    for r in range(5):
        n = 14 if r < 4 else 1
        for c in range(n):
            w = 0.022 if r < 4 else 0.2
            x = kb[0] - 0.19 + c * 0.0275 + (r % 2) * 0.006 if r < 4 else kb[0]
            box("Key", (w, 0.022, 0.012), (x, kb[1] + 0.055 - r * 0.027, TOP + 0.031 - r * 0.002), key, d, bevel=0.003)
    # musmatta och mus med sladd
    box("MousePad", (0.22, 0.18, 0.004), (0.45, -0.18, TOP + 0.002), pad, d, bevel=0.002)
    sphere("Mouse", 0.035, (0.45, -0.18, TOP + 0.016), beige, d, scale=(0.85, 1.4, 0.55))
    cyl("Cable", 0.004, 0.28, (0.45, -0.02, TOP + 0.006), dark, d, axis="Y", seg=6, bevel=0)

    # ---------------- papper, mugg, pennor
    for i in range(6):
        box("Paper", (0.21, 0.297, 0.003), (-0.55 + i * 0.004, -0.05 + i * 0.003, TOP + 0.002 + i * 0.004), paper, d,
            bevel=0).rotation_euler = (0, 0, math.radians(8 - i * 3))
    box("Clipboard", (0.23, 0.32, 0.008), (-0.6, 0.22, TOP + 0.004), wood_dark, d, bevel=0.003).rotation_euler = (
        0, 0, math.radians(-12))
    box("ClipPaper", (0.21, 0.27, 0.003), (-0.6, 0.21, TOP + 0.01), paper, d, bevel=0).rotation_euler = (0, 0, math.radians(-12))
    box("Clip", (0.08, 0.03, 0.015), (-0.6 - 0.03, 0.36, TOP + 0.016), chrome, d, bevel=0.003).rotation_euler = (0, 0, math.radians(-12))
    cyl("Mug", 0.04, 0.095, (0.68, 0.12, TOP + 0.0475), mug, d, seg=24, open_wall=0.006)
    cyl("CoffeeTop", 0.035, 0.004, (0.68, 0.12, TOP + 0.08), coffee, d, seg=24, bevel=0)
    torus("MugHandle", 0.03, 0.008, (0.725, 0.12, TOP + 0.05), mug, d, rot=(math.pi / 2, 0, 0), arc=0.55, seg=20)
    cyl("PenCup", 0.035, 0.1, (-0.33, 0.28, TOP + 0.05), dark, d, seg=20, open_wall=0.004)
    for i, (a, col) in enumerate(((0.15, mug), (-0.12, lamp_g), (0.05, brass))):
        cyl("Pen", 0.005, 0.15, (-0.33 + math.sin(a) * 0.02, 0.28, TOP + 0.1), col, d, seg=6, bevel=0).rotation_euler = (
            a, a * 0.7, 0)

    # ---------------- skrivbordslampa (bankirlampa) i hörnet
    lp = empty("Lamp", (0.72, 0.3, TOP), d)
    cyl("LampBase", 0.07, 0.025, (0, 0, 0.0125), brass, lp, seg=24)
    cyl("LampStem", 0.01, 0.3, (0, 0, 0.16), brass, lp, seg=10, bevel=0)
    box("LampShade", (0.26, 0.1, 0.06), (-0.06, -0.02, 0.32), lamp_g, lp, bevel=0.025)
    cyl("LampBulb", 0.016, 0.2, (-0.06, -0.02, 0.285), bulb, lp, axis="X", seg=10, bevel=0)

    merge(d, "Desk", keep=(lp,))
    merge(lp, "Lamp")

    # ---------------- kontorsstol (egen nod)
    ch = empty("Chair", (0, -0.75, 0))
    for k in range(5):
        a = k / 5 * 2 * math.pi
        arm = box("StarArm", (0.3, 0.04, 0.03), (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.08), dark, ch, bevel=0.01)
        arm.rotation_euler = (0, 0, a)
        sphere("Caster", 0.025, (math.cos(a) * 0.3, math.sin(a) * 0.3, 0.03), dark, ch)
    cyl("GasLift", 0.025, 0.32, (0, 0, 0.25), chrome, ch, seg=16)
    box("Seat", (0.48, 0.46, 0.08), (0, 0, 0.46), fabric, ch, bevel=0.035)
    box("SeatPan", (0.36, 0.34, 0.03), (0, 0, 0.41), dark, ch, bevel=0.01)
    box("BackPost", (0.05, 0.03, 0.32), (0, 0.22, 0.62), dark, ch, bevel=0.01)
    box("Backrest", (0.44, 0.07, 0.4), (0, 0.25, 0.9), fabric, ch, bevel=0.035).rotation_euler = (math.radians(-8), 0, 0)
    for sx in (-0.27, 0.27):
        box("ArmPost", (0.03, 0.03, 0.2), (sx, 0, 0.56), dark, ch, bevel=0.008)
        box("ArmPad", (0.06, 0.26, 0.03), (sx, -0.02, 0.67), dark, ch, bevel=0.012)
    merge(ch, "Chair")

    # samla allt under en rot så att spelet kan flytta hela hörnan
    root = empty("DeskSet")
    root["model"] = NAME
    for o in (d, sc, ch):
        o.parent = root
