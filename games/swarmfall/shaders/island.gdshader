// the floating island: teal-green alien grass on top (lighter tufts, violet moss), banded purple-grey cliffs with warm
// patches, a darker underside with glowing violet veins. COLOR.r = grass, COLOR.g = depth below the top (0..1).
shader_type spatial;
uniform vec3 grass_a : source_color = vec3(0.07, 0.24, 0.20);
uniform vec3 grass_b : source_color = vec3(0.16, 0.42, 0.31);
uniform vec3 moss : source_color = vec3(0.30, 0.16, 0.42);
uniform vec3 rock_a : source_color = vec3(0.20, 0.17, 0.25);
uniform vec3 rock_b : source_color = vec3(0.38, 0.31, 0.40);
uniform vec3 rock_warm : source_color = vec3(0.36, 0.25, 0.22);
uniform vec3 vein : source_color = vec3(0.75, 0.30, 1.0);
uniform sampler2D noise_tex : repeat_enable;
varying vec3 wpos;
varying vec3 wnrm;
void vertex() { wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wnrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
float tri(vec3 p, vec3 n, float s) {
	vec3 b = pow(abs(n), vec3(4.0)); b /= (b.x + b.y + b.z);
	return texture(noise_tex, p.yz * s).r * b.x + texture(noise_tex, p.xz * s).r * b.y + texture(noise_tex, p.xy * s).r * b.z;
}
void fragment() {
	float g = COLOR.r, depth = COLOR.g;
	// grass
	float n1 = texture(noise_tex, wpos.xz * 0.08).r, n2 = texture(noise_tex, wpos.xz * 0.6).r, n3 = texture(noise_tex, wpos.xz * 2.7).r;
	vec3 gc = mix(grass_a, grass_b, smoothstep(0.3, 0.8, n1 * 0.7 + n3 * 0.4));
	gc = mix(gc, moss, smoothstep(0.62, 0.78, n2) * 0.55);
	gc *= 0.85 + n3 * 0.3;
	// rock: horizontal strata + noise, warmer patches, darker deeper down
	float strata = sin(wpos.y * 5.0 + tri(wpos, wnrm, 0.25) * 6.0) * 0.5 + 0.5;
	float rn = tri(wpos, wnrm, 0.9);
	vec3 rc = mix(rock_a, rock_b, strata * 0.55 + rn * 0.45);
	rc = mix(rc, rock_warm, smoothstep(0.6, 0.75, tri(wpos, wnrm, 0.12)) * 0.6);
	rc *= mix(1.0, 0.45, smoothstep(0.15, 0.9, depth));
	ALBEDO = mix(rc, gc, g);
	ROUGHNESS = mix(0.85, 0.95, g);
	// glowing veins in the underside rock
	float v = 1.0 - abs(tri(wpos * vec3(1.0, 0.6, 1.0), wnrm, 0.35) * 2.0 - 1.0);
	EMISSION = vein * smoothstep(0.93, 0.99, v) * smoothstep(0.08, 0.3, depth) * 2.2 * (1.0 - g);
	// soft violet bounce from the clouds below on downward faces
	EMISSION += vec3(0.25, 0.08, 0.35) * clamp(-wnrm.y, 0.0, 1.0) * 0.25 * (1.0 - g);
}
