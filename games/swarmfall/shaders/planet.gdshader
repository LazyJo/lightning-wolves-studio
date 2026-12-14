// the big purple planet: soft swirling bands, a lit crescent, a thick lilac atmosphere at the edge
shader_type spatial;
render_mode unshaded;
uniform vec3 a : source_color = vec3(0.25, 0.12, 0.52);
uniform vec3 b : source_color = vec3(0.62, 0.38, 0.95);
uniform vec3 atmo : source_color = vec3(0.75, 0.55, 1.0);
uniform vec3 sun_dir = vec3(-0.6, 0.35, 0.7);
uniform sampler2D noise_tex : repeat_enable;
varying vec3 lnrm;
void vertex() { lnrm = NORMAL; }
void fragment() {
	vec3 n = normalize(lnrm);
	float lat = n.y;
	float sw = texture(noise_tex, vec2(atan(n.x, n.z) * 0.3, lat * 1.6 + texture(noise_tex, n.xz * 0.8).r * 0.4)).r;
	vec3 c = mix(a, b, smoothstep(0.3, 0.8, sw));
	float lit = clamp(dot(n, normalize(sun_dir)) * 0.9 + 0.25, 0.08, 1.0);
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
	ALBEDO = c * lit + atmo * fr * 0.9;
}
