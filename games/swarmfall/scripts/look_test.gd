extends Node3D
# SWARMFALL look test (2026-12-14): Crystal Planet as a floating island in the key art's world.
# Game units = the browser game's (x right, z toward the core). Shots: `-- shot=overview|hero|phone`.

const PATH := [Vector2(-6, -19), Vector2(-6, -11), Vector2(5, -11), Vector2(5, -4.5), Vector2(-5, -4.5), Vector2(-5, 2.5),
	Vector2(6, 2.5), Vector2(6, 9.5), Vector2(-2, 9.5), Vector2(-2, 15.5)]
const BOUNDS := Rect2(-9.5, -17.5, 19.0, 34.7)
const ROAD_W := 2.1
var shot := "overview"
var tm := "agx"
var noise_tex: NoiseTexture2D
var rng := RandomNumberGenerator.new()
var road_pts: PackedVector2Array
var bobbers: Array = []

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("shot="): shot = a.substr(5)
		if a.begins_with("tm="): tm = a.substr(3)
	rng.seed = 7
	noise_tex = NoiseTexture2D.new(); noise_tex.width = 512; noise_tex.height = 512; noise_tex.seamless = true
	var fn := FastNoiseLite.new(); fn.frequency = 0.012; fn.fractal_octaves = 4; noise_tex.noise = fn
	await noise_tex.changed
	road_pts = _rounded(PATH, 1.4)
	_environment(); _lights(); _sky_things(); _island(); _road(); _grass(); _trees(); _crystals(); _characters(); _camera()

# ---------------------------------------------------------------- look
func _sm(path: String, params := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % path)
	m.set_shader_parameter("noise_tex", noise_tex)
	for k in params: m.set_shader_parameter(k, params[k])
	return m

func _environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new(); var psm := PanoramaSkyMaterial.new(); psm.panorama = load("res://assets/sky/space.webp"); psm.energy_multiplier = 1.5
	sky.sky_material = psm; env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color(0.42, 0.36, 0.7); env.ambient_light_energy = 0.42
	env.tonemap_mode = {"aces": Environment.TONE_MAPPER_ACES, "agx": Environment.TONE_MAPPER_AGX, "filmic": Environment.TONE_MAPPER_FILMIC}[tm]; env.tonemap_exposure = 1.0 if tm == "aces" else 1.1
	env.glow_enabled = true; env.glow_intensity = 0.7; env.glow_bloom = 0.03; env.glow_hdr_threshold = 1.1
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	for i in 7: env.set_glow_level(i, i >= 2 and i <= 5)
	env.ssao_enabled = true; env.ssao_intensity = 1.6; env.ssao_radius = 1.2
	env.fog_enabled = true; env.fog_light_color = Color(0.32, 0.22, 0.55); env.fog_density = 0.0016; env.fog_sky_affect = 0.0
	env.adjustment_enabled = true; env.adjustment_saturation = 1.3 if tm == "agx" else 1.12; env.adjustment_contrast = 1.14 if tm == "agx" else 1.04
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)

func _lights() -> void:
	var moon := DirectionalLight3D.new(); moon.light_color = Color(0.86, 0.84, 1.0); moon.light_energy = 1.6
	moon.shadow_enabled = true; moon.directional_shadow_max_distance = 90.0; moon.shadow_blur = 1.5
	moon.rotation_degrees = Vector3(-52, 35, 0); add_child(moon)
	var bounce := DirectionalLight3D.new(); bounce.light_color = Color(0.75, 0.32, 1.0); bounce.light_energy = 0.35
	bounce.rotation_degrees = Vector3(70, -20, 0); add_child(bounce)   # from below: the lit clouds
	var rim := DirectionalLight3D.new(); rim.light_color = Color(0.35, 0.85, 1.0); rim.light_energy = 0.55
	rim.rotation_degrees = Vector3(-20, 200, 0); add_child(rim)

