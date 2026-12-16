extends Node3D
## Konaseema Pixar / Tilt-Shift Miniature 3D Diorama (Godot 4.8 Forward+)
## Sculpted organic 3D heightmap terrain, FBM water shader, puffy 3D Pixar clouds,
## real tilt-shift shallow depth of field, rich golden-hour color grade, and Pixar 3D props.

@onready var camera: Camera3D = $Camera3D
@onready var farmer: AnimatedSprite3D = $KonaseemaFarmer/AnimatedSprite3D
@onready var world_props: Node3D = $WorldProps
@onready var clouds_root: Node3D = $PixarClouds

const DURATION: float = 10.0
const FPS: float = 30.0
const TOTAL_FRAMES: int = 300

var _render_preview: bool = false
var _frame_index: int = 0
var _out_dir: String = ""
var _live_time: float = 0.0
var _sway_nodes: Array = []

# Smooth organically winding bund & canal curves (NO ruler-straight boxy slabs!)
func _bund_x(z: float) -> float:
	return sin(z * 0.11) * 1.45

func _canal_x(z: float) -> float:
	return _bund_x(z) + 5.6 + cos(z * 0.08) * 0.6

func _smoothstep(e0: float, e1: float, x: float) -> float:
	var t := clampf((x - e0) / (e1 - e0), 0.0, 1.0)
	return t * t * (3.0 - 2.0 * t)

func _terrain_height(x: float, z: float) -> float:
	var dry_blend := _smoothstep(4.5, 9.5, z)
	var bx := _bund_x(z)
	var cx := _canal_x(z)

	# Soft rounded miniature clay bund (smooth Gaussian mound, never boxy!)
	var d_bund := absf(x - bx)
	var bund_h := exp(-pow(d_bund / 2.05, 2.4)) * 0.42

	# Deep carved winding Godavari canal
	var d_canal := absf(x - cx)
	var canal_carve := (1.0 - _smoothstep(1.8, 3.6, d_canal)) * 1.15

	# Gentle right-bank ridge separating canal & golden Dalwa fields
	var d_rbank := absf(x - (cx + 3.8))
	var rbank_h := exp(-pow(d_rbank / 1.5, 2.2)) * 0.32

	# Organic miniature clay micro-undulation
	var undul := sin(x * 0.25 + z * 0.18) * 0.05 + cos(x * 0.14 - z * 0.22) * 0.05

	var delta_h := -0.34 + bund_h + rbank_h - canal_carve + undul
	var dry_h := 0.08 + sin(x * 0.22) * 0.08 + cos(z * 0.19 + x * 0.11) * 0.07
	return lerpf(delta_h, dry_h, dry_blend)

func _terrain_color(x: float, z: float, h: float) -> Color:
	var dry_blend := _smoothstep(4.5, 9.5, z)
	var bx := _bund_x(z)
	var cx := _canal_x(z)
	var d_bund := absf(x - bx)
	var d_canal := absf(x - cx)

	# Rich velvety Pixar miniature clay palette (deep terracotta, warm chocolate earth, lush emerald moss)
	var c_dry := Color(0.42, 0.24, 0.13)
	var c_bund_center := Color(0.36, 0.25, 0.15)
	var c_moss := Color(0.09, 0.29, 0.09)
	var c_mud := Color(0.11, 0.18, 0.11)
	var c_gold_soil := Color(0.36, 0.27, 0.10)

	var col: Color
	if d_canal < 2.8:
		col = Color(0.08, 0.18, 0.18)
	elif d_bund < 1.35:
		col = c_bund_center.lerp(c_moss, _smoothstep(0.75, 1.45, d_bund))
	elif x > cx + 2.6:
		col = c_gold_soil.lerp(c_moss, clampf(exp(-pow(absf(x - (cx + 3.8)) / 1.3, 2.0)), 0.0, 0.75))
	else:
		col = c_mud.lerp(c_moss, _smoothstep(-0.30, 0.05, h))

	# Subtle warm terracotta cracks variation in dry zone
	var crack_v := absf(sin(x * 1.9 + sin(z * 1.4)) * cos(z * 1.7 + cos(x * 1.2)))
	var dry_textured := c_dry.lerp(Color(0.28, 0.14, 0.08), 1.0 - _smoothstep(0.0, 0.16, crack_v))
	return col.lerp(dry_textured, dry_blend)

