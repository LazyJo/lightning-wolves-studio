// glossy crystal with an inner glow that brightens toward the tips, fresnel edge
shader_type spatial;
uniform vec3 col : source_color = vec3(0.6, 0.36, 1.0);
uniform float glow = 1.6;
void fragment() {
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	ALBEDO = col * 0.25;
	ROUGHNESS = 0.08;
	METALLIC = 0.1;
	SPECULAR = 0.8;
	EMISSION = col * glow * (0.25 + COLOR.r * 0.9) + mix(col, vec3(1.0), 0.6) * fr * 1.2;
}
