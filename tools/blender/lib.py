"""Gemensamma hjälpfunktioner för modellskripten.

Enheter: 1 Blender-enhet = 1 meter = 1 enhet i Three.js.
Blender är Z-upp, glTF-exporten vänder automatiskt till Y-upp.
Modellens framsida pekar mot -Y i Blender, vilket blir +Z i Three.js
(samma håll som spelarens kamera tittar på maskinerna från).
"""
import math
import os

import bmesh
import bpy

# ---------------------------------------------------------------- scen


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for coll in (bpy.data.actions, bpy.data.materials, bpy.data.meshes):
        for item in list(coll):
            coll.remove(item)


# ---------------------------------------------------------------- material

_mats = {}


def hex_rgb(h):
    """0xRRGGBB i sRGB till linjär RGBA (det Blender vill ha)."""
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin((h >> 16) & 255), lin((h >> 8) & 255), lin(h & 255), 1.0)


def material(name, color, metal=0.15, rough=0.55, emit=None, emit_strength=1.0, alpha=1.0):
    """PBR-material som exporteras rakt till MeshStandardMaterial i Three.js."""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = hex_rgb(color)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    if emit is not None:
        bsdf.inputs["Emission Color"].default_value = hex_rgb(emit)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha   # exporteras som alphaMode BLEND
    _mats[name] = m
    return m


# ---------------------------------------------------------------- objekt


def _link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def empty(name, loc=(0, 0, 0), parent=None):
    """Tom nod. Används som gångjärn och snurraxlar så att animationen blir enkel."""
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.2
    e.location = loc
    return _link(e, parent)


def _finish(obj, mat, bevel, parent, smooth_angle=35):
    obj.data.materials.append(mat)
    _link(obj, parent)
    if bevel:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.harden_normals = True
    # Mjuka runda ytor, skarpa kanter (lagras i meshen, ingen modifierare).
    for p in obj.data.polygons:
        p.use_smooth = True
    sharp = obj.data.attributes.new("sharp_edge", "BOOLEAN", "EDGE")
    me = obj.data
    me.update()
    bm = bmesh.new()
    bm.from_mesh(me)
    lim = math.radians(smooth_angle)
    vals = [(not e.is_manifold) or (e.calc_face_angle(0) > lim) for e in bm.edges]
    bm.free()
    for i, v in enumerate(vals):
        sharp.data[i].value = v
    return obj


