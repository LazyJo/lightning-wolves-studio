# shared helpers for the SWARMFALL hero models (Blender 5.3, run with blendenv/bin/python)
import bpy, math, os
from mathutils import Vector, Euler
sc = None
def reset():
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; return sc
def srgb(h):
    c = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mat(name, hexcol, rough=.45, metal=0., emit=None, estr=0., coat=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(hexcol), 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat
    if emit is not None: b.inputs["Emission Color"].default_value = (*srgb(emit), 1); b.inputs["Emission Strength"].default_value = estr
    return m
def fin(o, m, sub=0, smooth=True, name=None):
    if name: o.name = name
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if sub: md = o.modifiers.new("s", "SUBSURF"); md.levels = sub; md.render_levels = sub
    return o
def sph(loc, sc_, m, rot=(0, 0, 0), seg=16, ring=10, name=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1, location=loc); o = bpy.context.object; o.scale = sc_; o.rotation_euler = rot; return fin(o, m, name=name)
def box(loc, sc_, m, rot=(0, 0, 0), sub=1, bevel=.0, name=None):
    bpy.ops.mesh.primitive_cube_add(size=2, location=loc); o = bpy.context.object; o.scale = sc_; o.rotation_euler = rot
    if bevel: md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 3
    return fin(o, m, sub=sub, name=name)
def cyl(loc, r, d, m, rot=(0, 0, 0), v=16, name=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=loc); o = bpy.context.object; o.rotation_euler = rot; return fin(o, m, smooth=True, name=name)
def tor(loc, R, r, m, rot=(0, 0, 0), name=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=28, minor_segments=8, location=loc); o = bpy.context.object; o.rotation_euler = rot; return fin(o, m, name=name)
def cone(loc, r1, r2, d, m, rot=(0, 0, 0), v=16):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r1, radius2=r2, depth=d, location=loc); o = bpy.context.object; o.rotation_euler = rot; return fin(o, m)
def limb(p0, p1, r0, m, r1=None, ends=True):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; r1 = r0 if r1 is None else r1
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2); o = bpy.context.object
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d); fin(o, m)
    if ends: sph(tuple(p0), (r0, r0, r0), m); sph(tuple(p1), (r1, r1, r1), m)
    return o
def lathe(name, prof, m, seg=40):
    me = bpy.data.meshes.new(name); verts = []; faces = []; n = len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in prof: verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): faces.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return fin(o, m)
def crown(loc, s, m, rot=(0, 0, 0)):
    """a little 3-point crown (the Lightning Wolves / Lazy Jo mark), standing up, facing +Y"""
    x, y, z = loc; parts = [box((x, y, z), (s * .5, s * .06, s * .1), m, rot=rot, sub=0)]
    for i, dx in enumerate((-.38, 0, .38)): parts.append(cone((x + dx * s, y, z + s * .22), s * .13, 0, s * .3 if i != 1 else s * .38, m))
    return parts
def export_and_render(OUT, fname, views, target=(0, 0, .8), dist=7.2, root="Root"):
    for o in sc.objects:
        o.select_set(True); bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    keep = [o for o in sc.objects if o.name.startswith("wheel")]                  # parts that move in the game stay their own nodes
    bpy.ops.object.select_all(action="SELECT")
    for o in keep: o.select_set(False)
    bpy.context.view_layer.objects.active = [o for o in sc.objects if o not in keep][0]; bpy.ops.object.join()
    ob = bpy.context.object; ob.name = root
    for o in [ob] + keep:                                                        # bake rotation/scale: a spinning child must not shear
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True)
    for o in keep: o.parent = ob; o.matrix_parent_inverse = ob.matrix_world.inverted(); o.select_set(True)
    print("TRIS", sum(len(p.vertices) - 2 for o in [ob] + keep for p in o.data.polygons))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, fname), export_format="GLB", use_selection=True, export_apply=True)
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb(0x070b18), 1); w.node_tree.nodes["Background"].inputs[1].default_value = .6
    def light(name, kind, loc, energy, col, size=2):
        L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = col
        if kind == "AREA": L.size = size
        o = bpy.data.objects.new(name, L); o.location = loc; sc.collection.objects.link(o); o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    light("Key", "AREA", (3.5, 4.5, 4.5), 900, (1, .96, .9), 3); light("Fill", "AREA", (-4.5, 2.5, 1.5), 260, srgb(0x9FB8FF), 4)
    light("Rim", "AREA", (-1.5, -4.5, 3.0), 700, srgb(0xB04DFF), 3); light("Under", "POINT", (0, 0, -1.0), 60, srgb(0x3FD8FF))
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=7, fill_type="NGON", location=(0, 0, -.9)); bpy.context.object.data.materials.append(mat("Floor", 0x111a33, .6))
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
    sc.render.engine = "CYCLES"; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.device = "CPU"
    sc.render.resolution_x = 800; sc.render.resolution_y = 800
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "Medium High Contrast"; sc.view_settings.exposure = -.8
    for name, ang, el, ds in views:
        a = math.radians(90 + ang); e = math.radians(el); d = ds or dist
        cam.location = (target[0] + d * math.cos(e) * math.cos(a), target[1] + d * math.cos(e) * math.sin(a), target[2] + d * math.sin(e))
        cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(OUT, f"{name}.png"); bpy.ops.render.render(write_still=True)
    print("DONE")
