# SWARMFALL defenders v2 (Blender 5.3): one model per upgrade step, after Jo's upgrade sheets (2026-12-14).
# Units = the game's defender "head" units, Z up, the front along -Y (glTF: three.js +Z = where it aims).
# Material names the game reads: glow* = lit, keeps its own colour (bloom); halo* = see-through additive glow;
# metal* = gets the environment reflections. Node names: spin<X|Y|Z>[n]<speed*10>, orb (pulses on a shot), muzzle (shot origin).
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
sc = None
def reset():
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; GROUPS.clear(); track.seen = []; return sc
def srgb(h):
    c = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mat(name, hexcol, rough=.45, metal=0., emit=None, estr=0., coat=0., alpha=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(hexcol), 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat
    if emit is not None: b.inputs["Emission Color"].default_value = (*srgb(emit), 1); b.inputs["Emission Strength"].default_value = estr
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        try: m.surface_render_method = "BLENDED"
        except Exception: pass
    return m
FPC, CTC, HOT = 0xFF8A2A, 0x3FD8FF, 0xFFE2A8
def mats():
    return dict(
        armor=mat("armor", 0xD6DAE4, .32, coat=.6), plate=mat("metalPlate", 0x8E96A8, .32, .5),
        gun=mat("gunDark", 0x1C1F27, .45, .3), black=mat("black", 0x0D0E13, .5, .2), chrome=mat("metalChrome", 0x9CA4B4, .22, .75),
        rubber=mat("rubber", 0x22252d, .7), visor=mat("glowVisor", 0xFF7A1A, .2, emit=0xFF7A1A, estr=4),
        o=mat("glowO", FPC, .3, emit=FPC, estr=4), b=mat("glowB", CTC, .3, emit=CTC, estr=4), hot=mat("glowHot", HOT, .3, emit=HOT, estr=6),
        red=mat("glowR", 0xFF3A2A, .3, emit=0xFF3A2A, estr=4), gold=mat("glowGold", 0xFFC23A, .3, emit=0xFFB020, estr=4),
        haloB=mat("haloB", CTC, .3, emit=CTC, estr=3, alpha=.35), haloO=mat("haloO", FPC, .3, emit=FPC, estr=3, alpha=.35),
        haloShield=mat("haloShield", CTC, .3, emit=CTC, estr=2, alpha=.2), glass=mat("glass", 0x9FE6FF, .05, emit=0x3FD8FF, estr=.4, alpha=.45))
def _new(o, m, name=None, smooth=True):
    if name: o.name = name
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bev(o, w, seg=3):
    if w > 0: md = o.modifiers.new("b", "BEVEL"); md.width = w; md.segments = seg; md.limit_method = "ANGLE"; md.angle_limit = math.radians(40)
    return o
def box(loc, half, m, rot=(0, 0, 0), bevel=.02, seg=2, top=None, name=None):
    """a hard-surface block; top=(sx, sy) tapers its top face (pedestals, armour plates)"""
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 0)); o = bpy.context.object
    if top:
        for v in o.data.vertices:
            if v.co.z > 0: v.co.x *= top[0]; v.co.y *= top[1]
    o.scale = half; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.location = loc; o.rotation_euler = rot
    return bev(_new(o, m, name), min(bevel, min(half) * .9), seg)
def cyl(loc, r, d, m, rot=(0, 0, 0), v=20, bevel=.0, r2=None, name=None):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=d, location=loc); o = bpy.context.object; o.rotation_euler = rot
    return bev(_new(o, m, name), bevel, 2)
def sph(loc, s, m, rot=(0, 0, 0), seg=16, ring=10, name=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1, location=loc); o = bpy.context.object; o.scale = s; o.rotation_euler = rot; return _new(o, m, name)
def tor(loc, R, r, m, rot=(0, 0, 0), seg=24, mseg=6, name=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=mseg, location=loc); o = bpy.context.object; o.rotation_euler = rot; return _new(o, m, name)
def limb(p0, p1, r0, m, r1=None, v=10, ends=True, ev=10):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; r1 = r0 if r1 is None else r1
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2); o = bpy.context.object
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d); _new(o, m)
    if ends: sph(tuple(p0), (r0,) * 3, m, seg=ev, ring=6); sph(tuple(p1), (r1,) * 3, m, seg=ev, ring=6)
    return o
