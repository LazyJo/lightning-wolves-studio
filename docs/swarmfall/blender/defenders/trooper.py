# TROOPER (Spaceguard) after Jo's sheet: heavy white armour over a gunmetal suit, an orange visor.
# usage: python trooper.py <state 0|f1|f2|f3|c1|c2|c3> <outdir>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dcommon import *
import dcommon as D
ST = sys.argv[-2]; OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset(); M = mats()
fp = int(ST[1]) if ST[0] == "f" else 0; ct = int(ST[1]) if ST[0] == "c" else 0

def guard(x=0, y=0, s=1., lights=None, pose="rifle", heavy=False):
    P = lambda a, b, c: (x + a * s, y + b * s, c * s); H = lambda *v: tuple(t * s for t in v)
    W = 1.12 if heavy else 1.; Z = math.radians
    for sx in (-1, 1):
        box(P(sx * .12, -.03, .06), H(.08, .13, .06), M["black"], top=(.9, .85), bevel=.025)                  # boots, white toe caps
        box(P(sx * .12, -.12, .07), H(.065, .045, .04), M["armor"], bevel=.02)
        limb(P(sx * .12, -.01, .12), P(sx * .125, -.03, .37), .065 * s, M["gun"], ends=False)                  # shin + its big plate
        box(P(sx * .122, -.065, .245), H(.075, .045, .11), M["armor"], top=(1.2, 1.25), bevel=.025)
        box(P(sx * .126, -.1, .37), H(.06, .035, .05), M["plate"], top=(.8, 1), bevel=.02)                     # knee
        limb(P(sx * .125, -.03, .37), P(sx * .115, 0, .58), .075 * s, M["gun"], r1=.09 * s, ends=False)        # thigh (dark), a plate on the front
        box(P(sx * .13, -.075, .5), H(.06, .03, .075), M["armor"], top=(1.15, 1), bevel=.02, rot=(Z(-8), 0, 0))
        box(P(sx * .205, -.01, .54), H(.022, .07, .08), M["plate"], bevel=.012)
    box(P(0, 0, .6), H(.15 * W, .105, .07), M["gun"], bevel=.025)                                                # hips, belt, pouches
    box(P(0, 0, .655), H(.17 * W, .12, .026), M["black"], bevel=.01)
    for bx in (-.115, .115): box(P(bx * W, -.124, .635), H(.042, .028, .038), M["gun"], bevel=.012)
    box(P(0, -.125, .655), H(.032, .012, .02), lights or M["plate"], bevel=.005)                                # buckle
    box(P(0, .005, .84), H(.165 * W, .12, .17), M["gun"], top=(1.28, 1.1), bevel=.035)                         # torso: a V, dark suit
    for i, bz in enumerate((.71, .76)): box(P(0, -.115, bz), H(.085 - i * .005, .02, .022), M["plate"], bevel=.01)   # abs
    for sx in (-1, 1):                                                                                       # two chest plates, a dark seam between
        box(P(sx * .1 * W, -.095, .9), H(.1 * W, .05, .1), M["armor"], top=(1.05, .7), bevel=.03, rot=(Z(-6), 0, sx * Z(-6)))
    if lights:
        for sx in (-1, 1): box(P(sx * .11 * W, -.15, .87), H(.035, .008, .012), lights, bevel=.004, rot=(Z(-6), 0, 0))
        box(P(0, -.142, .965), H(.02, .008, .02), lights, bevel=.004)
    box(P(0, .14, .87), H(.15 * W, .075, .16), M["gun"], bevel=.035)                                           # backpack
    box(P(0, .205, .9), H(.11 * W, .02, .1), M["armor"], bevel=.02)
    for sx in (-1, 1): cyl(P(sx * .11 * W, .2, .74), .04 * s, .1 * s, M["black"], v=12)
    if lights:
        for bz in (.83, .97): box(P(0, .228, bz), H(.07, .006, .01), lights, bevel=.003)
    box(P(0, -.005, 1.03), H(.12 * W, .1, .035), M["black"], bevel=.018)                                       # collar, neck
    cyl(P(0, -.01, 1.07), .055 * s, .06 * s, M["black"])
    # the helmet: white shell, dark cheek panels, a wide glowing visor band, ear pieces with a light
    sph(P(0, 0, 1.17), H(.162, .172, .165), M["armor"], seg=22 if s > .8 else 12, ring=14 if s > .8 else 8)
    sph(P(0, -.06, 1.14), H(.14, .115, .088), M["black"], seg=20 if s > .8 else 10, ring=10 if s > .8 else 6)
    box(P(0, -.158, 1.155), H(.125, .03, .036), M["visor"], top=(.8, 1), bevel=.02)
    box(P(0, -.165, 1.085), H(.07, .025, .035), M["armor"], top=(.55, 1), bevel=.015)                           # chin guard
    box(P(0, .01, 1.3), H(.032, .13, .022), M["plate"], bevel=.012)                                           # crest
    for sx in (-1, 1):
        cyl(P(sx * .152, 0, 1.15), .058 * s, .05 * s, M["gun"], rot=(0, math.pi / 2, 0), bevel=.01)
        cyl(P(sx * .18, 0, 1.15), .036 * s, .012 * s, lights or M["b"], rot=(0, math.pi / 2, 0))
    # shoulders: layered angled plates (white over gunmetal), not balls
    for sx in (-1, 1):
        box(P(sx * .265 * W, 0, .93), H(.1, .12, .05), M["gun"], top=(.8, .85), bevel=.025, rot=(0, sx * Z(28), 0))
        box(P(sx * .265 * W, 0, .99), H(.12, .14, .05), M["armor"], top=(.6, .75), bevel=.035, rot=(0, sx * Z(22), 0))
        box(P(sx * .33 * W, 0, .935), H(.015, .11, .035), lights or M["plate"], bevel=.006, rot=(0, sx * Z(22), 0)) if lights else None
    if pose == "rifle":
        R = [(.27 * W, 0, .93), (.26, -.06, .76), (.09, -.17, .8)]; L = [(-.27 * W, 0, .93), (-.21, -.22, .8), (-.03, -.4, .86)]
    elif pose == "grenade":
        R = [(.27 * W, 0, .93), (.26, -.06, .76), (.09, -.17, .8)]; L = [(-.27 * W, 0, .93), (-.36, -.14, .78), (-.38, -.32, .86)]
    else:   # minigun: both hands on it at the right hip
        R = [(.27 * W, 0, .93), (.32, -.05, .72), (.24, -.2, .68)]; L = [(-.27 * W, 0, .93), (-.12, -.22, .74), (.1, -.34, .74)]
    for arm in (R, L):
        sh, el, ha = [P(*p) for p in arm]
        limb(sh, el, .065 * s, M["gun"], r1=.06 * s)
        e = Vector(el); h = Vector(ha); d = (h - e)
        limb(el, ha, .06 * s, M["gun"], r1=.055 * s, ends=False)
        o = limb(tuple(e + d * .15), tuple(e + d * .75), .075 * s, M["armor"], r1=.068 * s, v=8, ends=False)      # forearm guard
        sph(ha, H(.052, .052, .048), M["black"], seg=10, ring=7)
    return [P(*R[2]), P(*L[2])]

