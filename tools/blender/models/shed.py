"""Träskjulet: golv, väggar av stående bräder, sadeltak med takstolar,
ytterdörr, lastport, fönster och lamphållare.

Måtten följer PREMISES.shed i src/config.js. Origo är mitt på golvet,
framväggen (med dörren) pekar mot +Z i Three.js (-Y i Blender).
Allt som står still är hopslaget till en mesh per material.

Noder:
  Door        gångjärn i dörrens vänsterkant, rotera runt Y för att öppna
  Lamp0..n    glödlampans mitt, sätt en PointLight där
  Window0..n  fönstrets mitt (glaset är eget material "WindowGlass")
  LoadingBay  mitt på lastportens tröskel
"""
import math
import random

import bpy

from lib import box, cyl, empty, material, merge, sphere, torus

NAME = "shed"

# från PREMISES.shed
W, D, WALL_H, ROOF_H = 40.0, 9.0, 4.5, 7.5
HW, HD = W / 2, D / 2
DOOR_X = -HW + 7                     # dörrens mitt, 2 m bred och 3 m hög
BAY = (14.9 - 1.8, 14.9 + 3.2)       # lastporten i bakväggen, 3,2 m hög
STATION_X = [-14, -9.5, -5, 0.2, 5.4, 9.9, 14.9]
# fönstren sitter mellan stationerna så att skyltarna på bakväggen (y 3,35) får plats
WINDOWS = [(STATION_X[i] + STATION_X[i + 1]) / 2 for i in (0, 2, 4)]
WIN_Z, WIN_W, WIN_H = 2.8, 1.6, 1.0
# lampor (x, z i Three.js): en över varje station, en vid kontoret och två över gången.
# Glödlampan hänger på y 3,8 (wallH - 0,7). Ordningen är Lamp0..Lamp9.
LAMPS = [(x, -1.65) for x in STATION_X] + [(-17.5, 3.1), (-4, 2.9), (6, 2.9)]
LAMP_H = WALL_H - 0.7
BOARD = 0.24
T = 0.08                             # brädornas tjocklek

PREVIEW = {"target": (-8, 1.5, 2.2), "cam": (-17.5, -3.6, 2.4), "lens": 22, "floor": False, "lights": False, "world": 0.05}
EXTRA_PREVIEWS = {
    "outside": {"target": (0, 0, 3), "cam": (-30, -26, 14), "lens": 35, "floor": True, "lights": False, "world": 0.9},
}


