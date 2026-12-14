// alien grass tufts: dark teal roots to lighter tips, a little violet sheen, wind sway
shader_type spatial;
render_mode cull_disabled;
uniform vec3 root : source_color = vec3(0.03, 0.10, 0.09);
uniform vec3 tip : source_color = vec3(0.17, 0.46, 0.36);
uniform vec3 sheen : source_color = vec3(0.6, 0.35, 0.9);
varying float h;
void vertex() {
	h = UV.y;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.x += sin(TIME * 1.3 + w.x * 0.8 + w.z * 0.5) * 0.06 * h * h;
}
void fragment() {
	ALBEDO = mix(root, tip, h);
	ROUGHNESS = 0.8;
	EMISSION = sheen * h * h * 0.08;
	BACKLIGHT = vec3(0.2, 0.4, 0.3) * h;
}