def rifle(g, kind=0, k=1.35):
    """the rifle along -Y from the right hand: kind 0 = standard, 1 = rapid fire, 2 = marksman; k = its size"""
    gx, gy, gz = g; cx = gx - .03
    Q = lambda dy, dz: (cx, gy + dy * k, gz + .02 + dz * k); X = lambda *v: tuple(t * k for t in v); rx = (math.pi / 2, 0, 0)
    L = .34 + kind * .05; bl = .16 + kind * .07; f0 = -.06 - L / 2
    box(Q(-.06, .03), X(.04, L / 2, .05), M["gun"], bevel=.014)                                          # receiver, a white top cover
    box(Q(-.05, .078), X(.032, L * .36, .014), M["armor"], bevel=.008)
    box(Q(f0 - .045, .035), X(.036, .07, .034), M["armor"], bevel=.012)                                    # white handguard
    box(Q(.13, .015), X(.03, .075, .045), M["black"], top=(1, .8), bevel=.014)                              # stock
    box(Q(-.03, -.045), X(.024, .032, .06 if kind != 1 else .035), M["black"], bevel=.008, rot=(math.radians(-14), 0, 0))
    if kind == 1: cyl(Q(-.03, -.08), .05 * k, .055 * k, M["gun"], rot=(0, math.pi / 2, 0), bevel=.01)     # drum magazine
    cyl(Q(f0 - .1 - bl / 2, .035), .017 * k, bl * k, M["black"], rot=rx, v=12)
    acc = M["o"] if kind else M["b"]
    for sx in (-1, 1): box((cx + sx * .041 * k, gy - .07 * k, gz + .02 + .035 * k), X(.004, L * .32, .007), acc, bevel=.002)   # side lights
    box(Q(f0 - .045, .071), X(.014, .05, .005), acc, bevel=.002)
    if kind == 2:   # marksman: a long scope, a glowing barrel shroud
        cyl(Q(-.08, .13), .026 * k, .2 * k, M["gun"], rot=rx, v=14, bevel=.006)
        cyl(Q(-.181, .13), .02 * k, .006 * k, M["o"], rot=rx, v=14)
        box(Q(-.08, .1), X(.01, .03, .02), M["black"], bevel=.005)
        cyl(Q(f0 - .1 - bl * .4, .035), .026 * k, bl * .5 * k, M["gun"], rot=rx, v=12)
        for f in (.25, .45, .65): tor(Q(f0 - .1 - bl * f, .035), .028 * k, .006 * k, M["o"], rot=rx, seg=14, mseg=4)
    tip = Q(f0 - .1 - bl - .01, .035)
    cyl(tip, .021 * k, .022 * k, M["o"] if kind else M["gun"], rot=rx, v=12)
    marker("muzzle", tip)

