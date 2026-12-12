"""Rekvisita till skjulet. En rotnod per sak, alla med origo på golvet.

Saker som står på golvet har sin mitt i origo. Saker som sitter på en vägg
har baksidan i origo och framsidan mot +Z i Three.js (-Y i Blender), höjden
är redan inbyggd. Vrid dem i spelet efter vilken vägg de sitter på
(framväggen: rotation.y = π, högra kortväggen: -π/2).

  Bucket      skurhink med vatten och en mopp som lutar åt -X/+Z
  Broom       kvast som lutar mot väggen (bakåt, -Z)
  Stool       pall med en röd termos
  JacketHook  krok på 2,0 m med en grön jacka (väggsak)
  ShelfCans   vägghylla på 1,7 m med fyra burkar (väggsak, 1,2 m bred)
  Poster      affischen "Know your potatoes", mitt på 2,2 m (väggsak)
  CrateStack  tre tomma potatislådor staplade
"""
import math
import random

import bpy

from lib import box, cyl, empty, material, merge, sphere, torus

NAME = "shed_props"
PREVIEW = {"target": (0.6, 0, 1.0), "cam": (2.0, -7.4, 2.4), "lens": 30}
LAYOUT = {"Bucket": (-3.0, 0), "Broom": (-2.0, 0.3), "Stool": (-1.0, 0), "JacketHook": (0.1, 0.6),
          "ShelfCans": (1.4, 0.6), "Poster": (2.8, 0.6), "CrateStack": (4.0, 0)}


def text_mesh(name, txt, size, loc, mat, parent, align="CENTER"):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = txt
    cu.size = size
    cu.align_x = align
    cu.extrude = 0.002
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.data.materials.append(mat)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    mo = bpy.data.objects.new(name, me)
    mo.matrix_world = ob.matrix_world
    bpy.data.objects.remove(ob)
    bpy.context.scene.collection.objects.link(mo)
    mo.parent = parent
    return mo


