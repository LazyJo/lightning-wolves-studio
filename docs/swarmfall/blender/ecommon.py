# SWARMFALL Elite models (Blender 5.3). Units = the game's defender "head" units, Z up, the front along -Y
# (glTF: Blender -Y becomes three.js +Z = where it aims). The game keeps its own elite base + crown.
# Node names the game reads: spin<X|Y|Z>[n]<speed*10> (three.js axes, turns at that speed), orb (pulses on a shot).
# Material names: glow* = the path colour (game swaps in its own glow), halo* = see-through glow, white*/dark* = the game's toy look.
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import common
_box = box
def box(loc, sc_, m, rot=(0, 0, 0), sub=None, bevel=.0, name=None):   # bevelled boxes skip the subdivision (keeps the count low)
    return _box(loc, sc_, m, rot=rot, sub=(0 if bevel else 1) if sub is None else sub, bevel=bevel, name=name)
def limb(p0, p1, r0, m, r1=None, ends=True):   # lighter joints than the hero helper
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; r1 = r0 if r1 is None else r1
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2); o = bpy.context.object
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d); fin(o, m)
    if ends: sph(tuple(p0), (r0, r0, r0), m, seg=10, ring=6); sph(tuple(p1), (r1, r1, r1), m, seg=10, ring=6)
    return o
_tor = tor
def tor(loc, R, r, m, rot=(0, 0, 0), name=None, seg=24, mseg=6):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=mseg, location=loc); o = bpy.context.object; o.rotation_euler = rot; return fin(o, m, name=name)
_sph = sph
def sph(loc, sc_, m, rot=(0, 0, 0), seg=14, ring=9, name=None): return _sph(loc, sc_, m, rot=rot, seg=seg, ring=ring, name=name)
FPC, CTC = 0xFF8A2A, 0x3FD8FF
GROUPS = []   # (name, pivot, [objects])
def mats(pc):
    m = dict(
        white=mat("white", 0xE9E6F6, .32, coat=.6), silver=mat("whiteSilver", 0xBFC6D6, .25, .55),
        dark=mat("dark", 0x2a2140, .38, .35), gun=mat("darkGun", 0x1a1626, .3, .6),
        glow=mat("glow", pc, .3, emit=pc, estr=1.4), halo=mat("halo", pc, .3, emit=pc, estr=1.2),
        hot=mat("glowHot", 0xFFF1C8, .3, emit=0xFFE0A0, estr=2.5))
    b = m["halo"].node_tree.nodes["Principled BSDF"]; b.inputs["Alpha"].default_value = .3
    try: m["halo"].surface_render_method = "BLENDED"
    except Exception: pass
    return m
def track():   # objects made since the last call
    have = set(track.seen); new = [o for o in common.sc.objects if o.name not in have]; track.seen += [o.name for o in new]; return new
track.seen = []
def group(name, pivot, objs): GROUPS.append((name, pivot, objs)); return objs
def octo(loc, r, d, m, rot=(0, 0, 0)): o = cyl(loc, r, d, m, rot=rot, v=8); o.rotation_euler[2] += math.pi / 8; return o
def apply_all():
    for o in list(common.sc.objects):
        if o.type != "MESH": continue
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
def join(objs, name, pivot=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    ob = bpy.context.object; ob.name = name; ob.data.name = "m_" + name
    common.sc.cursor.location = pivot if pivot is not None else (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR"); return ob
def finish(OUT, key, pc, label, target=(0, 0, .7), dist=5.2, base=True):
    apply_all(); grouped = set(); nodes = []
    if os.environ.get("TOP"):
        from collections import Counter; c = Counter()
        for o in common.sc.objects:
            if o.type == "MESH": c[o.name.split(".")[0] + ":" + (o.data.materials[0].name if o.data.materials else "")] += sum(len(p.vertices) - 2 for p in o.data.polygons)
        print("TOP", c.most_common(12))
    for name, pv, objs in GROUPS:
        objs = [o for o in objs if o.type == "MESH"]; grouped |= {o.name for o in objs}; nodes.append(join(objs, name, pv))
    rest = [o for o in common.sc.objects if o.type == "MESH" and o.name not in grouped and o not in nodes]
    body = join(rest, "body"); nodes.append(body)
    for o in sorted(common.sc.objects, key=lambda o: -len(o.data.polygons) if o.type == "MESH" else 0)[:0]: pass
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in nodes); print("TRIS", key, tris)
    bpy.ops.object.select_all(action="DESELECT")
    for o in nodes: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f"elite-{key}.glb"), export_format="GLB", use_selection=True, export_apply=True)
    # preview only (not exported): the game's elite base under it, lights, camera
    if base:
        z0 = -.3 / 1.22
        cyl((0, 0, z0 + .14 / 1.22), 1.08 / 1.22, .28 / 1.22, mat("pbase", 0x241640, .4))
        tor((0, 0, z0 + .29 / 1.22), 1.06 / 1.22, .05, mat("pring", pc, .3, emit=pc, estr=1.4))
    w = bpy.data.worlds.new("w"); common.sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb(0x070b18), 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
    def light(name, kind, loc, energy, col, size=2):
        L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = col
        if kind == "AREA": L.size = size
        o = bpy.data.objects.new(name, L); o.location = loc; common.sc.collection.objects.link(o); o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    light("Key", "AREA", (3.5, -4.5, 4.5), 700, (1, .96, .9), 3); light("Fill", "AREA", (-4.5, -2.5, 1.5), 220, srgb(0x9FB8FF), 4)
    light("Rim", "AREA", (-1.5, 4.5, 3.0), 600, srgb(0xB04DFF), 3)
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=7, fill_type="NGON", location=(0, 0, -.27)); bpy.context.object.data.materials.append(mat("Floor", 0x131c38, .6))
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); common.sc.collection.objects.link(cam); common.sc.camera = cam; cam.data.lens = 55
    s = common.sc; s.render.engine = "CYCLES"; s.cycles.samples = 32; s.cycles.use_denoising = True; s.cycles.device = "CPU"
    s.render.resolution_x = 640; s.render.resolution_y = 640
    s.view_settings.view_transform = "Standard"; s.view_settings.look = "Medium High Contrast"; s.view_settings.exposure = -.6
    for vn, ang, el in (("a", -35, 26), ("b", 140, 22)):   # front three-quarter, back three-quarter (front = -Y)
        a = math.radians(-90 + ang); e = math.radians(el)
        cam.location = (target[0] + dist * math.cos(e) * math.cos(a), target[1] + dist * math.cos(e) * math.sin(a), target[2] + dist * math.sin(e))
        cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(OUT, f"elite-{key}-{vn}.png"); bpy.ops.render.render(write_still=True)
    print("DONE", key, label)
