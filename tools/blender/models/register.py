"""Kassaapparaten på lanthandelsdisken (Ottos önskemål 2026-12-16): en antik kassaapparat i mässing.

Träkassett med kassalåda längst ned, mässingskropp med svängda sidostycken och ciselerade
rankor, trappstegsformat tangentbord med elfenbensknappar på stift, ett visningsfönster
åt båda håll och en välvd krona med flaggan "SALE" som hoppar upp. Vev på höger sida.

Framsidan (tangenterna, där spelaren står) är -Y i Blender, alltså +Z i Three.js.
Origo är mitt under foten, som ställs på diskskivan.

Noder:
- Drawer: kassalådan, glider ut mot spelaren (+Z i spelet). Står i origo.
- Flag: flaggan bakom kronan, hoppar upp längs +Y i spelet.
- Crank: vevens nav på höger sida (+X), roterar runt X.
- WindowFront / WindowBack: visningsglasen (material "RegGlass"). Spelet lägger beloppet
  som textur framför dem, framsidan mot +Z och baksidan mot -Z.
- Body: allt annat, sammanslaget per material.
"""
import math

import bmesh
import bpy

from lib import box, cyl, empty, material, merge, sphere, torus, _finish

NAME = "register"
PREVIEW = {"target": (0, 0, 0.33), "dist": 1.75, "res": (1000, 900)}
EXTRA_PREVIEWS = {"back": {"target": (0, 0, 0.33), "cam": (-0.9, 1.25, 0.95), "res": (1000, 900)}}

CAB_H = 0.13       # träkassettens höjd (kassalådan sitter i den)
W, D = 0.5, 0.44   # fotens bredd (X) och djup (Y)


