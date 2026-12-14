# SCOUT SAUCER after Jo's sheet: a chrome saucer, a dark band of lit windows, a glowing ring underneath. The game floats it.
# usage: python scout.py <state 0|f1|f2|f3|c1|c2|c3> <outdir>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dcommon import *
ST = sys.argv[-2]; OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats()
fp = int(ST[1]) if ST[0] == "f" else 0; ct = int(ST[1]) if ST[0] == "c" else 0
Z = math.radians; rx = (math.pi / 2, 0, 0)
LT = M["o"] if fp else M["b"]; UNDER = M["b"] if ct else M["o"]
k = .8 * (1.25 if (fp == 3 or ct == 3) else 1. + .05 * (fp + ct))
P = lambda pts: [(r * k, z * k) for r, z in pts]
lathe("top", P([(0, .2), (.09, .2), (.15, .18), (.2, .13), (.32, .1), (.48, .065), (.62, .025), (.68, .005)]), M["chrome"], seg=48)
lathe("band", P([(.68, .005), (.695, -.01), (.69, -.035), (.66, -.05)]), M["black"], seg=48)
lathe("belly", P([(.66, -.05), (.5, -.085), (.34, -.11), (.2, -.125), (0, -.13)]), M["plate"], seg=40)
lathe("deck", P([(.3, .102), (.38, .091), (.46, .072), (.5, .062)]), M["gun"], seg=48)                  # a dark deck ring on the top, light strips across it
for i in range(12):
    a = i * math.pi / 6; box((math.cos(a) * .4 * k, math.sin(a) * .4 * k, .088 * k), (.05 * k, .008 * k, .006), LT, rot=(0, Z(14), a), bevel=.003)
tor((0, 0, .1 * k), .3 * k, .012, M["gun"], seg=40, mseg=4)                                             # panel seams on the top
tor((0, 0, .045 * k), .52 * k, .01, M["gun"], seg=48, mseg=4)
for i in range(8):                                                                                    # dark hatches between the seams
    a = i * math.pi / 4 + math.pi / 8
    box((math.cos(a) * .41 * k, math.sin(a) * .41 * k, .085 * k), (.05 * k, .035 * k, .01), M["gun"], rot=(0, Z(14), a), bevel=.006)
n = 16
for i in range(n):                                                                                    # the lit windows round the band
    a = i * 2 * math.pi / n
    box((math.cos(a) * .695 * k, math.sin(a) * .695 * k, -.022 * k), (.014, .05 * k, .012 * k), LT, rot=(0, 0, a), bevel=.003)
# the little top dome with its beacon
sph((0, 0, .2 * k), (.12 * k, .12 * k, .08 * k), M["glass"], seg=20, ring=10)
cyl((0, 0, .2 * k), .125 * k, .015, M["gun"], v=24)
sph((0, 0, .27 * k), (.025 * k,) * 3, M["red"] if fp == 3 else LT, seg=10, ring=6)
# underneath: the glowing ring and the emitter
tor((0, 0, -.1 * k), .38 * k, .022 * k, UNDER, seg=40, mseg=5)
cyl((0, 0, -.13 * k), .14 * k, .03 * k, M["gun"], v=24)
track(); cyl((0, 0, -.15 * k), .09 * k, .015, UNDER, v=24); group("orb", (0, 0, -.15 * k), track())
marker("muzzle", (0, 0, -.18 * k))
if fp >= 1:   # TWIN BEAMS and up: two orange emitters under the rim
    for sx in (-1, 1):
        cyl((sx * .22 * k, -.12 * k, -.12 * k), .05 * k, .04 * k, M["gun"], v=14); cyl((sx * .22 * k, -.12 * k, -.145 * k), .035 * k, .01, M["o"], v=14)
if fp >= 2:   # ION CANNON / STARBREAKER: a cannon slung under the front, its barrel out past the rim
    box((0, -.42 * k, -.1 * k), (.08 * k, .16 * k, .055 * k), M["gun"], bevel=.02)
    box((0, -.42 * k, -.05 * k), (.05 * k, .12 * k, .012 * k), M["armor"], bevel=.006)
    cyl((0, -.72 * k, -.1 * k), .04 * k, .3 * k, M["gun"], rot=rx, v=14)
    for f in (.62, .72, .82): tor((0, -f * k, -.1 * k), .05 * k, .012, M["o"], rot=rx, seg=16, mseg=4)
    cyl((0, -.875 * k, -.1 * k), .034 * k, .012, M["hot"], rot=rx, v=14)
if fp == 3:   # STARBREAKER: orange light segments round the top, a hot beacon
    for i in range(8):
        a = i * math.pi / 4; box((math.cos(a) * .6 * k, math.sin(a) * .6 * k, .04 * k), (.03 * k, .1 * k, .008 * k), M["o"], rot=(0, Z(16), a), bevel=.004)
if ct == 1:   # TRACTOR BEAM: a wide cyan emitter
    cyl((0, 0, -.135 * k), .2 * k, .01, M["b"], v=28)
    cyl((0, 0, -.55), .16 * k, .8, M["haloB"], v=28, r2=.6)                                            # the beam, wide at the ground (outside the rim from above)
if ct >= 2:   # GRAVITY WELL / EVENT HORIZON: rings of force turning under it (Event Horizon: a dark core in a vortex)
    track()
    for i in range(3 if ct == 2 else 5):
        z = -.3 - i * .14; r = .5 + i * .12 if ct == 2 else .6 + i * .14
        tor((0, 0, z), r, .012 * k, M["b"], rot=(Z(6 * (i % 2 * 2 - 1)), 0, 0), seg=36, mseg=4)
    if ct == 3:
        cyl((0, 0, -.92), .3, .01, M["black"], v=36)                                                         # a dark hole on the ground under it, a hot rim, a vortex
        tor((0, 0, -.91), .32, .025, M["hot"], seg=40, mseg=5)
        lathe("swirl", [(.34 + .08 * t, -.91 + .05 * t) for t in range(10)], M["haloB"], seg=40)
    group("spinY25", (0, 0, 0), track())
finish(OUT, "scout-" + ST, ST, target=(0, 0, -.05), dist=2.9 if k > 1.2 else 2.5, base=0)
