# Builds blender-city/lightning-wolves-city.blend (run with Blender's Python, bpy 5.3):
#   MODE=save BLEND=<out.blend> PACK=<folder with 01-covers 02-music-videos 03-neon-cards 04-merch 05-logo> python lightning-wolves-city.py
#   MODE=frames ONLY=73,529 FRAMES=<out/prefix_> PACK=... SAMPLES=16 W=640 H=360 python lightning-wolves-city.py   (test frames)
# The assets come from the merch media pack (covers, music-video clips, neon/merch/logo cards).
# Lightning Wolves City in Blender (Cycles) - Lazy Jo's world intro, rendered for real.
# Same plan as the live version: storm over HQ, an avenue of glass towers, Lazy Jo Square walled with screens, the saucer.
# Blender coordinates: Z up, the avenue runs toward -Y.
import bpy, math, random, os, sys
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PACK = os.environ.get("PACK", "")
OUT = os.environ.get("OUT", "/tmp/frame.png")
random.seed(7)

SQ = -280.0      # Lazy Jo Square (y)
PLAZA = 42.0     # half its size
HQY = SQ - 210.0 # Lightning Wolves HQ

# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
cy = sc.cycles
cy.device = "CPU"
cy.samples = int(os.environ.get("SAMPLES", "32"))
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.04
cy.use_denoising = True
try: cy.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 2; cy.volume_bounces = 0
cy.caustics_reflective = False; cy.caustics_refractive = False
cy.blur_glossy = 1.0
sc.render.resolution_x = int(os.environ.get("W", "1280")); sc.render.resolution_y = int(os.environ.get("H", "720"))
sc.render.resolution_percentage = 100
sc.render.film_transparent = False
sc.view_settings.view_transform = "AgX"
for look in ("AgX - Medium High Contrast", "Medium High Contrast", "AgX - Punchy", "Punchy"):
    try: sc.view_settings.look = look; break
    except Exception: pass
sc.render.use_persistent_data = True

# ---------------------------------------------------------------- helpers
def node(nt, kind, loc=(0, 0), **inputs):
    n = nt.nodes.new(kind); n.location = loc
    for k, v in inputs.items():
        if k in n.inputs: n.inputs[k].default_value = v
    return n
def link(nt, a, b): nt.links.new(a, b)
def mat_emit(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = node(nt, "ShaderNodeOutputMaterial"); e = node(nt, "ShaderNodeEmission", Color=(*color, 1), Strength=strength)
    link(nt, e.outputs[0], o.inputs[0]); return m
def mat_image(name, path, strength=3.0, movie=False, offset=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = node(nt, "ShaderNodeOutputMaterial"); t = node(nt, "ShaderNodeTexImage")
    img = bpy.data.images.load(path, check_existing=True)
    if movie:
        img.source = "MOVIE"; t.image_user.frame_duration = 912; t.image_user.use_auto_refresh = True; t.image_user.use_cyclic = True; t.image_user.frame_offset = offset
    t.image = img
    e = node(nt, "ShaderNodeEmission", Strength=strength); link(nt, t.outputs["Color"], e.inputs["Color"])
    # a little gloss on the screen glass
    g = node(nt, "ShaderNodeBsdfGlossy", Roughness=0.08); g.inputs["Color"].default_value = (0.04, 0.04, 0.05, 1)
    ad = node(nt, "ShaderNodeAddShader"); link(nt, e.outputs[0], ad.inputs[0]); link(nt, g.outputs[0], ad.inputs[1])
    link(nt, ad.outputs[0], o.inputs[0]); return m

def box(name, x, y, z, sx, sy, sz, mat, mesh=None):
    if mesh is None:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); ob = bpy.context.object
        ob.data.transform(__import__("mathutils").Matrix.Translation((0, 0, 0.5))); mesh = ob.data
    else:
        ob = bpy.data.objects.new(name, mesh); sc.collection.objects.link(ob)
    ob.name = name; ob.location = (x, y, z); ob.scale = (sx, sy, sz)
    if not ob.data.materials: ob.data.materials.append(mat)
    return ob, mesh
def plane(name, w, h, loc, rot, mat):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot); ob = bpy.context.object
    ob.name = name; ob.scale = (w, h, 1); ob.data.materials.append(mat); return ob