def prism(name, pts, x0, x1, mat, parent=None, bevel=0.004):
    """Platta med valfri kontur i YZ-planet, utdragen längs X från x0 till x1."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    a = [bm.verts.new((x0, y, z)) for y, z in pts]
    b = [bm.verts.new((x1, y, z)) for y, z in pts]
    bm.faces.new(a)
    bm.faces.new(list(reversed(b)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return _finish(bpy.data.objects.new(name, me), mat, bevel, parent)


def cheek_outline():
    """Sidostyckets siluett (Y, Z): låg fram vid tangenterna, svänger upp till ett högt valv bak."""
    pts = [(-0.225, CAB_H), (-0.225, 0.2)]
    for i in range(1, 9):  # sluttningen längs tangentbordet, lätt konkav
        t = i / 8
        pts.append((-0.225 + 0.2 * t, 0.2 + 0.13 * t + 0.03 * math.sin(math.pi * t)))
    for i in range(1, 7):  # S-svängen upp mot displayhuset
        t = i / 6
        pts.append((-0.025 + 0.04 * t, 0.33 + 0.12 * (1 - math.cos(math.pi * t)) / 2))
    for i in range(1, 9):  # rundad rygg
        a = math.pi / 2 * i / 8
        pts.append((0.015 + 0.21 * math.sin(a) * 0.95, 0.45 - 0.07 * (1 - math.cos(a))))
    pts.append((0.225, 0.3))
    pts.append((0.225, CAB_H))
    return pts


def build():
    brass = material("RegBrass", 0xd2a24c, metal=0.9, rough=0.28)
    brass_dk = material("RegBrassDark", 0x8a6424, metal=0.85, rough=0.45)
    nickel = material("RegNickel", 0xcfd2d0, metal=0.95, rough=0.2)
    wood = material("RegWood", 0x6b3e1f, rough=0.45)
    wood_dk = material("RegWoodDark", 0x3f2412, rough=0.55)
    felt = material("RegFelt", 0x24452e, rough=0.95)
    ivory = material("RegIvory", 0xf2ead4, rough=0.35)
    ink = material("RegInk", 0x1b1612, rough=0.5)
    glass = material("RegGlass", 0x14110c, rough=0.1)
    red = material("RegFlagRed", 0xb32d22, rough=0.5)
    coin = material("RegCoin", 0xe0b85a, metal=0.95, rough=0.3)
    silver = material("RegSilver", 0xc8c8c4, metal=0.95, rough=0.3)

    root = empty("Register")

    # ---------------- träkassetten med öppning för lådan
    cab = empty("Cabinet", parent=root)
    box("CabBottom", (W, D, 0.02), (0, 0, 0.01), wood_dk, cab, bevel=0.004)
    box("CabTop", (W + 0.02, D + 0.02, 0.025), (0, 0, CAB_H - 0.0125), wood, cab, bevel=0.008)
    for s in (-1, 1):
        box("CabSide", (0.025, D, CAB_H - 0.03), (s * (W / 2 - 0.0125), 0, CAB_H / 2), wood, cab, bevel=0.005)
        box("CabSideInlay", (0.004, D - 0.08, CAB_H - 0.07), (s * (W / 2 + 0.001), 0, CAB_H / 2), wood_dk, cab, bevel=0)
    box("CabBack", (W, 0.025, CAB_H - 0.03), (0, D / 2 - 0.0125, CAB_H / 2), wood, cab, bevel=0.005)
    # mässingslister runt kassetten och fyra kulfötter
    box("TrimFront", (W + 0.03, 0.012, 0.014), (0, -D / 2 - 0.006, CAB_H - 0.004), brass, cab, bevel=0.003)
    box("TrimBottom", (W + 0.03, D + 0.03, 0.012), (0, 0, 0.016), brass_dk, cab, bevel=0.003)
    for sx in (-1, 1):
        for sy in (-1, 1):
            sphere("Foot", 0.016, (sx * (W / 2 - 0.02), sy * (D / 2 - 0.02), 0.008), brass, cab, seg=12)

    # ---------------- kassalådan (glider ut mot -Y, spelarens håll)
    dr = empty("Drawer", parent=root)
    dw, dd, dz0, dh = W - 0.06, D - 0.05, 0.022, CAB_H - 0.05
    box("DrawerFront", (dw + 0.02, 0.022, dh + 0.012), (0, -D / 2 + 0.008, dz0 + dh / 2), wood, dr, bevel=0.006)
    box("DrawerPanel", (dw - 0.1, 0.004, dh - 0.035), (0, -D / 2 - 0.004, dz0 + dh / 2), wood_dk, dr, bevel=0.002)
    box("DrawerFloor", (dw, dd - 0.02, 0.008), (0, 0.01, dz0 + 0.004), felt, dr, bevel=0)
    for s in (-1, 1):
        box("DrawerWall", (0.01, dd - 0.02, dh - 0.02), (s * (dw / 2 - 0.005), 0.01, dz0 + dh / 2 - 0.01), wood_dk, dr, bevel=0.002)
    box("DrawerRear", (dw, 0.01, dh - 0.02), (0, dd / 2, dz0 + dh / 2 - 0.01), wood_dk, dr, bevel=0.002)
    # fack för sedlar bak och mynt fram
    box("DividerLong", (dw - 0.02, 0.008, dh - 0.03), (0, -0.03, dz0 + dh / 2 - 0.015), wood_dk, dr, bevel=0.002)
    for i in range(1, 5):
        x = -dw / 2 + dw * i / 5
        box("DividerCoin", (0.008, 0.15, dh - 0.035), (x, -0.11, dz0 + dh / 2 - 0.018), wood_dk, dr, bevel=0.002)
    # mynthögar i facken
    mats = (coin, silver, coin, silver, coin)
    for i in range(5):
        x = -dw / 2 + dw * (i + 0.5) / 5
        for k in range(2 + i % 3):
            cyl("Coin", 0.026 - i * 0.002, 0.006, (x + (k % 2) * 0.004, -0.11 + (k % 2) * 0.01, dz0 + 0.011 + k * 0.006),
                mats[i], dr, seg=16, bevel=0.001)
    # sedelbuntar bak
    note = material("RegNote", 0x7e9d6a, rough=0.85)
    for i, x in enumerate((-0.14, 0.0, 0.14)):
        box("Notes", (0.11, 0.15, 0.012 + 0.006 * i), (x, 0.08, dz0 + 0.012 + 0.003 * i), note, dr, bevel=0.001,
            rot=(0, 0, 0.05 * (i - 1)))
    # knopp i mässing och ett litet nyckelhål
    sphere("DrawerKnob", 0.018, (0, -D / 2 - 0.022, dz0 + dh / 2 + 0.005), brass, dr, scale=(1.4, 1, 1), seg=14)
    cyl("KnobStem", 0.007, 0.02, (0, -D / 2 - 0.008, dz0 + dh / 2 + 0.005), brass, dr, axis="Y", seg=10, bevel=0)
    box("Keyhole", (0.006, 0.004, 0.014), (0.11, -D / 2 - 0.006, dz0 + dh / 2), ink, dr, bevel=0)
    cyl("KeyholePlate", 0.013, 0.003, (0.11, -D / 2 - 0.0045, dz0 + dh / 2), brass, dr, axis="Y", seg=14, bevel=0)

    # ---------------- mässingskroppen
    body = empty("BodyParts", parent=root)
    cheek = cheek_outline()
    for s in (-1, 1):
        x0 = s * (W / 2 - 0.028)
        prism("Cheek", cheek, min(x0, x0 + s * 0.026), max(x0, x0 + s * 0.026), brass, body, bevel=0.006)
        # ciselerade rankor på utsidan: två spiraler och en rosett
        xo = s * (W / 2 + 0.0)
        for (cy, cz, r) in ((-0.13, 0.205, 0.028), (0.09, 0.3, 0.05), (0.09, 0.3, 0.03), (-0.04, 0.215, 0.018)):
            torus("Scroll", r, 0.0045, (xo, cy, cz), brass_dk, body, rot=(0, math.pi / 2, 0), seg=28, tseg=6)
        sphere("Rosette", 0.012, (xo, 0.09, 0.3), brass, body, seg=12)
        torus("ScrollArc", 0.07, 0.004, (xo, 0.09, 0.3), brass_dk, body, rot=(0, math.pi / 2, math.pi * 0.55), arc=0.45, seg=40, tseg=6)
        box("CheekBand", (0.004, 0.43, 0.01), (xo, 0, CAB_H + 0.018), brass_dk, body, bevel=0)
    inner = W - 0.056
    # sluttande däck för tangenterna och rygg
    deck = [(-0.215, CAB_H), (-0.215, 0.19)]
    for i in range(1, 9):
        t = i / 8
        deck.append((-0.215 + 0.2 * t, 0.19 + 0.13 * t + 0.03 * math.sin(math.pi * t)))
    deck += [(0.2, 0.32), (0.2, CAB_H)]
    prism("Deck", deck, -inner / 2, inner / 2, brass_dk, body, bevel=0)
    box("Tower", (inner, 0.2, 0.17), (0, 0.11, 0.37), brass, body, bevel=0.01)
    box("TowerPanel", (inner - 0.08, 0.004, 0.11), (0, 0.211, 0.36), brass_dk, body, bevel=0.002)
    box("TowerFrieze", (inner + 0.01, 0.21, 0.014), (0, 0.11, 0.29), brass_dk, body, bevel=0.003)
    # bakpanelen mot kunderna: en emaljskylt
    plaque = material("RegPlaque", 0x7a1f1a, rough=0.4)
    box("Plaque", (0.24, 0.004, 0.06), (0, 0.215, 0.36), plaque, body, bevel=0.002)
    # namnskylt mot spelaren, mellan tangenterna och displayen
    box("FrontPlaque", (0.3, 0.004, 0.045), (0, 0.008, 0.415), plaque, body, bevel=0.002)
    box("FrontPlaqueRim", (0.31, 0.003, 0.055), (0, 0.0095, 0.415), brass_dk, body, bevel=0.002)
    torus("PlaqueRim", 0.034, 0.003, (-0.12, 0.217, 0.36), brass, body, rot=(math.pi / 2, 0, 0), seg=20, tseg=6)
    torus("PlaqueRim", 0.034, 0.003, (0.12, 0.217, 0.36), brass, body, rot=(math.pi / 2, 0, 0), seg=20, tseg=6)

    # ---------------- tangentbordet: fyra rader i trappsteg, fem tangenter per rad
    for r in range(4):
        t = (r + 0.5) / 4.3
        y = -0.2 + 0.19 * t
        zdeck = 0.19 + 0.13 * t + 0.03 * math.sin(math.pi * t)
        box("KeyRail", (inner - 0.03, 0.012, 0.012), (0, y + 0.018, zdeck + 0.004), brass, body, bevel=0.003)
        for c in range(5):
            x = -0.16 + c * 0.08
            stem = 0.04 + r * 0.006
            cyl("KeyStem", 0.004, stem, (x, y, zdeck + stem / 2), nickel, body, seg=8, bevel=0)
            cz = zdeck + stem
            cyl("KeyCap", 0.024, 0.008, (x, y, cz), ivory, body, seg=24, bevel=0.003)
            torus("KeyRim", 0.024, 0.0028, (x, y, cz), nickel, body, seg=24, tseg=6)
            # ett tryckt streck i mitten av knappen, som en siffra
            box("KeyMark", (0.003 + 0.004 * ((r + c) % 3 == 0), 0.012, 0.0015), (x, y, cz + 0.0045), ink, body, bevel=0)

    # ---------------- displayhuset ovanpå tornet, med fönster åt båda håll
    dz = 0.5
    box("DisplayHouse", (0.42, 0.17, 0.11), (0, 0.1, dz), brass, body, bevel=0.012)
    box("DisplayCap", (0.45, 0.19, 0.016), (0, 0.1, dz + 0.062), brass_dk, body, bevel=0.005)
    box("DisplayBase", (0.45, 0.19, 0.016), (0, 0.1, dz - 0.058), brass_dk, body, bevel=0.005)
    for s in (-1, 1):
        y = 0.1 + s * 0.086
        for zz in (dz - 0.036, dz + 0.036):
            box("WindowFrameH", (0.36, 0.008, 0.01), (0, y, zz), brass_dk, body, bevel=0.002)
        for xx in (-0.175, 0.175):
            box("WindowFrameV", (0.01, 0.008, 0.082), (xx, y, dz), brass_dk, body, bevel=0.002)
        sphere("WindowStud", 0.008, (-0.195, y + s * 0.003, dz), brass, body, seg=10)
        sphere("WindowStud", 0.008, (0.195, y + s * 0.003, dz), brass, body, seg=10)
    wf = empty("WindowFront", (0, 0.1 - 0.0855, dz), root)
    box("GlassFront", (0.34, 0.004, 0.062), (0, 0, 0), glass, wf, bevel=0)
    wb = empty("WindowBack", (0, 0.1 + 0.0855, dz), root)
    box("GlassBack", (0.34, 0.004, 0.062), (0, 0, 0), glass, wb, bevel=0)

    # ---------------- kronan: ett välvt mässingsvalv med kula, flaggan hoppar upp inuti
    cz0 = dz + 0.07
    torus("Crest", 0.16, 0.011, (0, 0.1, cz0), brass, body, rot=(math.pi / 2, 0, 0), arc=0.5, seg=40, tseg=10)
    torus("CrestInner", 0.125, 0.005, (0, 0.1, cz0), brass_dk, body, rot=(math.pi / 2, 0, 0), arc=0.5, seg=36, tseg=6)
    for i in range(1, 6):  # ekrar mellan valvbågarna
        a = math.pi * i / 6
        mx, mz = math.cos(a) * 0.1425, math.sin(a) * 0.1425
        box("CrestSpoke", (0.035, 0.006, 0.006), (mx, 0.1, cz0 + mz), brass_dk, body, bevel=0, rot=(0, -a, 0))
    sphere("Finial", 0.022, (0, 0.1, cz0 + 0.185), brass, body, seg=16)
    cyl("FinialNeck", 0.009, 0.02, (0, 0.1, cz0 + 0.165), brass, body, seg=12, bevel=0)
    for s in (-1, 1):
        sphere("CrestEnd", 0.016, (s * 0.16, 0.1, cz0 + 0.004), brass, body, seg=12)
    # urnor på hörnen av displayhuset
    for s in (-1, 1):
        cyl("Urn", 0.014, 0.03, (s * 0.205, 0.1, dz + 0.085), brass, body, seg=14, r2=0.008, bevel=0.002)
        sphere("UrnTop", 0.011, (s * 0.205, 0.1, dz + 0.106), brass, body, seg=10)

    # ---------------- flaggan (bakom valvet, nere i displayhuset tills den hoppar upp)
    fl = empty("Flag", (0, 0.1, cz0 - 0.032), root)
    box("FlagPlate", (0.2, 0.006, 0.075), (0, 0, 0), red, fl, bevel=0.004)
    box("FlagRim", (0.206, 0.004, 0.081), (0, 0, 0), brass, fl, bevel=0.002)
    cyl("FlagPost", 0.004, 0.08, (0, 0, -0.07), nickel, fl, seg=8, bevel=0)

    # ---------------- veven på höger sida
    cx = W / 2 + 0.012
    hub_z, hub_y = 0.235, 0.05
    cyl("CrankBoss", 0.032, 0.012, (cx, hub_y, hub_z), brass_dk, body, axis="X", seg=24, bevel=0.003)
    ck = empty("Crank", (cx + 0.006, hub_y, hub_z), root)
    cyl("CrankHub", 0.022, 0.03, (0.015, 0, 0), brass, ck, axis="X", seg=20, bevel=0.004)
    box("CrankArm", (0.012, 0.018, 0.13), (0.032, 0, -0.06), brass, ck, bevel=0.004)
    sphere("CrankElbow", 0.012, (0.032, 0, -0.125), brass, ck, seg=12)
    cyl("CrankHandle", 0.011, 0.06, (0.062, 0, -0.125), wood_dk, ck, axis="X", seg=14, r2=0.013, bevel=0.003)
    sphere("CrankTip", 0.012, (0.093, 0, -0.125), brass, ck, seg=12)

    # färre draw calls: en mesh per material i varje rörlig del
    merge(cab, "Cabinet")
    merge(body, "Body")
    merge(dr, "DrawerMesh")
    merge(ck, "CrankMesh")
    merge(fl, "FlagMesh")
