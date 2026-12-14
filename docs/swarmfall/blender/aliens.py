# JAVEDA: SWARMFALL - the swarm in 3D (2026-12-14), one family with the Skitter (skitter/skitter.py):
# dark glossy purple bodies, orange glowing eyes, pink spikes and glow spots. Original designs, no crowns.
# Every model faces -Y, body centre at the origin, about unit radius, feet at z = -0.92 (the game puts the centre at 0.92 x radius).
# Material names drive the game (swarmModel): Body* = tinted per alien, Eye*/Spike*/Glow* = unlit glow, Shell* = armour plates
# (hidden once the armour is stripped), WingL/WingR = flap around their inner edge, anything else keeps its own material.
# run: blendenv/bin/python aliens.py <kind> <outdir> [--fast]
import bpy, math, sys, os, random
from mathutils import Vector, Euler, Matrix

KIND = sys.argv[-2]; OUT = sys.argv[-1]
FAST = "--fast" in sys.argv
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
random.seed(7)

def srgb(h):
    c = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mat(name, hexcol, rough=.35, metal=0., emit=None, estr=0., coat=0., alpha=1., trans=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(hexcol), 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat
    if emit is not None: b.inputs["Emission Color"].default_value = (*srgb(emit), 1); b.inputs["Emission Strength"].default_value = estr
    if trans: b.inputs["Transmission Weight"].default_value = trans
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        try: m.surface_render_method = "BLENDED"
        except Exception: pass
    return m

# each alien its own colours (Jo 2026-12-14: "we don't have to use the same color for all enemies"); the orange eyes stay = the family.
# body = the same dark albedo the game tints it with (ALIEN_LOOK in swarmfall.html), acc = its glow (spikes, spots, seams)
LOOK = { "blob":  dict(body=0x8a1a5e, acc=0x6ff0ff),   # magenta jelly, cyan spots
         "shell": dict(body=0x2c3444, acc=0xffa63a),   # gunmetal, copper plates, amber seams
         "drone": dict(body=0x9a6a08, acc=0xff3a2a),   # amber wasp, dark stripes, red stinger
         "brute": dict(body=0x7a1018, acc=0xffc040),   # crimson, bone-yellow spikes, lava cracks
         "phase": dict(body=0x1a6a88, acc=0xbff6ff),   # deep cyan ghost, icy rings
         "brood": dict(body=0x1c2470, acc=0x5fe0ff),   # indigo, orange eggs, cyan spikes
         "queen": dict(body=0x7a1050, acc=0xff4fa8) }  # magenta-plum, obsidian armour, hot pink
L = LOOK[KIND]; ACC = L["acc"]
def accent(name, estr=2.2, rough=.35): return mat(name, ACC, rough, emit=ACC, estr=estr)
BODY  = mat("Body", L["body"], .32, coat=.7)
EYE   = mat("Eye", 0xFF7A1A, .3, emit=0xFF5A00, estr=3.2)
SPIKE = accent("Spike")
TOOTH = mat("Tooth", 0xF4EEFC, .4)
PUPIL = mat("Pupil", 0x12051f, .2)

def smooth(o, m, flat=False):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = not flat
    return o
def sphere(loc, scale, m, seg=16, ring=10, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = scale; return smooth(o, m)
def ico(loc, r, m, sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc); return smooth(bpy.context.object, m)
def cone(p0, p1, r0, r1, m, verts=8):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.object; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d); return smooth(o, m)
def torus(loc, R, r, m, rot=(0, 0, 0), maj=24, mn=8, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=maj, minor_segments=mn, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = scale; return smooth(o, m)
def chain(pts, rads, m, verts=8, joints=True):
    # a limb through points, tapering, with a ball at each inner joint so the bends stay round
    for i in range(len(pts) - 1):
        cone(pts[i], pts[i + 1], rads[i], rads[i + 1], m, verts)
        if joints and 0 < i + 1 < len(pts) - 1: sphere(tuple(pts[i + 1]), (rads[i + 1] * 1.08,) * 3, m, 8, 6)
def horn(p0, p1, p2, r0, m, verts=8, n=4):
    # a curved horn / spike: a quadratic bezier made of tapering cones
    p0, p1, p2 = Vector(p0), Vector(p1), Vector(p2); pts = []
    for i in range(n + 1):
        t = i / n; pts.append((1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2)
    for i in range(n): cone(pts[i], pts[i + 1], r0 * (1 - i / n), r0 * (1 - (i + 1) / n) + (0 if i == n - 1 else .002), m, verts)
def bumpy(o, strength=.05, size=.35, seed=0):
    t = bpy.data.textures.new("n%d" % random.randint(0, 999999), "CLOUDS"); t.noise_scale = size; t.noise_depth = 1
    md = o.modifiers.new("d", "DISPLACE"); md.texture = t; md.strength = strength; md.mid_level = .5; md.texture_coords = "GLOBAL"
    return o
def eyes(x, y, z, sx, sy, sz, tilt=.35, brow=True, browm=BODY):
    for s in (-1, 1):
        sphere((s * x, y, z), (sx, sy, sz), EYE, 18, 10, rot=(0, s * -tilt, 0))
        sphere((s * x * 1.02, y - sy * .55, z + sz * .1), (sx * .32, sy * .3, sz * .42), PUPIL, 10, 6, rot=(0, s * -tilt, 0))  # a slit pupil
        if brow: sphere((s * x, y - .01, z + sz * .95), (sx * 1.1, sy * .8, sz * .35), browm, 12, 6, rot=(0, s * -(tilt + .1), 0))
def leg(s, hip, knee, foot, r=.1, m=BODY, tip=SPIKE):
    hip, knee, foot = Vector(hip), Vector(knee), Vector(foot)
    hip.x *= s; knee.x *= s; foot.x *= s
    cone(hip, knee, r, r * .85, m, 8); cone(knee, foot, r * .85, r * .4, m, 8); sphere(tuple(knee), (r * .95,) * 3, m, 8, 5)
    cone(foot + Vector((0, 0, .1)), foot + Vector((s * .03, 0, -.06)), r * .42, 0, tip, 6)

# ---------------------------------------------------------------- the seven aliens
def blob():
    # BLOB: a jelly sack with two curled Skitters inside (it splits into 2 when popped); soft, wobbly, goofy grin
    JELLY = mat("Body", L["body"], .12, coat=1., trans=.55)
    EMB = mat("Embryo", 0x12041f, .4)
    b = sphere((0, 0, -.12), (1.0, .98, .8), JELLY, 32, 18); bumpy(b, .07, .45)
    sphere((0, .05, .45), (.62, .6, .32), JELLY, 24, 12)                   # a soft top lobe
    # two curled embryo Skitters, eyes glowing faintly through the jelly
    for s, rz in ((-1, .5), (1, -.4)):
        c = Vector((s * .36, .12, -.15))
        sphere(tuple(c), (.26, .3, .24), EMB, 14, 8, rot=(0, 0, rz))
        sphere(tuple(c + Vector((0, -.26, .06))), (.2, .18, .18), EMB, 12, 8)
        for e in (-1, 1): sphere(tuple(c + Vector((e * .08, -.4, .1))), (.05, .03, .05), EYE, 8, 5)
        for k in range(3): cone(c + Vector((s * .15, -.1 + k * .14, -.08)), c + Vector((s * .28, -.2 + k * .14, -.2)), .035, .015, EMB, 5)
    # face: two big eyes high on the front, a wide grin with stubby teeth
    eyes(.34, -.86, .2, .25, .16, .29, tilt=.3, brow=False)
    torus((0, -.93, -.2), .3, .04, accent("GlowMouth", 1.6, .4), rot=(math.radians(80), 0, 0), maj=20, mn=6, scale=(.75, .32, 1))
    for x in (-.2, -.07, .07, .2): cone((x, -.95, -.14), (x, -.97, -.24), .045, 0, TOOTH, 5)
    # glowing pink spots on the dome
    for x, y, z, r in ((-.45, .15, .5, .1), (.4, .3, .48, .12), (0, .55, .5, .09), (.15, -.2, .68, .07), (-.25, .62, .25, .08), (.62, -.1, .2, .07)):
        sphere((x, y, z), (r, r, r * .7), SPIKE, 10, 6)
    # drips and four stubby feet
    for x, y in ((-.7, -.4), (.72, -.35), (-.62, .55), (.66, .5)):
        sphere((x, y, -.82), (.2, .22, .12), JELLY, 12, 6)
    for x, y in ((-.92, .0), (.9, .2), (.2, .9)): sphere((x * .98, y, -.55), (.07, .07, .14), JELLY, 8, 6)

def shell():
    # SHELLBACK: a low armoured beetle, banded shell (the armour: it falls off when a defender strips it), horned head plate
    SH = mat("Shell", 0x9a5420, .3, .3, coat=.8)                       # copper plates
    SEAM = accent("ShellGlow", 1.8, .4)       # ShellGlow / ShellSpike: glow, and gone with the armour
    STUD = accent("ShellSpike")
    b = sphere((0, .05, -.32), (.78, .98, .5), BODY, 24, 12); bumpy(b, .03, .3)
    sphere((0, -.82, -.28), (.42, .36, .32), BODY, 18, 10)                  # head
    eyes(.2, -1.1, -.22, .13, .08, .14, tilt=.4, brow=False)
    for s in (-1, 1): horn((s * .14, -1.08, -.42), (s * .26, -1.25, -.5), (s * .2, -1.3, -.36), .06, TOOTH, 6, 3)  # mandibles
    # the shell: five overlapping bands, highest in the middle, glowing seams between them
    for i, (y, h, w) in enumerate(((-.62, .5, .78), (-.3, .66, .95), (.04, .72, 1.02), (.38, .64, .96), (.68, .48, .76))):
        sphere((0, y, -.2), (w, .3, h), SH, 28, 12)
        if i: torus((0, y - .16, -.2), 1, .025, SEAM, rot=(math.radians(90), 0, 0), maj=28, mn=5, scale=(w * .99, h * .99, 1))
        for s in (-1, 1): cone((s * w * .5, y, -.2 + h * .82), (s * w * .56, y + .1, -.2 + h * 1.0), .07, 0, STUD, 6)  # studs
    # the head plate with its horn: armour too
    sphere((0, -.85, -.08), (.46, .34, .2), SH, 18, 8, rot=(math.radians(-15), 0, 0))
    horn((0, -.95, .0), (0, -1.2, .1), (0, -1.28, .42), .11, SH, 8, 4)
    cone((0, -1.28, .42), (0, -1.3, .5), .03, 0, STUD, 6)
    # six stubby clawed legs
    for s in (-1, 1):
        for y, sp in ((-.5, -.25), (.05, 0), (.55, .25)):
            leg(s, (.62, y, -.45), (.92, y + sp * .5, -.35), (1.0, y + sp, -.86), .12)

def drone():
    # SWARM DRONE: a wasp that flies over the road - big compound eyes, glowing striped abdomen, stinger, two pairs of wings
    WL = mat("WingL", 0xFFE8B0, .2, emit=0x8a6a20, estr=.3, alpha=.4)
    WR = mat("WingR", 0xFFE8B0, .2, emit=0x8a6a20, estr=.3, alpha=.4)
    STR = mat("Stripe", 0x140c06, .4)                                   # wasp stripes
    RIM = accent("Glow", 1.6, .4)
    sphere((0, -.12, .02), (.38, .4, .36), BODY, 18, 10)                     # thorax
    sphere((0, -.58, .06), (.32, .28, .3), BODY, 18, 10)                     # head
    for s in (-1, 1):                                                       # compound eyes wrap the head
        sphere((s * .2, -.68, .12), (.17, .16, .2), EYE, 16, 10, rot=(0, 0, s * .5))
        horn((s * .08, -.75, .3), (s * .2, -.95, .55), (s * .32, -1.0, .5), .025, BODY, 5, 3)   # antennae
        sphere((s * .32, -1.0, .5), (.04,) * 3, SPIKE, 8, 5)
    for s in (-1, 1): cone((s * .08, -.82, -.08), (s * .03, -.9, -.2), .04, 0, TOOTH, 5)
    # the abdomen: three segments going back and down, each with a glowing band
    for i, (y, z, r) in enumerate(((.38, -.04, .3), (.68, -.12, .26), (.94, -.22, .19))):
        sphere((0, y, z), (r * 1.05, r * 1.25, r), BODY, 16, 9, rot=(math.radians(-14), 0, 0))
        torus((0, y + .02, z), r * 1.0, .06, STR, rot=(math.radians(76), 0, 0), maj=18, mn=5)
    cone((0, 1.1, -.3), (0, 1.36, -.42), .08, 0, SPIKE, 8)
    # dangling legs
    for s in (-1, 1):
        for y, back in ((-.3, -.15), (-.08, 0), (.12, .2)):
            chain([Vector((s * .25, y, -.15)), Vector((s * .42, y + back * .5, -.32)), Vector((s * .34, y + back, -.68))], [.05, .04, .02], BODY, 6)
    # wings: a big front pair and a smaller back pair per side, hinged on the thorax
    for s, W in ((-1, WL), (1, WR)):
        sphere((s * .82, -.18, .42), (.62, .22, .025), W, 16, 6, rot=(math.radians(4), 0, s * math.radians(-12)))
        sphere((s * .7, .14, .36), (.48, .17, .02), W, 14, 6, rot=(0, 0, s * math.radians(16)))
        torus((s * .82, -.18, .42), 1, .018, RIM, rot=(0, 0, s * math.radians(-12)), maj=20, mn=4, scale=(.62, .22, 1))   # glowing rim

def brute():
    # BRUTE: a hulking knuckle-walker - huge shoulders, small sunk head with tusks, three big back spikes, glowing cracks
    CRACK = mat("Glow", 0xFF6A3D, .4, emit=0xFF4A1A, estr=2.0)          # lava cracks
    t = sphere((0, .05, .02), (.82, .72, .62), BODY, 24, 14, rot=(math.radians(-12), 0, 0)); bumpy(t, .05, .35)   # torso
    for s in (-1, 1):
        sh = sphere((s * .6, -.25, .3), (.46, .46, .42), BODY, 18, 10); bumpy(sh, .04, .3)                          # shoulders
    sphere((0, .55, -.15), (.6, .45, .45), BODY, 18, 10)                                                            # hips
    sphere((0, -.66, .02), (.3, .3, .28), BODY, 16, 10)                                                            # head, sunk low
    sphere((0, -.78, .2), (.32, .2, .1), BODY, 12, 6)                                                              # heavy brow
    eyes(.13, -.93, .07, .09, .06, .08, tilt=.5, brow=False)
    sphere((0, -.86, -.15), (.26, .2, .14), BODY, 12, 8)                                                           # jaw
    for s in (-1, 1): horn((s * .18, -.95, -.2), (s * .26, -1.1, -.15), (s * .24, -1.08, .08), .06, TOOTH, 6, 3)   # tusks
    # the arms: thick, forearm reaching down to big knuckles in front; legs short behind
    for s in (-1, 1):
        chain([Vector((s * .72, -.3, .2)), Vector((s * .98, -.45, -.25)), Vector((s * .84, -.7, -.78))], [.25, .22, .25], BODY, 12)
        fist = sphere((s * .84, -.72, -.75), (.26, .26, .2), BODY, 14, 8)
        for k in (-1, 0, 1): cone((s * (.84 + k * .1), -.92, -.72), (s * (.86 + k * .12), -1.06, -.8), .06, 0, SPIKE, 6)  # claws
        chain([Vector((s * .45, .6, -.35)), Vector((s * .62, .5, -.62)), Vector((s * .5, .62, -.86))], [.22, .18, .16], BODY, 10)
        sphere((s * .5, .55, -.86), (.2, .26, .1), BODY, 12, 6)
        # glowing cracks over the shoulders
        for k in range(3):
            a = Vector((s * (.4 + k * .1), -.35 + k * .1, .62 - k * .06)); cone(a, a + Vector((s * .16, .1, -.12)), .03, .015, CRACK, 5)
    # three big curved back spikes
    for y, z, h in ((-.2, .62, .55), (.15, .62, .48), (.48, .45, .36)):
        horn((0, y, z - .05), (0, y + .05, z + h * .6), (0, y + .25, z + h), .17, SPIKE, 8, 4)

def phase():
    # PHASER: a slim stalker on stilt legs that slips in and out of sight - phase rings, one tall dorsal fin, long tail
    RING = accent("Glow", 2.0, .3)
    b = sphere((0, .05, .12), (.34, .7, .32), BODY, 20, 12, rot=(math.radians(-8), 0, 0))
    sphere((0, -.6, .3), (.22, .28, .2), BODY, 16, 10, rot=(math.radians(-20), 0, 0))     # neck
    sphere((0, -.9, .36), (.2, .32, .16), BODY, 16, 10, rot=(math.radians(-8), 0, 0))     # long head
    for s in (-1, 1):                                                                     # narrow slit eyes, swept back
        sphere((s * .12, -1.06, .42), (.06, .16, .05), EYE, 12, 6, rot=(0, s * -.5, s * .35))
    for s in (-1, 1): horn((s * .05, -1.16, .28), (s * .07, -1.25, .2), (s * .03, -1.22, .1), .03, TOOTH, 5, 3)
    # phase rings around the body
    for y, R in ((-.3, .4), (.05, .44), (.4, .38)):
        torus((0, y, .12), R, .022, RING, rot=(math.radians(90 - 8), 0, 0), maj=28, mn=5, scale=(1, .9, 1))
    horn((0, -.15, .4), (0, .1, .95), (0, .5, 1.0), .13, SPIKE, 8, 5)                     # dorsal fin
    # the tail: tapering, curling up, pink tip
    pts = [Vector((0, .7, .05)), Vector((0, 1.0, -.05)), Vector((0, 1.25, .05)), Vector((0, 1.4, .28))]
    chain(pts, [.16, .1, .06, .03], BODY, 8)
    cone(pts[-1], pts[-1] + Vector((0, .05, .18)), .04, 0, SPIKE, 6)
    # four long stilt legs, digitigrade
    for s in (-1, 1):
        for y, sp in ((-.32, -.25), (.38, .25)):
            hip = Vector((s * .25, y, 0)); knee = Vector((s * .6, y + sp * .4, .32)); ank = Vector((s * .72, y + sp * .8, -.45)); foot = Vector((s * .74, y + sp, -.9))
            chain([hip, knee, ank, foot], [.07, .055, .04, .025], BODY, 6)
            cone(foot + Vector((0, 0, .06)), foot + Vector((0, -.06, -.04)), .03, 0, SPIKE, 5)

def brood():
    # BROOD MOTHER (boss): a spider-mother with a huge egg sac full of glowing eggs - she lays Skitters as she walks
    EGG = mat("GlowEgg", 0xFF8A3D, .3, emit=0xFF6A1A, estr=2.4)
    VEIN = accent("Glow", 1.6, .4)
    sac = sphere((0, .38, .12), (.82, .84, .74), BODY, 36, 20); bumpy(sac, .05, .35)       # the egg sac
    sphere((0, -.42, -.08), (.5, .48, .42), BODY, 24, 14)                                 # cephalothorax
    sphere((0, -.82, .0), (.34, .3, .3), BODY, 20, 12)                                    # head
    # six eyes: two big, four small above
    eyes(.15, -1.06, .02, .12, .08, .14, tilt=.35, brow=False)
    for x, z, r in ((-.22, .2, .06), (.22, .2, .06), (-.08, .26, .05), (.08, .26, .05)): sphere((x, -1.0, z), (r, r * .8, r), EYE, 10, 6)
    for s in (-1, 1): horn((s * .12, -1.06, -.16), (s * .24, -1.25, -.2), (s * .1, -1.32, -.06), .07, SPIKE, 8, 4)   # fangs
    # eggs bulging out of the sac, veins running between them
    rnd = random.Random(3); eggs = []
    for i in range(16):
        u = rnd.uniform(-.85, .9); th = rnd.uniform(-2.4, 2.4)
        n = Vector((math.sin(th) * math.sqrt(1 - u * u), u, math.cos(th) * math.sqrt(1 - u * u)))
        if n.z < -.15: continue
        p = Vector((0, .38, .12)) + Vector((n.x * .8, n.y * .82, n.z * .72)); r = rnd.uniform(.09, .15)
        sphere(tuple(p), (r, r, r * 1.2), EGG, 12, 8, rot=(rnd.random(), rnd.random(), 0)); eggs.append(p)
    for i in range(len(eggs) - 1):
        a, b = eggs[i], eggs[i + 1]
        if (a - b).length < .7: cone(a, b, .02, .02, VEIN, 4)
    # five spikes along the top of the sac
    for k, (y, z) in enumerate(((-.1, .74), (.2, .86), (.5, .86), (.8, .66), (1.02, .38))):
        cone((0, y, z - .1), (0, y + .2, z + .3 - k * .03), .1, 0, SPIKE, 8)
    # the ovipositor at the back, glowing
    cone((0, 1.15, -.05), (0, 1.32, -.2), .16, .08, BODY, 12); sphere((0, 1.33, -.21), (.09, .06, .09), EGG, 10, 6)
    # eight arching legs
    for s in (-1, 1):
        for y, sp in ((-.68, -.55), (-.45, -.18), (-.22, .2), (0, .55)):
            hip = Vector((s * .36, y, -.08)); knee = Vector((s * 1.0, y + sp * .4, .48)); foot = Vector((s * 1.25, y + sp, -.9))
            chain([hip, knee, foot], [.09, .07, .03], BODY, 8)
            cone(foot + Vector((0, 0, .1)), foot + Vector((s * .02, 0, -.04)), .035, 0, SPIKE, 6)

def queen():
    # THE SWARM QUEEN (boss): tall and regal, upright armoured torso on a long segmented abdomen, two scythe arms,
    # two horns swept straight back (no crown), folded wings. Shoulder + back plates are her armour.
    SH = mat("Shell", 0x1c1226, .22, .3, coat=.9)                      # obsidian armour
    BAND = accent("Glow", 1.8, .4)
    MEM = mat("Membrane", 0x4a2a7a, .25, emit=0x3a1a70, estr=.2, alpha=.45)
    HORN = mat("Horn", 0x1c1226, .22, coat=.9)
    STUD = accent("ShellSpike")
    # abdomen: four segments trailing back on the ground, banded glow
    for i, (y, z, r) in enumerate(((.25, -.4, .5), (.6, -.5, .46), (.92, -.6, .38), (1.18, -.7, .27))):
        a = sphere((0, y, z), (r * 1.1, r * .9, r * .8), BODY, 22, 12); bumpy(a, .025, .3)
        torus((0, y - r * .78, z), r * .9, .03, BAND, rot=(math.radians(90), 0, 0), maj=24, mn=5, scale=(1.1, .8, 1))
        sphere((0, y, z + r * .62), (r * .95, r * .78, r * .3), SH, 18, 8)              # back plate (armour)
    # upright torso
    t = sphere((0, -.32, .12), (.42, .36, .6), BODY, 22, 14, rot=(math.radians(14), 0, 0)); bumpy(t, .02, .3)
    sphere((0, -.42, .58), (.2, .18, .2), BODY, 14, 8)                                  # neck
    # head: long, tilted back, two pairs of eyes, mandibles; horns sweep straight back
    sphere((0, -.55, .86), (.24, .32, .22), BODY, 20, 12, rot=(math.radians(-25), 0, 0))
    eyes(.13, -.8, .9, .09, .06, .1, tilt=.45, brow=False)
    for s in (-1, 1): sphere((s * .16, -.7, 1.04), (.05, .04, .05), EYE, 8, 5)
    for s in (-1, 1):
        horn((s * .12, -.45, 1.0), (s * .26, -.2, 1.3), (s * .3, .25, 1.36), .09, HORN, 8, 5)
        horn((s * .1, -.86, .74), (s * .18, -.98, .64), (s * .08, -1.0, .54), .04, TOOTH, 6, 3)
    # shoulder armour
    for s in (-1, 1):
        sphere((s * .4, -.35, .42), (.3, .28, .22), SH, 16, 8, rot=(0, s * .4, 0))
        cone((s * .52, -.35, .55), (s * .72, -.25, .78), .08, 0, STUD, 6)
    # scythe arms: upper arm out, forearm folded forward with a long pink blade; a small pair below
    for s in (-1, 1):
        sh = Vector((s * .45, -.38, .4)); el = Vector((s * .7, -.62, .05)); wr = Vector((s * .52, -1.0, .32))
        chain([sh, el, wr], [.1, .08, .06], BODY, 8)
        horn(wr, wr + Vector((s * .02, -.18, .32)), wr + Vector((s * -.06, .12, .52)), .07, SPIKE, 8, 5)
        chain([Vector((s * .3, -.5, .02)), Vector((s * .42, -.72, -.12)), Vector((s * .25, -.86, -.08))], [.05, .04, .03], BODY, 6)
    # four legs under the torso / abdomen joint
    for s in (-1, 1):
        for y, sp in ((-.32, -.3), (.1, .2)):
            hip = Vector((s * .3, y, -.25)); knee = Vector((s * .78, y + sp * .4, .05)); foot = Vector((s * .9, y + sp, -.9))
            chain([hip, knee, foot], [.1, .08, .04], BODY, 8)
            cone(foot + Vector((0, 0, .1)), foot + Vector((0, -.04, -.05)), .04, 0, SPIKE, 6)
    # folded wings along the back
    for s in (-1, 1):
        sphere((s * .2, .35, .2), (.22, .8, .04), MEM, 16, 6, rot=(math.radians(-18), s * math.radians(-28), s * math.radians(8)))
    # seven spikes: down the abdomen and on the back
    for y, z, h in ((-.18, .5, .3), (.3, .05, .3), (.62, -.08, .28), (.94, -.25, .22), (1.2, -.42, .18)):
        cone((0, y, z), (0, y + .14, z + h), .07, 0, SPIKE, 6)

{"blob": blob, "shell": shell, "drone": drone, "brute": brute, "phase": phase, "brood": brood, "queen": queen}[KIND]()

# one object for the game: apply the bumps, bake transforms, join
for o in sc.objects:
    o.select_set(True); bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join()
bug = bpy.context.object; bug.name = KIND.capitalize()
tris = sum(len(p.vertices) - 2 for p in bug.data.polygons)
bb = [bug.matrix_world @ Vector(c) for c in bug.bound_box]
print("TRIS", KIND, tris, "BOX", [round(min(v[i] for v in bb), 2) for i in range(3)], [round(max(v[i] for v in bb), 2) for i in range(3)])
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, KIND + ".glb"), export_format="GLB", use_selection=True, export_apply=True)

# --- the photos (same rig as the Skitter)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb(0x0B0618), 1); w.node_tree.nodes["Background"].inputs[1].default_value = .6
def light(name, kind, loc, energy, col, size=2, at=(0, 0, 0)):
    L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = col
    if kind == "AREA": L.size = size
    o = bpy.data.objects.new(name, L); o.location = loc; sc.collection.objects.link(o)
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
light("Key", "AREA", (3.5, -4.5, 4.5), 700, (1, .95, .92), 3)
light("Fill", "AREA", (-4.5, -2.5, 1.5), 160, srgb(0xB09FFF), 4)
light("Rim", "AREA", (-1.5, 4.5, 3.0), 900, srgb(0xD8D0FF), 3)
light("Rim2", "AREA", (3, 3.5, 1.5), 500, srgb(0x9FC0FF), 3)
bpy.ops.mesh.primitive_circle_add(vertices=64, radius=12, fill_type="NGON", location=(0, 0, -.92))
bpy.context.object.data.materials.append(mat("Floor", 0x1a3a24, .7))
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 55
sc.render.engine = "CYCLES"; sc.cycles.samples = 16 if FAST else 40; sc.cycles.use_denoising = True; sc.cycles.device = "CPU"
sc.render.resolution_x = 700 if FAST else 900; sc.render.resolution_y = 560 if FAST else 700
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "Medium High Contrast"; sc.view_settings.exposure = -.6
ng = bpy.data.node_groups.new("Compositor", "CompositorNodeTree"); ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
rl = ng.nodes.new("CompositorNodeRLayers"); gl = ng.nodes.new("CompositorNodeGlare"); go = ng.nodes.new("NodeGroupOutput")
gl.inputs["Type"].default_value = "Bloom"
for k_, v_ in (("Threshold", 1.0), ("Strength", 0.8), ("Size", 0.5), ("Quality", "High")):
    try: gl.inputs[k_].default_value = v_
    except Exception as e: print("glare", k_, e)
ng.links.new(rl.outputs["Image"], gl.inputs["Image"]); ng.links.new(gl.outputs["Image"], go.inputs[0]); sc.compositing_node_group = ng
sc.render.compositor_device = "CPU"
mid = .15 if KIND != "drone" else 0
if KIND == "drone":
    for o in sc.objects:
        if o.type == "MESH" and o.name.startswith("Circle"): o.location.z = -1.4
views = [("three-quarter", 40, 22, 7.6), ("front", 0, 8, 7.2)] if not FAST else [("three-quarter", 40, 22, 7.6)]
if not FAST: views.append(("game", 25, 55, 8.5))
for name, ang, el, dist in views:
    a = math.radians(-90 + ang); e = math.radians(el)
    cam.location = (dist * math.cos(e) * math.cos(a), dist * math.cos(e) * math.sin(a), dist * math.sin(e))
    cam.rotation_euler = (Vector((0, 0, mid)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(OUT, f"{KIND}-{name}.png"); bpy.ops.render.render(write_still=True)
print("DONE")
