"""Olivgröna arbetskläder för Worker. Samma leder och mått som originalet."""
from lib import box, cyl, dome, material, sphere
from players import figure, HIP, SHOULDER

NAME = "worker_plan_b"


def build():
    olive = material("Workshop canvas", 0x647344, metal=0, rough=.92)
    seam = material("Canvas seam", 0x404c32, metal=0, rough=.9)
    cream = material("Oatmeal twill", 0xd8bd8b, metal=0, rough=.91)
    cuff = material("Leather cuff", 0x856548, metal=0, rough=.91)
    glove = material("Work glove", 0x474035, metal=0, rough=.93)
    boot = material("Brown work boot", 0x44332a, metal=0, rough=.9)
    brass = material("Old brass", 0xc98d36, metal=.28, rough=.6)
    patch = material("Workshop patch", 0xe7ca82, metal=0, rough=.84)
    cap = material("Ochre cap", 0xc99343, metal=0, rough=.87)
    cap_band = material("Cap band", 0x765034, metal=0, rough=.9)
    hair = material("Worker hair", 0x432d24, metal=0, rough=.91)

    def extras(root, head):
        # Förkläde med bröstficka, remmar och en varm verkstadspatch.
        box("CanvasBib", (.37,.05,.38), (0,.15,HIP+.36), olive, root, bevel=.022)
        box("ApronPocket", (.25,.023,.131), (0,.181,HIP+.29), seam, root, bevel=.011)
        box("PocketTop", (.24,.015,.020), (0,.197,HIP+.34), olive, root, bevel=.006)
        box("WorkshopPatch", (.077,.019,.053), (-.114,.187,HIP+.49), patch, root, bevel=.009)
        sphere("PatchPotato", .019, (-.114,.2,HIP+.49), cuff, root, scale=(1.34,.3,.76))
        for x in (-.127,.127):
            box("CanvasStrapFront", (.063,.03,.24), (x,.151,SHOULDER-.08), olive, root, bevel=.011)
            box("CanvasStrapTop", (.063,.271,.025), (x,0,SHOULDER+.031), olive, root, bevel=.01)
            cyl("ApronRivet", .014,.011, (x,.177,HIP+.46), brass, root, axis="Y", seg=12, bevel=.003)
        for x, angle in ((-.103, .43), (.103, -.43)):
            box("CanvasStrapBack", (.059,.032,.46), (x,-.154,SHOULDER-.192), olive, root,
                bevel=.01, rot=(0,angle,0))
        box("ApronTie", (.431,.318,.041), (0,0,HIP+.105), seam, root, bevel=.014)
        for arm in (c for c in root.children if c.name.startswith("Arm")):
            cyl("RolledCuff", .083,.058, (0,0,-.543), cuff, arm, seg=18, bevel=.006)

        # Mjuk, låg arbetskeps i ockra. Ansikte och huvudled sitter kvar.
        dome("Hair", .195, (0,-.023,.047), hair, head, scale=(1,1,.91))
        dome("CanvasCap", .206, (0,-.006,.095), cap, head, scale=(1,1.035,.63))
        cyl("CanvasBand", .205,.032, (0,-.006,.093), cap_band, head, seg=28, bevel=.008).scale.y = 1.04
        sphere("CapVisor", .146, (0,.137,.085), cap, head, scale=(1.19,.86,.105), seg=24)
        sphere("CapButton", .016, (0,-.009,.225), cap_band, head, scale=(1,1,.68))

    figure("worker", 0, dict(pants=olive, torso=cream, sleeve=cream, hands=glove, shoes=boot, extras=extras))