# ---------------------------------------------------------------- facade: glass + procedural lit windows (one material,
# varied per tower by Object Info > Random)
def facade_material():
    m = bpy.data.materials.new("facade"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = node(nt, "ShaderNodeOutputMaterial", (1400, 0))
    bs = node(nt, "ShaderNodeBsdfPrincipled", (1150, 0))
    geo = node(nt, "ShaderNodeNewGeometry", (-1400, 0)); obi = node(nt, "ShaderNodeObjectInfo", (-1400, -300))
    sp = node(nt, "ShaderNodeSeparateXYZ", (-1200, 100)); link(nt, geo.outputs["Position"], sp.inputs[0])
    sn = node(nt, "ShaderNodeSeparateXYZ", (-1200, -100)); link(nt, geo.outputs["Normal"], sn.inputs[0])
    def math(op, a, b=None, loc=(0, 0)):
        n = node(nt, "ShaderNodeMath", loc); n.operation = op
        for i, v in enumerate([a, b]):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: link(nt, v, n.inputs[i])
        return n.outputs[0]
    ax = math("ABSOLUTE", sn.outputs["X"]); az = math("ABSOLUTE", sn.outputs["Z"])
    sel = math("GREATER_THAN", ax, 0.5)
    # u along the face: Y on faces facing X, X on faces facing Y; v = height
    u = math("ADD", math("MULTIPLY", sp.outputs["Y"], sel), math("MULTIPLY", sp.outputs["X"], math("SUBTRACT", 1.0, sel)))
    v = sp.outputs["Z"]
    cu = math("DIVIDE", u, 1.55); cv = math("DIVIDE", v, 3.3)
    iu = math("FLOOR", cu); iv = math("FLOOR", cv); fu = math("FRACT", cu); fv = math("FRACT", cv)
    grid = math("MULTIPLY", math("MULTIPLY", math("GREATER_THAN", fu, 0.1), math("LESS_THAN", fu, 0.9)),
               math("MULTIPLY", math("GREATER_THAN", fv, 0.22), math("LESS_THAN", fv, 0.86)))
    # a third of the towers are glass curtain walls (no visible frames between the panes)
    curtain = math("LESS_THAN", obi.outputs["Random"], 0.35)
    win = math("MAXIMUM", grid, curtain)
    win = math("MULTIPLY", win, math("GREATER_THAN", v, 5.5))
    win = math("MULTIPLY", win, math("LESS_THAN", az, 0.5))
    cell = node(nt, "ShaderNodeCombineXYZ"); link(nt, iu, cell.inputs[0]); link(nt, iv, cell.inputs[1]); link(nt, math("MULTIPLY", obi.outputs["Random"], 97.0), cell.inputs[2])
    wn = node(nt, "ShaderNodeTexWhiteNoise"); wn.noise_dimensions = "3D"; link(nt, cell.outputs[0], wn.inputs["Vector"])
    thr = math("ADD", math("ADD", 0.66, math("MULTIPLY", obi.outputs["Random"], 0.2)), math("MULTIPLY", curtain, 0.1))
    lit = math("GREATER_THAN", wn.outputs["Value"], thr)
    # glass towers: whole floors lit in runs (offices), the rest a dark mirror
    rowc = node(nt, "ShaderNodeCombineXYZ"); link(nt, math("FLOOR", math("DIVIDE", iu, 9.0)), rowc.inputs[0]); link(nt, iv, rowc.inputs[1]); link(nt, math("MULTIPLY", obi.outputs["Random"], 53.0), rowc.inputs[2])
    rn = node(nt, "ShaderNodeTexWhiteNoise"); rn.noise_dimensions = "3D"; link(nt, rowc.outputs[0], rn.inputs["Vector"])
    rowlit = math("GREATER_THAN", rn.outputs["Value"], 0.8)
    lit = math("ADD", math("MULTIPLY", lit, math("SUBTRACT", 1.0, curtain)), math("MULTIPLY", rowlit, curtain))
    on = math("MULTIPLY", win, lit)
    # window colour: mostly warm lamp light, some cool office white, a rare coloured one
    wn2 = node(nt, "ShaderNodeTexWhiteNoise"); wn2.noise_dimensions = "4D"; link(nt, cell.outputs[0], wn2.inputs["Vector"]); wn2.inputs["W"].default_value = 3.3
    ramp = node(nt, "ShaderNodeValToRGB"); link(nt, wn2.outputs["Value"], ramp.inputs[0])
    cr = ramp.color_ramp; cr.interpolation = "CONSTANT"
    cr.elements[0].position = 0.0; cr.elements[0].color = (1.0, 0.58, 0.26, 1)
    cr.elements[1].position = 0.5; cr.elements[1].color = (1.0, 0.7, 0.42, 1)
    e = cr.elements.new(0.74); e.color = (0.78, 0.84, 0.95, 1)
    e = cr.elements.new(0.95); e.color = (0.85, 0.95, 0.85, 1)
    e = cr.elements.new(0.985); e.color = (1.0, 0.45, 0.7, 1)
    wn3 = node(nt, "ShaderNodeTexWhiteNoise"); wn3.noise_dimensions = "4D"; link(nt, cell.outputs[0], wn3.inputs["Vector"]); wn3.inputs["W"].default_value = 7.7
    bright = math("ADD", 0.2, math("MULTIPLY", math("POWER", wn3.outputs["Value"], 2.0), 1.6))
    # blinds and rooms: light varies inside a window, brighter at the top of the room
    blinds = node(nt, "ShaderNodeTexNoise"); blinds.inputs["Scale"].default_value = 2.2; blinds.inputs["Detail"].default_value = 3
    bv = node(nt, "ShaderNodeCombineXYZ"); link(nt, u, bv.inputs[0]); link(nt, v, bv.inputs[1]); link(nt, bv.outputs[0], blinds.inputs["Vector"])
    room = math("ADD", 0.55, math("MULTIPLY", blinds.outputs["Fac"], 0.7))
    room = math("MULTIPLY", room, math("ADD", 0.6, math("MULTIPLY", fv, 0.5)))
    strength = math("MULTIPLY", math("MULTIPLY", on, bright), room)
    strength = math("MULTIPLY", strength, math("SUBTRACT", 1.0, math("MULTIPLY", curtain, 0.45)))
    link(nt, ramp.outputs["Color"], bs.inputs["Emission Color"]); link(nt, strength, bs.inputs["Emission Strength"])
    # glass in the window cells (reflects the city), concrete/metal between
    mix = node(nt, "ShaderNodeMix"); mix.data_type = "RGBA"; link(nt, win, mix.inputs["Factor"])
    # concrete between the windows: a little lighter on some towers, darker on others
    conc = node(nt, "ShaderNodeMix"); conc.data_type = "RGBA"; link(nt, obi.outputs["Random"], conc.inputs["Factor"])
    conc.inputs["A"].default_value = (0.018, 0.019, 0.022, 1); conc.inputs["B"].default_value = (0.06, 0.058, 0.055, 1)
    link(nt, conc.outputs["Result"], mix.inputs["A"]); mix.inputs["B"].default_value = (0.008, 0.01, 0.016, 1)
    link(nt, mix.outputs["Result"], bs.inputs["Base Color"])
    rough = math("ADD", 0.55, math("MULTIPLY", win, -0.52)); link(nt, rough, bs.inputs["Roughness"])
    link(nt, math("ADD", 0.15, math("MULTIPLY", curtain, 0.55)), bs.inputs["Metallic"])
    link(nt, bs.outputs[0], out.inputs[0])
    return m

def road_material():
    m = bpy.data.materials.new("wet_road"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = node(nt, "ShaderNodeOutputMaterial", (600, 0)); bs = node(nt, "ShaderNodeBsdfPrincipled", (300, 0))
    bs.inputs["Base Color"].default_value = (0.012, 0.012, 0.014, 1)
    tc = node(nt, "ShaderNodeTexCoord", (-600, 0)); nz = node(nt, "ShaderNodeTexNoise", (-400, 0)); nz.inputs["Scale"].default_value = 0.08; nz.inputs["Detail"].default_value = 6
    link(nt, tc.outputs["Object"], nz.inputs["Vector"])
    ramp = node(nt, "ShaderNodeValToRGB", (-150, 0)); link(nt, nz.outputs["Fac"], ramp.inputs[0])
    ramp.color_ramp.elements[0].position = 0.45; ramp.color_ramp.elements[0].color = (0.02, 0.02, 0.02, 1)   # puddles: mirror
    ramp.color_ramp.elements[1].position = 0.6; ramp.color_ramp.elements[1].color = (0.35, 0.35, 0.35, 1)  # wet asphalt
    link(nt, ramp.outputs["Color"], bs.inputs["Roughness"])
    bump = node(nt, "ShaderNodeBump", (0, -250)); bump.inputs["Strength"].default_value = 0.08
    nz2 = node(nt, "ShaderNodeTexNoise", (-300, -300)); nz2.inputs["Scale"].default_value = 40; link(nt, tc.outputs["Object"], nz2.inputs["Vector"])
    link(nt, nz2.outputs["Fac"], bump.inputs["Height"]); link(nt, bump.outputs[0], bs.inputs["Normal"])
    link(nt, bs.outputs[0], out.inputs[0]); return m

FAC = facade_material(); ROAD = road_material()
DARK = bpy.data.materials.new("dark"); DARK.use_nodes = True; DARK.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.02, 0.02, 0.025, 1); DARK.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.4
NEON = [(1, 0.72, 0.05), (1, 0.15, 0.6), (0.1, 0.8, 1), (0.55, 0.35, 1), (1, 0.45, 0.0), (0.3, 1, 0.6)]
NEON_M = [mat_emit(f"neon{i}", c, 16.0) for i, c in enumerate(NEON)]

# ---------------------------------------------------------------- world: night sky, purple city glow at the horizon
w = bpy.data.worlds.new("night"); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
wo = node(nt, "ShaderNodeOutputWorld", (600, 0)); bg = node(nt, "ShaderNodeBackground", (400, 0)); bg.inputs["Strength"].default_value = 1.0
tc = node(nt, "ShaderNodeTexCoord", (-400, 0)); sep = node(nt, "ShaderNodeSeparateXYZ", (-200, 0)); link(nt, tc.outputs["Generated"], sep.inputs[0])
ramp = node(nt, "ShaderNodeValToRGB", (0, 0)); link(nt, sep.outputs["Z"], ramp.inputs[0])
ramp.color_ramp.elements[0].position = 0.48; ramp.color_ramp.elements[0].color = (0.05, 0.025, 0.08, 1)
ramp.color_ramp.elements[1].position = 0.75; ramp.color_ramp.elements[1].color = (0.004, 0.007, 0.022, 1)
link(nt, ramp.outputs["Color"], bg.inputs["Color"]); link(nt, bg.outputs[0], wo.inputs[0])

# ---------------------------------------------------------------- the ground
plane("road", 1400, 1400, (0, -300, 0), (0, 0, 0), ROAD)
paint = mat_emit("paint", (0.8, 0.8, 0.8), 0.25)
for y in range(80, int(SQ + PLAZA), -12): plane("dash", 0.3, 4, (0, y, 0.01), (0, 0, 0), paint)
gold_line = mat_emit("kerb", (1, 0.72, 0.1), 1.2)
for sx in (-1, 1): plane("kerb", 0.25, 90 - (SQ + PLAZA), (sx * 12.4, (90 + SQ + PLAZA) / 2, 0.01), (0, 0, 0), gold_line)
for yc in (SQ + PLAZA + 3, SQ - PLAZA - 3):
    for x in range(-12, 13, 3): plane("zebra", 1.3, 5, (x, yc, 0.01), (0, 0, 0), paint)

# ---------------------------------------------------------------- towers
_, CUBE = None, None
def tower(x, y, w_, d, h, base=0.0):
    global CUBE
    ob, CUBE = box("tower", x, y, base, d, w_, h, FAC, CUBE)
    return ob
fronts = []
for side in (-1, 1):
    for row in (0, 1):
        y = 90.0
        while y > SQ + PLAZA + 44:
            w_ = random.uniform(11, 24); d = random.uniform(16, 34) if row else random.uniform(12, 22); h = random.uniform(80, 220) if row else random.uniform(26, 120)
            inner = (14 + 24 + random.uniform(0, 8)) if row else 14
            cx = side * (inner + d / 2); cyy = y - w_ / 2
            tower(cx, cyy, w_, d, h)
            if h > 95 and random.random() < 0.6:
                k = random.uniform(0.62, 0.82); tower(cx, cyy, w_ * k, d * k, random.uniform(14, 46), base=h)
            if not row: fronts.append((cx, cyy, w_, d, h, side))
            y -= w_ + (random.uniform(2, 9) if row else random.uniform(1.5, 5))
plaza = []
for i, yc in enumerate((SQ + 28, SQ, SQ - 28)):
    plaza.append((PLAZA + 20, yc, 26, 40, (118, 156, 104)[i], "e")); plaza.append((-PLAZA - 20, yc, 26, 40, (132, 98, 146)[i], "w"))
for sx in (-1, 1):
    plaza.append((sx * (14 + (PLAZA - 14) / 2), SQ - PLAZA - 20, 40, PLAZA - 14, 150 if sx < 0 else 120, "n"))
    plaza.append((sx * (14 + (PLAZA - 14) / 2), SQ + PLAZA + 20, 40, PLAZA - 14, 96 if sx < 0 else 124, "s"))
    for sy in (-1, 1): tower(sx * (PLAZA + 20), SQ + sy * (PLAZA + 20), 40, 40, random.uniform(110, 180))
for (x, y, w_, d, h, f) in plaza: tower(x, y, w_, d, h)
centre, _ = box("centre", 0, SQ, 0, 12, 12, 66, DARK)
tower(0, HQY, 52, 52, 300); tower(0, HQY, 34, 34, 34, base=300)
for i in range(110):
    a = random.uniform(-math.pi, math.pi); r = random.uniform(130, 520); x = math.cos(a) * r * 1.2; y = SQ - 60 + math.sin(a) * r
    if abs(x) < 70 and y > SQ - 80: continue
    tower(x, y, random.uniform(16, 40), random.uniform(16, 40), random.uniform(60, 260))

# neon edges on street corners
for (cx, cyy, w_, d, h, side) in fronts:
    if random.random() < 0.45:
        fx = cx - side * d / 2 + side * 0.15; m = random.choice(NEON_M)
        box("neon", fx, cyy + w_ / 2 - 0.15, 0, 0.25, 0.25, h, m, None)
        box("neon", fx, cyy, h - 0.2, 0.25, w_, 0.25, m, None)

# shop fronts (warm glowing glass at street level)
SHOP = [mat_emit(f"shop{i}", c, s) for i, (c, s) in enumerate([((1, 0.7, 0.4), 1.1), ((1, 0.8, 0.58), 0.9), ((1, 0.62, 0.36), 1.0), ((0.95, 0.85, 0.7), 0.8)])]
for (cx, cyy, w_, d, h, side) in fronts:
    n = max(1, int(w_ // 7))
    for k in range(n):
        if random.random() < 0.8:
            plane("shop", w_ / n - 1.2, 3.6, (cx - side * (d / 2 + 0.06), cyy - w_ / 2 + (k + 0.5) * (w_ / n), 2.4), (math.pi / 2, 0, math.pi / 2 * (-side)), random.choice(SHOP))

# street lamps: real lights + a glowing head
lamp_glow = mat_emit("lamp", (1, 0.78, 0.5), 40)
for y in range(80, int(SQ + PLAZA + 6), -26):
    for sx in (-1, 1):
        box("pole", sx * 11.6, y, 0, 0.25, 0.25, 9, DARK, None)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.35, location=(sx * 10.8, y, 8.8)); bpy.context.object.data.materials.append(lamp_glow)
        bpy.ops.object.light_add(type="POINT", location=(sx * 10.8, y, 8.2)); L = bpy.context.object.data; L.energy = 900; L.color = (1, 0.78, 0.5); L.shadow_soft_size = 0.6

# ---------------------------------------------------------------- screens
covers = sorted(os.listdir(f"{PACK}/01-covers")) if PACK else []
# Get What I Want and LA Vibe first (Jo), then the rest
covers.sort(key=lambda c: (0 if "get-what" in c else 1 if "la-vibe" in c else 2 if "life-be" in c else 3, c))
cards = []
vids = sorted(os.listdir(f"{PACK}/02-music-videos")) if PACK else []
CM = [mat_image(f"cover{i}", f"{PACK}/01-covers/{c}", 4.0) for i, c in enumerate(covers)]
# Jo 2026-12-01: text only ONCE ("LAZY JO WORLD"), everything else pictures; no merch on the screens
photos = sorted(os.listdir(f"{PACK}/07-photos")) if PACK else []
PH = [mat_image(f"photo{i}", f"{PACK}/07-photos/{c}", 3.6) for i, c in enumerate(photos)]
TITLE_POS = None
TITLE = mat_image("title", f"{PACK}/08-title/lazy-jo-world.jpg", 5.0) if PACK else None
WM = {}
VM = [mat_image(f"video{i}", f"{PACK}/02-music-videos/{v}", 4.0, movie=True, offset=i * 37) for i, v in enumerate(vids)]
LOOP = [mat_image(f"loop{k}", f"{PACK}/06-loops/lazyjo-music-videos-loop.mp4", 4.0, movie=True, offset=k * 149) for k in range(3)] if PACK else []
PERF = mat_image("performance", f"{PACK}/06-loops/lazyjo-performance.mp4", 4.2, movie=True) if PACK else None
MERCH = None
LOGO = mat_image("logo", f"{PACK}/05-logo/lightning-wolves-wide.jpg", 3.5) if PACK else None
ci = [0]
def nxt(lst): ci[0] += 1; return lst[ci[0] % len(lst)] if lst else DARK
wordlist = PH  # where word cards used to go: his photos
def screen(mat, w_, h, x, y, z, face):
    # face: direction the screen looks: "+x", "-x", "+y", "-y"
    rot = {"+x": (math.pi / 2, 0, math.pi / 2), "-x": (math.pi / 2, 0, -math.pi / 2), "+y": (math.pi / 2, 0, math.pi), "-y": (math.pi / 2, 0, 0)}[face]
    # (a plane's front is +Z; rotating X by 90 makes it face -Y; then spin)
    plane("screen", w_, h, (x, y, z), rot, mat)
for i, (cx, cyy, w_, d, h, side) in enumerate(fronts):
    if h < 34 or w_ < 13 or i % 3 == 1: continue
    face = "+x" if side < 0 else "-x"; fx = cx - side * (d / 2 + 0.1)
    if i % 4 == 2 and wordlist: s_ = min(w_ - 2, 13); screen(nxt(wordlist), s_, s_, fx, cyy, random.uniform(16, min(h - s_ / 2 - 3, 40)), face)
    else:
        s_ = min(w_ - 2, 13)
        m_ = MERCH if (i % 7 == 3 and MERCH) else (VM[(i // 3) % len(VM)] if (VM and i % 5 == 0) else nxt(CM))
        screen(m_, s_, s_, fx, cyy, random.uniform(13, min(h - s_ / 2 - 3, 38)), face)
vi = 0
for i, (x, y, w_, d, h, f) in enumerate(plaza):
    face = {"e": "-x", "w": "+x", "n": "+y", "s": "-y"}[f]
    fx = x - d / 2 - 0.1 if f == "e" else x + d / 2 + 0.1 if f == "w" else x
    fy = y + w_ / 2 + 0.1 if f == "n" else y - w_ / 2 - 0.1 if f == "s" else y
    if f == "n" and x < 0 and PERF:
        screen(PERF, 26, 14.6, fx, fy, 30, face)          # the giant LED wall: Lazy Jo live
        screen(PERF, 22, 12.4, fx, fy, 100, face)         # ...and again higher up, which the camera climbs past
    elif f != "s":
        m = LOOP[vi % len(LOOP)] if (LOOP and (f == "n" or i % 2 == 0)) else (MERCH if i == 3 and MERCH else VM[i % len(VM)] if VM else nxt(CM))
        if m in LOOP: vi += 1
        screen(m, 22, 22, fx, fy, 30, face)
    screen(nxt(wordlist), 14, 14, fx, fy, 52 if f != "s" else 24, face)
for k, face in enumerate(("+y", "+x", "-y", "-x")):
    off = {"+y": (0, 6.1), "+x": (6.1, 0), "-y": (0, -6.1), "-x": (-6.1, 0)}[face]
    screen(LOOP[2] if (k == 0 and LOOP) else nxt(CM), 10.5, 10.5, off[0], SQ + off[1], 14, face)
    screen(MERCH if k % 2 == 0 and MERCH else nxt(CM), 10.5, 10.5, off[0], SQ + off[1], 38, face)
    screen(PH[k % len(PH)] if PH else DARK, 10.5, 10.5, off[0], SQ + off[1], 57, face)
if LOGO: screen(LOGO, 60, 33.75, 0, HQY + 26.3, 312, "+y")
if TITLE:
    cand = [t for t in fronts if t[5] > 0 and abs(t[1] - (-86)) < t[2] / 2 + 6 and t[4] > 40]
    cand = cand or sorted([t for t in fronts if t[5] > 0 and t[4] > 40], key=lambda t: abs(t[1] + 86))[:1]
    cx_, cy_, w_, d_, h_, _ = cand[0]
    tw = min(max(w_ - 1.0, 16), 22)
    TITLE_POS = (cx_ - (d_ / 2 + 0.12), cy_, min(30.0, h_ - tw * 0.3 - 2))
    screen(TITLE, tw, tw * 1080 / 1920, *TITLE_POS, "-x")
    print("TITLE on tower at", round(cx_, 1), round(cy_, 1), "h", round(h_, 1))

# ================================================================ ANIMATION v2 (the Insane hook, 37 s) - a drone film
import bmesh
from mathutils import Quaternion, Matrix
FPS = 24; DUR = 38.0; NF = int(round(DUR * FPS))   # the Insane hook 0:00-0:38 (Jo)
sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = NF
BARS = [1.32, 7.55, 11.63, 13.77, 20.0, 26.23]
DROP = 11.63
fr = lambda t: int(round(t * FPS)) + 1
ease = lambda k: 0.0 if k <= 0 else 1.0 if k >= 1 else k * k * (3 - 2 * k)
lerp = lambda a, b, k: a + (b - a) * k
def linear(ob):
    ad = ob.animation_data
    if not ad or not ad.action: return
    for fc in getattr(ad.action, "fcurves", []) or []:
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

# ---------------------------------------------------------------- materials for the details
def pbr(name, col, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*col, 1); p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal
    if coat: p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = 0.03
    return m
CONCRETE = pbr("concrete", (0.07, 0.068, 0.065), 0.8)
STEEL = pbr("steel", (0.12, 0.12, 0.13), 0.45, 0.9)
RUBBER = pbr("rubber", (0.015, 0.015, 0.015), 0.85)
CARGLASS = pbr("carglass", (0.01, 0.012, 0.016), 0.04, 0.0, 1.0)
UNIT = bpy.data.meshes.new("unit"); _bm = bmesh.new(); bmesh.ops.create_cube(_bm, size=1.0); bmesh.ops.translate(_bm, verts=_bm.verts, vec=(0, 0, 0.5)); _bm.to_mesh(UNIT); _bm.free()
UNIT.materials.append(CONCRETE)
def part(name, x, y, z, sx, sy, sz, mat, parent=None):
    ob = bpy.data.objects.new(name, UNIT); sc.collection.objects.link(ob)
    ob.location = (x, y, z); ob.scale = (sx, sy, sz)
    ob.material_slots[0].link = "OBJECT"; ob.material_slots[0].material = mat
    if parent: ob.parent = parent
    return ob

# ---------------------------------------------------------------- the buildings: ledges, parapets, roof clutter, sidewalks
red_light = mat_emit("aviation", (1, 0.05, 0.03), 60)
detail_towers = [t for t in fronts] + [(x, y, w_, d, h, 0) for (x, y, w_, d, h, f) in plaza]
for (cx, cyy, w_, d, h, side) in detail_towers:
    for k in range(1, int(h // 24) + 1):          # a ledge every ~24 m (every 7 floors)
        z = k * 24.0
        if z < h - 4: part("ledge", cx, cyy, z, d + 0.5, w_ + 0.5, 0.35, CONCRETE)
    # parapet round the roof
    part("parapet", cx, cyy + w_ / 2 - 0.15, h, d, 0.3, 1.1, CONCRETE); part("parapet", cx, cyy - w_ / 2 + 0.15, h, d, 0.3, 1.1, CONCRETE)
    part("parapet", cx + d / 2 - 0.15, cyy, h, 0.3, w_, 1.1, CONCRETE); part("parapet", cx - d / 2 + 0.15, cyy, h, 0.3, w_, 1.1, CONCRETE)
    if h > 140 and abs(cx + 28) < 1 and abs(cyy - (SQ - 62)) < 1: continue  # the sign's roof stays clear
    for _ in range(random.randint(2, 4)):          # air-conditioning boxes
        part("hvac", cx + random.uniform(-d / 3, d / 3), cyy + random.uniform(-w_ / 3, w_ / 3), h, random.uniform(1.5, 3.5), random.uniform(1.5, 3.5), random.uniform(1.2, 2.4), STEEL)
    if random.random() < 0.35:                     # a water tank
        bpy.ops.mesh.primitive_cylinder_add(radius=1.6, depth=3.2, location=(cx + random.uniform(-d / 4, d / 4), cyy + random.uniform(-w_ / 4, w_ / 4), h + 2.6))
        bpy.context.object.data.materials.append(STEEL)
    if h > 90 and random.random() < 0.45:          # an antenna with a blinking red light
        ax, ay, ah = cx + random.uniform(-d / 4, d / 4), cyy + random.uniform(-w_ / 4, w_ / 4), random.uniform(6, 14)
        part("antenna", ax, ay, h, 0.18, 0.18, ah, STEEL)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.35, location=(ax, ay, h + ah)); bpy.context.object.data.materials.append(red_light)
for sx in (-1, 1):                                 # sidewalks + kerbs along the avenue
    part("sidewalk", sx * 13.2, (90 + SQ + PLAZA) / 2, 0, 1.6, 90 - (SQ + PLAZA), 0.15, CONCRETE)

# ---------------------------------------------------------------- THE BRAND: a giant LIGHTNING WOLVES sign on a roof over the square
SIGN_X, SIGN_Y, ROOF = -28.0, SQ - 78.0, 150.0
logo_path = f"{PACK}/05-logo/lightning-wolves-wide.jpg"
logo_png = os.environ.get("LOGO_PNG", "")
if logo_png and os.path.exists(logo_png):
    lm = bpy.data.materials.new("LW_sign"); lm.use_nodes = True; nt = lm.node_tree; nt.nodes.clear()
    o = node(nt, "ShaderNodeOutputMaterial"); t = node(nt, "ShaderNodeTexImage"); t.image = bpy.data.images.load(logo_png)
    e = node(nt, "ShaderNodeEmission", Strength=7.0); link(nt, t.outputs["Color"], e.inputs["Color"])
    tr = node(nt, "ShaderNodeBsdfTransparent"); ms = node(nt, "ShaderNodeMixShader")
    link(nt, t.outputs["Alpha"], ms.inputs["Fac"]); link(nt, tr.outputs[0], ms.inputs[1]); link(nt, e.outputs[0], ms.inputs[2]); link(nt, ms.outputs[0], o.inputs[0])
    lm.blend_method = "BLEND" if hasattr(lm, "blend_method") else None
else:
    lm = mat_image("LW_sign_fallback", logo_path, 6.0)
SW = 26.0; SH = SW * 446 / 880
plane("LW_sign", SW, SH, (SIGN_X, SIGN_Y, ROOF + 2.2 + SH / 2), (math.pi / 2, 0, math.pi), lm)
for px in (-SW * 0.42, 0, SW * 0.42):              # the steel frame behind it
    part("sign_post", SIGN_X + px, SIGN_Y - 0.6, ROOF, 0.35, 0.35, 2.2 + SH, STEEL)
for pz in (ROOF + 2.4, ROOF + 2.2 + SH * 0.95):
    part("sign_beam", SIGN_X, SIGN_Y - 0.6, pz, SW * 0.9, 0.3, 0.3, STEEL)
for px in (-8, 0, 8):                              # up-lights on the roof washing the sign
    bpy.ops.object.light_add(type="SPOT", location=(SIGN_X + px, SIGN_Y + 5, ROOF + 0.6)); L = bpy.context.object
    L.data.energy = 6000; L.data.color = (1, 0.86, 0.62); L.data.spot_size = 0.9; L.data.spot_blend = 0.6
    d = Vector((SIGN_X + px, SIGN_Y, ROOF + 7)) - L.location; L.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
plane("roof_wet", 27.5, 39.5, (SIGN_X, SQ - 62, ROOF + 0.03), (0, 0, 0), ROAD)   # a wet roof that mirrors the sign

# ---------------------------------------------------------------- the camera: a drone (looks left, right, up and down)
WP = [  # time, position, where it looks
    (0.0,   (60, 260, 215),        (0, HQY, 285)),          # in the storm, HQ in the lightning
    (3.0,   (34, 150, 140),        (0, 10, 25)),            # tilts down over the city
    (5.6,   (8, 72, 46),           (0, 46, 0)),             # dives, looking straight down at the street
    (7.55,  (0, 40, 8.5),          (0, -60, 9)),            # pulls up into the avenue
    (9.6,   (-3, 2, 7.5),          (-40, -26, 24)),         # looks LEFT at the screens
    (11.63, (-4, -48, 15),         TITLE_POS if TITLE else (42, -86, 30)),  # the drop: whips RIGHT onto LAZY JO WORLD
    (13.8,  (0, -96, 14),          (0, -210, 40)),          # rising, straight ahead
    (16.2,  (-5, -176, 32),        (0, -262, 80)),          # cranes up, looking UP at the towers
    (18.6,  (0, SQ + 48, 22),      (0, SQ, 30)),            # into Lazy Jo Square
    (22.0,  (32, SQ + 18, 16),     (0, SQ, 26)),            # round the screen tower
    (25.2,  (27, SQ - 24, 42),     (0, SQ, 8)),             # looks DOWN into the square
    (28.2,  (-8, SQ - 28, 72),     (-28, SQ - 62, 118)),    # toward the tower with the sign
    (31.0,  (-25, SQ - 35, 128),   (-28, SQ - 64, 154)),    # climbs its face (past Lazy Jo live)
    (32.4,  (-25.5, SQ - 38.5, 153.8), (-28, SQ - 66, 158)), # rises clear of the roof edge
    (33.6,  (-26, SQ - 45, 157),   (-28, SQ - 72, 161)),    # crests the roof
    (38.1,  (-27.5, SQ - 54, 153.4), (-28, SQ - 80, 166)),  # on the roof: LIGHTNING WOLVES, the saucer above
]
TS = [w[0] for w in WP]
def hermite(i, s, key):
    P = [Vector(w[key]) for w in WP]
    def tan(j):
        if j == 0 or j == len(WP) - 1: return Vector((0, 0, 0))
        return (P[j + 1] - P[j - 1]) / (TS[j + 1] - TS[j - 1])
    dt = TS[i + 1] - TS[i]; m0, m1 = tan(i) * dt, tan(i + 1) * dt
    h00 = 2 * s ** 3 - 3 * s ** 2 + 1; h10 = s ** 3 - 2 * s ** 2 + s; h01 = -2 * s ** 3 + 3 * s ** 2; h11 = s ** 3 - s ** 2
    return P[i] * h00 + m0 * h10 + P[i + 1] * h01 + m1 * h11
def path(t):
    t = min(max(t, 0.0), TS[-1] - 1e-4); i = max(j for j in range(len(TS) - 1) if TS[j] <= t)
    s = (t - TS[i]) / (TS[i + 1] - TS[i])
    return hermite(i, s, 1), hermite(i, s, 2)
cam_d = bpy.data.cameras.new("CAM_Drone"); cam_d.lens = 20; cam_d.clip_end = 3000; cam_d.sensor_width = 36
cam = bpy.data.objects.new("CAM_Drone", cam_d); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_mode = "QUATERNION"
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 4.0
prevq = None; prev_head = None; roll = 0.0
for f in range(1, NF + 1):
    t = (f - 1) / FPS; pos, tgt = path(t)
    if t > 7.55:  # a drone is never perfectly still
        pos = pos + Vector((math.sin(t * 1.7) * 0.12, math.cos(t * 1.3) * 0.12, math.sin(t * 2.1) * 0.08))
    d = tgt - pos; head = math.atan2(d.y, d.x)
    if prev_head is not None:  # bank into turns like a drone
        dh = (head - prev_head + math.pi) % (2 * math.pi) - math.pi
        roll = lerp(roll, max(-0.16, min(0.16, -dh * FPS * 0.09)), 0.12)
    prev_head = head
    q = d.to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), roll)
    if prevq is not None and prevq.dot(q) < 0: q.negate()
    prevq = q
    cam.location = pos; cam.rotation_quaternion = q
    cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_quaternion", frame=f)
    if f % 4 == 1:
        cam_d.dof.focus_distance = max(5.0, d.length); cam_d.dof.keyframe_insert("focus_distance", frame=f)
for t, k in [(DROP, 3.0), (13.77, 1.6), (20.0, 1.4), (26.23, 1.4)]:  # zoom punches on the drop and big bars
    f0 = fr(t)
    cam_d.lens = 20; cam_d.keyframe_insert("lens", frame=f0 - 1)
    cam_d.lens = 20 - k; cam_d.keyframe_insert("lens", frame=f0)
    cam_d.lens = 20; cam_d.keyframe_insert("lens", frame=f0 + 8)
# safety: the camera never flies through a building
hits = 0
for f in range(1, NF + 1, 2):
    p, _ = path((f - 1) / FPS)
    for (cx, cyy, w_, d, h, side) in detail_towers:
        if abs(p.x - cx) < d / 2 + 0.8 and abs(p.y - cyy) < w_ / 2 + 0.8 and p.z < h + 1.0: hits += 1; print("CAMERA INSIDE A TOWER at frame", f, tuple(round(v, 1) for v in p)); break
print("camera collision checks:", hits)

# ---------------------------------------------------------------- cars: real shapes, glossy paint, head and tail lights
def make_car(name, paint):
    col = bpy.data.collections.new(name)
    def add(ob): col.objects.link(ob); return ob
    me = bpy.data.meshes.new(name + "_body"); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.LocRotScale(Vector((0, 0, 0.72)), None, Vector((1.86, 4.5, 0.62))))
    bm.to_mesh(me); bm.free()
    body = add(bpy.data.objects.new(name + "_body", me)); me.materials.append(paint)
    bv = body.modifiers.new("bevel", "BEVEL"); bv.width = 0.16; bv.segments = 4
    me2 = bpy.data.meshes.new(name + "_cabin"); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.LocRotScale(Vector((0, -0.25, 1.24)), None, Vector((1.6, 2.3, 0.52))))
    for v in bm.verts:  # slope the windscreens
        if v.co.z > 1.3: v.co.y *= 0.72
    bm.to_mesh(me2); bm.free()
    cab = add(bpy.data.objects.new(name + "_cabin", me2)); me2.materials.append(CARGLASS)
    cbv = cab.modifiers.new("bevel", "BEVEL"); cbv.width = 0.1; cbv.segments = 3
    for wx in (-0.86, 0.86):
        for wy in (-1.45, 1.45):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.36, depth=0.26, location=(wx, wy, 0.36), rotation=(0, math.pi / 2, 0))
            w = bpy.context.object; sc.collection.objects.unlink(w); add(w); w.data.materials.append(RUBBER)
    for sx in (-0.62, 0.62):
        for nm, yy, zz, mt in ((name + "_head", 2.24, 0.78, head_m), (name + "_tail", -2.24, 0.82, tail_m)):
            ob = part(nm, sx, yy, zz, 0.42, 0.06, 0.13, mt); sc.collection.objects.unlink(ob); add(ob)
    return col
head_m = mat_emit("headlight", (1, 0.94, 0.82), 70); tail_m = mat_emit("taillight", (1, 0.04, 0.02), 45)
PAINTS = [pbr("paint_black", (0.01, 0.01, 0.012), 0.25, 0.6, 1.0), pbr("paint_white", (0.75, 0.75, 0.74), 0.3, 0.2, 1.0),
          pbr("paint_silver", (0.45, 0.46, 0.48), 0.28, 0.9, 1.0), pbr("paint_red", (0.35, 0.01, 0.01), 0.25, 0.5, 1.0),
          pbr("paint_blue", (0.01, 0.04, 0.16), 0.25, 0.6, 1.0), pbr("paint_yellow_cab", (0.7, 0.45, 0.02), 0.3, 0.3, 1.0)]
CARS = [make_car(f"car{i}", p) for i, p in enumerate(PAINTS)]
low, high = SQ + PLAZA + 12, 88.0
for i in range(36):
    d = 1 if i % 2 == 0 else -1; v = random.uniform(6, 11); travel = v * DUR
    x = (-5.6 if i % 4 == 0 else -2.2) if d > 0 else (5.6 if i % 4 == 1 else 2.2)
    if travel > high - low - 10: v = (high - low - 10) / DUR; travel = v * DUR
    y0 = random.uniform(low, high - travel) if d > 0 else random.uniform(low + travel, high)
    inst = bpy.data.objects.new("car", None); sc.collection.objects.link(inst)
    inst.instance_type = "COLLECTION"; inst.instance_collection = random.choice(CARS)
    inst.rotation_euler = (0, 0, 0 if d > 0 else math.pi)
    inst.location = (x, y0, 0); inst.keyframe_insert("location", frame=1)
    inst.location = (x, y0 + d * travel, 0); inst.keyframe_insert("location", frame=NF); linear(inst)
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5

# ---------------------------------------------------------------- the saucer: a real metal craft (lathe hull, panel lines,
# a gold light strip, a ring of lights underneath, a glass dome); it comes in from HQ and hovers over the sign, beam on the roof
ufo = bpy.data.objects.new("UFO", None); sc.collection.objects.link(ufo)
hull_m = bpy.data.materials.new("ufo_hull"); hull_m.use_nodes = True; nt = hull_m.node_tree; hp = nt.nodes["Principled BSDF"]
hp.inputs["Base Color"].default_value = (0.42, 0.44, 0.48, 1); hp.inputs["Metallic"].default_value = 1.0; hp.inputs["Roughness"].default_value = 0.2
try: hp.inputs["Anisotropic"].default_value = 0.5
except Exception: pass
br = node(nt, "ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 3.0; br.inputs["Mortar Size"].default_value = 0.012
tc = node(nt, "ShaderNodeTexCoord"); link(nt, tc.outputs["Object"], br.inputs["Vector"])
bmp = node(nt, "ShaderNodeBump"); bmp.inputs["Strength"].default_value = 0.35; link(nt, br.outputs["Fac"], bmp.inputs["Height"]); link(nt, bmp.outputs[0], hp.inputs["Normal"])
nz = node(nt, "ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 12; link(nt, tc.outputs["Object"], nz.inputs["Vector"])
mr = node(nt, "ShaderNodeMapRange"); mr.inputs["To Min"].default_value = 0.12; mr.inputs["To Max"].default_value = 0.32; link(nt, nz.outputs["Fac"], mr.inputs["Value"]); link(nt, mr.outputs["Result"], hp.inputs["Roughness"])
prof = [(0.0, 1.05), (1.4, 1.0), (2.4, 0.8), (3.6, 0.42), (5.4, 0.12), (6.3, 0.0), (6.35, -0.08), (6.0, -0.2), (4.6, -0.5), (2.6, -0.72), (0.0, -0.78)]
me = bpy.data.meshes.new("ufo_hull"); bm = bmesh.new()
vs = [bm.verts.new((r, 0, z)) for r, z in prof]
for a, b_ in zip(vs, vs[1:]): bm.edges.new((a, b_))
bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.radians(360), steps=72)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.001)
bm.to_mesh(me); bm.free()
for poly in me.polygons: poly.use_smooth = True
hull = bpy.data.objects.new("UFO_hull", me); sc.collection.objects.link(hull); me.materials.append(hull_m); hull.parent = ufo
hull.modifiers.new("smooth", "SUBSURF").levels = 1
strip_m = mat_emit("ufo_strip", (1, 0.72, 0.12), 28)
bpy.ops.mesh.primitive_torus_add(major_radius=6.32, minor_radius=0.07, major_segments=96); s_ = bpy.context.object; s_.data.materials.append(strip_m); s_.parent = ufo
ring_w = mat_emit("ufo_ring_white", (0.85, 0.92, 1.0), 35); ring_g = mat_emit("ufo_ring_gold", (1, 0.7, 0.12), 35)
for i in range(18):
    a = i / 18 * 6.283; bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=(math.cos(a) * 4.1, math.sin(a) * 4.1, -0.55))
    o_ = bpy.context.object; o_.data.materials.append(ring_g if i % 2 else ring_w); o_.parent = ufo
