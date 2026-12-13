# JAVEDA: SWARMFALL - Lazy Jo in his hover chair (hero), after Jo's hero art (docs/swarmfall/hero-lazy-jo.webp).
# Chibi proportions like the Scout and the Skitter; front = +Y. run: ../blendenv/bin/python lazyjo.py <outdir>
import sys, math; sys.path.insert(0, __import__("os").path.dirname(__file__))
import common as C
from common import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset()
SILVER = mat("Silver", 0xC9D0DE, .25, .85); DARKM = mat("DarkMetal", 0x2a2f44, .35, .7)
BLUE = mat("GlowBlue", 0x3FB8FF, .3, emit=0x1FA8FF, estr=6); PURP = mat("GlowPurple", 0xB04DFF, .3, emit=0xA040FF, estr=5)
GOLD = mat("Gold", 0xF2B53B, .3, .85, emit=0xF2A93B, estr=.5)
SEAT = mat("Seat", 0x17151f, .55, coat=.3); SEATP = mat("SeatTrim", 0x5a2a9a, .4, emit=0x7a30d0, estr=.6)
SKIN = mat("Skin", 0x7a4a30, .55); HAIR = mat("Hair", 0x15100e, .6); HOOD = mat("Hoodie", 0xE9ECF4, .7); PANTS = mat("Pants", 0x1d1c26, .75)
SHOE = mat("Shoe", 0xF2F3F8, .45); SOLE = mat("Sole", 0xB04DFF, .35, emit=0xA040FF, estr=3); EYE = mat("Eye", 0x1a0f0a, .3); HP = mat("Headphones", 0x22222e, .35, .4)

# --- the hover chair: a silver saucer, a purple neon rim, blue rings underneath, a gold crown at the front
lathe("Disc", [(0.001, .40), (.85, .40), (1.2, .35), (1.42, .25), (1.5, .16), (1.45, .06), (1.22, -.04), (.82, -.1), (.42, -.14), (.001, -.15)], SILVER)
lathe("NeonRim", [(1.49, .22), (1.535, .16), (1.49, .10)], PURP)
lathe("Deck", [(0.001, .405), (.84, .405), (.86, .42), (.001, .42)], DARKM)
tor((0, 0, -.06), 1.02, .035, BLUE); tor((0, 0, -.12), .62, .03, BLUE); cyl((0, 0, -.16), .3, .03, BLUE)
for i in range(8):
    a = 2 * math.pi * i / 8 + math.pi / 8
    box((1.28 * math.cos(a), 1.28 * math.sin(a), .33), (.09, .05, .025), BLUE, rot=(0, -.25, a + math.pi / 2), sub=0)
box((0, 1.38, .22), (.28, .05, .1), DARKM, rot=(-.25, 0, 0), sub=1); crown((0, 1.43, .21), .34, GOLD, rot=(-.25, 0, 0))

# --- the gaming chair: black, purple piping, a tall back leaning back, armrests, a cup holder
box((0, .02, .56), (.62, .56, .13), SEAT, bevel=.04)
box((0, -.5, 1.08), (.6, .13, .72), SEAT, rot=(math.radians(-22), 0, 0), bevel=.05)
for sx in (-1, 1): box((sx * .42, -.47, 1.08), (.05, .135, .6), SEATP, rot=(math.radians(-22), 0, 0), sub=1)
box((0, -.8, 1.78), (.34, .13, .18), SEAT, rot=(math.radians(-22), 0, 0))
for sx in (-1, 1):
    cyl((sx * .64, -.05, .66), .05, .28, DARKM); box((sx * .66, .0, .84), (.12, .5, .07), SEAT, bevel=.03); box((sx * .66, .0, .9), (.125, .5, .012), SEATP, sub=0)
cyl((-.66, .44, .86), .12, .1, SILVER); cyl((-.66, .44, .98), .095, .26, mat("Cup", 0x3a1a6a, .3, emit=0x5a20a0, estr=.5)); cyl((-.66, .44, 1.12), .1, .02, SILVER)
limb((-.64, .44, 1.1), (-.6, .4, 1.32), .015, PURP, ends=False); crown((-.66, .54, .99), .1, GOLD)

