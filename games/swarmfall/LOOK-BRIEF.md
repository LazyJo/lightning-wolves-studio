# SWARMFALL in Godot: look brief (2026-12-14)

Jo: "Let's do Godot, only here first, not Steam. Just create JAVEDA SWARMFALL. The right look/expression for each
character is most important, not too much movement (that's the later Steam version). Everything should look really
nice, also the space trees." The Steam action version (third-person hero + tower defense + story) comes later.

## Production brief (blender-director)

| | |
|---|---|
| Type | Environment (floating island battle map) + characters (heroes, defenders, aliens) |
| Target | Godot 4.8 game. Look test first, rendered here (Forward+ = PC; Compatibility = what a phone browser gets) |
| Style | Stylized-realistic like the key art: painted, chunky, glowing; NOT photoreal, NOT flat cartoon |
| Budgets | Hero 15-25k tris, defender 4-12k, alien 2-6k, island 60-120k, tree 3-6k (instanced), 2-6 materials per asset |
| Export | glTF 2.0 (.glb) from Blender 5.3 (bpy) into Godot; Godot shaders for glow/foliage/water |
| Pivot | Floor centre; characters face -Z in Blender (+Z forward in Godot after import, checked per asset) |
| Animation | Minimal: idle bob/breath, a few looks/poses per hero (expression > movement) |

Skills: blender-director → environment-artist (island, trees, set dressing) → materials → lighting →
camera-cinematography → rendering/compositing (Godot WorldEnvironment: glow, AgX, fog) → qa-review.

## Reference analysis: `docs/swarmfall/key-art-lazy-jo.webp`

1. **Subject:** a floating-island world at night in space; Lazy Jo lounging in a hover-saucer chair in front.
   Stylized-realistic, painted. Scale: islands 20-200 m, trees 4-8 m, Jo 1.8 m.
2. **Silhouettes:** flat-topped green islands with sheer cliffs and long waterfalls; tapering rock undersides;
   umbrella/bonsai trees (thick twisting trunk, flat wide canopy of puffy clumps); spiky crystal clusters; floating
   saucer cities (disc + spires); a big ringed purple planet with a light beam up from a city.
3. **Camera:** low-ish hero angle looking slightly up at Jo, landscape layered behind (foreground plants, mid islands,
   far cities, sky). For the game: our 3/4 top-down board camera, plus a hero close-up for menus.
4. **Lighting:** cool lavender moonlight key from upper right; strong purple/magenta bounce from below (clouds);
   cyan rim on chrome edges; lots of emissive (cyan trims, purple foliage, white-blue waterfalls), soft bloom.
5. **Palette:**

| Role | Hex | Notes |
|---|---|---|
| Sky deep | #0b0a2e | top of frame, stars |
| Sky mid / nebula | #3a2a8c / #7b4fd6 | violet bands |
| Clouds below | #c58be8 / #f0b6e8 | pink-lilac, lit from below |
| Grass top | #1f5a4a / #2f7a5a | dark teal-green, lighter on edges |
| Cliff rock | #3b3348 / #5a4a5e | purple-grey, warm brown in places |
| Tree foliage | #b04dff / #e08cff | glowing purple, pink highlights |
| Crystal | #9b5cff / #39d0ff | violet + cyan |
| Waterfall / rivers | #bfefff / #39d0ff | white core, cyan glow |
| Chrome | #c9cfe0 | saucer chair, drones |
| Emissive cyan | #39e0ff | trims, screens |
| Gold accent | #f5c518 | crowns only |

6. **Materials:** grass = soft rough (0.85) with lighter tips; rock = rough 0.8 with strata, edge highlights; foliage =
   emissive purple with a fresnel rim; crystals = glossy (0.15) with inner glow; water = glossy, scrolling, emissive
   foam; chrome = metallic 1, rough 0.25.
7. **Must include:** glowing purple space trees; waterfalls off the island edges; crystals; floating saucer cities in the
   distance; the ringed planet with the light beam; pink clouds below; Lazy Jo's relaxed, chin-on-hand pose and smirk.
8. **Gap vs the current browser game:** no trees (P0), no clouds below (P0), no distant cities (P1), grass top is grey
   stone not green (P0), planet has no ring/beam (P1), characters are primitive-built with no faces/expressions (P0).
