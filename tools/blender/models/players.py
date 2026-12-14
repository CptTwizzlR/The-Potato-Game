"""Spelarfigurer, en per klass: Worker, Manager och Farmer.

Alla tre ligger i samma GLB-fil (public/models/players.glb) som egna rotnoder
med samma namn som klassen. Spelet klonar den som spelaren valt.

Mått och leder följer spelarfiguren i src/player.js, så att gångkoden kan
rotera lederna precis som idag (rotation.x):
  Head          huvudets mitt på y 1,72
  LegL / LegR   höftled på y 0,82, x ∓0,13
  ArmL / ArmR   axelled på y 1,42, x ∓0,36
Figuren är ca 1,9 m hög och tittar mot -Z i Three.js (+Y i Blender).
userData på rotnoden: class = "worker" | "manager" | "farmer".
Lederna har userData.joint = "LegL" osv., eftersom nodnamnen får suffix
(LegL001) hos Manager och Farmer när tre figurer ligger i samma fil.
"""
import math

from lib import box, cyl, dome, empty, material, sphere, torus

NAME = "players"
PREVIEW = {"target": (0, 0, 1.0), "dist": 5.2}

HIP, SHOULDER, HEAD = 0.82, 1.42, 1.72


def figure(cls, x, outfit):
    """Gemensam kropp. outfit = dict med material och tillbehörsfunktion."""
    skin = material("Skin", 0xe2b48c, rough=0.6)
    eye = material("Eye", 0x1c1e21, rough=0.3)
    root = empty(cls.capitalize(), (x, 0, 0))
    root["class"] = cls

    # ben med skor
    for side, sx in (("L", -0.13), ("R", 0.13)):
        leg = empty(f"Leg{side}", (sx, 0, HIP), root)
        leg["joint"] = f"Leg{side}"  # namnet får suffix (.001) hos figur 2 och 3, userData.joint är alltid rent
        cyl("Thigh", 0.105, 0.72, (0, 0, -0.36), outfit["pants"], leg, seg=20)
        box("Shoe", (0.18, 0.3, 0.12), (0, 0.05, -HIP + 0.06), outfit["shoes"], leg, bevel=0.04)

    # bål och höfter
    box("Hips", (0.46, 0.28, 0.2), (0, 0, HIP + 0.04), outfit["pants"], root, bevel=0.07)
    box("Torso", (0.54, 0.3, 0.56), (0, 0, HIP + 0.38), outfit["torso"], root, bevel=0.1)
    cyl("Neck", 0.07, 0.14, (0, 0, SHOULDER + 0.12), skin, root, seg=16)

    # armar med händer
    for side, sx in (("L", -0.36), ("R", 0.36)):
        arm = empty(f"Arm{side}", (sx, 0, SHOULDER), root)
        arm["joint"] = f"Arm{side}"
        sphere("Shoulder", 0.09, (0, 0, 0), outfit["sleeve"], arm)
        cyl("Sleeve", 0.08, 0.56, (0, 0, -0.3), outfit["sleeve"], arm, seg=18)
        sphere("Hand", 0.075, (0, 0, -0.63), outfit.get("hands", skin), arm, scale=(0.9, 1, 1.15))

    # huvud
    head = empty("Head", (0, 0, HEAD), root)
    head["joint"] = "Head"
    sphere("Face", 0.19, (0, 0, 0), skin, head, seg=24, scale=(1, 1, 1.08))
    sphere("Nose", 0.035, (0, 0.19, -0.02), skin, head)
    for ex in (-0.065, 0.065):
        sphere("Eye", 0.024, (ex, 0.17, 0.04), eye, head)
        sphere("Ear", 0.045, (math.copysign(0.19, ex), 0, 0), skin, head, scale=(0.5, 1, 1.2))
    outfit["extras"](root, head)
    return root


