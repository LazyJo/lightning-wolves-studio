// a falling ribbon of water off the island rim: white core, cyan glow, streaks scrolling down, fading into mist
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;
uniform vec3 core : source_color = vec3(0.85, 0.97, 1.0);
uniform vec3 glow : source_color = vec3(0.2, 0.75, 1.0);
uniform sampler2D noise_tex : repeat_enable;
void fragment() {
	float s = texture(noise_tex, vec2(UV.x * 1.6, UV.y * 0.35 - TIME * 0.55)).r;
	float s2 = texture(noise_tex, vec2(UV.x * 3.1 + 0.4, UV.y * 0.8 - TIME * 1.1)).r;
	float across = 1.0 - pow(abs(UV.x - 0.5) * 2.0, 1.6);
	float fall = smoothstep(0.0, 0.04, UV.y) * (1.0 - smoothstep(0.55, 1.0, UV.y));
	float a = across * fall * (0.35 + s * 0.7) * (0.6 + s2 * 0.6);
	ALBEDO = mix(glow, core, smoothstep(0.55, 0.95, s * across));
	ALBEDO *= a * 1.6;
}
