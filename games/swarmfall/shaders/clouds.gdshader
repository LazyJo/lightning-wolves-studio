// the pink-lilac cloud sea below the islands, lit from below: two scrolling noise layers, soft alpha
shader_type spatial;
render_mode unshaded, depth_draw_never, cull_disabled;
uniform vec3 lo : source_color = vec3(0.14, 0.07, 0.30);
uniform vec3 hi : source_color = vec3(0.90, 0.55, 0.88);
uniform float density = 1.0;
uniform float scale = 0.012;
uniform vec2 drift = vec2(0.004, 0.002);
uniform sampler2D noise_tex : repeat_enable;
varying vec3 wpos;
void vertex() { wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 p = wpos.xz * scale;
	float n = texture(noise_tex, p + TIME * drift).r * 0.65 + texture(noise_tex, p * 2.3 - TIME * drift * 1.7).r * 0.35;
	float a = smoothstep(0.48, 0.9, n) * density;
	float r = length(wpos.xz) ; a *= 1.0 - smoothstep(380.0, 520.0, r);
	ALBEDO = mix(lo, hi, smoothstep(0.55, 0.95, n));
	ALPHA = a;
}
