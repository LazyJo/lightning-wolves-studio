// glowing purple space-tree canopy (key art): deep violet underside -> bright lilac/pink top, soft inner glow, pink rim
shader_type spatial;
uniform vec3 deep : source_color = vec3(0.05, 0.02, 0.20);
uniform vec3 mid : source_color = vec3(0.30, 0.06, 0.80);
uniform vec3 top : source_color = vec3(0.66, 0.34, 1.0);
uniform vec3 rim_col : source_color = vec3(1.0, 0.45, 0.95);
uniform float glow = 0.75;
uniform float sway = 0.05;
uniform sampler2D noise_tex : repeat_enable;
varying vec3 wpos;
void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float h = COLOR.r;
	VERTEX.x += sin(TIME * 0.9 + wpos.x * 0.7 + wpos.z * 0.4) * sway * h;
	VERTEX.z += cos(TIME * 0.7 + wpos.z * 0.6) * sway * 0.7 * h;
}
void fragment() {
	float h = COLOR.r, up = COLOR.g;
	float n = texture(noise_tex, wpos.xz * 0.35).r;
	float n2 = texture(noise_tex, wpos.xy * 1.1 + 0.3).r;
	vec3 c = mix(deep, mid, smoothstep(0.0, 0.55, h));
	c = mix(c, top, smoothstep(0.45, 1.0, h * 0.6 + up * 0.5 + (n - 0.5) * 0.5));
	c *= 0.8 + n2 * 0.45;
	ALBEDO = c * 0.4;
	ROUGHNESS = 0.75;
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = c * glow * (0.15 + 0.85 * h * h) + rim_col * fr * 0.7;
	BACKLIGHT = c * 0.6;
}