# ---------------------------------------------------------------- far away: clouds, planet, cities
func _sky_things() -> void:
	for layer in [[-46.0, 0.006, 0.75, Vector2(0.004, 0.002)], [-80.0, 0.0035, 0.8, Vector2(-0.002, 0.003)]]:
		var c := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(1100, 1100); c.mesh = pm
		c.position.y = layer[0]; c.material_override = _sm("clouds", {"scale": layer[1], "density": layer[2], "drift": layer[3]}); add_child(c)
	var planet := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 70; sm.height = 140; sm.radial_segments = 96; sm.rings = 48
	planet.mesh = sm; planet.position = Vector3(-235, 95, -190); planet.material_override = _sm("planet"); add_child(planet)
	var ring := MeshInstance3D.new(); var rp := PlaneMesh.new(); rp.size = Vector2(330, 330); ring.mesh = rp
	ring.position = planet.position; ring.rotation_degrees = Vector3(18, 0, -14); ring.material_override = _sm("ring"); add_child(ring)
	var city_scene: PackedScene = load("res://assets/world/saucer_city.glb")
	var spots := [Vector3(-120, 18, -95), Vector3(-75, 34, -160), Vector3(-160, 8, -40), Vector3(40, 22, -150), Vector3(-30, 50, -230)]
	for i in spots.size():
		var c: Node3D = city_scene.instantiate(); c.position = spots[i]; c.scale = Vector3.ONE * (1.6 if i == 0 else 1.0 + i * 0.15)
		c.rotation.y = rng.randf() * TAU; add_child(c); _dress(c)
		if i == 0:
			var b := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.6; cm.bottom_radius = 1.4; cm.height = 300
			b.mesh = cm; b.position = spots[i] + Vector3(0, 150, 0); b.material_override = _sm("beam"); add_child(b)
	# small floating islets with a tree or two, around the main island
	var isl: Node3D = load("res://assets/world/islets.glb").instantiate(); var kinds := isl.get_children().filter(func(n): return n is MeshInstance3D)
	for p in [Vector3(-27, -3, -14), Vector3(25, -7, 19), Vector3(-23, 4, 23), Vector3(29, 2, -21), Vector3(-34, 9, 4), Vector3(36, -4, 1)]:
		var src: Node3D = kinds[rng.randi() % kinds.size()]; var s: Node3D = src.duplicate(); s.position = p; add_child(s); _dress(s)
		for f in s.get_children(): if f.name.begins_with("fall_"): _waterfall.call_deferred(f.global_position, f.global_transform.basis.x.normalized())
		_tree_at(p + Vector3(rng.randf_range(-0.8, 0.8), 0, rng.randf_range(-0.8, 0.8)), rng.randf_range(0.9, 1.2))
	isl.queue_free()

# ---------------------------------------------------------------- the island
func _island() -> void:
	var s: Node3D = load("res://assets/world/island_plateau.glb").instantiate(); add_child(s); _dress(s)
	for f in s.find_children("fall_*", "", true, false):
		_waterfall(f.global_position, f.global_transform.basis.x.normalized())

func _dress(root: Node) -> void:
	# swap the glTF materials for our shaders by material name
	for mi in root.find_children("*", "MeshInstance3D", true, false):
		var m: MeshInstance3D = mi
		for si in m.mesh.get_surface_count():
			var mat := m.mesh.surface_get_material(si); var n := mat.resource_name if mat else ""
			match n:
				"MAT_Island": m.set_surface_override_material(si, _sm("island"))
				"MAT_Foliage": m.set_surface_override_material(si, _sm("foliage"))
				"MAT_Bark": m.set_surface_override_material(si, _sm("bark"))
				_ when n.begins_with("MAT_Crystal"):
					var col: Color = (mat as StandardMaterial3D).albedo_color if mat is StandardMaterial3D else Color(0.6, 0.36, 1)
					m.set_surface_override_material(si, _sm("crystal", {"col": col}))

func _waterfall(top: Vector3, out: Vector3) -> void:
	out.y = 0; out = out.normalized(); var side := Vector3.UP.cross(out).normalized()
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var N := 24
	for i in N + 1:
		var s := float(i) / N; var p := top + out * (0.2 + 3.2 * s) + Vector3.UP * (-30.0 * s * s - 0.6 * s); var w := 1.3 + 3.0 * s
		for k in 2:
			st.set_uv(Vector2(k, s)); st.add_vertex(p + side * w * (k - 0.5))
	for i in N:
		var a := i * 2
		st.add_index(a); st.add_index(a + 1); st.add_index(a + 2); st.add_index(a + 1); st.add_index(a + 3); st.add_index(a + 2)
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = _sm("waterfall"); mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(mi)