glass = bpy.data.materials.new("ufo_dome"); glass.use_nodes = True; gp = glass.node_tree.nodes["Principled BSDF"]
gp.inputs["Base Color"].default_value = (0.7, 0.8, 1.0, 1); gp.inputs["Roughness"].default_value = 0.03; gp.inputs["Transmission Weight"].default_value = 1.0
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.9, segments=48, ring_count=24, location=(0, 0, 0.95)); dm = bpy.context.object; dm.scale = (1, 1, 0.7); dm.data.materials.append(glass); dm.parent = ufo
bpy.ops.object.shade_smooth()
bpy.ops.object.light_add(type="POINT", location=(0, 0, 1.1)); il = bpy.context.object; il.data.energy = 300; il.data.color = (0.55, 0.75, 1.0); il.parent = ufo
beam_m = bpy.data.materials.new("beam"); beam_m.use_nodes = True; nt = beam_m.node_tree; nt.nodes.clear()
o = node(nt, "ShaderNodeOutputMaterial"); ms = node(nt, "ShaderNodeMixShader"); tr = node(nt, "ShaderNodeBsdfTransparent"); be = node(nt, "ShaderNodeEmission", Color=(1, 0.72, 0.18, 1), Strength=0.0)
tc = node(nt, "ShaderNodeTexCoord"); sx_ = node(nt, "ShaderNodeSeparateXYZ"); link(nt, tc.outputs["Generated"], sx_.inputs[0])
fade = node(nt, "ShaderNodeMath"); fade.operation = "MULTIPLY"; link(nt, sx_.outputs["Z"], fade.inputs[0]); fade.inputs[1].default_value = 0.3
link(nt, fade.outputs[0], ms.inputs["Fac"]); link(nt, tr.outputs[0], ms.inputs[1]); link(nt, be.outputs[0], ms.inputs[2]); link(nt, ms.outputs[0], o.inputs[0])
HOVER = Vector((SIGN_X, SIGN_Y - 14, ROOF + 27))
bpy.ops.mesh.primitive_cone_add(radius1=8, radius2=1.3, depth=27, end_fill_type="NOTHING", location=(0, 0, -14)); bm_ = bpy.context.object; bm_.data.materials.append(beam_m); bm_.parent = ufo
bpy.ops.object.light_add(type="SPOT", location=(0, 0, -1.2)); spot = bpy.context.object; spot.data.color = (1, 0.74, 0.25); spot.data.spot_size = 0.7; spot.data.energy = 0; spot.parent = ufo
def ufo_vis(f, vis):
    for o_ in [ufo] + list(ufo.children_recursive):
        o_.hide_render = not vis; o_.keyframe_insert("hide_render", frame=f)
