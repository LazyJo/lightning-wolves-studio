# SWARMFALL world kit for Godot (Blender 5.3 bpy). Run: blendenv/bin/python world_kit.py <out_dir>
# space trees (3 variants), crystal clusters, the Crystal Planet island, a distant saucer city.
# Look reference: docs/swarmfall/key-art-lazy-jo.webp (see ../LOOK-BRIEF.md). Blender Z-up; glTF export makes it Y-up.
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, noise

OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith(".py") else "out"
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def srgb(h):
    c = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mat(name, hexcol, rough=.6, metal=0., emit=None, estr=0.):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(hexcol), 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit is not None: b.inputs["Emission Color"].default_value = (*srgb(emit), 1); b.inputs["Emission Strength"].default_value = estr
    return m
def link(ob):
    bpy.context.scene.collection.objects.link(ob); return ob
def smooth(ob):
    for p in ob.data.polygons: p.use_smooth = True
def apply_all(ob):
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for md in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
def join(obs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o
def vcol(ob, fn, name="Col"):
    """per-corner colour from fn(world_pos, normal) -> (r,g,b,a); exported as glTF COLOR_0"""
    me = ob.data; a = me.color_attributes.new(name, "FLOAT_COLOR", "CORNER"); mw = ob.matrix_world
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index]
            a.data[li].color = fn(mw @ v.co, (mw.to_3x3() @ v.normal).normalized())
def export(path, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_yup=True)
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == "MESH")
    print("EXPORT", os.path.basename(path), "tris", tris, "KB", os.path.getsize(path) // 1024)

# ---------------------------------------------------------------- space trees
def tree(seed, name):
    """bonsai / umbrella tree like the key art: a thick twisting trunk that splits into 3-4 limbs, each carrying a wide flat
    canopy pad of puffy clumps. Trunk via a Skin modifier on an edge graph; foliage = flattened displaced icospheres."""
    rnd = random.Random(seed)
    bark, leaf = mat("MAT_Bark", 0x3a2a3a, .85), mat("MAT_Foliage", 0x9b3cf0, .7, emit=0xb04dff, estr=.6)
    H = rnd.uniform(2.2, 2.8)
    verts, edges, radii = [(0, 0, 0), (rnd.uniform(-.15, .15), rnd.uniform(-.15, .15), H * .45)], [(0, 1)], [.34, .24]
    ends = []
    nl = rnd.choice((3, 4)); a0 = rnd.uniform(0, 6.28)
    for i in range(nl):
        a = a0 + i * 6.283 / nl + rnd.uniform(-.35, .35); reach = rnd.uniform(1.0, 1.7); up = H + rnd.uniform(-.25, .55)
        mid = (math.cos(a) * reach * .45, math.sin(a) * reach * .45, H * .45 + (up - H * .45) * .55 + rnd.uniform(-.1, .2))
        end = (math.cos(a) * reach, math.sin(a) * reach, up)
        verts += [mid, end]; k = len(verts); edges += [(1, k - 2), (k - 2, k - 1)]; radii += [.15, .09]; ends.append(Vector(end))
    # a short top leader in the middle
    verts.append((0, 0, H + .55)); edges.append((1, len(verts) - 1)); radii.append(.08); ends.append(Vector(verts[-1]))
    me = bpy.data.meshes.new(name + "_trunk"); me.from_pydata(verts, edges, []); tr = link(bpy.data.objects.new(name + "_trunk", me))
    sk = tr.modifiers.new("skin", "SKIN"); tr.modifiers.new("sub", "SUBSURF").levels = 1
    for v, r in zip(tr.data.skin_vertices[0].data, radii): v.radius = (r, r)
    tr.data.skin_vertices[0].data[0].use_root = True
    tx = bpy.data.textures.new(name + "_bn", "CLOUDS"); tx.noise_scale = .35
    d = tr.modifiers.new("disp", "DISPLACE"); d.texture = tx; d.strength = .06
    apply_all(tr); smooth(tr); tr.data.materials.append(bark)
    # root flare: push the lowest ring outwards a little
    for v in tr.data.vertices:
        if v.co.z < .25: k = 1 + (.25 - v.co.z) * 1.6; v.co.x *= k; v.co.y *= k
    pads = []
    for e in ends:
        n = rnd.randint(5, 7); R = rnd.uniform(.65, .95) * (.75 if e.length < .1 or abs(e.x) + abs(e.y) < .2 else 1)
        for j in range(n):
            ang = rnd.uniform(0, 6.28); rr = rnd.uniform(0, R) if j else 0
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rnd.uniform(.42, .62) * (1.15 if j == 0 else 1),
                                                  location=(e.x + math.cos(ang) * rr, e.y + math.sin(ang) * rr, e.z + rnd.uniform(-.05, .12)))
            o = bpy.context.object; o.scale = (1, 1, rnd.uniform(.42, .55)); pads.append(o)
    lf = join(pads, name + "_leaves")
    tx2 = bpy.data.textures.new(name + "_ln", "CLOUDS"); tx2.noise_scale = .28
    d = lf.modifiers.new("disp", "DISPLACE"); d.texture = tx2; d.strength = .16; apply_all(lf); smooth(lf)
    lf.data.materials.clear(); lf.data.materials.append(leaf)
    zs = [(lf.matrix_world @ v.co).z for v in lf.data.vertices]; z0, z1 = min(zs), max(zs)
    # R = height in the canopy (0 underside .. 1 top), G = facing up, B = random per clump-ish (noise)
    vcol(lf, lambda p, n: ((p.z - z0) / (z1 - z0 + 1e-6), max(0., n.z), .5 + .5 * noise.noise(p * 1.7), 1.))
    vcol(tr, lambda p, n: (min(1., p.z / (H + .6)), max(0., n.z), .5 + .5 * noise.noise(p * 3.), 1.))
    t = join([tr, lf], name)  # one mesh, two materials
    return t