func _ready() -> void:
	_build_sculpted_terrain()
	_build_pixar_clouds()
	_setup_farmer()
	_populate_pixar_diorama()

	var args := OS.get_cmdline_user_args()
	if "--render-preview" in args:
		_render_preview = true
		_out_dir = ProjectSettings.globalize_path("res://preview_frames")
		DirAccess.make_dir_recursive_absolute(_out_dir)
		print("Pixar Diorama render -> ", _out_dir)

func _build_sculpted_terrain() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var nx := 96
	var nz := 110
	var x_min := -24.0
	var x_max := 28.0
	var z_min := -34.0
	var z_max := 22.0

	var grid_p: Array = []
	var grid_c: Array = []
	for iz in range(nz + 1):
		var z := lerpf(z_min, z_max, float(iz) / float(nz))
		var row_p: Array = []
		var row_c: Array = []
		for ix in range(nx + 1):
			var x := lerpf(x_min, x_max, float(ix) / float(nx))
			var y := _terrain_height(x, z)
			row_p.append(Vector3(x, y, z))
			row_c.append(_terrain_color(x, z, y))
		grid_p.append(row_p)
		grid_c.append(row_c)

	for iz in range(nz):
		for ix in range(nx):
			var p00: Vector3 = grid_p[iz][ix]
			var p10: Vector3 = grid_p[iz][ix + 1]
			var p01: Vector3 = grid_p[iz + 1][ix]
			var p11: Vector3 = grid_p[iz + 1][ix + 1]

			var c00: Color = grid_c[iz][ix]
			var c10: Color = grid_c[iz][ix + 1]
			var c01: Color = grid_c[iz + 1][ix]
			var c11: Color = grid_c[iz + 1][ix + 1]

			st.set_color(c00); st.add_vertex(p00)
			st.set_color(c10); st.add_vertex(p10)
			st.set_color(c11); st.add_vertex(p11)

			st.set_color(c00); st.add_vertex(p00)
			st.set_color(c11); st.add_vertex(p11)
			st.set_color(c01); st.add_vertex(p01)

	st.generate_normals()
	var mesh := st.commit()

	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.88
	mat.metallic = 0.02

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(mi)

func _build_pixar_clouds() -> void:
	# Soft sculpted puffy 3D Pixar clouds floating high in the golden-hour sky!
	var cloud_mat := StandardMaterial3D.new()
	cloud_mat.albedo_color = Color(0.98, 0.97, 0.95)
	cloud_mat.emission_enabled = true
	cloud_mat.emission = Color(0.96, 0.92, 0.86)
	cloud_mat.emission_energy_multiplier = 0.20
	cloud_mat.roughness = 1.0

	var sphere := SphereMesh.new()
	sphere.radial_segments = 16
	sphere.rings = 10

	var clusters := [
		Vector3(-12.0, 12.5, -36.0),
		Vector3( 4.0,  14.0, -40.0),
		Vector3( 16.0, 11.8, -34.0),
		Vector3(-2.0,  10.8, -44.0),
		Vector3(-18.0, 11.2, -32.0),
	]
	var rng := RandomNumberGenerator.new()
	rng.seed = 9912
	for center in clusters:
		var cl := Node3D.new()
		cl.position = center
		clouds_root.add_child(cl)
		for k in range(6):
			var puff := MeshInstance3D.new()
			puff.mesh = sphere
			puff.material_override = cloud_mat
			var r := rng.randf_range(1.6, 3.2)
			puff.scale = Vector3(r * 1.45, r * 0.82, r * 1.1)
			puff.position = Vector3(
				(k - 2.5) * 1.85 + rng.randf_range(-0.6, 0.6),
				rng.randf_range(-0.5, 0.9),
				rng.randf_range(-0.9, 0.9)
			)
			puff.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			cl.add_child(puff)

func _load_tex(res_path: String) -> Texture2D:
	if ResourceLoader.exists(res_path):
		var r = load(res_path)
		if r is Texture2D:
			return r
	var abs_p := ProjectSettings.globalize_path(res_path)
	if FileAccess.file_exists(abs_p):
		var img := Image.load_from_file(abs_p)
		if img != null and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null