# ---------------------------------------------------------------- road
func _rounded(pts: Array, r: float) -> PackedVector2Array:
	var out := PackedVector2Array([pts[0]])
	for i in range(1, pts.size() - 1):
		var a: Vector2 = pts[i - 1]; var b: Vector2 = pts[i]; var c: Vector2 = pts[i + 1]
		var p0 := b + (a - b).normalized() * r; var p1 := b + (c - b).normalized() * r
		for k in 9:
			var t := k / 8.0; out.append(p0.lerp(b, t).lerp(b.lerp(p1, t), t))
	out.append(pts[-1]); return out

func _road() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var along := 0.0; var n := road_pts.size()
	for i in n:
		var p := road_pts[i]; var t := (road_pts[min(i + 1, n - 1)] - road_pts[max(i - 1, 0)]).normalized(); var side := Vector2(-t.y, t.x)
		if i > 0: along += p.distance_to(road_pts[i - 1])
		for k in 2:
			var q := p + side * ROAD_W * (k - 0.5); st.set_normal(Vector3.UP); st.set_uv(Vector2(k, along)); st.add_vertex(Vector3(q.x, 0.1, q.y))
	for i in n - 1:
		var a := i * 2; st.add_index(a); st.add_index(a + 2); st.add_index(a + 1); st.add_index(a + 1); st.add_index(a + 2); st.add_index(a + 3)
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = _sm("path"); add_child(mi)

func _road_dist(p: Vector2) -> float:
	var d := 1e9
	for i in PATH.size() - 1:
		d = min(d, p.distance_to(Geometry2D.get_closest_point_to_segment(p, PATH[i], PATH[i + 1])))
	return d

func _on_top(p: Vector2, inset := 1.0) -> bool:
	# the island top: the board grown by its margin (2.4) as a rounded rect, minus an inset
	var c := BOUNDS.get_center(); var h := BOUNDS.size / 2 + Vector2(2.4 - inset, 2.4 - inset); var R := 4.0 - inset * 0.5
	var q := (p - c).abs() - h + Vector2(R, R)
	return Vector2(max(q.x, 0), max(q.y, 0)).length() + min(max(q.x, q.y), 0.0) - R < 0

# ---------------------------------------------------------------- grass, trees, crystals
func _grass() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for b in 6:
		var a := b * TAU / 6 + 0.3; var d := Vector3(cos(a), 0, sin(a)); var lean := d * 0.08; var w := Vector3(-d.z, 0, d.x) * 0.03; var h := 0.16 + 0.07 * (b % 3)
		st.set_uv(Vector2(0, 0)); st.add_vertex(d * 0.04 - w); st.set_uv(Vector2(1, 0)); st.add_vertex(d * 0.04 + w); st.set_uv(Vector2(0.5, 1)); st.add_vertex(d * 0.04 + lean + Vector3.UP * h)
	st.generate_normals(); var mesh := st.commit()
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mesh
	var xs: Array[Transform3D] = []
	while xs.size() < 14000:
		var p := Vector2(rng.randf_range(-12.5, 12.5), rng.randf_range(-20.5, 20))
		if not _on_top(p, 0.6) or _road_dist(p) < ROAD_W * 0.5 + 0.15: continue
		var s := rng.randf_range(0.7, 1.5) * (1.3 if _road_dist(p) > 3.0 else 1.0)
		xs.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.8, 1.3), s)), Vector3(p.x, 0.02, p.y)))
	mm.instance_count = xs.size()
	for i in xs.size(): mm.set_instance_transform(i, xs[i])
	var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; mmi.material_override = _sm("grass"); mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(mmi)

var _tree_scene: PackedScene
func _tree_at(p: Vector3, s: float) -> void:
	if not _tree_scene: _tree_scene = load("res://assets/world/space_trees.glb")
	var all: Node3D = _tree_scene.instantiate(); var kids := all.get_children(); var pick: Node3D = kids[rng.randi() % kids.size()]
	all.remove_child(pick); pick.owner = null; all.queue_free(); pick.position = p; pick.rotation.y = rng.randf() * TAU; pick.scale = Vector3.ONE * s; add_child(pick); _dress(pick)