# ---------------------------------------------------------------- crystals
def crystal_cluster(seed, name, hexcol):
    rnd = random.Random(seed); m = mat("MAT_Crystal_" + name.split("_")[-1], hexcol, .15, emit=hexcol, estr=1.)
    parts = []
    for i in range(rnd.randint(5, 8)):
        h = rnd.uniform(.5, 1.5) * (1.4 if i == 0 else 1); r = h * rnd.uniform(.14, .2)
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, radius2=r * .9, depth=h, location=(0, 0, h / 2)); body = bpy.context.object
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r * .9, radius2=0, depth=r * 1.8, location=(0, 0, h + r * .9)); tip = bpy.context.object
        c = join([body, tip], "c"); tilt = 0 if i == 0 else rnd.uniform(.25, .7); az = rnd.uniform(0, 6.28)
        c.rotation_euler = (tilt * math.cos(az), tilt * math.sin(az), rnd.uniform(0, 1))
        c.location = (math.cos(az) * tilt * .45, math.sin(az) * tilt * .45, -.08); parts.append(c)
    o = join(parts, name); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.data.materials.clear(); o.data.materials.append(m)
    zs = [v.co.z for v in o.data.vertices]; z1 = max(zs)
    vcol(o, lambda p, n: (max(0., p.z / z1), max(0., n.z), .5, 1.))
    return o

