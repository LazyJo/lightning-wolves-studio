# STARBREAKER (Scout, FIREPOWER elite): a wider saucer with a burning rim, three beam cannons under it, fire orbs circling
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(FPC)
saucer(M, R=.95, glass=mat("glass", 0xFFD9A8, .05, emit=0xFF8A2A, estr=.3))
tor((0, 0, -.005), .95, .045, M["glow"], seg=40); tor((0, 0, -.005), 1.0, .02, M["halo"], seg=40)        # the burning rim
for i, (x, z, r, L) in enumerate(((0, -.19, .08, .78), (-.34, -.13, .06, .62), (.34, -.13, .06, .62))):  # beam cannons, forward
    y0 = -.5 if i == 0 else -.42
    box((x, y0 + .05, z + .02), (r * 1.6, .12, r * 1.1), M["dark"], bevel=.015)
    cyl((x, y0 - L / 2, z), r, L, M["gun"], rot=(math.pi / 2, 0, 0), v=12)
    for f in (.3, .6): tor((x, y0 - L * f, z), r + .015, .012, M["glow"], rot=(math.pi / 2, 0, 0), seg=16, mseg=4)
    sph((x, y0 - L - .02, z), (r * 1.1, r * 1.1, r * 1.1), M["hot"], seg=10, ring=7)
track()
for i in range(3):
    a = i * 2.094; x, y = math.cos(a) * 1.12, math.sin(a) * 1.12
    sph((x, y, .03), (.08, .08, .08), M["hot"], seg=10, ring=7); sph((x, y, .03), (.15, .15, .15), M["halo"], seg=12, ring=8)
group("spinY26", (0, 0, 0), track())
finish(OUT, "scout-fp", FPC, "Starbreaker", target=(0, 0, .1), dist=4.6, base=False)