def lathe(name, prof, m, seg=32, close=False):
    me = bpy.data.meshes.new(name); verts = []; faces = []; n = len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in prof: verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): faces.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return _new(o, m)
def zap(pts, m, r=.012, seed=1, jit=.05, steps=6):
    """an electric arc between points: a jagged glowing tube"""
    import random; R = random.Random(seed); out = []
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); prev = a
        for i in range(1, steps + 1):
            p = a.lerp(b, i / steps) + (Vector((R.uniform(-jit, jit), R.uniform(-jit, jit), R.uniform(-jit, jit))) if i < steps else Vector())
            out.append(limb(prev, p, r, m, v=6, ends=False)); prev = p
    return out
GROUPS = []
def track():
    have = set(track.seen); new = [o for o in sc.objects if o.name not in have]; track.seen += [o.name for o in new]; return new
track.seen = []
def group(name, pivot, objs): GROUPS.append((name, pivot, objs)); return objs
def marker(name, loc):
    """an empty the game reads (muzzle = where shots start)"""
    e = bpy.data.objects.new(name, None); e.location = loc; sc.collection.objects.link(e); EMPTIES.append(e); return e
EMPTIES = []
def apply_all():
    for o in list(sc.objects):
        if o.type != "MESH": continue
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
def join(objs, name, pivot=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    ob = bpy.context.object; ob.name = name; ob.data.name = "m_" + name
    sc.cursor.location = pivot if pivot is not None else (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    except Exception: pass
    return ob
def finish(OUT, key, label, target=(0, 0, .7), dist=4.6, base=.66, ring=CTC, render=True):
    apply_all(); grouped = set(); nodes = []
    for name, pv, objs in GROUPS:
        objs = [o for o in objs if o.type == "MESH"]; grouped |= {o.name for o in objs}; nodes.append(join(objs, name, pv))
    rest = [o for o in sc.objects if o.type == "MESH" and o.name not in grouped and o not in nodes]
    nodes.append(join(rest, "body"))
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in nodes); print("TRIS", key, tris)
    bpy.ops.object.select_all(action="DESELECT")
    for o in nodes + EMPTIES: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f"{key}.glb"), export_format="GLB", use_selection=True, export_apply=True)
    if not render or os.environ.get("NORENDER"): print("DONE", key); return
    # preview only: the game's base under it, lights, camera at the game's angle and a hero angle
    if base:
        z0 = -.24 / 1.22
        cyl((0, 0, z0 + .12 / 1.22), base, .24 / 1.22, mat("pbase", 0x241640, .4))
        tor((0, 0, z0 + .25 / 1.22), base - .01, .04, mat("pring", ring, .3, emit=ring, estr=3))
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb(0x0b1230), 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.2
    def light(name, kind, loc, energy, col, size=2):
        L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = col
        if kind == "AREA": L.size = size
        o = bpy.data.objects.new(name, L); o.location = loc; sc.collection.objects.link(o); o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    light("Key", "AREA", (3.5, -4.5, 5.5), 750, (1, .96, .92), 3); light("Fill", "AREA", (-4.5, -2.5, 1.5), 200, srgb(0x9FB8FF), 4)
    light("Rim", "AREA", (-1.5, 4.5, 3.0), 650, srgb(0xB04DFF), 3)
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=9, fill_type="NGON", location=(0, 0, -.2)); bpy.context.object.data.materials.append(mat("Floor", 0x141b36, .6))
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 55
    s = sc; s.render.engine = "CYCLES"; s.cycles.samples = int(os.environ.get("SAMPLES", 24)); s.cycles.use_denoising = True; s.cycles.device = "CPU"
    s.render.resolution_x = s.render.resolution_y = int(os.environ.get("RES", 512))
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = -.2
    for vn, ang, el in (("hero", -32, 16), ("game", -25, 58)):
        a = math.radians(-90 + ang); e = math.radians(el)
        cam.location = (target[0] + dist * math.cos(e) * math.cos(a), target[1] + dist * math.cos(e) * math.sin(a), target[2] + dist * math.sin(e))
        cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(OUT, f"{key}-{vn}.png"); bpy.ops.render.render(write_still=True)
    print("DONE", key, label)