# ---------------------------------------------------------------- the island
def _lathe_island(name, rim, cx, cz, cliff_h=6.5, under_h=17., top_noise=.06, seed=3, nfalls=7):
    """polar 'lathe' over an outline rim[i] (radius at angle i): flat top with a rounded lip, a tall banded cliff that
    leans in slightly (strata ledges stick out a little, never past the lip), then a tapering rock underside to a tip.
    Game X = Blender X, game Z = Blender -Y (the Y-up glTF export maps Blender -Y to +Z)."""
    rnd = random.Random(seed); NA = len(rim)
    rings = [(t, 0.) for t in (0, .12, .25, .38, .5, .6, .7, .78, .85, .9, .94, .97)]
    rings += [(.99, -.06), (1., -.2)]
    nc = 9
    rings += [(1. - .035 * k / nc, -.2 - cliff_h * (k / nc) ** 1.1) for k in range(1, nc + 1)]
    under = 12; ytop = -.2 - cliff_h
    for k in range(1, under + 1):
        s = k / under; rings.append(((1 - s) ** 1.45 * .965 + .02, ytop - s * under_h))
    verts = []; NR = len(rings)
    for i in range(NA):
        a = 2 * math.pi * i / NA; dx, dz = math.cos(a), math.sin(a); r = rim[i]
        for t, y in rings:
            rr = r * t; yy = y
            if y == 0 and t < .97:
                yy = top_noise * noise.noise(Vector(((cx + dx * rr) * .35, (cz + dz * rr) * .35, 4.2)))
            if -.21 > y >= ytop - .01:   # cliff: strata ledges (out to the lip at most) + vertical gullies (in)
                band = .5 + .5 * math.sin(y * 3.1 + 2.2 * noise.noise(Vector((dx * 4, dz * 4, .5))))
                gully = max(0., noise.noise(Vector((dx * 9, dz * 9, y * .15))))
                rr += r * .03 * band - .45 * gully - .12 * abs(noise.noise(Vector((dx * 5, dz * 5, y * 1.3))))
            if y < ytop: rr *= 1 + .2 * noise.noise(Vector((dx * 2.5, dz * 2.5, y * .25)))
            verts.append((cx + dx * rr, -(cz + dz * rr), yy))
    faces = []
    for i in range(NA):
        j = (i + 1) % NA
        for k in range(NR - 1): faces.append((i * NR + k, i * NR + k + 1, j * NR + k + 1, j * NR + k))
    verts.append((cx, -cz, ytop - under_h - .8)); tip = len(verts) - 1
    for i in range(NA): faces.append((i * NR + NR - 1, tip, ((i + 1) % NA) * NR + NR - 1))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me)); smooth(ob)
    ob.data.materials.append(mat("MAT_Island", 0x2f6a52, .9))
    depth = cliff_h + under_h
    vcol(ob, lambda p, n: (1. if p.z > -.14 and n.z > .5 else 0., min(1., -p.z / depth), 0., 1.))
    falls = []
    for k, i in enumerate(rnd.sample(range(NA), nfalls)):
        a = 2 * math.pi * i / NA; r = rim[i] * .985
        e = link(bpy.data.objects.new("fall_%d" % k, None)); e.location = (cx + math.cos(a) * r, -(cz + math.sin(a) * r), -.12)
        e.rotation_euler = (0, 0, math.atan2(-math.sin(a), math.cos(a))); falls.append(e)
    return ob, falls

def _wobble(dx, dz, amp=.55):
    return amp * noise.noise(Vector((dx * 2.2, dz * 2.2, 0.3))) + amp * .45 * noise.noise(Vector((dx * 6, dz * 6, 1.7)))

def island(name, x0, x1, z0, z1, margin=2.4, R=4., seed=3):
    """Crystal Planet: a rounded-rect floating island around the board"""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; hx, hz = (x1 - x0) / 2 + margin, (z1 - z0) / 2 + margin
    def sd(x, z):
        qx, qz = abs(x - cx) - hx + R, abs(z - cz) - hz + R
        return math.hypot(max(qx, 0), max(qz, 0)) + min(max(qx, qz), 0) - R
    NA = 200; rim = []
    for i in range(NA):
        a = 2 * math.pi * i / NA; dx, dz = math.cos(a), math.sin(a); lo, hi = 0., 60.
        for _ in range(40):
            m_ = (lo + hi) / 2
            if sd(cx + dx * m_, cz + dz * m_) < 0: lo = m_
            else: hi = m_
        rim.append(max(1., lo + _wobble(dx, dz)))
    return _lathe_island(name, rim, cx, cz, seed=seed)

