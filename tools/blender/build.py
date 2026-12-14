"""Bygger GLB-modeller (och förhandsbilder) från skripten i models/.

Kör med Blender:
    blender -b -P tools/blender/build.py -- washer [--preview]
eller med bpy-modulen från PyPI (pip install bpy, kräver Python 3.11):
    python tools/blender/build.py washer --preview
Utan modellnamn byggs alla modeller.

GLB hamnar i public/models/<namn>.glb, bilder i docs/models/.
"""
import importlib
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path[:0] = [HERE, os.path.join(HERE, "models")]

import bpy  # noqa: E402

import lib  # noqa: E402


def pack(path):
    """Krymper GLB-filen med gltfpack (kvantiserade vertexar, KHR_mesh_quantization,
    som Three.js r128 läser utan extra avkodare). Namn, material och extras behålls.
    Hoppas över om gltfpack saknas: npm i -g gltfpack, eller sätt GLTFPACK=/sökväg."""
    exe = os.environ.get("GLTFPACK") or shutil.which("gltfpack")
    if not exe:
        print("[build] gltfpack saknas, filen packas inte")
        return
    tmp = path + ".tmp.glb"
    subprocess.run([exe, "-i", path, "-o", tmp, "-kn", "-km", "-ke"], check=True, capture_output=True)
    os.replace(tmp, path)


def main(argv):
    args = argv[argv.index("--") + 1:] if "--" in argv else argv[1:]
    want_preview = "--preview" in args
    names = [a for a in args if not a.startswith("--")]
    if not names:
        names = sorted(f[:-3] for f in os.listdir(os.path.join(HERE, "models"))
                       if f.endswith(".py") and not f.startswith("_"))
    os.makedirs(os.path.join(ROOT, "public", "models"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "docs", "models"), exist_ok=True)
    for name in names:
        mod = importlib.import_module(name)
        lib.clear_scene()
        lib._mats.clear()
        mod.build()
        out = os.path.join(ROOT, "public", "models", f"{name}.glb")
        lib.export_glb(out)
        pack(out)
        print(f"[build] {out} ({os.path.getsize(out) // 1024} KB)")
        if want_preview:
            p = getattr(mod, "PREVIEW", {})
            if hasattr(mod, "preview_setup"):
                mod.preview_setup()
            lib.preview(os.path.join(ROOT, "docs", "models", f"{name}.png"), **p)
            for suffix, extra in getattr(mod, "EXTRA_PREVIEWS", {}).items():
                lib.preview(os.path.join(ROOT, "docs", "models", f"{name}-{suffix}.png"), **extra)
            hinge = bpy.data.objects.get("HatchHinge")
            if hinge and hinge.animation_data:
                # andra bilden: luckan öppen, så man ser kugghjulet
                hinge.rotation_euler[2] = -1.92
                hinge.animation_data.nla_tracks[0].mute = True
                lib.preview(os.path.join(ROOT, "docs", "models", f"{name}-open.png"), **p)
            print(f"[build] förhandsbild klar för {name}")


if __name__ == "__main__":
    main(sys.argv)