def build():
    random.seed(3)
    wood = material("PropWood", 0x8a5a32, rough=0.85)
    wood_light = material("CrateWood", 0xa8814f, rough=0.95)
    steel = material("PropSteel", 0x9aa0a6, metal=0.7, rough=0.35)
    dark = material("PropDark", 0x2e3236, rough=0.7)

    # ---------------- skurhink med mopp
    bucket_m = material("BucketBlue", 0x3d7fc0, rough=0.45)
    water = material("MopWater", 0x6c8fa8, metal=0.2, rough=0.08)
    mop_m = material("MopStrands", 0xe8e2cc, rough=1.0)
    b = empty("Bucket")
    cyl("BucketWall", 0.2, 0.34, (0, 0, 0.17), bucket_m, b, r2=0.16, seg=32, open_wall=0.012).rotation_euler = (math.pi, 0, 0)
    torus("BucketRim", 0.2, 0.012, (0, 0, 0.34), bucket_m, b, seg=32)
    cyl("Water", 0.185, 0.01, (0, 0, 0.25), water, b, seg=32, bevel=0)
    torus("BucketHandle", 0.2, 0.008, (0, 0, 0.34), steel, b, rot=(math.radians(70), 0, 0), arc=0.5)
    for sx in (-0.2, 0.2):
        cyl("HandleClip", 0.02, 0.03, (sx, 0, 0.32), dark, b, axis="X", seg=10)
    mop = empty("Mop", (0.04, -0.04, 0.06), b)
    mop.rotation_euler = (math.radians(-14), math.radians(-14), 0)
    cyl("MopStick", 0.016, 1.45, (0, 0, 0.8), wood, mop, seg=10)
    cyl("MopHead", 0.04, 0.06, (0, 0, 0.1), dark, mop, seg=12)
    for i in range(16):
        a = i / 16 * 2 * math.pi
        cyl("MopStrand", 0.014, 0.26, (math.cos(a) * 0.045, math.sin(a) * 0.045, -0.04), mop_m, mop, seg=6, bevel=0).rotation_euler = (
            math.sin(a) * 0.35, -math.cos(a) * 0.35, 0)
    merge(b, "Bucket")

    # ---------------- kvast
    bristle = material("Bristle", 0xc9a24a, rough=1.0)
    br = empty("Broom")
    stick = empty("BroomTilt", (0, 0, 0), br)
    stick.rotation_euler = (math.radians(10), 0, 0)
    cyl("BroomStick", 0.016, 1.4, (0, 0, 0.88), wood, stick, seg=10)
    box("BroomHead", (0.32, 0.07, 0.06), (0, 0, 0.17), wood, stick, bevel=0.01)
    for i in range(14):
        x = -0.14 + i * 0.0215
        box("BroomBristles", (0.018, 0.06, 0.15), (x, 0, 0.075), bristle, stick, bevel=0)
    merge(br, "Broom")

    # ---------------- pall med termos
    st = empty("Stool")
    cyl("StoolSeat", 0.22, 0.045, (0, 0, 0.5), wood, st, seg=28)
    for a in range(4):
        ang = a * math.pi / 2 + math.pi / 4
        box("StoolLeg", (0.04, 0.04, 0.5), (math.cos(ang) * 0.14, math.sin(ang) * 0.14, 0.25), wood, st,
            rot=(math.sin(ang) * 0.12, -math.cos(ang) * 0.12, 0))
    for a in range(4):
        ang = a * math.pi / 2
        box("StoolRung", (0.22, 0.025, 0.025), (math.cos(ang + math.pi / 4) * 0.1, math.sin(ang + math.pi / 4) * 0.1, 0.18), wood, st,
            rot=(0, 0, ang + math.pi / 4 + math.pi / 2), bevel=0.005)
    red = material("ThermosRed", 0xb03a2e, rough=0.35)
    cyl("Thermos", 0.05, 0.22, (0.03, 0, 0.635), red, st, seg=20)
    cyl("ThermosCap", 0.045, 0.06, (0.03, 0, 0.775), steel, st, seg=20)
    cyl("Cup", 0.035, 0.06, (-0.09, 0.05, 0.555), material("CupWhite", 0xf2f2ee, rough=0.4), st, seg=16, open_wall=0.004)
    merge(st, "Stool")

    # ---------------- krok med jacka (väggsak)
    jacket_m = material("JacketGreen", 0x5c6b3a, rough=1.0)
    jh = empty("JacketHook")
    box("HookPlate", (0.12, 0.02, 0.2), (0, -0.01, 2.02), wood, jh, bevel=0.005)
    cyl("Hook", 0.012, 0.1, (0, -0.06, 2.02), dark, jh, axis="Y", seg=8)
    box("JacketBody", (0.5, 0.12, 0.66), (0, -0.1, 1.62), jacket_m, jh, bevel=0.05, rot=(0, 0.05, 0))
    box("JacketCollar", (0.3, 0.1, 0.08), (0, -0.1, 1.97), jacket_m, jh, bevel=0.03)
    for sx in (-0.29, 0.29):
        box("JacketSleeve", (0.13, 0.11, 0.52), (sx, -0.1, 1.58), jacket_m, jh, bevel=0.04, rot=(0, math.copysign(0.08, sx), 0))
    for z in (1.45, 1.6, 1.75):
        cyl("JacketButton", 0.014, 0.01, (0.02, -0.165, z), dark, jh, axis="Y", seg=10)
    box("JacketPocket", (0.14, 0.01, 0.1), (-0.13, -0.163, 1.45), material("JacketDark", 0x4a5730, rough=1.0), jh, bevel=0)
    merge(jh, "JacketHook")

    # ---------------- vägghylla med burkar (väggsak)
    sh = empty("ShelfCans")
    box("Shelf", (1.2, 0.3, 0.04), (0, -0.15, 1.7), wood, sh, bevel=0.008)
    for sx in (-0.45, 0.45):
        box("ShelfBracket", (0.03, 0.22, 0.03), (sx, -0.11, 1.62), dark, sh, bevel=0, rot=(math.radians(-40), 0, 0))
        box("ShelfBracketV", (0.03, 0.02, 0.2), (sx, -0.01, 1.6), dark, sh, bevel=0)
    for i, c in enumerate((0xc0392b, 0x2f5f9e, 0xd9b55a, 0x3f8a3a)):
        h = 0.16 + (i % 2) * 0.06
        cm = material(f"Can{i}", c, metal=0.3, rough=0.45)
        cyl("Can", 0.07, h, (-0.45 + i * 0.3, -0.15, 1.72 + h / 2), cm, sh, seg=24)
        cyl("CanLid", 0.072, 0.012, (-0.45 + i * 0.3, -0.15, 1.72 + h), steel, sh, seg=24, bevel=0)
    merge(sh, "ShelfCans")

    # ---------------- affisch (väggsak)
    paper = material("PosterPaper", 0xefe3c4, rough=0.9)
    ink = material("PosterInk", 0x7a4a22, rough=0.7)
    ink2 = material("PosterInkDark", 0x3a2616, rough=0.7)
    po = empty("Poster")
    box("PosterSheet", (0.75, 0.006, 1.0), (0, -0.003, 2.2), paper, po, bevel=0)
    for (sx, sz) in ((-0.34, 2.67), (0.34, 2.67), (-0.34, 1.73), (0.34, 1.73)):
        cyl("Pin", 0.012, 0.01, (sx, -0.008, sz), red, po, axis="Y", seg=10, bevel=0)
    text_mesh("PosterTitle", "KNOW YOUR", 0.085, (0, -0.007, 2.55), ink, po)
    text_mesh("PosterTitle2", "POTATOES", 0.085, (0, -0.007, 2.45), ink, po)
    for i, (c, n) in enumerate(((0xb98a52, "Russet"), (0xd9b55a, "Yukon Gold"), (0xc8673a, "Sweet"))):
        z = 2.25 - i * 0.2
        sphere("PosterPotato", 0.06, (-0.22, -0.01, z), material(f"PosterPotato{i}", c, rough=0.8), po, scale=(1.4, 0.15, 1)).rotation_euler = (0, 0.3, 0)
        text_mesh("PosterLabel", n, 0.06, (-0.1, -0.007, z - 0.02), ink2, po, align="LEFT")
    merge(po, "Poster")

    # ---------------- staplade lådor
    cs = empty("CrateStack")
    for i in range(3):
        c = empty("Crate", (0, 0, i * 0.41), cs)
        c.rotation_euler = (0, 0, i * 0.15)
        for sz in (0.06, 0.2, 0.34):
            for sy in (-0.215, 0.215):
                box("CrateSlat", (0.6, 0.02, 0.1), (0, sy, sz), wood_light, c, bevel=0.004)
            for sx in (-0.29, 0.29):
                box("CrateSlat", (0.02, 0.43, 0.1), (sx, 0, sz), wood_light, c, bevel=0.004)
        for sx in (-0.28, 0.28):
            for sy in (-0.2, 0.2):
                box("CrateCorner", (0.04, 0.04, 0.4), (sx, sy, 0.2), wood, c, bevel=0.004)
        for k in range(5):
            box("CrateBottom", (0.1, 0.42, 0.015), (-0.24 + k * 0.12, 0, 0.012), wood_light, c, bevel=0)
    merge(cs, "CrateStack")


def preview_setup():
    for name, (x, y) in LAYOUT.items():
        bpy.data.objects[name].location = (x, y, 0)
    # en vägg bakom väggsakerna
    box("_Wall", (8, 0.1, 3.2), (0.5, 0.65, 1.6), material("_wall", 0x9a6a3c, rough=0.9), bevel=0)
