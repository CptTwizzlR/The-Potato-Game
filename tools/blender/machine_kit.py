"""Byggklossar för stationsmaskinerna: ram, servicelucka med reservdelar och delarna själva.

Gemensamma regler för alla maskiner (Blender-koordinater, Z upp):
  - Linjen går längs X. Bandet (0,7 m brett, ovansida 0,81 m) passerar genom
    maskinen, så området |y| < 0,5 och z < 1,1 hålls fritt utom vid ändarna.
  - Framsidan är -Y (blir +Z i Three.js, där spelaren står).
  - Maxhöjd 4,0 m: i skjulet sitter bindbjälkarna på 4,3 m och lamporna på 3,8 m
    ungefär 1,3 m framför linjen.
  - Serviceluckan sitter på framsidan. Bakom den finns en nod Part_<id> per reservdel
    i STATIONS[].parts, var och en med eget material "Part_<id>" så att spelet kan
    färga den trasiga delen röd utan att andra delar påverkas.
"""
import math

from lib import anim, box, cyl, empty, gear, material, sphere, torus


def mats():
    return {
        "steel": material("Steel", 0xc3cad1, metal=0.85, rough=0.3),
        "brushed": material("SteelBrushed", 0xa9b1b8, metal=0.8, rough=0.45),
        "dark": material("Dark", 0x2e3236, rough=0.7),
        "rubber": material("Rubber", 0x1c1e21, rough=0.85),
        "yellow": material("SafetyYellow", 0xf6c418, rough=0.5),
        "hatch": material("HatchGrey", 0x6b7178, metal=0.6, rough=0.4),
        "label": material("Label", 0xf2f2ee, rough=0.6),
        "red": material("ButtonRed", 0xd13a2f, rough=0.4, emit=0xd13a2f, emit_strength=0.8),
        "green": material("ButtonGreen", 0x3ec46d, rough=0.4, emit=0x3ec46d, emit_strength=1.5),
        "motor": material("MotorBlue", 0x2f5f9e, metal=0.4, rough=0.4),
    }


def frame(root, paint, h, w=2.4, d=2.1, rails=True):
    """Fyra ben och överliggare. Benen står utanför bandet (|y| = d/2)."""
    m = mats()
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2):
            box("Leg", (0.12, 0.12, h), (x, y, h / 2), paint, root)
            box("Foot", (0.26, 0.26, 0.04), (x, y, 0.02), m["dark"], root)
    if rails:
        for y in (-d / 2, d / 2):
            box("RailTop", (w + 0.12, 0.12, 0.12), (0, y, h), paint, root)
        for x in (-w / 2, w / 2):
            box("RailSide", (0.12, d + 0.12, 0.12), (x, 0, h), paint, root)
        for y in (-d / 2, d / 2):
            box("RailLow", (w, 0.08, 0.08), (0, y, 0.35), paint, root)


def motor(root, loc, axis="Y", r=0.18, length=0.45):
    m = mats()
    cyl("Motor", r, length, loc, m["motor"], root, axis=axis, seg=28)
    n = 8
    for i in range(n):
        a = i / n * 2 * math.pi
        off = (math.cos(a) * r, math.sin(a) * r)
        if axis == "Y":
            p = (loc[0] + off[0], loc[1], loc[2] + off[1])
            box("MotorFin", (0.03, length * 0.9, 0.04), p, m["dark"], root, bevel=0, rot=(0, -a, 0))
        else:
            p = (loc[0], loc[1] + off[0], loc[2] + off[1])
            box("MotorFin", (length * 0.9, 0.03, 0.04), p, m["dark"], root, bevel=0, rot=(a, 0, 0))


def control_panel(root, loc):
    m = mats()
    x, y, z = loc
    box("Panel", (0.36, 0.1, 0.44), (x, y, z), m["dark"], root)
    cyl("BtnStart", 0.045, 0.05, (x - 0.08, y - 0.06, z + 0.1), m["green"], root, axis="Y", seg=16)
    cyl("BtnStop", 0.045, 0.05, (x + 0.08, y - 0.06, z + 0.1), m["red"], root, axis="Y", seg=16)
    cyl("Gauge", 0.07, 0.03, (x, y - 0.06, z - 0.08), m["label"], root, axis="Y", seg=20)


# ---------------------------------------------------------------- reservdelar