def box(name, size, loc, mat, parent=None, bevel=0.02, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.rotation_euler = rot
    return _finish(obj, mat, bevel, parent)


def cyl(name, r, depth, loc, mat, parent=None, axis="Z", seg=32, r2=None, bevel=0.015, open_wall=0):
    """Cylinder (eller kon om r2 anges) längs vald axel.

    open_wall > 0 ger ett öppet rör/hink med den väggtjockleken och botten kvar.
    """
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r,
                          radius2=r if r2 is None else r2, depth=depth)
    if open_wall:
        top = [f for f in bm.faces if f.normal.z > 0.9]
        bmesh.ops.delete(bm, geom=top, context="FACES_ONLY")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.rotation_euler = {"Z": (0, 0, 0), "X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0)}[axis]
    obj = _finish(obj, mat, 0 if open_wall else bevel, parent)
    if open_wall:
        sol = obj.modifiers.new("Wall", "SOLIDIFY")
        sol.thickness = open_wall
        sol.offset = -1
    return obj


def torus(name, r, tube, loc, mat, parent=None, rot=(0, 0, 0), arc=1.0, seg=24, tseg=8):
    """Ring eller båge (arc < 1 ger en del av ringen, t.ex. ett hinkhandtag)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    n = max(3, int(seg * arc))
    rings = []
    for i in range(n + (0 if arc >= 1 else 1)):
        a = i / seg * 2 * math.pi
        c, s_ = math.cos(a), math.sin(a)
        ring = []
        for j in range(tseg):
            b = j / tseg * 2 * math.pi
            rr = r + math.cos(b) * tube
            ring.append(bm.verts.new((c * rr, s_ * rr, math.sin(b) * tube)))
        rings.append(ring)
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if arc >= 1 else [])
    for a_, b_ in pairs:
        for j in range(tseg):
            bm.faces.new((a_[j], a_[(j + 1) % tseg], b_[(j + 1) % tseg], b_[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.rotation_euler = rot
    return _finish(obj, mat, 0, parent, smooth_angle=80)


def merge(parent, name="Static", keep=()):
    """Slår ihop alla meshar under parent (utom de under noder i keep) till en mesh per material.

    Ger färre draw calls i spelet. Modifierare (bevel m.m.) bakas in först.
    """
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    skip = set()
    for k in keep:
        skip.add(k)
        skip.update(k.children_recursive)
    objs = [o for o in parent.children_recursive if o.type == "MESH" and o not in skip]
    inv = parent.matrix_world.inverted()
    groups = {}
    for o in objs:
        groups.setdefault(o.data.materials[0], []).append(o)
    for mat, group in groups.items():
        bm = bmesh.new()
        for o in group:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
            me.transform(inv @ o.matrix_world)
            if o.matrix_world.determinant() < 0:
                me.flip_normals()
            bm.from_mesh(me)
            bpy.data.meshes.remove(me)
        me = bpy.data.meshes.new(f"{name}_{mat.name}")
        bm.to_mesh(me)
        bm.free()
        me.materials.append(mat)
        ob = bpy.data.objects.new(f"{name}_{mat.name}", me)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = parent
    for o in objs:
        bpy.data.objects.remove(o)


def gear(name, teeth, r_out, r_in, width, loc, mat, parent=None, axis="Y"):
    """Kugghjul med trapetsformade kuggar. Står i XZ-planet om axis='Y'."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    pts = []
    for t in range(teeth):
        a0 = t / teeth * 2 * math.pi
        step = 2 * math.pi / teeth
        for frac, r in ((0.0, r_in), (0.18, r_out), (0.45, r_out), (0.63, r_in)):
            a = a0 + frac * step
            pts.append((math.cos(a) * r, math.sin(a) * r))
    verts = [bm.verts.new((x, y, -width / 2)) for x, y in pts]
    face = bm.faces.new(verts)
    bmesh.ops.recalc_face_normals(bm, faces=[face])
    if face.normal.z > 0:
        face.normal_flip()
    geom = bmesh.ops.extrude_face_region(bm, geom=[face])
    top = [g for g in geom["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, width), verts=top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.rotation_euler = {"Z": (0, 0, 0), "X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0)}[axis]
    return _finish(obj, mat, 0.004, parent)


# ---------------------------------------------------------------- animation


def anim(clip, obj, path, keys, index=-1, cyclic=False):
    """Lägger en animation på obj i NLA-spåret `clip`.

    keys = [(frame, värde), ...]. Alla objekt som har ett spår med samma
    namn blir EN animation i GLB-filen, t.ex. "Run" eller "HatchOpen".
    """
    obj.animation_data_create()
    act = bpy.data.actions.new(f"{clip}_{obj.name}")
    obj.animation_data.action = act
    for f, v in keys:
        if index >= 0:
            getattr(obj, path)[index] = v
            obj.keyframe_insert(path, index=index, frame=f)
        else:
            setattr(obj, path, v)
            obj.keyframe_insert(path, frame=f)
    # Linjär interpolering för loopar, mjuk för engångsrörelser.
    try:
        fcurves = act.layers[0].strips[0].channelbags[0].fcurves  # Blender 4.4+
    except (AttributeError, IndexError):
        fcurves = act.fcurves
    for fc in fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR" if cyclic else "BEZIER"
    track = obj.animation_data.nla_tracks.new()
    track.name = clip
    track.strips.new(clip, int(keys[0][0]), act)
    obj.animation_data.action = None


# ---------------------------------------------------------------- export och rendering


def export_glb(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,             # bevel m.m. bakas in
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_yup=True,
        export_extras=True,            # custom properties -> userData i Three.js
        export_cameras=False,
        export_texcoords=False,        # inga texturer, så UV behövs inte (mindre filer)
        export_lights=False,
    )


def preview(path, target=(0, 0, 1.6), dist=8.5, res=(1200, 900), frame=1, cam=None, lens=40, floor=True, lights=True, world=0.6):
    """Cycles-rendering på CPU (fungerar headless, ingen GPU behövs)."""
    from mathutils import Vector
    sc = bpy.context.scene
    sc.frame_set(frame)
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("PREVIEW_SAMPLES", 64))
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"

    wd = bpy.data.worlds.new("World")
    wd.use_nodes = True
    wd.node_tree.nodes["Background"].inputs[0].default_value = hex_rgb(0x2a2f35)
    wd.node_tree.nodes["Background"].inputs[1].default_value = world
    sc.world = wd

    temp = []
    if floor:
        temp.append(box("_Floor", (80, 80, 0.1), (0, 0, -0.05), material("_floor", 0x8a8d88, rough=0.9), bevel=0))

    def light(name, kind, loc, energy, size=3):
        ld = bpy.data.lights.new(name, kind)
        ld.energy = energy
        if kind == "AREA":
            ld.size = size
        o = bpy.data.objects.new(name, ld)
        o.location = loc
        sc.collection.objects.link(o)
        d = Vector(target) - o.location
        o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return o

    if lights:
        temp.append(light("_Key", "AREA", (-5, -6, 7), 1800, 5))
        temp.append(light("_Fill", "AREA", (6, -3, 3), 500, 4))
        temp.append(light("_Rim", "AREA", (2, 6, 6), 900, 4))

    cd = bpy.data.cameras.new("_Cam")
    cd.lens = lens
    camo = bpy.data.objects.new("_Cam", cd)
    sc.collection.objects.link(camo)
    t = Vector(target)
    camo.location = Vector(cam) if cam else t + Vector((dist * 0.62, -dist * 0.72, dist * 0.38))
    camo.rotation_euler = (t - camo.location).to_track_quat("-Z", "Y").to_euler()
    sc.camera = camo
    temp.append(camo)

    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in temp:
        bpy.data.objects.remove(o)


def sphere(name, r, loc, mat, parent=None, scale=(1, 1, 1), seg=16):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2 + 2, radius=r)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.scale = scale
    return _finish(obj, mat, 0, parent, smooth_angle=80)


def dome(name, r, loc, mat, parent=None, scale=(1, 1, 1), seg=24):
    """Halvklot (öppet nedåt), t.ex. hjälm, hatt eller hår."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.scale = scale
    return _finish(obj, mat, 0, parent, smooth_angle=80)


def arc_shell(name, r, length, a0, a1, loc, mat, parent=None, thickness=0.02, seg=24):
    """Del av ett cylinderskal längs X, från vinkel a0 till a1 (radianer, 0 = +Y, π/2 = +Z)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rows = []
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg
        y, z = math.cos(a) * r, math.sin(a) * r
        rows.append((bm.verts.new((-length / 2, y, z)), bm.verts.new((length / 2, y, z))))
    for (a, b), (c, d) in zip(rows, rows[1:]):
        bm.faces.new((a, b, d, c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj = _finish(obj, mat, 0, parent, smooth_angle=60)
    sol = obj.modifiers.new("Wall", "SOLIDIFY")
    sol.thickness = thickness
    return obj