def grenade(p, r=.045, glow=None):
    sph(p, (r, r, r * 1.15), M["gun"], seg=12, ring=8)
    sph((p[0], p[1] - r * .35, p[2]), (r * .82, r * .8, r * .95), glow or M["b"], seg=12, ring=8)
    cyl((p[0], p[1], p[2] + r * 1.15), r * .45, r * .5, M["plate"], v=10)

if fp == 3:   # MINIGUNNER: heavier armour, a six-barrel minigun at the hip, a glowing ammo belt from the pack
    R, L = guard(lights=M["o"], pose="minigun", heavy=True)
    for sx in (-1, 1): box((sx * .29, 0, 1.03), (.075, .1, .014), M["o"], top=(.7, .8), bevel=.006, rot=(0, sx * math.radians(22), 0))
    G = (.2, -.36, .68)
    cyl(G, .1, .3, M["gun"], rot=(math.pi / 2, 0, 0), v=20, bevel=.01); cyl((G[0], G[1] + .1, G[2]), .13, .1, M["black"], rot=(math.pi / 2, 0, 0), v=8)
    box((G[0], G[1] + .02, G[2] + .12), (.03, .1, .02), M["armor"], bevel=.008); box((G[0] + .11, G[1] + .02, G[2]), (.02, .08, .05), M["armor"], bevel=.01)
    tor((G[0], G[1] - .16, G[2]), .1, .018, M["o"], rot=(math.pi / 2, 0, 0))
    track(); L2 = .5; bz = G[1] - .17
    for i in range(6):
        a = i * math.pi / 3; cyl((G[0] + math.cos(a) * .06, bz - L2 / 2, G[2] + math.sin(a) * .06), .022, L2, M["gun"], rot=(math.pi / 2, 0, 0), v=8)
    cyl((G[0], bz - L2 / 2, G[2]), .026, L2, M["black"], rot=(math.pi / 2, 0, 0), v=8)
    for f in (.3, .9): tor((G[0], bz - L2 * f, G[2]), .085, .016, M["gun"], rot=(math.pi / 2, 0, 0), seg=16, mseg=4)
    tor((G[0], bz - L2 - .005, G[2]), .085, .02, M["hot"], rot=(math.pi / 2, 0, 0), seg=16, mseg=4)
    for i in range(6):
        a = i * math.pi / 3; cyl((G[0] + math.cos(a) * .06, bz - L2 - .004, G[2] + math.sin(a) * .06), .014, .01, M["hot"], rot=(math.pi / 2, 0, 0), v=8)
    group("spinZ160", G, track())
    marker("muzzle", (G[0], bz - L2 - .03, G[2]))
    pts = [Vector(p) for p in ((.1, .2, .72), (.3, .18, .56), (.38, 0, .5), (.33, -.18, .56), (.22, -.26, .64))]
    for a, b in zip(pts, pts[1:]):
        for i in range(5):
            p = a.lerp(b, i / 5); sph(tuple(p), (.03, .03, .022), M["gold"], seg=8, ring=6)
        limb(a, b, .012, M["gun"], v=6, ends=False)
