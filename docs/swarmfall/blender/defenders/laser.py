# LASER TURRET after Jo's sheet: a stepped pedestal with white armoured feet, a column, a white gun housing with a big barrel.
# usage: python laser.py <state 0|f1|f2|f3|c1|c2|c3> <outdir>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dcommon import *
ST = sys.argv[-2]; OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats()
fp = int(ST[1]) if ST[0] == "f" else 0; ct = int(ST[1]) if ST[0] == "c" else 0
Z = math.radians; rx = (math.pi / 2, 0, 0)
LT = M["o"] if fp else M["b"]                     # the path's light colour (base = cyan)
big = 1.14 if (fp == 3 or ct == 3) else 1.
def S(*v): return tuple(t * big for t in v)

# the pedestal: a dark octagon, four white armoured feet, light slots
cyl(S(0, 0, .07), .5 * big, .14 * big, M["gun"], v=8, bevel=.02)
cyl(S(0, 0, .17), .4 * big, .08 * big, M["black"], v=8, r2=.36 * big)
for i in range(4):
    a = i * math.pi / 2 + math.pi / 4; c, s_ = math.cos(a), math.sin(a)
    box(S(c * .38, s_ * .38, .13), S(.1, .14, .11), M["armor"], top=(.6, .7), bevel=.03, rot=(0, 0, a + math.pi / 2))
    box(S(c * .47, s_ * .47, .06), S(.05, .1, .05), M["plate"], bevel=.015, rot=(0, 0, a + math.pi / 2))
for i in range(8):
    a = i * math.pi / 4; box(S(math.cos(a) * .44, math.sin(a) * .44, .1), S(.012, .07, .02), LT, bevel=.004, rot=(0, 0, a))
# the column: tapered, white side panels, lights up its front
box(S(0, 0, .38), S(.15, .15, .17), M["gun"], top=(.8, .8), bevel=.03)
for i in range(4):
    a = i * math.pi / 2; box(S(math.cos(a) * .14, math.sin(a) * .14, .36), S(.03, .08, .12), M["armor"], top=(1, .7), bevel=.015, rot=(0, 0, a))
for k in range(2 + fp + ct):
    box(S(0, -.155, .3 + k * .07), S(.035, .006, .018), LT, bevel=.004)
cyl(S(0, 0, .58), .12 * big, .06 * big, M["black"], v=16)
# the yoke and the gun housing (white, rounded), side panels with light strips, a lens on the back
box(S(0, .02, .66), S(.13, .14, .05), M["gun"], bevel=.02)
hw, hl, hh = (.2, .3, .15) if not (fp == 3 or ct == 3) else (.22, .34, .17)
box(S(0, 0, .82), S(hw, hl, hh), M["armor"], top=(.9, .95), bevel=.06, seg=3)
box(S(0, 0, .97), S(hw * .55, hl * .7, .02), M["plate"], bevel=.012)                                  # top plate
for sx in (-1, 1):
    box(S(sx * (hw + .015), -.02, .82), S(.02, hl * .75, hh * .6), M["gun"], bevel=.012)
    box(S(sx * (hw + .036), -.02, .85), S(.004, hl * .5, .015), LT, bevel=.003)
    box(S(sx * (hw + .036), -.02, .79), S(.004, hl * .3, .012), LT, bevel=.003)
cyl(S(0, hl + .01, .82), .09 * big, .04 * big, M["gun"], rot=rx, v=20)                                  # the back lens
cyl(S(0, hl + .03, .82), .07 * big, .01, M["red"] if fp == 3 else LT, rot=rx, v=20)
if fp == 3:   # LANCE: a big glowing red rear core
    cyl(S(0, hl + .06, .82), .15 * big, .08 * big, M["gun"], rot=rx, v=24); cyl(S(0, hl + .1, .82), .12 * big, .01, M["red"], rot=rx, v=24)
    tor(S(0, hl + .1, .82), .13 * big, .012, M["hot"], rot=rx, seg=24)
# the barrel: a dark collar, the tube, path parts, the emitter
bl = .42 + fp * .12 + (.15 if fp == 3 else 0) + ct * .04; br = .09 + (.03 if fp >= 2 else 0) + (.02 if ct == 3 else 0)
y0 = -hl - .02
cyl(S(0, y0, .82), (br + .05) * big, .08 * big, M["gun"], rot=rx, v=20, bevel=.01)
cyl(S(0, y0 - bl / 2, .82), br * big, bl * big, M["gun"], rot=rx, v=18)
cyl(S(0, y0 - bl * .35, .82), (br + .015) * big, bl * .35 * big, M["black"], rot=rx, v=18)
if fp >= 2:   # PIERCING / LANCE: glowing coils on the barrel
    for k in range(3 + (fp == 3) * 2): tor(S(0, y0 - .08 - k * .09, .82), (br + .02) * big, .014, M["o"], rot=rx, seg=18, mseg=5)
if ct >= 1:   # ARMOR MELT and up: cyan heat fins round the barrel
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4; box(S(math.cos(a) * (br + .02), y0 - bl * .3, .82 + math.sin(a) * (br + .02)), S(.01, bl * .2, .03), M["b"], bevel=.004, rot=(0, a, 0))
tip = S(0, y0 - bl - .02, .82)
cyl(tip, (br + .02) * big, .05 * big, M["gun"], rot=rx, v=18)
track(); sph(S(0, y0 - bl - .06, .82), S(br * .8, br * .5, br * .8), M["hot"] if fp else M["b"], seg=14, ring=8); group("orb", S(0, y0 - bl - .06, .82), track())
marker("muzzle", S(0, y0 - bl - .1, .82))
if ct >= 2:   # ARC / STORM CORE: lightning crawling off the turret
    n = 3 if ct == 2 else 7
    for i in range(n):
        a = i * 2 * math.pi / n + .4
        zap([S(math.cos(a) * .2, math.sin(a) * .25, .95), S(math.cos(a) * .45, math.sin(a) * .5, .7), S(math.cos(a + .3) * .55, math.sin(a + .3) * .6, .15)], M["b"], r=.012, seed=i + 1, jit=.07, steps=5)
    if ct == 3:
        for sx in (-1, 1): zap([S(sx * .1, y0 - bl * .5, .9), S(sx * .3, y0 - bl * .7, 1.05), S(sx * .2, y0 - bl - .05, .85)], M["b"], r=.012, seed=7 + sx, jit=.06)
finish(OUT, "laser-" + ST, ST, target=(0, -.1, .55), dist=3.6 if big > 1 else 3.3, ring=FPC if fp else CTC)
