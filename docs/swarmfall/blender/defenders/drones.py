# DRONE STATION after Jo's sheet: a white armoured landing pad, a chrome dome tower; and the flying drone itself.
# usage: python drones.py <state 0|f1|f2|f3|c1|c2|c3 | drone0|droneF|droneC> <outdir>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dcommon import *
ST = sys.argv[-2]; OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats()
Z = math.radians; rx = (math.pi / 2, 0, 0)

def drone(lt, s=1.):
    """a quad drone at the origin, chrome shell, a dark visor, four rotors, an under-light in the path colour"""
    H = lambda *v: tuple(t * s for t in v)
    lathe("shell", [(0, .1 * s), (.08 * s, .095 * s), (.13 * s, .065 * s), (.16 * s, .02 * s), (.16 * s, -.01 * s), (.12 * s, -.05 * s), (0, -.06 * s)], M["chrome"], seg=24)
    box(H(0, -.13, .03), H(.09, .03, .025), M["black"], top=(.8, 1), bevel=.012)
    for sx in (-1, 1): sph(H(sx * .04, -.155, .03), H(.018, .01, .014), lt, seg=8, ring=6)
    cyl(H(0, 0, -.065), .07 * s, .012 * s, lt, v=16)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4; c, sn = math.cos(a), math.sin(a)
        limb(H(c * .12, sn * .12, 0), H(c * .27, sn * .27, .02), .018 * s, M["gun"], v=6, ends=False)
        cyl(H(c * .27, sn * .27, .03), .03 * s, .05 * s, M["gun"], v=10)
        tor(H(c * .27, sn * .27, .05), .085 * s, .012 * s, M["gun"], seg=20, mseg=4)
        cyl(H(c * .27, sn * .27, .05), .075 * s, .004, M["haloB"] if lt is M["b"] else M["haloO"], v=16)
        sph(H(c * .27, sn * .27, -.005), H(.016, .016, .016), lt, seg=8, ring=6)

if ST.startswith("drone"):
    lt = {"drone0": M["b"], "droneF": M["o"], "droneC": M["b"]}[ST]; drone(lt)
    finish(OUT, "drone-" + ST[5:].lower(), ST, target=(0, 0, 0), dist=1.4, base=0)
    sys.exit()

fp = int(ST[1]) if ST[0] == "f" else 0; ct = int(ST[1]) if ST[0] == "c" else 0
LT = M["o"] if fp else M["b"]; big = 1.14 if (fp == 3 or ct == 3) else 1.
def S(*v): return tuple(t * big for t in v)
# the pad: dark core, six white armour segments with dark seams, light slots, landing lights
cyl(S(0, 0, .05), .56 * big, .1 * big, M["gun"], v=12, bevel=.015)
for i in range(6):
    a = i * math.pi / 3; c, s_ = math.cos(a), math.sin(a)
    box(S(c * .45, s_ * .45, .11), S(.08, .2, .055), M["armor"], top=(.7, .85), bevel=.025, rot=(0, 0, a))
    box(S(c * .555, s_ * .555, .07), S(.012, .1, .016), LT, bevel=.004, rot=(0, 0, a))
    a2 = a + math.pi / 6; box(S(math.cos(a2) * .5, math.sin(a2) * .5, .12), S(.05, .05, .05), M["plate"], bevel=.015, rot=(0, 0, a2))
