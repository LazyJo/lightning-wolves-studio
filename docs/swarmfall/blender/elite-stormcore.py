# STORM CORE (Laser, CONTROL elite): a turret holding a crackling cyan core in a spinning cage of prongs
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(CTC)
octo((0, 0, .12), .58, .24, M["dark"]); octo((0, 0, .3), .48, .14, M["white"])
for i in range(8):
    a = i * math.pi / 4; box((math.cos(a) * .55, math.sin(a) * .55, .12), (.09, .02, .06), M["glow"], rot=(0, 0, a + math.pi / 2), sub=0)
sph((0, 0, .58), (.36, .36, .26), M["white"], seg=20, ring=12)
box((0, -.18, .6), (.24, .2, .14), M["white"], bevel=.05)
for sx in (-1, 1):
    box((sx * .3, -.05, .58), (.06, .18, .09), M["silver"], bevel=.02); box((sx * .37, -.05, .58), (.01, .12, .05), M["glow"], sub=0)
# the arc emitter: a short thick barrel, three prongs at its mouth
cyl((0, -.48, .6), .11, .36, M["gun"], rot=(math.pi / 2, 0, 0), v=16); tor((0, -.6, .6), .12, .025, M["glow"], rot=(math.pi / 2, 0, 0))
for i in range(3):
    a = i * 2.094 + math.pi / 2; limb((math.cos(a) * .1, -.64, .6 + math.sin(a) * .1), (math.cos(a) * .16, -.82, .6 + math.sin(a) * .16), .022, M["silver"], r1=.012, ends=False)
track(); sph((0, -.74, .6), (.08, .08, .08), M["glow"]); group("orb", (0, -.74, .6), track())
# the core: a mast, a glowing ball, a cage that turns around it
cyl((0, .05, .9), .07, .3, M["silver"], v=12); octo((0, .05, 1.05), .14, .06, M["dark"])
sph((0, .05, 1.36), (.2, .2, .2), M["glow"], seg=18, ring=12); sph((0, .05, 1.36), (.3, .3, .3), M["halo"], seg=18, ring=12)
track()
tor((0, .05, 1.36), .36, .025, M["glow"]); tor((0, .05, 1.36), .36, .02, M["silver"], rot=(math.pi / 2, 0, 0)); tor((0, .05, 1.36), .36, .02, M["silver"], rot=(math.pi / 2, 0, math.pi / 2))
for i in range(4):
    a = i * math.pi / 2 + math.pi / 4; sph((math.cos(a) * .36, .05 + math.sin(a) * .36, 1.36), (.04, .04, .04), M["hot"])
group("spinY30", (0, .05, 1.36), track())
finish(OUT, "laser-ct", CTC, "Storm Core", target=(0, -.15, .7), dist=4.8)