def worker(x):
    blue = material("OverallBlue", 0x2f5f9e, rough=0.75)
    hivis = material("HiVis", 0xf6c418, rough=0.5, emit=0x6a5000, emit_strength=0.4)
    helmet = material("HardHat", 0xf6c418, metal=0.05, rough=0.35)
    glove = material("Glove", 0x4a4f55, rough=0.8)
    boot = material("Boot", 0x2a1f18, rough=0.7)
    grey = material("Grey", 0x8e959c, rough=0.7)

    def extras(root, head):
        # reflexband på bröst och ben, bröstficka och hjälm
        box("HiVisChest", (0.56, 0.32, 0.07), (0, 0, HIP + 0.42), hivis, root, bevel=0.03)
        for leg in (c for c in root.children if c.name.startswith("Leg")):
            cyl("HiVisLeg", 0.108, 0.06, (0, 0, -0.5), hivis, leg, seg=20)
        box("Pocket", (0.16, 0.02, 0.14), (0.13, 0.155, HIP + 0.55), blue, root, bevel=0.01)
        box("Pen", (0.015, 0.015, 0.08), (0.17, 0.165, HIP + 0.63), grey, root, bevel=0)
        dome("HardHat", 0.215, (0, 0, 0.06), helmet, head, scale=(1, 1.08, 0.95))
        cyl("HardHatBrim", 0.24, 0.025, (0, 0.04, 0.06), helmet, head, seg=28).scale = (1, 1.2, 1)
        box("HardHatRidge", (0.045, 0.3, 0.05), (0, 0, 0.245), helmet, head, bevel=0.015)

    return figure("worker", x, {"pants": blue, "torso": blue, "sleeve": blue, "hands": glove,
                                "shoes": boot, "extras": extras})


def manager(x):
    suit = material("SuitNavy", 0x26304a, rough=0.6)
    pants = material("SuitPants", 0x1f2738, rough=0.6)
    shirt = material("Shirt", 0xf2f2ee, rough=0.6)
    tie = material("Tie", 0xb3282d, rough=0.45)
    shoe = material("ShoeBlack", 0x141516, metal=0.1, rough=0.25)
    hair = material("HairBrown", 0x4a3222, rough=0.7)
    gold = material("Gold", 0xd4a640, metal=0.9, rough=0.3)
    glass = material("Glasses", 0x1c1e21, metal=0.6, rough=0.3)

    def extras(root, head):
        # skjortbröst, slips, slag och knappar på kavajen
        box("ShirtFront", (0.16, 0.02, 0.36), (0, 0.155, HIP + 0.46), shirt, root, bevel=0.005)
        box("TieKnot", (0.06, 0.03, 0.05), (0, 0.17, SHOULDER - 0.02), tie, root, bevel=0.01)
        box("Tie", (0.07, 0.02, 0.28), (0, 0.172, HIP + 0.43), tie, root, bevel=0.008,
            rot=(0, 0, 0))
        for sx, a in ((-0.09, -0.32), (0.09, 0.32)):
            box("Lapel", (0.06, 0.03, 0.34), (sx, 0.162, HIP + 0.44), suit, root, bevel=0.01, rot=(0, a, 0))
        for z in (HIP + 0.2, HIP + 0.3):
            cyl("Button", 0.018, 0.02, (0.03, 0.158, z), gold, root, axis="Y", seg=12)
        box("PocketSquare", (0.08, 0.02, 0.03), (-0.15, 0.16, HIP + 0.56), shirt, root, bevel=0.005)
        for arm in (c for c in root.children if c.name.startswith("Arm")):
            cyl("Cuff", 0.072, 0.04, (0, 0, -0.565), shirt, arm, seg=18)
        # sidbena: hår som kalott, lite högre på ena sidan
        # håret lutar bakåt så att pannan och ögonen syns (Ottos önskemål)
        dome("Hair", 0.2, (0, -0.02, 0.05), hair, head, scale=(1.03, 1.06, 0.95)).rotation_euler = (math.radians(30), 0, 0)
        box("HairPart", (0.16, 0.14, 0.05), (0.05, 0.03, 0.19), hair, head, bevel=0.025, rot=(math.radians(-15), 0, 0))
        for sx in (-0.17, 0.17):
            box("Sideburn", (0.04, 0.07, 0.1), (sx, 0.0, -0.0), hair, head, bevel=0.015)
        # glasögon
        lens = material("Lens", 0xdfeaf2, metal=0.0, rough=0.05, alpha=0.2)
        for ex in (-0.065, 0.065):
            torus("LensFrame", 0.042, 0.006, (ex, 0.2, 0.04), glass, head, rot=(math.pi / 2, 0, 0), seg=20, tseg=6)
            cyl("Lens", 0.04, 0.004, (ex, 0.2, 0.04), lens, head, axis="Y", seg=20, bevel=0)
        box("Bridge", (0.05, 0.01, 0.01), (0, 0.205, 0.045), glass, head, bevel=0)

    return figure("manager", x, {"pants": pants, "torso": suit, "sleeve": suit,
                                 "shoes": shoe, "extras": extras})