def part_mesh(pid, parent):
    """Bygger delen pid runt parent-nodens origo, ca 0,3 m stor, i XZ-planet (syns framifrån)."""
    pm = material(f"Part_{pid}", {"gear": 0xc8902e, "belt": 0x26282b, "filter": 0x8e959c, "roller": 0x7d8288,
                                  "blade": 0xd8dde2, "heater": 0xb86b3a, "pump": 0x3d6f9e, "nozzle": 0xb8bec4,
                                  "jaw": 0x9aa0a6, "tyre": 0x1c1e21}[pid], metal=0.6 if pid not in ("belt", "tyre") else 0.0,
                  rough=0.35 if pid not in ("belt", "tyre") else 0.8)
    dark = mats()["dark"]
    if pid == "gear":
        gear("GearTeeth", 14, 0.15, 0.125, 0.06, (0, 0, 0), pm, parent)
        cyl("GearHub", 0.04, 0.09, (0, 0, 0), dark, parent, axis="Y", seg=12)
    elif pid == "belt":
        for z in (-0.09, 0.09):
            box("BeltRun", (0.3, 0.05, 0.025), (0, 0, z), pm, parent, bevel=0.005)
        for x in (-0.15, 0.15):
            torus("BeltEnd", 0.09, 0.013, (x, 0, 0), pm, parent, rot=(math.pi / 2, 0, (0 if x > 0 else math.pi) + math.pi / 2), arc=0.5, seg=16, tseg=6)
            cyl("Pulley", 0.075, 0.07, (x, 0.0, 0), dark, parent, axis="Y", seg=16)
    elif pid == "filter":
        box("FilterFrame", (0.3, 0.05, 0.24), (0, 0, 0), pm, parent, bevel=0.01)
        for i in range(5):
            box("FilterMeshV", (0.012, 0.055, 0.2), (-0.1 + i * 0.05, -0.002, 0), dark, parent, bevel=0)
        for i in range(4):
            box("FilterMeshH", (0.26, 0.055, 0.012), (0, -0.002, -0.075 + i * 0.05), dark, parent, bevel=0)
    elif pid == "roller":
        cyl("RollerCore", 0.07, 0.34, (0, 0, 0), pm, parent, axis="X", seg=20)
        for i in range(6):
            cyl("RollerRidge", 0.078, 0.02, (-0.13 + i * 0.052, 0, 0), dark, parent, axis="X", seg=20, bevel=0)
    elif pid == "blade":
        box("BladeBar", (0.3, 0.04, 0.04), (0, 0, -0.08), dark, parent, bevel=0.005)
        for i in range(3):
            box("Blade", (0.06, 0.01, 0.2), (-0.1 + i * 0.1, -0.02, 0.03), pm, parent, bevel=0.002, rot=(0, 0.25, 0))
    elif pid == "heater":
        for i in range(4):
            cyl("HeaterTube", 0.018, 0.26, (-0.1 + i * 0.066, 0, 0), pm, parent, seg=10, bevel=0)
        for i in range(2):
            torus("HeaterBend", 0.033, 0.018, (-0.067 + i * 0.133, 0, 0.13), pm, parent, rot=(math.pi / 2, 0, 0), arc=0.5, seg=12, tseg=6)
        box("HeaterHead", (0.28, 0.06, 0.05), (0, 0, -0.14), dark, parent, bevel=0.008)
    elif pid == "pump":
        cyl("PumpBody", 0.1, 0.1, (0, 0, 0), pm, parent, axis="Y", seg=20)
        cyl("PumpMotor", 0.07, 0.18, (0.15, 0.0, 0), dark, parent, axis="X", seg=16)
        cyl("PumpOutlet", 0.03, 0.12, (0, 0, 0.12), pm, parent, seg=10)
    elif pid == "nozzle":
        cyl("NozzleBar", 0.02, 0.3, (0, 0, 0.06), dark, parent, axis="X", seg=10)
        for i in range(3):
            cyl("NozzleTip", 0.035, 0.1, (-0.1 + i * 0.1, 0, -0.01), pm, parent, seg=12, r2=0.012)
    elif pid == "jaw":
        for z in (-0.05, 0.05):
            box("JawBar", (0.3, 0.05, 0.06), (0, 0, z), pm, parent, bevel=0.006)
            for i in range(10):
                box("JawTooth", (0.014, 0.052, 0.012), (-0.13 + i * 0.029, -0.002, z - math.copysign(0.033, z)), dark, parent, bevel=0)
    elif pid == "tyre":
        torus("Tyre", 0.1, 0.045, (0, 0, 0), pm, parent, rot=(math.pi / 2, 0, 0), seg=24, tseg=10)
        cyl("Rim", 0.07, 0.08, (0, 0, 0), material("Rim", 0xb8bec4, metal=0.8, rough=0.3), parent, axis="Y", seg=20)


