extends Node3D
## Konaseema Telugu Farmer — 2.5D AnimatedSprite3D Character Controller (Godot 4)
## Uses Y-Billboard + Alpha Cut (Opaque Prepass) + Real 3D Shadow Casting.

@export var pixel_size: float = 0.00185 # ~1.88m tall character in 3D world units
@export var animation_fps: float = 3.2
@export var enable_breathing: bool = true

@onready var sprite: AnimatedSprite3D = $AnimatedSprite3D

var _time: float = 0.0
var _base_scale: Vector3 = Vector3.ONE

func _ready() -> void:
	_setup_sprite_frames()
	_configure_25d_billboard_and_shadows()
	_base_scale = sprite.scale

func _setup_sprite_frames() -> void:
	var frames := SpriteFrames.new()
	if not frames.has_animation("idle_wave"):
		frames.add_animation("idle_wave")
	frames.set_animation_loop("idle_wave", true)
	frames.set_animation_speed("idle_wave", animation_fps)

	var frame_paths := [
		"res://assets/farmer_frame_0.png",
		"res://assets/farmer_frame_1.png",
	]

	var loaded_count := 0
	for p in frame_paths:
		var tex := _load_png_texture(p)
		if tex != null:
			frames.add_frame("idle_wave", tex)
			loaded_count += 1

	# If only 1 frame exists, still play cleanly
	if loaded_count == 0:
		push_error("No farmer sprite frames found in res://assets/")
		return

	sprite.sprite_frames = frames
	sprite.animation = "idle_wave"
	sprite.play("idle_wave")

func _load_png_texture(res_path: String) -> Texture2D:
	# Support both imported resources and raw PNGs on first run
	if ResourceLoader.exists(res_path):
		var res = load(res_path)
		if res is Texture2D:
			return res
	var abs_path := ProjectSettings.globalize_path(res_path)
	if FileAccess.file_exists(abs_path):
		var img := Image.load_from_file(abs_path)
		if img != null and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null

func _configure_25d_billboard_and_shadows() -> void:
	# 1. Ground-aligned pivot (feet sit right at y = 0.0 on the 3D ground)
	sprite.centered = false
	sprite.offset = Vector2(-384.0, 0.0) # 768x1024 canvas -> bottom-center pivot
	sprite.pixel_size = pixel_size

	# 2. Y-Billboard: 2D character automatically faces the 3D camera around Y axis
	sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y

	# 3. Alpha Cut + Real 3D Shadow Casting
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_OPAQUE_PREPASS
	sprite.alpha_scissor_threshold = 0.5
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON

	# 4. 3D lighting integration
	sprite.shaded = true
	sprite.double_sided = true
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	sprite.modulate = Color(1.0, 0.99, 0.96, 1.0)

func _process(delta: float) -> void:
	_time += delta
	if enable_breathing and sprite != null:
		# Subtle idle breathing squash-and-stretch anchored at feet (y=0)
		var breath := sin(_time * 2.6) * 0.014
		sprite.scale = Vector3(
			_base_scale.x * (1.0 - breath * 0.45),
			_base_scale.y * (1.0 + breath),
			_base_scale.z
		)
