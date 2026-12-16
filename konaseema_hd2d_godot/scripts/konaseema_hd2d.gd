extends Node3D
## Konaseema HD-2D Real 3D World (Godot 4.8 Forward+)
## Octopath Traveler / Paper Mario style: real 3D terrain, water shader, directional shadows,
## real 3D camera flight moving past hand-painted 2.5D Sprite3D palms, paddy tufts & farmer.

@onready var camera: Camera3D = $Camera3D
@onready var farmer: AnimatedSprite3D = $KonaseemaFarmer/AnimatedSprite3D
@onready var world_props: Node3D = $WorldProps

const DURATION: float = 10.0
const FPS: float = 30.0
const TOTAL_FRAMES: int = 300 # 10 seconds @ 30fps

var _render_preview: bool = false
var _frame_index: int = 0
var _out_dir: String = ""
var _live_time: float = 0.0
var _sway_nodes: Array = []

func _ready() -> void:
	_apply_ground_textures()
	_setup_farmer()
	_populate_hd2d_world()

	var args := OS.get_cmdline_user_args()
	if "--render-preview" in args:
		_render_preview = true
		_out_dir = ProjectSettings.globalize_path("res://preview_frames")
		DirAccess.make_dir_recursive_absolute(_out_dir)
		print("HD-2D render mode -> ", _out_dir)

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
	push_error("Missing texture: " + res_path)
	return null

func _apply_ground_textures() -> void:
	var cracked_tex := _load_tex("res://assets/ground_cracked.png")
	var bund_tex := _load_tex("res://assets/ground_bund.png")

	if cracked_tex != null:
		var mat_dry := StandardMaterial3D.new()
		mat_dry.albedo_texture = cracked_tex
		mat_dry.uv1_scale = Vector3(14, 7, 1)
		mat_dry.roughness = 0.94
		$DryPlain.set_surface_override_material(0, mat_dry)

	if bund_tex != null:
		var mat_bund := StandardMaterial3D.new()
		mat_bund.albedo_texture = bund_tex
		mat_bund.uv1_scale = Vector3(1.6, 16.0, 1)
		mat_bund.roughness = 0.92
		$EarthenBund.set_surface_override_material(0, mat_bund)

func _setup_farmer() -> void:
	var frames := SpriteFrames.new()
	frames.add_animation("idle_wave")
	frames.set_animation_loop("idle_wave", true)
	frames.set_animation_speed("idle_wave", 3.2)

	var t0 := _load_tex("res://assets/farmer_frame_0.png")
	var t1 := _load_tex("res://assets/farmer_frame_1.png")
	if t0 != null:
		frames.add_frame("idle_wave", t0)
	if t1 != null:
		frames.add_frame("idle_wave", t1)

	farmer.sprite_frames = frames
	farmer.animation = "idle_wave"
	farmer.play("idle_wave")

	# Exact HD-2D Sprite3D configuration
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
	farmer.modulate = Color(1.0, 0.99, 0.96, 1.0)

func _spawn_hd2d_sprite(tex: Texture2D, pos: Vector3, pixel_size: float, w_px: float, flip_h: bool, sway_amp: float, phase: float, cast_sh: bool = true) -> Sprite3D:
	var sp := Sprite3D.new()
	sp.texture = tex
	sp.centered = false
	sp.offset = Vector2(-w_px * 0.5, 0.0)
	sp.pixel_size = pixel_size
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
	if sway_amp > 0.0:
		_sway_nodes.append({ "node": sp, "amp": sway_amp, "phase": phase, "base_sx": 1.0 })
	return sp