def farmer(x):
    denim = material("Denim", 0x3e5f8a, rough=0.85)
    plaid = material("PlaidRed", 0xb8352e, rough=0.8)
    plaid_line = material("PlaidDark", 0x5a1a17, rough=0.8)
    straw = material("Straw", 0xe2c06a, rough=0.9)
    band = material("HatBand", 0x7a3b1e, rough=0.7)
    boot = material("BootBrown", 0x5a3a22, rough=0.75)
    beard = material("Beard", 0x8a5a35, rough=0.9)
    brass = material("Brass", 0xc8902e, metal=0.85, rough=0.35)

    def extras(root, head):
        # snickarbyxor: bröstlapp och hängslen över rutig skjorta
        box("Bib", (0.32, 0.03, 0.3), (0, 0.15, HIP + 0.3), denim, root, bevel=0.015)
        box("BibPocket", (0.14, 0.02, 0.1), (0, 0.168, HIP + 0.33), denim, root, bevel=0.01)
        for sx in (-0.13, 0.13):
            box("Strap", (0.06, 0.32, 0.03), (sx, 0, SHOULDER + 0.005), denim, root, bevel=0.01)
            box("StrapFront", (0.06, 0.02, 0.22), (sx, 0.155, HIP + 0.5), denim, root, bevel=0.008)
            cyl("Clasp", 0.022, 0.02, (sx, 0.17, HIP + 0.43), brass, root, axis="Y", seg=12)
        box("Waist", (0.56, 0.31, 0.14), (0, 0, HIP + 0.13), denim, root, bevel=0.05)
        # rutor på skjortan (ärmar)
        for arm in (c for c in root.children if c.name.startswith("Arm")):
            for z in (-0.15, -0.32):
                cyl("PlaidBand", 0.083, 0.035, (0, 0, z), plaid_line, arm, seg=18)
            cyl("PlaidLine", 0.082, 0.56, (0, 0, -0.3), plaid, arm, seg=6)
        # stråhatt med band, helskägg och ett strå i munnen
        cyl("HatBrim", 0.4, 0.03, (0, 0, 0.12), straw, head, seg=36)
        cyl("HatCrown", 0.19, 0.18, (0, 0, 0.22), straw, head, seg=28, r2=0.16)
        dome("HatTop", 0.16, (0, 0, 0.31), straw, head, scale=(1, 1, 0.35))
        cyl("HatBand", 0.192, 0.05, (0, 0, 0.16), band, head, seg=28)
        sphere("Beard", 0.16, (0, 0.06, -0.08), beard, head, scale=(1.05, 0.8, 0.8))
        box("Moustache", (0.14, 0.04, 0.03), (0, 0.19, -0.035), beard, head, bevel=0.012)
        cyl("StrawStalk", 0.006, 0.22, (0.08, 0.26, -0.06), straw, head, axis="Y", seg=6).rotation_euler = (
            math.radians(80), 0, math.radians(-25))

    return figure("farmer", x, {"pants": denim, "torso": plaid, "sleeve": plaid,
                                "shoes": boot, "extras": extras})


def build():
    for f in (worker, manager, farmer):
        f(0)


def preview_setup():
    """Ställ figurerna bredvid varandra (bara för bilden, inte i GLB-filen)."""
    import bpy
    for name, x in (("Worker", -1.0), ("Manager", 0.0), ("Farmer", 1.0)):
        bpy.data.objects[name].location.x = x
        bpy.data.objects[name].rotation_euler.z = math.radians(180)  # vänd mot kameran


EXTRA_PREVIEWS = {"manager": {"target": (0, 0, 1.72), "cam": (0.45, -1.3, 1.85), "lens": 50, "res": (800, 800)}}