cyl(S(0, 0, .13), .34 * big, .06 * big, M["black"], v=24)
tor(S(0, 0, .16), .3 * big, .012, LT, seg=32, mseg=4)
# the tower: a dark neck, the chrome dome with a dark visor band and two eyes
cyl(S(0, 0, .26), .13 * big, .2 * big, M["gun"], v=16, r2=.1 * big)
for i in range(3): a = i * 2 * math.pi / 3 + math.pi / 2; limb(S(math.cos(a) * .3, math.sin(a) * .3, .15), S(math.cos(a) * .12, math.sin(a) * .12, .4), .022 * big, M["plate"], v=8)
dr = .24 * (1.15 if fp == 3 or ct == 3 else 1)
lathe("dome", [(0, .66 * big), (dr * .5 * big, .64 * big), (dr * .85 * big, .58 * big), (dr * big, .49 * big), (dr * 1.02 * big, .42 * big), (dr * .9 * big, .37 * big), (dr * .5 * big, .35 * big), (0, .34 * big)], M["chrome"], seg=32)
box(S(0, -dr * .9, .47), S(dr * .6, .04, .035), M["black"], top=(.85, 1), bevel=.02, rot=(Z(-8), 0, 0))
for sx in (-1, 1): sph(S(sx * dr * .3, -dr * .98, .475), S(.03, .012, .02), LT, seg=10, ring=6)
tor(S(0, 0, .42), dr * 1.0 * big, .014, LT, seg=32, mseg=4)
track(); sph(S(0, 0, .69), S(.035, .035, .035), LT, seg=10, ring=6); group("orb", S(0, 0, .69), track())
if fp >= 2:   # HOT LASERS: two hangar bays with glowing doors, laser pods on the dome
    for sx in (-1, 1):
        box(S(sx * .28, .12, .2), S(.09, .1, .07), M["gun"], bevel=.02)
        box(S(sx * .28, .015, .2), S(.07, .006, .045), M["o"], bevel=.004)
        cyl(S(sx * dr * .9, -.05, .5), .03 * big, .12 * big, M["gun"], rot=rx, v=10); cyl(S(sx * dr * .9, -.115, .5), .022 * big, .01, M["o"], rot=rx, v=10)
if fp == 3:   # HIVE: four light pillars into the sky, a honey-gold crown band, drone cradles round the pad
    tor(S(0, 0, .55), dr * .95 * big, .02, M["gold"], seg=32, mseg=4)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4; c, s_ = math.cos(a), math.sin(a)
        cyl(S(c * .42, s_ * .42, .2), .05 * big, .06 * big, M["gun"], v=10); cyl(S(c * .42, s_ * .42, .55), .022 * big, .65 * big, M["haloO"], v=10)
if ct == 1:   # SHOCK DARTS: three dart emitters pointing down-out
    for i in range(3):
        a = i * 2 * math.pi / 3 + math.pi / 2; c, s_ = math.cos(a), math.sin(a)
        limb(S(c * .15, s_ * .15, .4), S(c * .3, s_ * .3, .3), .02, M["gun"], v=8); sph(S(c * .3, s_ * .3, .3), S(.03, .03, .03), M["b"], seg=10, ring=6)
if ct >= 2:   # STUN NET / DISRUPTOR: a glowing net dome over the station (Disruptor: a full energy shield)
    R = (.62 if ct == 2 else .7) * big; hgt = (.6 if ct == 2 else .78) * big
    for k in range(1, 5):
        z = hgt * k / 5; r = R * math.sqrt(max(0, 1 - (z / hgt) ** 2)); tor((0, 0, z + .02), r, .007, M["b"], seg=40, mseg=3)
    for i in range(12 if ct == 3 else 8):
        a = i * 2 * math.pi / (12 if ct == 3 else 8); pts = []
        for k in range(9):
            t = k / 8 * math.pi / 2; pts.append((math.cos(a) * R * math.cos(t), math.sin(a) * R * math.cos(t), .02 + hgt * math.sin(t)))
        for p0, p1 in zip(pts, pts[1:]): limb(p0, p1, .007, M["b"], v=4, ends=False)
    tor((0, 0, .03), R, .015, M["b"], seg=40, mseg=4)
    if ct == 3:
        lathe("shield", [(R * math.cos(t * math.pi / 20), .02 + hgt * math.sin(t * math.pi / 20)) for t in range(11)], M["haloShield"], seg=36)
finish(OUT, "drones-" + ST, ST, target=(0, 0, .4), dist=3.4 if big > 1 else 3.1, ring=FPC if fp else CTC)