func _setup_farmer() -> void:
	var fz := 0.0
	var fx := _bund_x(fz)
	var fy := _terrain_height(fx, fz)
	$KonaseemaFarmer.position = Vector3(fx, fy - 0.01, fz)

	var frames := SpriteFrames.new()
	frames.add_animation("idle_wave")
	frames.set_animation_loop("idle_wave", true)
	frames.set_animation_speed("idle_wave", 3.2)
	var t0 := _load_tex("res://assets/farmer_0.png")
	var t1 := _load_tex("res://assets/farmer_1.png")
	if t0 != null: frames.add_frame("idle_wave", t0)
	if t1 != null: frames.add_frame("idle_wave", t1)

	farmer.sprite_frames = frames
	farmer.animation = "idle_wave"
	farmer.play("idle_wave")
	farmer.centered = false
	farmer.offset = Vector2(-384.0, 0.0)
	farmer.pixel_size = 0.00192
	farmer.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	farmer.alpha_cut = SpriteBase3D.ALPHA_CUT_OPAQUE_PREPASS
	farmer.alpha_scissor_threshold = 0.45
	farmer.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	farmer.shaded = true
	farmer.double_sided = true
	farmer.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS

func _spawn_prop(tex: Texture2D, pos: Vector3, px_sz: float, w_px: float, flip_h: bool, sway: float, phase: float, cast_sh: bool = true) -> void:
	var sp := Sprite3D.new()
	sp.texture = tex
	sp.centered = false
	sp.offset = Vector2(-w_px * 0.5, 0.0)
	sp.pixel_size = px_sz
	sp.flip_h = flip_h
	sp.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	sp.alpha_cut = SpriteBase3D.ALPHA_CUT_OPAQUE_PREPASS
	sp.alpha_scissor_threshold = 0.45
	sp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_sh else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sp.shaded = true
	sp.double_sided = true
	sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	sp.position = pos
	world_props.add_child(sp)
	if sway > 0.0:
		_sway_nodes.append({ "node": sp, "amp": sway, "phase": phase })

func _populate_pixar_diorama() -> void:
	var palm_tex := _load_tex("res://assets/pixar_palm.png")
	var green_tex := _load_tex("res://assets/pixar_paddy_green.png")
	var gold_tex := _load_tex("res://assets/pixar_paddy_gold.png")
	var rng := RandomNumberGenerator.new()
	rng.seed = 20261216

	# 1. Lush Pixar Emerald Tholakari Paddy Clumps (Left side of winding bund)
	if green_tex != null:
		for row in range(18):
			var z := 4.5 - row * 1.75
			var bx := _bund_x(z)
			for col in range(8):
				var x := bx - 2.2 - col * 1.65 + rng.randf_range(-0.45, 0.45)
				var y := _terrain_height(x, z)
				_spawn_prop(green_tex, Vector3(x, maxf(y, -0.26), z + rng.randf_range(-0.35, 0.35)),
					rng.randf_range(0.0022, 0.0032), 512.0, rng.randf() > 0.5, 0.024, rng.randf() * TAU, row < 10 and col < 4)

	# 2. Radiant Pixar Golden Dalwa Harvest Clumps (Right side across winding canal)
	if gold_tex != null:
		for row in range(18):
			var z := 4.5 - row * 1.75
			var cx := _canal_x(z)
			for col in range(8):
				var x := cx + 4.4 + col * 1.7 + rng.randf_range(-0.45, 0.45)
				var y := _terrain_height(x, z)
				_spawn_prop(gold_tex, Vector3(x, y - 0.04, z + rng.randf_range(-0.35, 0.35)),
					rng.randf_range(0.0024, 0.0034), 512.0, rng.randf() > 0.5, 0.020, rng.randf() * TAU, row < 10 and col < 4)

	# 3. Sculpted Pixar Coconut Palm Groves lining the winding banks & distant delta
	if palm_tex != null:
		for i in range(12):
			var z := 2.5 - i * 2.8
			var bx := _bund_x(z)
			var cx := _canal_x(z)
			# Left bank palm (keep clear of farmer at z=0)
			if absf(z) > 2.2:
				var lx := bx - 2.6 - rng.randf_range(0.0, 2.2)
				_spawn_prop(palm_tex, Vector3(lx, _terrain_height(lx, z) - 0.08, z),
					rng.randf_range(0.0056, 0.0074), 768.0, rng.randf() > 0.5, 0.012, rng.randf() * TAU, true)
			# Right canal bank palm
			var rx := cx + 3.6 + rng.randf_range(-0.4, 0.8)
			_spawn_prop(palm_tex, Vector3(rx, _terrain_height(rx, z) - 0.08, z + rng.randf_range(-0.8, 0.8)),
				rng.randf_range(0.0056, 0.0076), 768.0, rng.randf() > 0.5, 0.012, rng.randf() * TAU, true)

		# Distant lush horizon palms
		for hx in [-15.0, -9.0, -3.0, 3.0, 10.0, 16.0, 22.0]:
			var hz := -30.0 + rng.randf_range(-2.0, 2.0)
			_spawn_prop(palm_tex, Vector3(hx, _terrain_height(hx, hz) - 0.1, hz),
				rng.randf_range(0.0065, 0.0082), 768.0, rng.randf() > 0.5, 0.010, rng.randf() * TAU, false)

