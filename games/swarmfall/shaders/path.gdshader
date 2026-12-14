// the swarm road: dark slate cobbles with glowing cyan-violet edges and orange chevrons pointing the way.
// UV.x = across (0..1), UV.y = along (in world units)
shader_type spatial;
uniform vec3 stone : source_color = vec3(0.13, 0.12, 0.18);
uniform vec3 stone_hi : source_color = vec3(0.27, 0.25, 0.33);
uniform vec3 edge : source_color = vec3(0.45, 0.35, 1.0);
uniform vec3 edge2 : source_color = vec3(0.25, 0.85, 1.0);
uniform vec3 arrow : source_color = vec3(1.0, 0.55, 0.2);
uniform sampler2D noise_tex : repeat_enable;
vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
void fragment() {
	vec2 p = vec2(UV.x * 2.2, UV.y) * 2.4;
	vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; vec2 cid = vec2(0.0);
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 g = vec2(float(x), float(y)); vec2 o = hash2(i + g) * 0.8 + 0.1; float d = length(g + o - f);
		if (d < d1) { d2 = d1; d1 = d; cid = i + g; } else if (d < d2) d2 = d;
	}
	float gap = smoothstep(0.02, 0.09, d2 - d1);
	float tone = hash2(cid).x;
	vec3 c = mix(stone, stone_hi, tone * 0.7 + texture(noise_tex, UV * vec2(1.0, 0.3)).r * 0.3) * mix(0.35, 1.0, gap);
	float e = abs(UV.x - 0.5) * 2.0;
	float edge_line = smoothstep(0.80, 0.93, e) * (1.0 - smoothstep(0.97, 1.0, e));
	vec3 ec = mix(edge, edge2, 0.5 + 0.5 * sin(UV.y * 0.25 - TIME * 1.5));
	// chevrons every 3.5 units, pulsing along the direction of travel
	float a = fract(UV.y / 3.5); float ax = abs(UV.x - 0.5);
	float chev = smoothstep(0.06, 0.0, abs(a - 0.5 + ax * 0.7 - 0.0) - 0.03) * step(ax, 0.16);
	float pulse = 0.5 + 0.5 * sin(UV.y * 0.6 - TIME * 3.0);
	ALBEDO = c;
	ROUGHNESS = 0.7;
	EMISSION = ec * edge_line * 2.4 + arrow * chev * (0.6 + pulse * 1.2);
}
