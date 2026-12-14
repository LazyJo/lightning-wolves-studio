// dark violet-brown bark with lighter ridges and a faint purple glow climbing up from the canopy
shader_type spatial;
uniform vec3 dark : source_color = vec3(0.10, 0.06, 0.09);
uniform vec3 light : source_color = vec3(0.30, 0.20, 0.24);
uniform vec3 glow_col : source_color = vec3(0.7, 0.25, 1.0);
uniform sampler2D noise_tex : repeat_enable;
varying vec3 lpos;
void vertex() { lpos = VERTEX; }
void fragment() {
	float n = texture(noise_tex, vec2(atan(lpos.x, lpos.z) * 0.6, lpos.y * 0.5)).r;
	float ridge = smoothstep(0.45, 0.8, texture(noise_tex, vec2(atan(lpos.x, lpos.z) * 1.4, lpos.y * 0.15)).r);
	ALBEDO = mix(dark, light, ridge * 0.8 + n * 0.3);
	ROUGHNESS = 0.9;
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
	EMISSION = glow_col * (smoothstep(0.55, 1.0, COLOR.r) * 0.35 + fr * 0.25);
}