func _trees() -> void:
	var placed := 0; var tries := 0
	while placed < 13 and tries < 4000:
		tries += 1; var p := Vector2(rng.randf_range(-12, 12), rng.randf_range(-20, 19.5))
		if not _on_top(p, 0.9) or _on_top(p, 3.2) or _road_dist(p) < 2.6: continue   # a ring of trees near the rim, off the road
		_tree_at(Vector3(p.x, 0, p.y), rng.randf_range(0.85, 1.35)); placed += 1

func _crystals() -> void:
	var cs: Node3D = load("res://assets/world/crystals.glb").instantiate(); var kinds := cs.get_children()
	var placed := 0; var tries := 0
	while placed < 16 and tries < 4000:
		tries += 1; var p := Vector2(rng.randf_range(-12, 12), rng.randf_range(-20, 19.5))
		if not _on_top(p, 0.5) or _on_top(p, 2.0) or _road_dist(p) < 2.0: continue
		var c: Node3D = (kinds[rng.randi() % kinds.size()] as Node3D).duplicate(); c.position = Vector3(p.x, -0.05, p.y)
		c.rotation.y = rng.randf() * TAU; c.scale = Vector3.ONE * rng.randf_range(0.5, 1.1); add_child(c); _dress(c); placed += 1

# ---------------------------------------------------------------- characters
func _fit(n: Node3D, h: float) -> void:
	var box := AABB(); var first := true
	for mi in n.find_children("*", "MeshInstance3D", true, false):
		var b: AABB = (mi as MeshInstance3D).get_aabb(); b = (mi as MeshInstance3D).transform * b
		box = b if first else box.merge(b); first = false
	n.scale = Vector3.ONE * (h / max(box.size.y, 0.01))

func _put(file: String, at: Vector2, h: float, face := 0.0, hover := 0.0) -> Node3D:
	var n: Node3D = load("res://assets/characters/%s.glb" % file).instantiate(); add_child(n); _fit(n, h)
	n.position = Vector3(at.x, hover, at.y); n.rotation.y = face
	for mi in n.find_children("*", "MeshInstance3D", true, false): (mi as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	for mi in n.find_children("*", "MeshInstance3D", true, false):   # the browser game's emissive levels are too hot under this glow
		var m: MeshInstance3D = mi
		for si in m.mesh.get_surface_count():
			var mat := m.mesh.surface_get_material(si)
			if mat is StandardMaterial3D and (mat as StandardMaterial3D).emission_enabled:
				var c: StandardMaterial3D = mat.duplicate(); c.emission_energy_multiplier *= 0.3; m.set_surface_override_material(si, c)
	if hover > 0: bobbers.append([n, hover])
	return n

func _characters() -> void:
	_put("lazy-jo", Vector2(2.5, -1), 1.7, 0.87 + PI, 0.3)
	_put("zirka", Vector2(6, 5.5), 1.1, 0.0)
	_put("scout-saucer", Vector2(0, -8), 1.1, 0.3, 0.2)
	_put("elite-laser-fp", Vector2(-2.5, 6), 1.8, -0.4)
	_put("elite-drones-ct", Vector2(8.3, -1.5), 1.6, 0.6)
	for p in [Vector2(-6, -14), Vector2(-3, -11), Vector2(1, -11), Vector2(5, -8), Vector2(2, -4.5)]:
		_put("skitter", p, 0.6, rng.randf() * TAU)

func _process(_dt: float) -> void:
	var t := Time.get_ticks_msec() / 1000.0
	for b in bobbers: (b[0] as Node3D).position.y = b[1] + sin(t * 2.0 + b[0].position.x) * 0.06

# ---------------------------------------------------------------- cameras
func _camera() -> void:
	var cam := Camera3D.new(); add_child(cam)
	match shot:
		"hero":   # low, close, looking slightly up at Lazy Jo like the key art
			cam.fov = 30; cam.position = Vector3(6.6, 1.55, 2.4); cam.look_at(Vector3(2.5, 1.2, -1.0))
		"phone":  # portrait: the long board runs up the screen
			cam.fov = 40; cam.position = Vector3(0, 46, 25); cam.look_at(Vector3(0, 0, 1.5))
		_:        # desktop 16:9: the board's long side across the screen
			cam.fov = 34; cam.position = Vector3(36, 34, 1.0); cam.look_at(Vector3(0, -1.0, 0.0))
	cam.current = true
