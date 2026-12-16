"""Tio potatisar med olika form: Potato0..Potato9, alla i samma GLB.

Varje potatis är ca 22 cm lång (radie ca 0,11, samma som spelets potatis),
med origo i mitten. Formen varierar: rund, avlång, njurformad, platt, knölig.
Små gropar ("ögon") och fläckar ligger i vertexfärgerna, så att spelet kan
byta materialets färg (smutsig, tvättad, skalad) och ändå behålla detaljerna.
Alla delar ett material "PotatoSkin": klona det om bara vissa ska ändras.
Låg upplösning (642 punkter var) så att hundratals kan synas samtidigt.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector, noise

from lib import _finish, empty, material

NAME = "potatoes"
PREVIEW = {"target": (0, 0.06, 0.05), "cam": (0.0, -1.5, 1.45), "lens": 46}

# (längd, bredd, höjd, böj, knölighet) per potatis
SHAPES = [
    (1.15, 0.95, 0.85, 0.0, 0.10),   # rund
    (1.55, 0.85, 0.75, 0.0, 0.08),   # avlång
    (1.45, 0.9, 0.78, 0.25, 0.10),   # njurformad
    (1.3, 1.05, 0.62, 0.05, 0.09),   # platt
    (1.25, 0.95, 0.85, 0.0, 0.22),   # knölig
    (1.7, 0.75, 0.7, 0.15, 0.08),    # lång och smal
    (1.05, 1.0, 0.9, 0.0, 0.12),     # nästan klot
    (1.4, 0.95, 0.8, -0.2, 0.14),    # böjd åt andra hållet
    (1.35, 1.0, 0.7, 0.1, 0.18),     # bred och ojämn
    (1.2, 0.85, 0.8, 0.0, 0.16),     # liten och knölig
]


def potato(i, shape, mat):
    rnd = random.Random(100 + i)
    lx, ly, lz, bend, bump = shape
    me = bpy.data.meshes.new(f"Potato{i}")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)  # 642 punkter
    seed = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), rnd.uniform(0, 50)))
    eyes = [Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized() for _ in range(rnd.randint(4, 7))]
    shade = {}
    for v in bm.verts:
        n = v.co.normalized()
        # mjuka knölar
        d = 1 + bump * noise.noise(n * 1.6 + seed) + 0.03 * noise.noise(n * 5 + seed)
        dark = 0.0
        for e in eyes:
            t = n.dot(e)
            if t > 0.97:                       # grop runt ögat
                k = (t - 0.97) / 0.03
                d -= 0.06 * k
                dark = max(dark, k)
        p = n * d
        p = Vector((p.x * lx, p.y * ly, p.z * lz))
        p.y += bend * (1 - (p.x / lx) ** 2) * 0.6   # böj som en njure
        v.co = p * 0.11 / (1.1 * lx ** 0.6)   # avlånga blir inte mycket längre än ca 26 cm
        speck = max(0.0, noise.noise(n * 7 + seed)) + 0.4 * max(0.0, noise.noise(n * 18 + seed))
        shade[v.index] = (dark, speck)
    bm.to_mesh(me)
    bm.free()
    # vertexfärger: ljus bas, mörka ögon och lätta fläckar (multipliceras med materialets färg)
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for vi, (dark, speck) in shade.items():
        b = 1.0 - 0.25 * speck - 0.6 * dark
        col.data[vi].color = (b, b * 0.95, b * 0.88, 1.0)
    obj = bpy.data.objects.new(f"Potato{i}", me)
    obj["potato"] = i
    return _finish(obj, mat, 0, None, smooth_angle=180)


def build():
    skin = material("PotatoSkin", 0xa8804a, rough=0.8)
    # vertexfärgen multipliceras in i Base Color
    nt = skin.node_tree
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    bsdf = nt.nodes["Principled BSDF"]
    mix.inputs["A"].default_value = bsdf.inputs["Base Color"].default_value
    nt.links.new(attr.outputs["Color"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    root = empty("Potatoes")
    for i, s in enumerate(SHAPES):
        p = potato(i, s, skin)
        p.parent = root


def preview_setup():
    for i in range(10):
        o = bpy.data.objects[f"Potato{i}"]
        o.location = ((i % 5 - 2) * 0.3, (i // 5) * 0.32 - 0.1, 0.1)
        o.rotation_euler = (0, 0, 0.3 * (i % 3 - 1))