def build():
    random.seed(7)
    tones = [material(f"Plank{i}", c, rough=0.9) for i, c in enumerate((0x8a5a32, 0x9a6a3c, 0x7c5030, 0xa37445, 0x865833))]
    floor_tones = [material(f"Floor{i}", c, rough=0.85) for i, c in enumerate((0x8f6440, 0x7e5636, 0x9a6e48))]
    beam = material("Beam", 0x4a321e, rough=0.95)
    roof = material("RoofShingle", 0x5e4128, rough=1.0)
    roof2 = material("RoofShingleDark", 0x4c3420, rough=1.0)
    frame = material("DoorFrame", 0x2a1c10, rough=1.0)
    door_m = material("DoorWood", 0x3a2616, rough=0.95)
    yellow = material("SafetyYellow", 0xf6c418, rough=0.5)
    metal = material("Iron", 0x2e3236, metal=0.7, rough=0.5)
    glass = material("WindowGlass", 0x9ec8e8, rough=0.1, emit=0x6a9cc4, emit_strength=0.6)
    enamel = material("LampEnamel", 0x2f4f3a, metal=0.3, rough=0.35)
    bulb = material("Bulb", 0xfff2c0, emit=0xffd27a, emit_strength=6)

    root = empty("Shed")
    root["premises"] = "shed"
    static = empty("ShedStatic", (0, 0, 0), root)

    # ---------------- golv: plankor längs X i förskjutna längder
    y = -HD
    row = 0
    while y < HD - 1e-6:
        w = min(0.2, HD - y)
        x = -HW - random.uniform(0, 2.5)
        while x < HW:
            ln = random.choice((2.4, 3.0, 3.6))
            x0, x1 = max(x, -HW), min(x + ln, HW)
            box("FloorBoard", (x1 - x0 - 0.01, w - 0.012, 0.04), ((x0 + x1) / 2, y + w / 2, -0.02 + random.uniform(-0.003, 0.003)),
                random.choice(floor_tones), static, bevel=0)
            x += ln
        y += w
        row += 1

    # ---------------- väggar: stående bräder med öppningar
    def wall_x(yw, holes):
        """Långvägg vid y=yw. holes = [(x0, x1, z0, z1)] där brädorna kapas."""
        x = -HW
        while x < HW - 1e-6:
            w = min(BOARD, HW - x)
            cx = x + w / 2
            segs = [(0.0, WALL_H)]
            for (h0, h1, z0, z1) in holes:
                if h0 < cx < h1:
                    new = []
                    for (a, b) in segs:
                        if z0 > a:
                            new.append((a, min(b, z0)))
                        if z1 < b:
                            new.append((max(a, z1), b))
                    segs = new
            mat = random.choice(tones)
            dy = random.uniform(-0.01, 0.01)
            for (a, b) in segs:
                if b - a > 0.01:
                    box("WallBoard", (w - 0.012, T, b - a), (cx, yw + dy, (a + b) / 2), mat, static, bevel=0.006)
            x += w

    front_holes = [(DOOR_X - 1, DOOR_X + 1, 0, 3.0)]
    back_holes = [(BAY[0], BAY[1], 0, 3.2)] + [(x - WIN_W / 2, x + WIN_W / 2, WIN_Z - WIN_H / 2, WIN_Z + WIN_H / 2) for x in WINDOWS]
    wall_x(-HD - T / 2, front_holes)
    wall_x(HD + T / 2, back_holes)

    # kortväggar med gavel ända upp till taket
    for xw in (-HW - T / 2, HW + T / 2):
        yy = -HD - T
        while yy < HD + T - 1e-6:
            w = min(BOARD, HD + T - yy)
            cy = yy + w / 2
            top = WALL_H + (ROOF_H - WALL_H) * (1 - abs(cy) / HD)
            box("GableBoard", (T, w - 0.012, top), (xw, cy, top / 2), random.choice(tones), static, bevel=0.006)
            yy += w

    # reglar: hammarband, hörnstolpar och stolpar var fjärde meter
    for yw in (-HD + 0.06, HD - 0.06):
        box("TopPlate", (W, 0.14, 0.18), (0, yw, WALL_H - 0.09), beam, static)
        box("SillPlate", (W, 0.12, 0.1), (0, yw, 0.05), beam, static)
        for x in range(int(-HW), int(HW) + 1, 4):
            xx = max(-HW + 0.07, min(HW - 0.07, x))
            if yw < 0 and DOOR_X - 1.1 < xx < DOOR_X + 1.1:
                continue
            if yw > 0 and (BAY[0] - 0.1 < xx < BAY[1] + 0.1 or any(abs(xx - wx) < WIN_W / 2 + 0.1 for wx in WINDOWS)):
                continue
            box("Stud", (0.12, 0.1, WALL_H), (xx, yw, WALL_H / 2), beam, static)

    # ---------------- tak: takstolar, nock, takbräder och takpannor utanpå
    rise = ROOF_H - WALL_H
    slope = math.hypot(HD, rise)
    ang = math.atan2(rise, HD)
    for x in range(int(-HW + 2), int(HW), 4):
        box("TieBeam", (0.18, D, 0.18), (x, 0, WALL_H - 0.1), beam, static)
        box("KingPost", (0.14, 0.14, rise), (x, 0, WALL_H + rise / 2), beam, static)
        for sgn in (-1, 1):
            box("Rafter", (0.15, slope, 0.15), (x, sgn * HD / 2, WALL_H + rise / 2 - 0.08), beam, static, rot=(-sgn * ang, 0, 0))
            box("Strut", (0.1, 0.1, math.hypot(HD / 2, rise / 2)), (x, sgn * HD / 4, WALL_H + rise / 4),
                beam, static, rot=(sgn * math.atan2(HD / 2, rise / 2), 0, 0))
    box("Ridge", (W, 0.2, 0.2), (0, 0, ROOF_H - 0.15), beam, static)
    over = 0.6
    for sgn in (-1, 1):
        # undertak av bräder (syns inifrån)
        box("RoofDeck", (W + 2 * over, slope + over, 0.04), (0, sgn * (HD + over) / 2, WALL_H + rise / 2 + 0.02 - over * math.tan(ang) / 2),
            random.choice(tones), static, bevel=0, rot=(-sgn * ang, 0, 0))
        # pannor i rader utanpå
        n = int((slope + over) / 0.32)
        for i in range(n):
            t = (i + 0.5) / n
            dist = -over + t * (slope + over)          # längs taket från takfoten
            py = sgn * (HD - dist * math.cos(ang))
            pz = WALL_H + dist * math.sin(ang) + 0.1
            box("Shingle", (W + 2 * over, 0.36, 0.05), (0, py, pz), roof if i % 2 else roof2, static, bevel=0.01,
                rot=(-sgn * (ang + 0.04), 0, 0))
    box("RidgeCap", (W + 2 * over, 0.4, 0.08), (0, 0, ROOF_H + 0.16), roof2, static, bevel=0.02)

    # ---------------- fönster med karm och spröjs
    for i, x in enumerate(WINDOWS):
        yw = HD + T / 2
        box("WindowFrameTop", (WIN_W + 0.16, 0.16, 0.08), (x, yw, WIN_Z + WIN_H / 2 + 0.04), frame, static)
        box("WindowSill", (WIN_W + 0.3, 0.26, 0.06), (x, yw - 0.06, WIN_Z - WIN_H / 2 - 0.03), frame, static)
        for dx in (-WIN_W / 2 - 0.04, WIN_W / 2 + 0.04):
            box("WindowFrameSide", (0.08, 0.16, WIN_H), (x + dx, yw, WIN_Z), frame, static)
        box("MuntinV", (0.04, 0.05, WIN_H), (x, yw, WIN_Z), frame, static, bevel=0.005)
        box("MuntinH", (WIN_W, 0.05, 0.04), (x, yw, WIN_Z), frame, static, bevel=0.005)
        box("Glass", (WIN_W, 0.01, WIN_H), (x, yw + 0.02, WIN_Z), glass, static, bevel=0)
        empty(f"Window{i}", (x, HD, WIN_Z), root)

    # ---------------- lastport
    for x in BAY:
        box("BayPost", (0.18, 0.4, 3.2), (x, HD + 0.02, 1.6), frame, static)
    box("BayHeader", (BAY[1] - BAY[0] + 0.36, 0.4, 0.18), ((BAY[0] + BAY[1]) / 2, HD + 0.02, 3.2), frame, static)
    for k in range(int((BAY[1] - BAY[0]) / 0.5)):
        box("BayStripe", (0.25, 0.3, 0.01), (BAY[0] + 0.25 + k * 0.5, HD - 0.2, 0.005), yellow if k % 2 == 0 else frame, static, bevel=0)
    empty("LoadingBay", ((BAY[0] + BAY[1]) / 2, HD, 0), root)

    # ---------------- dörrkarm och dörr (dörren är egen nod)
    for dx in (-1.06, 1.06):
        box("DoorPost", (0.12, 0.2, 3.1), (DOOR_X + dx, -HD - T / 2, 1.55), frame, static)
    box("DoorHeader", (2.24, 0.2, 0.12), (DOOR_X, -HD - T / 2, 3.06), frame, static)
    door = empty("Door", (DOOR_X - 1, -HD - T / 2, 0), root)
    door["interact"] = "door"
    for k in range(8):
        box("DoorBoard", (0.24, 0.06, 2.96), (0.13 + k * 0.248, 0, 1.5), door_m, door, bevel=0.008)
    for z in (0.4, 2.6):
        box("DoorRail", (1.9, 0.05, 0.16), (1.0, -0.055, z), door_m, door, bevel=0.01)
    box("DoorBrace", (0.14, 0.05, 2.5), (1.0, -0.055, 1.5), door_m, door, bevel=0.01, rot=(0, math.atan2(1.7, 2.2), 0))
    for z in (0.4, 2.6):
        box("Strap", (0.7, 0.07, 0.06), (0.35, -0.07, z), metal, door, bevel=0.01)
    torus("DoorRing", 0.07, 0.012, (1.75, -0.1, 1.5), metal, door, rot=(math.pi / 2, 0, 0))
    cyl("DoorKnob", 0.03, 0.06, (1.75, -0.08, 1.58), metal, door, axis="Y", seg=12)
    torus("DoorRingIn", 0.07, 0.012, (1.75, 0.1, 1.5), metal, door, rot=(math.pi / 2, 0, 0))

    # ---------------- lampor i taket
    for i, (x, tz) in enumerate(LAMPS):
        y = -tz                                  # Three.js z -> Blender -y
        cord_top = WALL_H - 0.2
        z = LAMP_H + 0.05
        box("Hook", (0.06, 0.06, 0.1), (x, y, cord_top + 0.05), metal, static, bevel=0.01)
        cyl("Cord", 0.01, cord_top - z - 0.12, (x, y, (cord_top + z + 0.12) / 2), metal, static, seg=6, bevel=0)
        cyl("LampShade", 0.26, 0.2, (x, y, z + 0.02), enamel, static, seg=28, r2=0.06, bevel=0, open_wall=0.008)
        sphere("LampBulb", 0.07, (x, y, LAMP_H), bulb, static, scale=(1, 1, 1.25))
        empty(f"Lamp{i}", (x, y, LAMP_H), root)

    merge(static, "Shed")
    return root


def preview_setup():
    """Lampor och lite dagsljus genom fönstren, bara för bilden."""
    for i, (x, tz) in enumerate(LAMPS):
        ld = bpy.data.lights.new(f"_Bulb{i}", "POINT")
        ld.energy = 450
        ld.color = (1.0, 0.85, 0.62)
        ld.shadow_soft_size = 0.1
        o = bpy.data.objects.new(f"_Bulb{i}", ld)
        o.location = (x, -tz, LAMP_H - 0.15)
        bpy.context.scene.collection.objects.link(o)
    sun = bpy.data.lights.new("_Sun", "SUN")
    sun.energy = 4
    o = bpy.data.objects.new("_Sun", sun)
    o.rotation_euler = (math.radians(50), 0, math.radians(-25))
    bpy.context.scene.collection.objects.link(o)