func _populate_hd2d_world() -> void:
	var palm_tex := _load_tex("res://assets/palm_tree.png")
	var green_tex := _load_tex("res://assets/paddy_tuft_green.png")
	var gold_tex := _load_tex("res://assets/paddy_tuft_gold.png")
	var rng := RandomNumberGenerator.new()
	rng.seed = 20261216

	# 1. Lush Emerald Tholakari Paddy Field (Left side of bund: x in [-16, -2.1], z in [-28, +6.5])
	if green_tex != null:
		for row in range(18):
			for col in range(8):
				var x := -2.2 - col * 1.65 + rng.randf_range(-0.45, 0.45)
				var z := 6.2 - row * 1.85 + rng.randf_range(-0.45, 0.45)
				var px_sz := rng.randf_range(0.0022, 0.0031)
				_spawn_hd2d_sprite(
					green_tex,
					Vector3(x, -0.20, z),
					px_sz, 512.0,
					rng.randf() > 0.5,
					0.025, rng.randf() * TAU,
					row < 10 and col < 4
				)
		# Foreground parallax tufts right along the left bund rim so they glide past the camera!
		for i in range(6):
			var fz := 5.6 - i * 1.15
			_spawn_hd2d_sprite(green_tex, Vector3(-1.85 + rng.randf_range(-0.15, 0.15), -0.08, fz), 0.0020, 512.0, i % 2 == 0, 0.028, i * 0.9, true)

	# 2. Radiant Golden Dalwa Paddy Field (Right side across canal: x in [+8.8, +24.0], z in [-28, +6.5])
	if gold_tex != null:
		for row in range(18):
			for col in range(8):
				var x := 8.8 + col * 1.75 + rng.randf_range(-0.45, 0.45)
				var z := 6.2 - row * 1.85 + rng.randf_range(-0.45, 0.45)
				var px_sz := rng.randf_range(0.0024, 0.0033)
				_spawn_hd2d_sprite(
					gold_tex,
					Vector3(x, -0.14, z),
					px_sz, 512.0,
					rng.randf() > 0.5,
					0.022, rng.randf() * TAU,
					row < 10 and col < 3
				)

	# 3. Hand-Painted Konaseema Coconut Palm Groves (Real 3D positions lining canal & horizon)
	if palm_tex != null:
		var palm_spots := [
			# Left bund & emerald field edge (framing the farmer without blocking him!)
			Vector3(-3.2, -0.05, -4.5),
			Vector3(-5.8, -0.05, -2.0),
			Vector3(-2.6, -0.05, -10.5),
			Vector3(-7.4, -0.05, -9.0),
			Vector3(-4.0, -0.05, -16.5),
			Vector3(-9.5, -0.05, -15.0),
			Vector3(-3.0, -0.05, -22.5),
			Vector3(-8.2, -0.05, -23.0),
			Vector3(-13.5, -0.05, -18.0),
			Vector3(-12.0, -0.05, -8.5),
			# Right canal bank (between sparkling water & golden Dalwa fields)
			Vector3(8.0, -0.05, 3.0),
			Vector3(7.6, -0.05, -2.5),
			Vector3(8.2, -0.05, -8.0),
			Vector3(7.8, -0.05, -14.0),
			Vector3(8.4, -0.05, -20.5),
			Vector3(8.0, -0.05, -26.5),
			Vector3(14.5, -0.05, -10.0),
			Vector3(16.0, -0.05, -18.5),
			Vector3(13.0, -0.05, -25.0),
			# Distant horizon palm line
			Vector3(-14.0, -0.05, -29.0),
			Vector3(-6.0, -0.05, -30.5),
			Vector3(1.5, -0.05, -31.0),
			Vector3(11.0, -0.05, -30.0),
			Vector3(18.5, -0.05, -29.5),
		]
		for p in palm_spots:
			var px_sz := rng.randf_range(0.0058, 0.0076) # ~6m to 7.8m tall majestic palms!
			_spawn_hd2d_sprite(
				palm_tex,
				p,
				px_sz, 768.0,
				rng.randf() > 0.5,
				0.012, rng.randf() * TAU,
				true
			)

func _smoothstep(e0: float, e1: float, x: float) -> float:
	var t := clampf((x - e0) / (e1 - e0), 0.0, 1.0)
	return t * t * (3.0 - 2.0 * t)

func _update_scene_at(t: float) -> void:
	# 1. Real 3D Camera Flight through the HD-2D Konaseema World (10 seconds)
	# Beat 1 (0.0 - 2.8s): Low glide over sun-baked cracked dry earth approaching Konaseema bund
	# Beat 2 (2.8 - 6.8s): Smooth 3D arc around our waving farmer (real 3D parallax past paddy & palms!)
	# Beat 3 (6.8 - 10.0s): Ascending 3D crane over sparkling Godavari canal revealing green + golden fields!
	var cam_pos := Vector3.ZERO
	var cam_look := Vector3.ZERO

	if t < 2.8:
		var u := _smoothstep(0.0, 2.8, t)
		cam_pos = Vector3(
			lerpf(-0.6, -1.65, u),
			lerpf(1.05, 1.48, u),
			lerpf(15.2, 4.85, u)
		)
		cam_look = Vector3(
			lerpf(0.0, 0.0, u),
			lerpf(0.45, 1.05, u),
			lerpf(5.0, 0.0, u)
		)
	elif t < 6.8:
		var u := _smoothstep(2.8, 6.8, t)
		# Orbit smoothly from left-front (-24 deg) -> front -> right-front (+46 deg) around farmer at (0,0,0)
		var ang := deg_to_rad(lerpf(-22.0, 44.0, u))
		var dist := lerpf(4.85, 4.15, u)
		var elev := lerpf(1.48, 1.72, u)
		cam_pos = Vector3(sin(ang) * dist, elev, cos(ang) * dist)
		cam_look = Vector3(lerpf(0.0, 0.25, u), lerpf(1.05, 1.02, u), lerpf(0.0, -0.4, u))
	else:
		var u := _smoothstep(6.8, 10.0, t)
		# Smooth ascending crane glide over the sparkling Godavari canal & dual-crop Konaseema delta
		cam_pos = Vector3(
			lerpf(2.88, 5.20, u),
			lerpf(1.72, 7.80, u),
			lerpf(2.98, -2.50, u)
		)
		cam_look = Vector3(
			lerpf(0.25, 5.40, u),
			lerpf(1.02, 0.45, u),
			lerpf(-0.4, -18.0, u)
		)

	camera.position = cam_pos
	camera.look_at(cam_look, Vector3.UP)

	# 2. Farmer subtle grounded breathing
	var breath := sin(t * 2.8) * 0.015
	farmer.scale = Vector3(1.0 - breath * 0.4, 1.0 + breath, 1.0)

	# 3. Gentle organic breeze sway on painted palms & paddy tufts
	for item in _sway_nodes:
		var nd: Sprite3D = item["node"]
		var s: float = sin(t * 2.1 + item["phase"]) * item["amp"]
		nd.scale = Vector3(1.0 + s * 0.6, 1.0 - abs(s) * 0.25, 1.0)

func _process(delta: float) -> void:
	if _render_preview:
		if _frame_index < 2:
			_update_scene_at(0.0)
			_frame_index += 1
			return
		var idx := _frame_index - 2
		if idx >= TOTAL_FRAMES:
			print("HD-2D 10s render complete! Saved ", TOTAL_FRAMES, " frames.")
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
