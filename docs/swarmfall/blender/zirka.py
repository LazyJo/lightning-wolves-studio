# JAVEDA: SWARMFALL - Zirka on his hoverbike (hero), after Jo's hero art (docs/swarmfall/hero-zirka.webp).
# Chibi like the others; the bike points along +Y. run: ../blendenv/bin/python zirka.py <outdir>
import sys, math; sys.path.insert(0, __import__("os").path.dirname(__file__))
from common import *
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); reset()
BODY = mat("BikeBody", 0x14121c, .3, .5, coat=.8); CHROME = mat("Chrome", 0xC9D0DE, .2, .9); PURP = mat("GlowPurple", 0xC060FF, .3, emit=0xB04DFF, estr=6)
BLUE = mat("GlowBlue", 0x3FB8FF, .3, emit=0x1FA8FF, estr=5); SKIN = mat("Skin", 0xC98E68, .55); HAIR = mat("Hair", 0x23222a, .55); SILVERH = mat("HairSilver", 0xC8CCD8, .5)
JACK = mat("Jacket", 0x17151f, .6); SLEEVE = mat("JacketSilver", 0xB8BECB, .45, .3); SHADES = mat("Shades", 0x8a3dff, .1, emit=0x9a40ff, estr=2.5, coat=1.)
BOOT = mat("Boots", 0x1c1a24, .45); GLOVE = mat("Gloves", 0x24222e, .5)
# --- the bike: a long black shell, a silver nose, two glowing purple ring-wheels, neon strips down its sides
sph((0, 0, .58), (.34, 1.05, .3), BODY, seg=24, ring=14)
sph((0, .78, .66), (.24, .5, .2), CHROME, rot=(math.radians(-12), 0, 0))
box((0, .55, .86), (.18, .2, .04), mat("Screen", 0x2a1a5a, .1, emit=0x6a30ff, estr=1.5, coat=1.), rot=(math.radians(-35), 0, 0))   # the windscreen
box((0, -.25, .84), (.2, .42, .06), mat("Seat", 0x0c0b12, .7), rot=(math.radians(4), 0, 0))
box((0, -.95, .7), (.04, .25, .14), BODY, rot=(math.radians(25), 0, 0))                                 # the tail fin
for sx in (-1, 1):
    box((sx * .33, .1, .58), (.015, .7, .035), PURP, sub=0)                                              # neon strips
    box((sx * .25, -.1, .44), (.05, .55, .07), CHROME)                                                   # side covers
for y in (.88, -.88):                                    # the ring-wheels: own nodes ("wheelF/B", spin on X in the game), spokes so the spin shows
    parts = [tor((0, y, .44), .42, .075, PURP, rot=(0, math.pi / 2, 0)), tor((0, y, .44), .3, .03, BLUE, rot=(0, math.pi / 2, 0)),
             cyl((0, y, .44), .26, .12, BODY, rot=(0, math.pi / 2, 0)), cyl((0, y, .44), .1, .16, CHROME, rot=(0, math.pi / 2, 0))]
    for k in range(3): parts.append(box((0, y, .44), (.07, .025, .29), BLUE, rot=(math.radians(k * 60), 0, 0), sub=0))
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); w = bpy.context.object; w.name = "wheelF" if y > 0 else "wheelB"
    bpy.context.scene.cursor.location = (0, y, .44); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    box((0, y * .82, .5), (.08, .2, .05), CHROME, rot=(math.radians(-20 if y > 0 else 20), 0, 0))          # forks
sph((0, 1.22, .66), (.1, .04, .06), BLUE)                                                                # headlight
limb((-.34, .6, .98), (.34, .6, .98), .03, CHROME, ends=False)                                             # handlebars
for sx in (-1, 1): sph((sx * .36, .6, .98), (.05, .05, .05), BODY)
# --- Zirka, crouched forward over the bars: black jacket, silver sleeves, purple shades, silver-black hair
sph((0, -.08, 1.12), (.32, .38, .3), JACK, rot=(math.radians(35), 0, 0))                                 # torso, leaning forward
for sx in (-1, 1):
    box((sx * .2, -.08, 1.12), (.02, .3, .03), PURP, rot=(math.radians(35), 0, 0), sub=0)                 # neon trim
    limb((sx * .3, .0, 1.3), (sx * .34, .32, 1.06), .11, SLEEVE, r1=.09); limb((sx * .34, .32, 1.06), (sx * .34, .58, .99), .09, JACK, r1=.075)
    sph((sx * .34, .6, .99), (.08, .08, .07), GLOVE)
    limb((sx * .17, -.3, .92), (sx * .3, .15, .78), .13, JACK, r1=.1); limb((sx * .3, .15, .78), (sx * .26, .02, .42), .1, JACK, r1=.085)
    box((sx * .27, .12, .36), (.08, .16, .08), BOOT); box((sx * .27, .12, .29), (.085, .165, .015), PURP, sub=0)
H = Vector((0, .3, 1.58))
sph(tuple(H), (.38, .37, .37), SKIN, seg=24, ring=14)
sph(tuple(H + Vector((0, -.06, .12))), (.4, .4, .3), HAIR, seg=24, ring=14)
sph(tuple(H + Vector((0, -.02, .33))), (.3, .4, .1), SILVERH, rot=(math.radians(-12), 0, 0))        # silver on top, swept back
sph(tuple(H + Vector((.12, .2, .28))), (.26, .16, .08), SILVERH, rot=(math.radians(-25), 0, math.radians(-25)))   # the fringe, swept to the side
sph(tuple(H + Vector((0, -.36, .14))), (.26, .14, .14), HAIR, rot=(math.radians(20), 0, 0))           # the back, swept
box(tuple(H + Vector((0, .33, .05))), (.25, .05, .075), SHADES, rot=(math.radians(-8), 0, 0))                # purple shades
for sx in (-1, 1): box(tuple(H + Vector((sx * .3, .2, .05))), (.02, .13, .02), SHADES, sub=0)
sph(tuple(H + Vector((0, .36, -.12))), (.04, .03, .04), SKIN)
sph(tuple(H + Vector((0, .33, -.21))), (.07, .02, .015), mat("Mouth", 0x5a2a2a, .5))
export_and_render(OUT, "zirka.glb", [("front", 25, 10, 6.4), ("three-quarter", 55, 24, 6.6), ("side", 90, 10, 6.6)], target=(0, 0, .85), root="Zirka")
