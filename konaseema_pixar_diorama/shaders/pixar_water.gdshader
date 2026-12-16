shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

uniform vec3 deep_teal : source_color = vec3(0.03, 0.18, 0.28);
uniform vec3 shallow_emerald : source_color = vec3(0.07, 0.34, 0.36);
uniform vec3 sky_tint : source_color = vec3(0.30, 0.56, 0.82);
uniform vec3 gold_sun : source_color = vec3(1.0, 0.82, 0.48);

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * noise(p);
		p = p * 2.03 + vec2(11.3, 7.1);
		a *= 0.5;
	}
	return v;
}

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.y += sin(wp.x * 1.2 + TIME * 1.6) * 0.012 + cos(wp.z * 0.9 - TIME * 1.3) * 0.012;
}

void fragment() {
	vec2 p1 = UV * vec2(16.0, 22.0) + vec2(TIME * 0.08, TIME * 0.14);
	vec2 p2 = UV * vec2(24.0, 18.0) - vec2(TIME * 0.11, -TIME * 0.07);
	float n1 = fbm(p1);
	float n2 = fbm(p2);
	float wave = n1 * 0.55 + n2 * 0.45;

	// Subtle smooth normal perturbation (NO repeating polka dots!)
	vec3 perturbed_n = normalize(vec3((n1 - 0.5) * 0.18, 1.0, (n2 - 0.5) * 0.18));
	float fresnel = pow(1.0 - clamp(dot(perturbed_n, VIEW), 0.0, 1.0), 3.4);

	vec3 base = mix(deep_teal, shallow_emerald, smoothstep(0.30, 0.72, wave));
	vec3 col = mix(base, mix(sky_tint, gold_sun, 0.35), clamp(fresnel * 0.75 + 0.10, 0.0, 0.82));

	// Soft golden shimmer ribbon on sunlit wave crests
	float shimmer = smoothstep(0.64, 0.82, wave) * (0.35 + fresnel * 0.65);
	col += gold_sun * shimmer * 0.42;

	ALBEDO = col;
	ROUGHNESS = 0.14;
	METALLIC = 0.18;
	ALPHA = 0.92;
}
