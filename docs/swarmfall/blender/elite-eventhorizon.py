# EVENT HORIZON (Scout, CONTROL elite): the saucer under a black hole with a turning cyan disc, a tractor beam under it
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(CTC)
saucer(M, R=.88)
for i in range(16):
    a = i * math.pi / 8; sph((math.cos(a) * .86, math.sin(a) * .86, -.01), (.035, .035, .03), M["glow"], seg=8, ring=6)
cone((0, 0, -.6), .55, .2, .8, M["halo"], v=24)                                                          # the tractor beam
for sx in (-1, 1):                                                                                        # two prongs holding the hole up
    limb((sx * .2, 0, .34), (sx * .17, 0, .66), .025, M["silver"], r1=.015, ends=False); sph((sx * .17, 0, .66), (.03, .03, .03), M["glow"], seg=8, ring=6)
VOID = mat("voidCore", 0x05030c, .15, .2)
sph((0, 0, .8), (.19, .19, .19), VOID, seg=18, ring=12); tor((0, 0, .8), .19, .012, M["hot"], rot=(math.radians(90), 0, 0), seg=32, mseg=4)
track()
o = tor((0, 0, .8), .34, .05, M["glow"], seg=36); o.scale = (1, 1, .35)
o = tor((0, 0, .8), .46, .018, M["halo"], seg=36); o.scale = (1, 1, .4)
for i in range(4):
    a = i * math.pi / 2; t = math.radians(18); x, y = math.cos(a) * .4, math.sin(a) * .4
    sph((x, y * math.cos(t), .8 + y * math.sin(t)), (.035, .035, .025), M["hot"], seg=8, ring=6)
g = track(); group("spinYn32", (0, 0, .8), g)
for o in g:
    if o.name.startswith("Torus"): o.rotation_euler[0] += math.radians(18)
finish(OUT, "scout-ct", CTC, "Event Horizon", target=(0, 0, .2), dist=4.6, base=False)
