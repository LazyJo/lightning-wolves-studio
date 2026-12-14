// light beam into the sky
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;
uniform vec3 col : source_color = vec3(0.45, 0.85, 1.0);
void fragment() {
	float fr = pow(clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	float up = 1.0 - smoothstep(0.2, 1.0, UV.y);
	ALBEDO = col * fr * (0.4 + up) * 1.4;
}
