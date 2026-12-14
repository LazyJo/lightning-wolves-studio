// planet ring: banded, translucent, brighter on the lit side
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;
uniform vec3 col : source_color = vec3(0.75, 0.6, 1.0);
void fragment() {
	float r = length(UV - 0.5) * 2.0;
	float band = 0.55 + 0.45 * sin(r * 90.0) * sin(r * 23.0);
	float a = smoothstep(0.62, 0.66, r) * (1.0 - smoothstep(0.95, 1.0, r)) * band;
	ALBEDO = col * a * 0.55;
}
