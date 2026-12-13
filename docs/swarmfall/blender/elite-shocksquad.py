# SHOCK SQUAD (Trooper, CONTROL elite): a Spaceguard with a tesla coil on his back, a grenade launcher, two squad mates behind him
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(CTC)
guard(M, s=1.0)
box((0, -.2, .74), (.12, .025, .09), M["glow"], rot=(math.radians(-12), 0, 0), bevel=.01)
limb((-.33, -.1, .66), (-.22, -.3, .64), .055, M["white"], r1=.05)
# the grenade launcher: a fat drum and a wide tube, cyan shells on the drum
G = (.27, -.3, .64)
cyl(G, .085, .32, M["dark"], rot=(math.pi / 2, 0, 0), v=16); cyl((G[0], G[1] - .3, G[2]), .1, .34, M["white"], rot=(math.pi / 2, 0, 0), v=18)
tor((G[0], G[1] - .47, G[2]), .1, .022, M["glow"], rot=(math.pi / 2, 0, 0)); cyl((G[0], G[1] - .47, G[2]), .075, .02, M["gun"], rot=(math.pi / 2, 0, 0), v=16)
cyl((G[0], G[1] + .02, G[2] - .02), .14, .12, M["gun"], rot=(0, math.pi / 2, 0), v=12)
for i in range(5): a = i * 1.2566; sph((G[0] + .065, G[1] + .02 + math.cos(a) * .1, G[2] - .02 + math.sin(a) * .1), (.035, .035, .035), M["glow"], seg=8, ring=6)
for i in range(4): a = .5 + i * .45; sph((math.cos(a) * .29, math.sin(-a) * .2 - .02, .5), (.045, .045, .045), M["glow"], seg=8, ring=6)   # grenades on the belt
# the tesla coil: a pack, a mast, three rings, a crackling ball on top (it turns slowly)
box((0, .26, .76), (.18, .09, .18), M["dark"], bevel=.03); box((0, .355, .76), (.12, .01, .1), M["glow"], sub=0)
cyl((0, .3, 1.05), .045, .6, M["silver"], v=12)
track()
for i, r in enumerate((.15, .125, .1)): tor((0, .3, .92 + i * .14), r, .022, M["glow"])
sph((0, .3, 1.38), (.08, .08, .08), M["hot"]); sph((0, .3, 1.38), (.12, .12, .12), M["halo"])
for i in range(3):
    a = i * 2.094; limb((math.cos(a) * .05, .3 + math.sin(a) * .05, 1.4), (math.cos(a) * .2, .3 + math.sin(a) * .2, 1.33), .012, M["glow"], ends=False)
group("spinY30", (0, .3, 1.1), track())
# the squad: two smaller troopers behind his shoulders, blasters forward
for sx in (-1, 1):
    h = guard(M, x=sx * .56, y=.22, s=.56)
    cyl((sx * .56 + .17, .22 - .25, .35), .03, .28, M["gun"], rot=(math.pi / 2, 0, 0), v=8)
    sph((sx * .56 + .17, .22 - .4, .35), (.03, .03, .03), M["glow"])
finish(OUT, "trooper-ct", CTC, "Shock Squad", target=(0, 0, .62), dist=4.4)
