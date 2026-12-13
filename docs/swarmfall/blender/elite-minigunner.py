# MINIGUNNER (Trooper, FIREPOWER elite): a heavy Spaceguard, a six-barrel minigun on his right, an ammo pack feeding it
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(FPC)
guard(M, s=1.04)
box((0, -.2, .74), (.15, .03, .12), M["glow"], rot=(math.radians(-12), 0, 0), bevel=.01)          # chest plate
for sx in (-1, 1): box((sx * .3, -.02, .94), (.12, .12, .02), M["glow"], rot=(0, sx * math.radians(30), 0), sub=0)   # shoulder stripes
limb((-.33, -.1, .66), (-.2, -.34, .66), .06, M["white"], r1=.055)                                   # left hand on the gun
# the gun: a housing on the right arm, a drum, six barrels that spin
G = (.27, -.36, .66)
cyl(G, .12, .36, M["dark"], rot=(math.pi / 2, 0, 0), v=20); octo((G[0], G[1] + .12, G[2]), .15, .14, M["gun"], rot=(math.pi / 2, 0, 0))
box((G[0] + .02, G[1] + .05, G[2] + .14), (.05, .12, .03), M["gun"], bevel=.01)                    # carry handle
tor((G[0], G[1] - .17, G[2]), .12, .022, M["glow"], rot=(math.pi / 2, 0, 0))
track(); bz = G[1] - .2; L = .58
for i in range(6):
    a = i * math.pi / 3; cyl((G[0] + math.cos(a) * .072, bz - L / 2, G[2] + math.sin(a) * .072), .028, L, M["gun"], rot=(math.pi / 2, 0, 0), v=10)
cyl((G[0], bz - L / 2, G[2]), .03, L, M["dark"], rot=(math.pi / 2, 0, 0), v=10)
for f in (.25, .92): tor((G[0], bz - L * f, G[2]), .1, .018, M["gun"], rot=(math.pi / 2, 0, 0))
tor((G[0], bz - L - .005, G[2]), .1, .022, M["hot"], rot=(math.pi / 2, 0, 0))
group("spinZ160", G, track())
# the ammo pack on his back and the belt to the gun
box((0, .27, .78), (.21, .1, .2), M["dark"], bevel=.03); box((0, .375, .82), (.15, .01, .12), M["glow"], sub=0)
for sx in (-1, 1): cyl((sx * .17, .3, .78), .06, .4, M["gun"], v=14)
pts = [(.15, .3, .62), (.3, .22, .52), (.36, 0, .5), (.33, -.2, .58)]
for p0, p1 in zip(pts, pts[1:]): limb(p0, p1, .035, M["glow"], ends=False)
for p in pts[1:-1]: sph(p, (.04, .04, .04), M["glow"])
finish(OUT, "trooper-fp", FPC, "Minigunner", target=(0, 0, .62), dist=4.4)
