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
def mat_image(name, path, strength=3.0, movie=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = node(nt, "ShaderNodeOutputMaterial"); t = node(nt, "ShaderNodeTexImage")
    img = bpy.data.images.load(path, check_existing=True)
    if movie:
        img.source = "MOVIE"; t.image_user.frame_duration = 900; t.image_user.use_auto_refresh = True; t.image_user.use_cyclic = True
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
cards = sorted(f for f in os.listdir(f"{PACK}/03-neon-cards") if f.endswith("-wide.jpg")) if PACK else []
vids = sorted(os.listdir(f"{PACK}/02-music-videos")) if PACK else []
CM = [mat_image(f"cover{i}", f"{PACK}/01-covers/{c}", 4.0) for i, c in enumerate(covers)]
WM = {c.replace("-wide.jpg", ""): mat_image(f"word{i}", f"{PACK}/03-neon-cards/{c}", 5.0) for i, c in enumerate(cards)}
VM = [mat_image(f"video{i}", f"{PACK}/02-music-videos/{v}", 4.0, movie=True) for i, v in enumerate(vids[:3])]
MERCH = mat_image("merch", f"{PACK}/04-merch/stay-up-varsity-square.jpg", 3.5) if PACK else None
LOGO = mat_image("logo", f"{PACK}/05-logo/lightning-wolves-wide.jpg", 3.5) if PACK else None
ci = [0]
def nxt(lst): ci[0] += 1; return lst[ci[0] % len(lst)] if lst else DARK
wordlist = list(WM.values())
def screen(mat, w_, h, x, y, z, face):
    # face: direction the screen looks: "+x", "-x", "+y", "-y"
    rot = {"+x": (math.pi / 2, 0, math.pi / 2), "-x": (math.pi / 2, 0, -math.pi / 2), "+y": (math.pi / 2, 0, math.pi), "-y": (math.pi / 2, 0, 0)}[face]
    # (a plane's front is +Z; rotating X by 90 makes it face -Y; then spin)
    plane("screen", w_, h, (x, y, z), rot, mat)
for i, (cx, cyy, w_, d, h, side) in enumerate(fronts):
    if h < 34 or w_ < 13 or i % 3 == 1: continue
    face = "+x" if side < 0 else "-x"; fx = cx - side * (d / 2 + 0.1)
    if i % 4 == 2 and wordlist: ww = min(w_ - 1.5, 20); screen(nxt(wordlist), ww, ww / (1920 / 1080), fx, cyy, random.uniform(18, min(h - 6, 44)), face)
    else: s_ = min(w_ - 2, 13); screen(MERCH if (i % 7 == 3 and MERCH) else nxt(CM), s_, s_, fx, cyy, random.uniform(13, min(h - s_ / 2 - 3, 38)), face)
vi = 0
for i, (x, y, w_, d, h, f) in enumerate(plaza):
    face = {"e": "-x", "w": "+x", "n": "+y", "s": "-y"}[f]
    fx = x - d / 2 - 0.1 if f == "e" else x + d / 2 + 0.1 if f == "w" else x
    fy = y + w_ / 2 + 0.1 if f == "n" else y - w_ / 2 - 0.1 if f == "s" else y
    if f != "s":
        m = VM[vi] if (vi < len(VM) and (f == "n" or i % 2 == 0)) else (MERCH if i == 3 and MERCH else nxt(CM))
        if m in VM: vi += 1
        screen(m, 22, 22, fx, fy, 30, face)
    screen(WM.get("lazy-jo") if i == 1 else nxt(wordlist), 24, 13.5, fx, fy, 52 if f != "s" else 24, face)
for k, face in enumerate(("+y", "+x", "-y", "-x")):
    off = {"+y": (0, 6.1), "+x": (6.1, 0), "-y": (0, -6.1), "-x": (-6.1, 0)}[face]
    screen(nxt(CM), 10.5, 10.5, off[0], SQ + off[1], 14, face)
    screen(MERCH if k % 2 == 0 and MERCH else nxt(CM), 10.5, 10.5, off[0], SQ + off[1], 38, face)
    screen(WM.get("lazy-jo", DARK), 11.4, 6.4, off[0], SQ + off[1], 58, face)
if LOGO: screen(LOGO, 60, 33.75, 0, HQY + 26.3, 312, "+y")

# ================================================================ ANIMATION (the Insane hook, 37 s)
from mathutils import Quaternion
FPS = 24; DUR = 37.0; NF = int(round(DUR * FPS))
sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = NF
BARS = [1.32, 7.55, 11.63, 13.77, 20.0, 26.23]   # presents / the world of / LAZY JO on the drop / ...
DROP = 11.63
fr = lambda t: int(round(t * FPS)) + 1
ease = lambda k: 0.0 if k <= 0 else 1.0 if k >= 1 else k * k * (3 - 2 * k)
lerp = lambda a, b, k: a + (b - a) * k
def linear(ob):
    ad = ob.animation_data
    if not ad or not ad.action: return
    for fc in getattr(ad.action, "fcurves", []) or []:
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

# ---- the camera: dive out of the storm, the avenue, round the screen tower, up to the saucer
tDive, tSquare, tUp = 7.55, 18.5, 31.5
def cam_raw(t):
    if t < tDive:
        k = ease(t / tDive); return Vector((0, lerp(170, 40, k), lerp(250, 9, k))), Vector((0, lerp(HQY, -80, k), lerp(300, 9, k))), 0
    if t < tSquare:
        k = (t - tDive) / (tSquare - tDive); y = lerp(40, SQ + 34, k * 0.85 + ease(k) * 0.15)
        x = math.sin(t * 0.33) * 2.2
        return Vector((x, y, 9 + math.sin(t * 0.6) * 0.9)), Vector((x * 0.4 + math.sin(t * 0.2) * 5, y - 120, 10)), 1
    kO = min(1.0, (t - tSquare) / (tUp - tSquare)); kU = ease((t - tUp) / (DUR - tUp))
    ang = -kO * 2.6 - max(0.0, t - tUp) * 0.1; R = lerp(34, 31, ease(kO)) + kU * 6
    return Vector((math.sin(ang) * R, SQ + math.cos(ang) * R, lerp(9, 13, ease(kO)) + kU * 12)), Vector((0, SQ, lerp(20, 80, kU))), 2
cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 22; cam_d.clip_end = 3000; cam_d.sensor_width = 36
cam = bpy.data.objects.new("cam", cam_d); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_mode = "QUATERNION"
look = None; prevq = None
for f in range(1, NF + 1):
    t = (f - 1) / FPS; pos, tgt, ph = cam_raw(t)
    if look is None: look = tgt.copy()
    elif ph == 0: look = tgt.copy()
    else:  # glide the gaze like the live version (quick at first in the square, then slow)
        rate = 0.001 if ph == 1 else (0.02 if t - tSquare < 2 else 0.0005)
        look = look.lerp(tgt, 1 - rate ** (1 / FPS))
    q = (look - pos).to_track_quat("-Z", "Y")
    roll = Quaternion((0, 0, 1), math.sin(t * 0.5) * 0.01) if t > tDive else Quaternion()
    q = q @ roll
    if prevq is not None and prevq.dot(q) < 0: q.negate()
    prevq = q
    cam.location = pos; cam.rotation_quaternion = q
    cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_quaternion", frame=f)
# a small zoom punch on the drop and on the big bars
for t, k in [(DROP, 3.5), (13.77, 2.0), (20.0, 1.5), (26.23, 1.5)]:
    f0 = fr(t)
    cam_d.lens = 22; cam_d.keyframe_insert("lens", frame=f0 - 1)
    cam_d.lens = 22 - k; cam_d.keyframe_insert("lens", frame=f0)
    cam_d.lens = 22; cam_d.keyframe_insert("lens", frame=f0 + 8)

# ---- cars: white headlights coming, red tail lights going (motion blur turns them into streaks)
body_m = bpy.data.materials.new("carbody"); body_m.use_nodes = True
bp = body_m.node_tree.nodes["Principled BSDF"]; bp.inputs["Base Color"].default_value = (0.02, 0.02, 0.025, 1); bp.inputs["Roughness"].default_value = 0.15; bp.inputs["Metallic"].default_value = 0.7
head_m = mat_emit("headlight", (1, 0.93, 0.8), 60); tail_m = mat_emit("taillight", (1, 0.05, 0.03), 40)
low, high = SQ + PLAZA + 12, 88.0
for i in range(38):
    d = 1 if i % 2 == 0 else -1; v = random.uniform(5, 8.5); travel = v * DUR
    x = -5.5 if d > 0 else 5.5
    y0 = random.uniform(low, high - travel) if d > 0 else random.uniform(low + travel, high)
    car = bpy.data.objects.new("car", None); sc.collection.objects.link(car)
    b, _ = box("carbody", 0, -2.1, 0.3, 1.8, 4.2, 1.2, body_m, None); b.parent = car
    for sx in (-0.6, 0.6):
        l, _ = box("carlight", sx, 0.0, 0.7, 0.35, 0.12, 0.18, head_m if d > 0 else tail_m, None); l.parent = car
    car.location = (x, y0, 0); car.keyframe_insert("location", frame=1)
    car.location = (x, y0 + d * travel, 0); car.keyframe_insert("location", frame=NF); linear(car)
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5

# ---- storm: clouds over HQ, lightning on the first beat and every two bars, the sky flashing with it
cloud_m = bpy.data.materials.new("cloud"); cloud_m.use_nodes = True; nt = cloud_m.node_tree; nt.nodes.clear()
o = node(nt, "ShaderNodeOutputMaterial"); mixs = node(nt, "ShaderNodeMixShader"); tr = node(nt, "ShaderNodeBsdfTransparent")
em = node(nt, "ShaderNodeEmission", Color=(0.32, 0.36, 0.55, 1), Strength=0.25)
nz = node(nt, "ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2.2; nz.inputs["Detail"].default_value = 8
tc = node(nt, "ShaderNodeTexCoord"); link(nt, tc.outputs["Generated"], nz.inputs["Vector"])
gr = node(nt, "ShaderNodeTexGradient"); gr.gradient_type = "SPHERICAL"; link(nt, tc.outputs["Generated"], gr.inputs["Vector"])
mul = node(nt, "ShaderNodeMath"); mul.operation = "MULTIPLY"; link(nt, nz.outputs["Fac"], mul.inputs[0]); link(nt, gr.outputs["Fac"], mul.inputs[1])
rmp = node(nt, "ShaderNodeValToRGB"); link(nt, mul.outputs[0], rmp.inputs[0]); rmp.color_ramp.elements[0].position = 0.12; rmp.color_ramp.elements[1].position = 0.45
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

# ---- the saucer: crosses high over the avenue, then comes down over the square and beams gold
ufo = bpy.data.objects.new("ufo", None); sc.collection.objects.link(ufo)
metal = bpy.data.materials.new("ufo_metal"); metal.use_nodes = True; mp = metal.node_tree.nodes["Principled BSDF"]
mp.inputs["Base Color"].default_value = (0.25, 0.27, 0.32, 1); mp.inputs["Metallic"].default_value = 1.0; mp.inputs["Roughness"].default_value = 0.22
bpy.ops.mesh.primitive_uv_sphere_add(radius=6, segments=48, ring_count=16); d_ = bpy.context.object; d_.scale = (1, 1, 0.26); d_.data.materials.append(metal); d_.parent = ufo
bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_torus_add(major_radius=5.9, minor_radius=0.3); r_ = bpy.context.object; r_.data.materials.append(metal); r_.parent = ufo
glass = bpy.data.materials.new("dome"); glass.use_nodes = True; gp = glass.node_tree.nodes["Principled BSDF"]; gp.inputs["Base Color"].default_value = (0.6, 0.7, 0.9, 1); gp.inputs["Roughness"].default_value = 0.05; gp.inputs["Transmission Weight"].default_value = 0.9
bpy.ops.mesh.primitive_uv_sphere_add(radius=2.3, location=(0, 0, 1.0)); dm = bpy.context.object; dm.scale = (1, 1, 0.8); dm.data.materials.append(glass); dm.parent = ufo
gold_l = mat_emit("ufo_lights", (1, 0.72, 0.1), 40)
for i in range(14):
    a = i / 14 * 6.283; bpy.ops.mesh.primitive_uv_sphere_add(radius=0.34, location=(math.cos(a) * 5.5, math.sin(a) * 5.5, -0.4)); s_ = bpy.context.object; s_.data.materials.append(gold_l); s_.parent = ufo
beam_m = bpy.data.materials.new("beam"); beam_m.use_nodes = True; nt = beam_m.node_tree; nt.nodes.clear()
o = node(nt, "ShaderNodeOutputMaterial"); ms = node(nt, "ShaderNodeMixShader"); tr = node(nt, "ShaderNodeBsdfTransparent"); be = node(nt, "ShaderNodeEmission", Color=(1, 0.7, 0.15, 1), Strength=0.0)
tc = node(nt, "ShaderNodeTexCoord"); sx = node(nt, "ShaderNodeSeparateXYZ"); link(nt, tc.outputs["Generated"], sx.inputs[0])
fade = node(nt, "ShaderNodeMath"); fade.operation = "MULTIPLY"; link(nt, sx.outputs["Z"], fade.inputs[0]); fade.inputs[1].default_value = 0.3
link(nt, fade.outputs[0], ms.inputs["Fac"]); link(nt, tr.outputs[0], ms.inputs[1]); link(nt, be.outputs[0], ms.inputs[2]); link(nt, ms.outputs[0], o.inputs[0])
bpy.ops.mesh.primitive_cone_add(radius1=13, radius2=1.4, depth=96, end_fill_type="NOTHING", location=(0, 0, -49)); bm = bpy.context.object; bm.data.materials.append(beam_m); bm.parent = ufo
bpy.ops.object.light_add(type="SPOT", location=(0, 0, -2)); spot = bpy.context.object; spot.data.color = (1, 0.72, 0.2); spot.data.spot_size = 0.5; spot.data.energy = 0; spot.parent = ufo
ufo.hide_render = True; ufo.keyframe_insert("hide_render", frame=1)
for c in ufo.children: c.hide_render = True; c.keyframe_insert("hide_render", frame=1)
def ufo_vis(f, vis):
    ufo.hide_render = not vis; ufo.keyframe_insert("hide_render", frame=f)
    for c in ufo.children: c.hide_render = not vis; c.keyframe_insert("hide_render", frame=f)
c0 = DUR * 0.3
avenueY = lambda t: lerp(40, SQ + 34, min(1, max(0, (t - tDive) / (tSquare - tDive))))
ufo_vis(fr(c0), True); bm.hide_render = True; bm.keyframe_insert("hide_render", frame=fr(c0))
for f in range(fr(c0), fr(c0 + 5) + 1, 3):
    k = ((f - 1) / FPS - c0) / 5
    ufo.location = (lerp(-170, 170, k), avenueY((f - 1) / FPS) - 160, 75 + math.sin(k * math.pi) * 12); ufo.rotation_euler = (0.1, -0.18, (f - 1) / FPS * 0.8)
    ufo.keyframe_insert("location", frame=f); ufo.keyframe_insert("rotation_euler", frame=f)
ufo_vis(fr(c0 + 5) + 1, False)
tA = tUp - 1.5
ufo_vis(fr(tA), True); bm.hide_render = False; bm.keyframe_insert("hide_render", frame=fr(tA))
for f in range(fr(tA), NF + 1, 3):
    t = (f - 1) / FPS; k = ease((t - tA) / 3.5)
    ufo.location = (0, SQ, lerp(170, 98, k)); ufo.rotation_euler = (0, 0, t * 0.9)
    ufo.keyframe_insert("location", frame=f); ufo.keyframe_insert("rotation_euler", frame=f)
    be.inputs["Strength"].default_value = 2.2 * k; be.inputs["Strength"].keyframe_insert("default_value", frame=f)
    spot.data.energy = 2.5e6 * k; spot.data.keyframe_insert("energy", frame=f)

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
# depth of field (camera skill: focus on the subject; deeper in the avenue, shallower round the screen tower)
cam_d.dof.use_dof = True
for f in range(1, NF + 1, 6):
    t = (f - 1) / FPS
    if t < tSquare:
        cam_d.dof.focus_distance = 60.0; cam_d.dof.aperture_fstop = 8.0
    else:
        p_, _, _ = cam_raw(t); cam_d.dof.focus_distance = max(8.0, (p_ - Vector((0, SQ, 20))).length - 6); cam_d.dof.aperture_fstop = 2.8
    cam_d.dof.keyframe_insert("focus_distance", frame=f); cam_d.dof.keyframe_insert("aperture_fstop", frame=f)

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