elif ct == 3:   # SHOCK SQUAD: the leader with a shock gauntlet, two squad mates, lightning round them
    R, L = guard(lights=M["b"], pose="grenade", heavy=True)
    rifle(R, 0)
    cyl((L[0], L[1] - .02, L[2]), .07, .12, M["gun"], rot=(math.pi / 2, 0, 0), v=14, bevel=.01)
    sph((L[0], L[1] - .1, L[2]), (.06, .06, .06), M["b"], seg=12, ring=8)
    for i, sx in enumerate((-1, 1)):
        r2, l2 = guard(x=sx * .5, y=.18, s=.7, lights=M["b"], pose="rifle")
        box((r2[0] - .02, r2[1] - .12, r2[2] + .02), (.025, .14, .03), M["gun"], bevel=.008)
    for i, seed in enumerate(range(5)):
        a = i * 1.25 + .3; zap([(math.cos(a) * .22, math.sin(a) * .22, .3 + i * .12), (math.cos(a + .9) * .55, math.sin(a + .9) * .5, .55 + (i % 2) * .3), (math.cos(a + 1.5) * .7, math.sin(a + 1.5) * .6, .2)], M["b"], r=.011, seed=seed + 3, jit=.06, steps=4)
    zap([(L[0], L[1] - .12, L[2]), (L[0] - .15, L[1] - .3, L[2] + .1), (L[0] - .05, L[1] - .45, L[2] - .1)], M["b"], r=.012, seed=9)
else:
    R, L = guard(lights=M["b"] if ct else (M["o"] if fp else None), pose="grenade" if ct else "rifle")
    rifle(R, fp)
    if ct == 1: grenade((L[0] - .01, L[1] - .04, L[2] + .02))
    if ct == 2:   # CLUSTER: a launcher pod with four glowing grenades
        cyl((L[0], L[1] - .02, L[2]), .05, .08, M["gun"], rot=(math.pi / 2, 0, 0), v=12)
        box((L[0], L[1] - .1, L[2] + .02), (.1, .06, .09), M["gun"], bevel=.02)
        for gx in (-.05, .05):
            for gz in (-.03, .07): grenade((L[0] + gx, L[1] - .16, L[2] + gz), r=.04)
finish(OUT, "trooper-" + ST, ST, target=(0, 0, .7), dist=4.2 if ct == 3 else 3.6, ring=FPC if fp else CTC)
