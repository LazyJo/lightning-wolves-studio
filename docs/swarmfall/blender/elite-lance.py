# LANCE (Laser, FIREPOWER elite): an armoured railgun turret: twin rails, capacitor rings, a white-hot muzzle
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(FPC)
# the pedestal: octagonal, glowing panels on its faces
octo((0, 0, .12), .58, .24, M["dark"]); octo((0, 0, .3), .48, .14, M["white"])
for i in range(8):
    a = i * math.pi / 4; box((math.cos(a) * .55, math.sin(a) * .55, .12), (.09, .02, .06), M["glow"], rot=(0, 0, a + math.pi / 2), sub=0)
cyl((0, 0, .44), .3, .16, M["gun"], v=16)
# the head: an armoured block, angled cheeks, orange vents
sph((0, .04, .66), (.34, .38, .25), M["white"], seg=22, ring=14); box((0, .04, .66), (.3, .3, .12), M["silver"], bevel=.04)
for sx in (-1, 1):
    box((sx * .33, .02, .66), (.05, .28, .15), M["silver"], bevel=.02)
    for j in range(3): box((sx * .385, -.12 + j * .12, .66), (.012, .04, .1), M["glow"], sub=0)
    cyl((sx * .42, .26, .62), .085, .42, M["dark"], rot=(math.pi / 2, 0, 0), v=14)               # capacitors
    for j in range(3): tor((sx * .42, .12 + j * .12, .62), .09, .018, M["glow"], rot=(math.pi / 2, 0, 0))
box((0, -.06, .88), (.12, .16, .04), M["dark"], bevel=.015); box((0, -.2, .88), (.08, .015, .025), M["glow"], sub=0)   # the scope / sensor strip
box((0, .3, .66), (.2, .06, .13), M["dark"], bevel=.02)
# the rail: two long rails, coils around them, a white-hot muzzle
for sx in (-1, 1): box((sx * .07, -.85, .66), (.035, .6, .07), M["gun"], bevel=.01)
box((0, -.85, .66), (.02, .58, .025), M["glow"], sub=0)
for j in range(4): tor((0, -.5 - j * .22, .66), .14, .025, M["glow"], rot=(math.pi / 2, 0, 0)); 
cyl((0, -1.47, .66), .15, .08, M["white"], rot=(math.pi / 2, 0, 0), v=20); tor((0, -1.51, .66), .13, .025, M["glow"], rot=(math.pi / 2, 0, 0))
track(); sph((0, -1.58, .66), (.1, .1, .1), M["hot"]); sph((0, -1.58, .66), (.16, .16, .16), M["halo"]); group("orb", (0, -1.58, .66), track())
finish(OUT, "laser-fp", FPC, "Lance", target=(0, -.3, .55), dist=5.0)
