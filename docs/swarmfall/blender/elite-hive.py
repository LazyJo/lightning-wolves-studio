# HIVE (Drones, FIREPOWER elite): a white drone core with an orange eye under a honey-gold hex shell, pod drones circling it
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ecommon import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats(FPC)
GOLD = mat("goldHive", 0xFFC23A, .35, .3, emit=0xFF8A2A, estr=.25)
octo((0, 0, .1), .66, .2, M["dark"]); octo((0, 0, .24), .56, .1, M["white"])
for i in range(8):
    a = i * math.pi / 4; box((math.cos(a) * .63, math.sin(a) * .63, .1), (.1, .02, .05), M["glow"], rot=(0, 0, a + math.pi / 2), sub=0)
    box((math.cos(a + .39) * .44, math.sin(a + .39) * .44, .3), (.07, .05, .03), M["dark"], rot=(0, 0, a + .39), bevel=.01)     # hangar hatches
cyl((0, 0, .38), .2, .2, M["gun"], v=16)
sph((0, 0, .72), (.36, .36, .34), M["white"], seg=24, ring=14)                                          # the core
cone((0, 0, 1.0), .3, .1, .16, GOLD, v=6); tor((0, 0, .92), .32, .045, GOLD, seg=6, mseg=6)         # the hex cap
tor((0, 0, .56), .35, .04, GOLD, seg=6, mseg=6)
for j in range(5):                                                                                        # honeycomb ports round the sides
    a = j * 2 * math.pi / 6 + math.pi / 2 + math.pi / 3
    cyl((math.cos(a) * .33, math.sin(a) * .33, .74), .07, .04, M["glow"], rot=(0, math.pi / 2, a), v=6)
sph((0, -.31, .74), (.15, .08, .15), M["gun"]); sph((0, -.36, .74), (.11, .05, .11), M["glow"]); sph((0, -.4, .74), (.045, .02, .045), M["hot"])   # the eye
cyl((0, 0, 1.1), .05, .14, M["silver"], v=10); track(); sph((0, 0, 1.2), (.07, .07, .07), M["glow"]); group("orb", (0, 0, 1.2), track())
# pod drones on a turning ring: white balls, an orange lens, little fins
track()
for i in range(5):
    a = i * 2 * math.pi / 5; x, y, z = math.cos(a) * .66, math.sin(a) * .66, .98 + (.06 if i % 2 else -.04)
    sph((x, y, z), (.11, .11, .1), M["white"]); sph((x + math.cos(a + 1.57) * .08, y + math.sin(a + 1.57) * .08, z), (.05, .05, .05), M["glow"], seg=10, ring=7)
    for sz in (-1, 1): box((x, y, z + sz * .1), (.06, .015, .02), M["dark"], rot=(0, 0, a), sub=0)
tor((0, 0, .98), .66, .012, M["halo"], seg=40, mseg=4)
group("spinY22", (0, 0, 0), track())
finish(OUT, "drones-fp", FPC, "Hive", target=(0, 0, .6), dist=4.8)