ufo_vis(1, False)
tA, tB = 26.5, 33.6
ufo_vis(fr(tA), True)
START = Vector((40, HQY + 60, 300))
for f in range(fr(tA), NF + 1, 2):
    t = (f - 1) / FPS; k = ease((t - tA) / (tB - tA))
    p = START.lerp(HOVER, k); p.z += math.sin(k * math.pi) * 25 + (math.sin(t * 2.2) * 0.35 if k >= 1 else 0)
    ufo.location = p; ufo.rotation_euler = (math.sin(t * 1.1) * 0.04 * (1 - k) + 0.02 * math.sin(t * 1.7), -0.12 * (1 - k), t * 0.9)
    ufo.keyframe_insert("location", frame=f); ufo.keyframe_insert("rotation_euler", frame=f)
    kb = ease((t - tB) / 2.0)
    be.inputs["Strength"].default_value = 2.4 * kb; be.inputs["Strength"].keyframe_insert("default_value", frame=f)
    spot.data.energy = 9e5 * kb; spot.data.keyframe_insert("energy", frame=f)

# ---- storm: clouds over HQ, lightning on the first beat and every two bars, the sky flashing with it
cloud_m = bpy.data.materials.new("cloud"); cloud_m.use_nodes = True; nt = cloud_m.node_tree; nt.nodes.clear()
o = node(nt, "ShaderNodeOutputMaterial"); mixs = node(nt, "ShaderNodeMixShader"); tr = node(nt, "ShaderNodeBsdfTransparent")
em = node(nt, "ShaderNodeEmission", Color=(0.32, 0.36, 0.55, 1), Strength=0.12)
nz = node(nt, "ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2.2; nz.inputs["Detail"].default_value = 8
tc = node(nt, "ShaderNodeTexCoord"); link(nt, tc.outputs["Generated"], nz.inputs["Vector"])
gr = node(nt, "ShaderNodeTexGradient"); gr.gradient_type = "SPHERICAL"; link(nt, tc.outputs["Generated"], gr.inputs["Vector"])
mul = node(nt, "ShaderNodeMath"); mul.operation = "MULTIPLY"; link(nt, nz.outputs["Fac"], mul.inputs[0]); link(nt, gr.outputs["Fac"], mul.inputs[1])
rmp = node(nt, "ShaderNodeValToRGB"); link(nt, mul.outputs[0], rmp.inputs[0]); rmp.color_ramp.elements[0].position = 0.3; rmp.color_ramp.elements[1].position = 0.75
link(nt, rmp.outputs["Color"], mixs.inputs["Fac"]); link(nt, tr.outputs[0], mixs.inputs[1]); link(nt, em.outputs[0], mixs.inputs[2]); link(nt, mixs.outputs[0], o.inputs[0])
for i in range(16):
    plane("cloud", random.uniform(220, 380), random.uniform(120, 200), (random.uniform(-260, 260), HQY + random.uniform(-200, 200), random.uniform(260, 340)), (0, 0, random.uniform(0, 6.28)), cloud_m)
bolt_m = mat_emit("bolt", (0.85, 0.9, 1.0), 120)
STRIKES = [BARS[0], 7.55, 13.77, 20.0, 26.23, 32.46]
bg_node = sc.world.node_tree.nodes["Background"]
def jag(a, b, n=6, amp=0.22):
    pts = [a, b]
    for _ in range(n):
        q = []
        for i in range(len(pts) - 1):
            m = (pts[i] + pts[i + 1]) / 2; d = (pts[i + 1] - pts[i]).length * amp
            m.x += random.uniform(-d, d); m.y += random.uniform(-d, d); q += [pts[i], m]
        q.append(pts[-1]); pts = q
    return pts
for si, ts in enumerate(STRIKES):
    pts = jag(Vector((random.uniform(-90, 90), HQY + random.uniform(-40, 60), 330)), Vector((0, HQY, 394)))
    cd = bpy.data.curves.new(f"bolt{si}", "CURVE"); cd.dimensions = "3D"; cd.bevel_depth = 0.35
    sp = cd.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for j, p in enumerate(pts): sp.points[j].co = (p.x, p.y, p.z, 1)
    bo = bpy.data.objects.new(f"bolt{si}", cd); sc.collection.objects.link(bo); cd.materials.append(bolt_m)
    f0 = fr(ts)
    for f, vis in [(1, False), (f0 - 1, False), (f0, True), (f0 + 2, False), (f0 + 3, True), (f0 + 5, False)]:
        bo.hide_render = not vis; bo.keyframe_insert("hide_render", frame=max(1, f))
    for f, s in [(f0 - 1, 1.0), (f0, 7.0), (f0 + 2, 2.0), (f0 + 3, 5.0), (f0 + 10, 1.0)]:
        bg_node.inputs["Strength"].default_value = s; bg_node.inputs["Strength"].keyframe_insert("default_value", frame=max(1, f))
        em.inputs["Strength"].default_value = 0.25 * s * 3 if s > 1 else 0.25; em.inputs["Strength"].keyframe_insert("default_value", frame=max(1, f))
spire_tip = mat_emit("beacon", (1, 0.1, 0.08), 80)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.9, location=(0, HQY, 396)); bpy.context.object.data.materials.append(spire_tip)
box("spire", 0, HQY, 334, 0.8, 0.8, 60, DARK, None)