func _update_scene_at(t: float) -> void:
	var f_pos: Vector3 = $KonaseemaFarmer.position
	var cam_pos := Vector3.ZERO
	var cam_look := Vector3.ZERO

	# Dynamic Tilt-Shift Depth of Field focus distance synced right to our subject!
	var attrs: CameraAttributesPractical = camera.attributes

	if t < 2.8:
		var u := _smoothstep(0.0, 2.8, t)
		cam_pos = Vector3(lerpf(0.2, -1.55, u), lerpf(1.15, 1.55, u), lerpf(14.5, 4.75, u))
		cam_look = Vector3(lerpf(0.0, f_pos.x, u), lerpf(0.55, f_pos.y + 1.05, u), lerpf(5.0, f_pos.z, u))
	elif t < 6.8:
		var u := _smoothstep(2.8, 6.8, t)
		var ang := deg_to_rad(lerpf(-20.0, 46.0, u))
		var dist := lerpf(4.75, 4.05, u)
		var elev := lerpf(1.55, 1.75, u)
		cam_pos = Vector3(f_pos.x + sin(ang) * dist, f_pos.y + elev, f_pos.z + cos(ang) * dist)
		cam_look = Vector3(f_pos.x + lerpf(0.0, 0.35, u), f_pos.y + 1.02, f_pos.z)
	else:
		var u := _smoothstep(6.8, 10.0, t)
		cam_pos = Vector3(
			lerpf(f_pos.x + 2.91, 5.40, u),
			lerpf(f_pos.y + 1.75, 8.20, u),
			lerpf(f_pos.z + 2.81, -2.50, u)
		)
		cam_look = Vector3(
			lerpf(f_pos.x + 0.35, 5.20, u),
			lerpf(f_pos.y + 1.02, 0.40, u),
			lerpf(f_pos.z, -18.5, u)
		)

	camera.position = cam_pos
	camera.look_at(cam_look, Vector3.UP)

	if attrs != null:
		var focus_dist := cam_pos.distance_to(cam_look)
		attrs.dof_blur_far_distance = focus_dist + 6.5
		attrs.dof_blur_near_distance = maxf(0.8, focus_dist - 2.6)

	# Subtle cloud drift
	clouds_root.position.x = t * 0.25

	# Farmer breathing
	var breath := sin(t * 2.8) * 0.015
	farmer.scale = Vector3(1.0 - breath * 0.4, 1.0 + breath, 1.0)

	# Gentle breeze sway on Pixar palms & paddy tufts
	for item in _sway_nodes:
		var nd: Sprite3D = item["node"]
		var s: float = sin(t * 2.0 + item["phase"]) * item["amp"]
		nd.scale = Vector3(1.0 + s * 0.5, 1.0 - abs(s) * 0.2, 1.0)

func _process(delta: float) -> void:
	if _render_preview:
		if _frame_index < 2:
			_update_scene_at(0.0)
			_frame_index += 1
			return
		var idx := _frame_index - 2
		if idx >= TOTAL_FRAMES:
			print("Pixar Diorama 10s render complete! Saved ", TOTAL_FRAMES, " frames.")
			get_tree().quit()
			return
		var t := float(idx) / FPS
		_update_scene_at(t)
		var img := get_viewport().get_texture().get_image()
		if img != null:
			img.save_png("%s/frame_%04d.png" % [_out_dir, idx])
		if (idx + 1) % 60 == 0 or idx == TOTAL_FRAMES - 1:
			print("  Rendered ", idx + 1, "/", TOTAL_FRAMES)
		_frame_index += 1
	else:
		_live_time = fmod(_live_time + delta, DURATION)
		_update_scene_at(_live_time)
