# usage: python3 render.py SHOT START END W H SAMPLES OUTDIR [frames,comma,list]
import sys, os, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
shot, a, b, w, h, spp, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), sys.argv[7]
only = [int(x) for x in sys.argv[8].split(',')] if len(sys.argv) > 8 and sys.argv[8] else None
mod = importlib.import_module(shot)
sc = mod.build()
from common import setup_render
setup_render(sc, w, h, spp)
os.makedirs(out, exist_ok=True)
frames = only or list(range(a, b + 1))
for f in frames:
    sc.frame_set(f)
    sc.render.filepath = os.path.join(out, f'f{f:04d}.png')
    bpy.ops.render.render(write_still=True)
    print('done', f, flush=True)