# ---- atmosphere (lighting skill: volumetrics for mood, motivated lights, colour temperature)
wnt = sc.world.node_tree
vs = wnt.nodes.new("ShaderNodeVolumeScatter"); vs.inputs["Density"].default_value = float(os.environ.get("HAZE", "0.0042")); vs.inputs["Anisotropy"].default_value = 0.55
vs.inputs["Color"].default_value = (0.75, 0.8, 1.0, 1)
wnt.links.new(vs.outputs[0], wnt.nodes["World Output"].inputs["Volume"])
cy.volume_bounces = 0
try: cy.volume_step_rate = 4.0
except Exception: pass
# moonlight: a cool, faint rim on the tower edges from behind (~8000 K)
bpy.ops.object.light_add(type="SUN", location=(0, 0, 400)); moon = bpy.context.object; moon.name = "LGT_Rim_Moon"
moon.data.color = (0.62, 0.72, 1.0); moon.data.energy = 0.12; moon.data.angle = 0.02; moon.rotation_euler = (math.radians(-62), 0, math.radians(25))
# ---- light: bloom in the compositor, AgX
ng = bpy.data.node_groups.new("Compositor", "CompositorNodeTree")
ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
rl = ng.nodes.new("CompositorNodeRLayers"); gl = ng.nodes.new("CompositorNodeGlare"); go = ng.nodes.new("NodeGroupOutput")
gl.inputs["Type"].default_value = "Bloom"
for k_, v_ in (("Threshold", 1.2), ("Strength", 0.45), ("Size", 0.6), ("Quality", "High")):
    try: gl.inputs[k_].default_value = v_
    except Exception as e: print("glare", k_, e)
ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
last = gl.outputs["Image"]
try:  # compositing skill: subtle lens distortion + chromatic fringe, subtle vignette
    ld = ng.nodes.new("CompositorNodeLensdist")
    for k_, v_ in (("Distortion", -0.012), ("Dispersion", 0.004), ("Fit", True)):
        try: ld.inputs[k_].default_value = v_
        except Exception: pass
    ng.links.new(last, ld.inputs["Image"]); last = ld.outputs["Image"]
