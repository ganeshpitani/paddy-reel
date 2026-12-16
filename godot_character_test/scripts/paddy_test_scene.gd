extends Node3D
## Konaseema 3D Paddy Environment + Turntable Camera & Preview Exporter
## Demonstrates the 2D AnimatedSprite3D farmer standing in a real 3D world,
## automatically facing the orbiting camera (Y-Billboard) and casting a real 3D shadow.

@onready var camera_rig: Node3D = $CameraRig
@onready var camera: Camera3D = $CameraRig/Camera3D
@onready var sun: DirectionalLight3D = $SunLight
@onready var farmer: Node3D = $KonaseemaFarmer
@onready var paddy_container: Node3D = $PaddyProps

var _render_preview: bool = false
var _frame_index: int = 0
var _total_frames: int = 120 # 4 seconds @ 30fps
var _out_dir: String = ""
var _orbit_time: float = 0.0

func _ready() -> void:
	_build_konaseema_environment()

	var args := OS.get_cmdline_user_args()
	if "--render-preview" in args:
		_render_preview = true
		_out_dir = ProjectSettings.globalize_path("res://preview_frames")
		DirAccess.make_dir_recursive_absolute(_out_dir)
		print("Render preview mode enabled -> ", _out_dir)

func _build_konaseema_environment() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 20261216

	# Create lush paddy clumps on left and right flooded fields (outside the central earthen bund)
	var stalk_mat := StandardMaterial3D.new()
	stalk_mat.albedo_color = Color(0.24, 0.56, 0.16)
	stalk_mat.roughness = 0.72

	var gold_tip_mat := StandardMaterial3D.new()
	gold_tip_mat.albedo_color = Color(0.84, 0.68, 0.20)
	gold_tip_mat.roughness = 0.65

	var blade_mesh := BoxMesh.new()
	blade_mesh.size = Vector3(0.035, 0.52, 0.035)

	var tip_mesh := BoxMesh.new()
	tip_mesh.size = Vector3(0.045, 0.16, 0.045)

	# Place ~160 paddy clusters in neat farmer-planted rows on both sides of the bund
	for side in [-1, 1]:
		for row in range(10):
			for col in range(8):
				var x: float = side * (1.55 + col * 0.62) + rng.randf_range(-0.12, 0.12)
				var z: float = -3.6 + row * 0.85 + rng.randf_range(-0.12, 0.12)
				var clump := Node3D.new()
				clump.position = Vector3(x, -0.18, z)
				paddy_container.add_child(clump)

				for b in range(4):
					var m := MeshInstance3D.new()
					m.mesh = blade_mesh
					m.material_override = stalk_mat
					m.position = Vector3(rng.randf_range(-0.08, 0.08), 0.24, rng.randf_range(-0.08, 0.08))
					m.rotation_degrees = Vector3(rng.randf_range(-18, 18), rng.randf_range(0, 180), rng.randf_range(-18, 18))
					m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
					clump.add_child(m)

					if b == 0:
						var tip := MeshInstance3D.new()
						tip.mesh = tip_mesh
						tip.material_override = gold_tip_mat
						tip.position = Vector3(0, 0.28, 0)
						m.add_child(tip)

	# Distant Konaseema coconut palms along the horizon
	var trunk_mat := StandardMaterial3D.new()
	trunk_mat.albedo_color = Color(0.36, 0.25, 0.17)
	trunk_mat.roughness = 0.9

	var frond_mat := StandardMaterial3D.new()
	frond_mat.albedo_color = Color(0.16, 0.42, 0.14)
	frond_mat.roughness = 0.78

	var trunk_mesh := CylinderMesh.new()
	trunk_mesh.top_radius = 0.10
	trunk_mesh.bottom_radius = 0.18
	trunk_mesh.height = 5.4

	var frond_mesh := BoxMesh.new()
	frond_mesh.size = Vector3(0.26, 0.05, 1.9)

	var palm_positions := [
		Vector3(-5.5, 0.0, -7.5),
		Vector3(-2.8, 0.0, -8.8),
		Vector3(0.4, 0.0, -9.5),
		Vector3(3.4, 0.0, -8.2),
		Vector3(6.0, 0.0, -7.2),
		Vector3(-7.0, 0.0, -5.0),
		Vector3(7.2, 0.0, -4.8),
	]

	for p in palm_positions:
		var palm := Node3D.new()
		palm.position = p
		paddy_container.add_child(palm)

		var trunk := MeshInstance3D.new()
		trunk.mesh = trunk_mesh
		trunk.material_override = trunk_mat
		trunk.position = Vector3(0, 2.5, 0)
		trunk.rotation_degrees = Vector3(rng.randf_range(-5, 5), 0, rng.randf_range(-7, 7))
		palm.add_child(trunk)

		var crown := Node3D.new()
		crown.position = Vector3(0, 5.1, 0)
		palm.add_child(crown)
		for f in range(7):
			var frond := MeshInstance3D.new()
			frond.mesh = frond_mesh
			frond.material_override = frond_mat
			var ang := (TAU / 7.0) * f + rng.randf_range(-0.15, 0.15)
			frond.rotation = Vector3(-0.35, ang, 0)
			frond.position = Vector3(sin(ang) * 0.85, -0.1, cos(ang) * 0.85)
			crown.add_child(frond)

func _process(delta: float) -> void:
	if _render_preview:
		_step_preview_capture()
	else:
		_orbit_time += delta
		_update_camera_for_progress(fmod(_orbit_time / 6.0, 1.0))

func _update_camera_for_progress(t: float) -> void:
	# Smooth turntable arc around the farmer so Y-Billboard + 3D ground shadow are unmistakably clear
	# Goes from front-left (-55 deg) -> front (0 deg) -> front-right (+55 deg) -> high overview
	var angle_deg: float = sin(t * TAU) * 58.0
	var elev_y: float = 1.45 + 0.55 * (0.5 - 0.5 * cos(t * TAU * 2.0))
	var dist: float = 3.65

	var rad := deg_to_rad(angle_deg)
	camera.position = Vector3(sin(rad) * dist, elev_y, cos(rad) * dist)
	camera.look_at(Vector3(0.0, 0.92, 0.0), Vector3.UP)

func _step_preview_capture() -> void:
	# Wait 2 warmup frames so shaders/shadows settle cleanly
	if _frame_index < 2:
		_update_camera_for_progress(0.0)
		_frame_index += 1
		return

	var capture_idx := _frame_index - 2
	if capture_idx >= _total_frames:
		print("Preview capture finished! Saved ", _total_frames, " frames.")
		get_tree().quit()
		return

	var t: float = float(capture_idx) / float(_total_frames)
	_update_camera_for_progress(t)

	# Drive farmer animation deterministically at 30fps
	var img := get_viewport().get_texture().get_image()
	if img != null:
		var filename := "%s/frame_%04d.png" % [_out_dir, capture_idx]
		img.save_png(filename)

	_frame_index += 1