def guard(M, x=0, y=0, s=1, visor=None, arms=True):
    """a chunky Spaceguard (white armour, dark joints) standing at (x, y), facing -Y; returns its right-hand point"""
    P = lambda a, b, c: (x + a * s, y + b * s, c * s); visor = visor or M["glow"]
    lo = dict(seg=10, ring=7)
    for sx in (-1, 1):
        box(P(sx * .13, -.04, .065), (.095 * s, .15 * s, .065 * s), M["dark"], bevel=.01)
        limb(P(sx * .12, 0, .46), P(sx * .135, -.02, .1), .085 * s, M["white"], r1=.065 * s, ends=False)
        sph(P(sx * .14, -.07, .26), (.075 * s, .06 * s, .075 * s), M["silver"], **lo)                   # knee pads
    box(P(0, 0, .45), (.19 * s, .13 * s, .08 * s), M["dark"], bevel=.02)
    sph(P(0, 0, .72), (.27 * s, .2 * s, .28 * s), M["white"], seg=18 if s > .8 else 10, ring=12 if s > .8 else 7)
    box(P(0, 0, .53), (.22 * s, .15 * s, .03 * s), M["dark"], sub=0)                                    # belt
    sph(P(0, 0, 1.05), (.23 * s, .23 * s, .22 * s), M["white"], seg=18 if s > .8 else 10, ring=12 if s > .8 else 7)                        # helmet
    sph(P(0, -.115, 1.05), (.19 * s, .13 * s, .11 * s), M["gun"], **lo)                                 # the visor: dark frame, a big glowing wraparound lens
    sph(P(0, -.135, 1.05), (.165 * s, .115 * s, .085 * s), visor, seg=16 if s > .8 else 10, ring=9 if s > .8 else 7)
    box(P(0, .02, 1.25), (.035 * s, .16 * s, .04 * s), M["silver"], bevel=.01)                         # crest
    for sx in (-1, 1):
        sph(P(sx * .29, 0, .88), (.14 * s, .15 * s, .12 * s), M["silver"], **lo)
        if arms: limb(P(sx * .3, 0, .82), P(sx * .32, -.1, .64), .07 * s, M["white"], r1=.06 * s, ends=False); sph(P(sx * .32, -.1, .64), (.06 * s, .06 * s, .06 * s), M["white"], **lo)
        sph(P(sx * .235, 0, 1.03), (.04 * s, .07 * s, .07 * s), M["dark"], **lo)                             # ear pieces
    return P(.3, -.16, .62)
def saucer(M, R=.9, glass=None):
    """the Scout's silver saucer at the origin (the game floats it), a glass dome with the pilot, an engine underneath"""
    k = R / .9
    lathe("shell", [(0, .16 * k), (.3 * k, .15 * k), (.55 * k, .1 * k), (.78 * k, .04 * k), (.9 * k, 0), (.88 * k, -.03 * k)], M["silver"], seg=40)
    lathe("belly", [(.88 * k, -.03 * k), (.75 * k, -.08 * k), (.5 * k, -.14 * k), (.3 * k, -.16 * k), (0, -.17 * k)], M["dark"], seg=40)
    tor((0, 0, .1 * k), .5 * k, .025, M["white"], seg=32)
    for i in range(12):                                                                                   # light strips round the top
        a = i * math.pi / 6; box((math.cos(a) * .68 * k, math.sin(a) * .68 * k, .075 * k), (.07, .02, .012), M["glow"], rot=(0, math.radians(-15), a), sub=0)
    g = glass or mat("glass", 0x9FE6FF, .05, emit=0x3FD8FF, estr=.3); b = g.node_tree.nodes["Principled BSDF"]; b.inputs["Alpha"].default_value = .45
    try: g.surface_render_method = "BLENDED"
    except Exception: pass
    sph((0, -.02, .26 * k), (.12, .11, .12), M["gun"], seg=12, ring=8); sph((0, -.1, .27 * k), (.08, .04, .04), M["glow"], seg=10, ring=6)   # the pilot, his visor
    sph((0, 0, .16 * k), (.3 * k, .3 * k, .26 * k), g, seg=24, ring=12)                                      # the dome
    tor((0, 0, .17 * k), .3 * k, .025, M["silver"], seg=32)
    cyl((0, 0, -.18 * k), .26 * k, .05, M["gun"], v=24); tor((0, 0, -.2 * k), .24 * k, .03, M["glow"], seg=28)   # the engine
    cyl((0, 0, -.21 * k), .2 * k, .02, M["glow"], v=24)