except Exception as e: print("lensdist", e)
try:
    em_ = ng.nodes.new("CompositorNodeEllipseMask")
    for k_, v_ in (("Size", (0.98, 0.98)),):
        try: em_.inputs[k_].default_value = v_
        except Exception as e: print("ellipse", k_, e)
    bl = ng.nodes.new("CompositorNodeBlur")
    for k_, v_ in (("Size", (260, 260)),):
        try: bl.inputs[k_].default_value = v_
        except Exception as e: print("blur", k_, e)
    ng.links.new(em_.outputs[0], bl.inputs[0])
    mx = ng.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 0.35
    ng.links.new(last, mx.inputs["A"]); ng.links.new(bl.outputs[0], mx.inputs["B"]); last = mx.outputs["Result"]
except Exception as e: print("vignette", e)
ng.links.new(last, go.inputs[0])
sc.compositing_node_group = ng
for attr, val in (("compositor_device", "CPU"), ("compositor_precision", "AUTO")):
    if hasattr(sc.render, attr):
        try: setattr(sc.render, attr, val)
        except Exception as e: print("comp", attr, e)
sc.render.use_compositing = True

# ---- output: numbered PNG frames next to the .blend; existing frames are skipped (stop/resume safe)
sc.render.image_settings.media_type = "IMAGE"; sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_depth = "8"
sc.render.filepath = os.environ.get("FRAMES", "//frames/f_"); sc.render.use_overwrite = False; sc.render.use_placeholder = True
MODE = os.environ.get("MODE", "save")
if MODE == "save":
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; cy.samples = 48
    bpy.ops.wm.save_as_mainfile(filepath=os.environ["BLEND"])
    bpy.ops.file.make_paths_relative()          # covers, cards and clips are found next to the .blend (assets/)
    bpy.ops.wm.save_mainfile()
    print("SAVED", os.environ["BLEND"])
elif MODE == "frames":
    step = int(os.environ.get("STEP", "1")); sc.frame_step = step
    for f_ in [int(x) for x in os.environ["ONLY"].split(",")] if os.environ.get("ONLY") else []:
        sc.frame_set(f_); sc.render.filepath = os.environ["FRAMES"] + f"{f_:04d}"; bpy.ops.render.render(write_still=True)
    if not os.environ.get("ONLY"): bpy.ops.render.render(animation=True)