def islet(name, radius, seed):
    """a small round floating islet (scenery around the board)"""
    NA = 72; rim = []
    for i in range(NA):
        a = 2 * math.pi * i / NA; rim.append(radius * (1 + .14 * noise.noise(Vector((math.cos(a) * 1.5 + seed, math.sin(a) * 1.5, .7)))))
    return _lathe_island(name, rim, 0, 0, cliff_h=radius * .9, under_h=radius * 2.6, seed=seed, nfalls=1)

# ---------------------------------------------------------------- distant saucer city
def saucer_city(seed, name):
    rnd = random.Random(seed)
    hull, glass, glow = mat("MAT_CityHull", 0x2b2f4a, .35, .6), mat("MAT_CityWindows", 0x7fe8ff, .2, emit=0x7fe8ff, estr=3.), mat("MAT_CityGlow", 0xd07bff, .3, emit=0xd07bff, estr=4.)
    prof = [(0, -.9), (2.2, -.7), (5.6, -.15), (6.2, .05), (6, .2), (0, .25)]
    me = bpy.data.meshes.new("disc"); vs = []; fs = []; seg = 48; n = len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in prof: vs.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): fs.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    me.from_pydata(vs, [], fs); disc = link(bpy.data.objects.new("disc", me)); smooth(disc); disc.data.materials.append(hull)
    bpy.ops.mesh.primitive_torus_add(major_radius=6.05, minor_radius=.09, major_segments=64, minor_segments=6, location=(0, 0, .06)); ring = bpy.context.object; ring.data.materials.append(glow)
    parts = [disc, ring]
    for i in range(rnd.randint(14, 20)):
        a = rnd.uniform(0, 6.28); r = rnd.uniform(0, 4.6); h = rnd.uniform(1.2, 5.5) * (1.8 if r < 1.2 else 1) * (1 - r / 9)
        w = rnd.uniform(.25, .55)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=w, depth=h, location=(math.cos(a) * r, math.sin(a) * r, .2 + h / 2)); t = bpy.context.object; t.data.materials.append(hull if i % 3 else glass); parts.append(t)
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=w, radius2=0, depth=w * rnd.uniform(1.5, 4), location=(math.cos(a) * r, math.sin(a) * r, .2 + h + w)); s = bpy.context.object; s.data.materials.append(glass); parts.append(s)
    o = join(parts, name); vcol(o, lambda p, n: (max(0., p.z / 10), max(0., n.z), .5, 1.))
    return o

if __name__ == "__main__":
    reset()
    for i, s in enumerate((11, 23, 37)):
        t = tree(s, "space_tree_%s" % "abc"[i]); t.location.x = i * 5
    export(os.path.join(OUT, "space_trees.glb"), [o for o in bpy.context.scene.objects if o.type == "MESH"])
    reset()
    cs = [crystal_cluster(5, "crystal_violet", 0x9b5cff), crystal_cluster(9, "crystal_cyan", 0x39d0ff), crystal_cluster(13, "crystal_pink", 0xff5fd0)]
    for i, c in enumerate(cs): c.location.x = i * 3
    export(os.path.join(OUT, "crystals.glb"), cs)
    reset()
    isl, falls = island("island_plateau", -9.5, 9.5, -17.5, 17.2)
    export(os.path.join(OUT, "island_plateau.glb"), [isl] + falls)
    reset()
    objs = []
    for k, (r, sd_) in enumerate(((3.2, 1), (4.5, 2), (2.4, 3))):
        o, f = islet("islet_%d" % k, r, sd_); o.location.x = k * 14
        for e in f: e.parent = o; e.location.x -= k * 14
        objs += [o] + f
    export(os.path.join(OUT, "islets.glb"), objs)
    reset()
    export(os.path.join(OUT, "saucer_city.glb"), [saucer_city(4, "saucer_city")])
