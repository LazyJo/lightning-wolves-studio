# SWARMFALL defenders v2 (2026-12-14)

One Blender model per upgrade step, after Jo's upgrade sheets: `<kind>-<step>.glb` with step
`0` (base), `f1` `f2` `f3` (Firepower 1, 2, Elite), `c1` `c2` `c3` (Control 1, 2, Elite), plus the flying
drone `drone-0|f|c.glb`. Build with Blender 5.3's `bpy` (scratchpad venv): `python trooper.py f2 <outdir>`
(`NORENDER=1` skips the two preview renders). Staged in `media-uploads/javeda/swarmfall/defenders/`,
served from Supabase `media/javeda/swarmfall/defenders/`; the game loads a step the first time it is on
the map, behind the test switch `?defs=2` until Jo OKs them.

Conventions the game reads: material `glow*` = lit in its own colour, `halo*` = see-through glow
(`haloShield` fainter), `metal*` = gets the environment reflections; node `orb` pulses on a shot,
`spin<X|Y|Z>[n]<speed*10>` turns. No crowns (Jo 2026-12-14).
