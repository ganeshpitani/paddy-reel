shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

uniform vec3 shallow_color : source_color = vec3(0.10, 0.44, 0.48);
uniform vec3 deep_color : source_color = vec3(0.05, 0.25, 0.38);
uniform vec3 sky_reflect_color : source_color = vec3(0.32, 0.64, 0.88);
uniform vec3 sun_glint_color : source_color = vec3(1.0, 0.92, 0.70);
uniform float time_scale = 1.0;

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.y += sin(wp.x * 1.4 + TIME * 2.0 * time_scale) * 0.015
	          + cos(wp.z * 1.1 - TIME * 1.6 * time_scale) * 0.015;
}

void fragment() {
	vec2 uv1 = UV * vec2(18.0, 28.0) + vec2(TIME * 0.14, TIME * 0.22);
	vec2 uv2 = UV * vec2(26.0, 22.0) - vec2(TIME * 0.18, -TIME * 0.12);
	float r1 = sin(uv1.x * 6.283 + cos(uv1.y * 5.0)) * 0.5 + 0.5;
	float r2 = cos(uv2.x * 5.4 - sin(uv2.y * 6.283)) * 0.5 + 0.5;
	float ripple = r1 * 0.55 + r2 * 0.45;

	// Fresnel reflection of deep blue tropical sky (never washed-out white!)
	float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	vec3 water_col = mix(deep_color, shallow_color, ripple * 0.55);
	vec3 final_col = mix(water_col, sky_reflect_color, clamp(fresnel * 0.68 + 0.12, 0.0, 0.78));

	// Sparkling sunlit water glints
	float glint = pow(r1 * r2, 6.0);
	final_col += sun_glint_color * glint * 0.85;

	ALBEDO = final_col;
	ROUGHNESS = 0.16;
	METALLIC = 0.12;
	ALPHA = 0.90;
}
