# DISRUPTOR (Drones, CONTROL elite): a drone core with a cyan eye, a big radar dish turning on top, an emitter ring round its base
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(CTC)
octo((0, 0, .1), .66, .2, M["dark"]); octo((0, 0, .24), .56, .1, M["white"])
for i in range(8):
    a = i * math.pi / 4; box((math.cos(a) * .63, math.sin(a) * .63, .1), (.1, .02, .05), M["glow"], rot=(0, 0, a + math.pi / 2), sub=0)
tor((0, 0, .32), .6, .03, M["glow"], seg=36)
for i in range(6):                                                                                       # emitter pylons
    a = i * math.pi / 3 + math.pi / 6; cyl((math.cos(a) * .6, math.sin(a) * .6, .4), .035, .18, M["silver"], v=8); sph((math.cos(a) * .6, math.sin(a) * .6, .5), (.045, .045, .045), M["glow"], seg=8, ring=6)
cyl((0, 0, .38), .2, .2, M["gun"], v=16)
sph((0, 0, .7), (.33, .33, .3), M["white"], seg=24, ring=14)
for sx in (-1, 1): box((sx * .33, 0, .7), (.05, .16, .12), M["silver"], bevel=.02)
sph((0, -.29, .7), (.14, .07, .14), M["gun"]); sph((0, -.33, .7), (.1, .05, .1), M["glow"]); sph((0, -.37, .7), (.04, .02, .04), M["hot"])
cyl((0, 0, 1.05), .055, .3, M["silver"], v=10)
track()
octo((0, 0, 1.2), .1, .08, M["dark"])
from mathutils import Matrix
T = Matrix.Translation((0, -.05, 1.25)) @ Matrix.Rotation(math.radians(35), 4, "X"); W = lambda v: tuple(T @ Vector(v))
d = lathe("dish", [(0, 0), (.12, .005), (.26, .03), (.38, .08), (.48, .15), (.5, .17), (.47, .17), (.36, .105), (.25, .06), (.11, .04), (0, .035)], M["white"], seg=28)
d.matrix_world = T
F = W((0, 0, .44))
for i in range(3):
    a = i * 2.094 + math.pi / 2; limb(W((math.cos(a) * .45, math.sin(a) * .45, .15)), F, .014, M["silver"], ends=False)
o = tor(W((0, 0, .17)), .49, .02, M["glow"], seg=32); o.rotation_euler = (math.radians(35), 0, 0)
sph(F, (.06, .06, .06), M["hot"], seg=10, ring=7); sph(F, (.1, .1, .1), M["halo"], seg=10, ring=7)
group("spinY24", (0, 0, 1.2), track())
finish(OUT, "drones-ct", CTC, "Disruptor", target=(0, 0, .75), dist=5.0)