# --- Lazy Jo, leaning back, chin on his hand, legs crossed on the deck
H = Vector((0.04, -.16, 1.82))                                  # his head
sph((0, -.22, 1.08), (.42, .3, .5), HOOD, rot=(math.radians(-22), 0, 0))       # the hoodie
sph((0, -.42, 1.45), (.34, .2, .16), HOOD, rot=(math.radians(-30), 0, 0))       # the hood behind his neck
crown((0, .1, 1.18), .16, PURP, rot=(math.radians(-22), 0, 0))
for sx in (-1, 1): limb((sx * .08, .07, 1.38), (sx * .1, .1, 1.18), .012, SILVER, ends=False)   # drawstrings
sph(tuple(H), (.43, .41, .42), SKIN, seg=24, ring=14)                         # his head (big: chibi)
sph(tuple(H + Vector((0, -.07, .1))), (.445, .43, .37), HAIR, seg=24, ring=14) # cornrows: the cap...
ROW = mat("HairRow", 0x3a2a22, .5)
for dx in (-.26, -.13, 0, .13, .26):                                          # ...and the rows (a lighter brown so they read)
    sph(tuple(H + Vector((dx, .0, .37 - abs(dx) * .55))), (.04, .28, .05), ROW, rot=(math.radians(-18), 0, 0))
for sx in (-1, 1):                                                            # sleepy eyes, half closed
    sph(tuple(H + Vector((sx * .15, .375, .03))), (.085, .03, .04), EYE)
    sph(tuple(H + Vector((sx * .15, .38, .06))), (.1, .04, .04), SKIN)
sph(tuple(H + Vector((0, .41, -.06))), (.05, .04, .045), SKIN)               # nose
sph(tuple(H + Vector((.06, .37, -.17))), (.09, .03, .022), EYE, rot=(0, -.25, 0))  # a lazy half smile
sph(tuple(H + Vector((0, .33, -.3))), (.09, .06, .05), HAIR)                    # goatee
for sx in (-1, 1):                                                            # headphones
    cyl(tuple(H + Vector((sx * .44, -.02, 0))), .15, .12, HP, rot=(0, math.pi / 2, 0)); tor(tuple(H + Vector((sx * .505, -.02, 0))), .1, .022, BLUE, rot=(0, math.pi / 2, 0))
tor(tuple(H + Vector((0, -.04, .02))), .47, .04, HP, rot=(math.pi / 2, 0, 0))
# arms: his right hand holds his chin, his left lies on the armrest
limb((.36, -.18, 1.32), (.5, .12, 1.0), .12, HOOD, r1=.1); limb((.5, .12, 1.0), (.26, .2, 1.52), .1, HOOD, r1=.085)
tor((.29, .19, 1.47), .08, .025, PURP, rot=(math.radians(60), 0, math.radians(30))); sph((.24, .22, 1.58), (.09, .08, .1), SKIN)
limb((-.36, -.18, 1.32), (-.58, -.02, .98), .12, HOOD, r1=.1); limb((-.58, -.02, .98), (-.62, .34, .95), .1, HOOD, r1=.085)
tor((-.62, .29, .95), .08, .025, PURP, rot=(math.radians(90), 0, 0)); sph((-.62, .42, .95), (.08, .1, .06), SKIN)
# legs: black cargo pants, the right over the left, sneakers with glowing purple soles
limb((-.17, -.02, .72), (-.2, .5, .78), .15, PANTS, r1=.12); limb((-.2, .5, .78), (-.06, 1.0, .66), .12, PANTS, r1=.1)
limb((.17, -.02, .74), (.16, .55, .92), .15, PANTS, r1=.12); limb((.16, .55, .92), (-.16, 1.02, .86), .12, PANTS, r1=.1)
for sx in (-1, 1): box((sx * .21, .25, .95 if sx > 0 else .82), (.03, .14, .05), SEATP, sub=0)        # purple straps on the pants
for (x, y, z, rz) in ((-.06, 1.1, .58, .15), (-.2, 1.12, .8, -.35)):
    box((x, y, z), (.12, .2, .1), SHOE, rot=(math.radians(-10), 0, rz)); box((x, y + .01, z - .09), (.125, .205, .025), SOLE, rot=(math.radians(-10), 0, rz), sub=1)
    crown((x, y - .02, z + .11), .07, PURP, rot=(0, 0, rz))
export_and_render(OUT, "lazy-jo.glb", [("front", 12, 10, 6.8), ("three-quarter", 40, 24, 7.0), ("side", 90, 12, 7.0)], target=(0, 0, .95), root="LazyJo")