def service_hatch(root, parts, loc, w=1.2, h=0.8, depth=0.28, paint=None):
    """Fack med lucka på framsidan. loc = luckans mitt på framytan (y = framsidan).

    Skapar HatchHinge (gångjärn till vänster), Hatch, HatchHandle, Part_<id> och animationen HatchOpen.
    """
    m = mats()
    paint = paint or m["hatch"]
    x, y, z = loc
    # fack med öppen framsida
    box("HatchBoxBack", (w, 0.04, h), (x, y + depth, z), paint, root)
    for dx in (-w / 2, w / 2):
        box("HatchBoxSide", (0.04, depth, h), (x + dx, y + depth / 2, z), paint, root)
    for dz in (-h / 2, h / 2):
        box("HatchBoxLid", (w, depth, 0.04), (x, y + depth / 2, z + dz), paint, root)
    box("HatchBoxInside", (w - 0.08, 0.01, h - 0.08), (x, y + depth - 0.03, z), m["dark"], root, bevel=0)
    # delarna på rad
    n = len(parts)
    for i, pid in enumerate(parts):
        px = x - w / 2 + w * (i + 0.5) / n
        slot = empty(f"Part_{pid}", (px, y + depth * 0.45, z), root)
        slot["part"] = pid
        part_mesh(pid, slot)
    # luckan
    hinge = empty("HatchHinge", (x - w / 2, y - 0.03, z), root)
    door = box("Hatch", (w, 0.04, h), (w / 2, 0, 0), m["hatch"], hinge, bevel=0.012)
    door["interact"] = "hatch"
    box("HatchWarning", (0.5, 0.01, 0.12), (w / 2, -0.025, h / 2 - 0.12), m["yellow"], hinge, bevel=0)
    for i in range(4):
        box("HatchWarnStripe", (0.03, 0.012, 0.12), (w / 2 - 0.18 + i * 0.12, -0.026, h / 2 - 0.12), m["rubber"], hinge, bevel=0,
            rot=(0, math.radians(30), 0))
    for dz in (-h / 3, h / 3):
        cyl("HingeKnuckle", 0.025, 0.14, (0, -0.01, dz), m["dark"], hinge, seg=10)
    hx = w - 0.1
    box("HatchHandleBar", (0.04, 0.04, 0.24), (hx, -0.07, 0), m["dark"], hinge, bevel=0.01)
    for dz in (-0.1, 0.1):
        box("HatchHandleFoot", (0.04, 0.06, 0.03), (hx, -0.04, dz), m["dark"], hinge, bevel=0.005)
    empty("HatchHandle", (hx, -0.11, 0), hinge)
    anim("HatchOpen", hinge, "rotation_euler", [(1, 0.0), (19, math.radians(-110))], index=2)
    return hinge


def spin(obj, axis_index, turns=1.0, frames=49):
    """Lägger till obj i Run-animationen: turns varv per loop (negativt = baklänges)."""
    start = obj.rotation_euler[axis_index]
    anim("Run", obj, "rotation_euler", [(1, start), (frames, start + 2 * math.pi * turns)], index=axis_index, cyclic=True)


def potatoes(root, mat, center, spread, n, z, r=0.11, seed=1):
    import random
    rnd = random.Random(seed)
    for _ in range(n):
        o = sphere("Potato", r, (center[0] + rnd.uniform(-spread[0], spread[0]), center[1] + rnd.uniform(-spread[1], spread[1]),
                                 z + rnd.uniform(0, 0.12)), mat, root, scale=(1.2, 0.9, 0.85))
        o.rotation_euler = (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3))


def hopper(name, r_top, r_bot, depth, loc, mat, parent, seg=4, wall=0.025):
    """Ihålig tratt: öppen upptill och nedtill, med väggtjocklek, kant och mörk hals.

    loc är trattens mitt. seg=4 ger en fyrkantig tratt, högre värden en rund.
    """
    import bmesh
    import bpy
    from lib import _finish
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=seg, radius1=r_bot, radius2=r_top, depth=depth)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    rot = math.pi / 4 if seg == 4 else 0
    obj.rotation_euler = (0, 0, rot)
    obj = _finish(obj, mat, 0, parent, smooth_angle=30 if seg == 4 else 60)
    sol = obj.modifiers.new("Wall", "SOLIDIFY")
    sol.thickness = wall
    sol.offset = 1
    x, y, z = loc
    dark = mats()["rubber"]
    # kant runt öppningen och en mörk hals i botten så att djupet syns
    rim = torus(name + "Rim", r_top, 0.025, (x, y, z + depth / 2), mat, parent,
                rot=(0, 0, rot), seg=seg if seg == 4 else 32, tseg=8)
    cyl(name + "Throat", r_bot * 0.9, 0.02, (x, y, z - depth / 2 + 0.01), dark, parent, seg=max(seg, 16), bevel=0)
    return obj
