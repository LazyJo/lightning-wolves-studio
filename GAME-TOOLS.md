# Game tools to remember (for future JAVEDA levels / new games)

From Jo's reference video "10 GitHub repos for AAA-style games with Claude Code" (2026-12-01). Not installed: a list to reach for
when a new game needs one. **Vet any repo before using it** (read it, scan for scripts / downloads / hooks, same as the skills).

JAVEDA levels are plain three.js in the browser, so the useful question per tool is: is there a **browser (JS / WebAssembly)** version?

| Tool | What it does | For us (browser three.js) |
|---|---|---|
| **Jolt Physics** | AAA physics engine (Horizon Forbidden West, Death Stranding 2): rigid bodies, characters, vehicles | Yes: **JoltPhysics.js** (WASM, npm `jolt-physics`). Real physics for driving / falling / stacking levels |
| **Recast Navigation** | Navigation meshes, pathfinding, crowds that avoid each other | Yes: **recast-navigation-js** (WASM, has three.js helpers). Enemies / NPCs / crowds that find their way |
| **meshoptimizer** | Shrinks 3D models so they load and draw faster | Yes: three.js already reads meshopt-compressed glTF (`MeshoptDecoder`); compress models with `gltfpack` before upload |
| **FastNoise2** | Fast procedural noise for terrain, clouds, caves | Use the small JS port **FastNoiseLite** for endless / generated worlds |
| **Material Maker** | Free node-based texture maker (like Substance) | A desktop tool: make tileable textures, export PNGs into a level |
| Particle / VFX library | Explosions, magic spells, combat effects | Port the look with three.js particles / sprite sheets (the Godot library itself won't run in a browser) |
| **Terrain3D** | Huge sculpted / painted landscapes with foliage | **Godot only** - only if a game moves to Godot |
| **Voxel Tools** | Dig-and-destroy worlds, caves, tunnels, streaming terrain | **Godot only** |
| **The Forge** | Framework for building your own C++ engine | Not for us (native engine work) |

Related: the vetted Blender skills in `.claude/skills/` (lighting, camera, realism, …) and Blender via Python (see the merch city intro)
for making 3D assets for the levels - e.g. Hunyuan3D (photo → 3D model) from Jo's earlier video, if a level needs real models.

## Agent skills for games (from Jo's reference videos, 2026-12-01) - not installed yet

Install only when a game needs them, after the usual scan (read every file; scripts, downloads, hooks, injected instructions).

- **awesome-gamedev-agent-skills** (github.com/gamedev-skills/awesome-gamedev-agent-skills, Apache-2.0): 77 game-dev skills + a
  `router` that picks the right one. For JAVEDA (browser three.js) the useful ones: `threejs-scene-setup`,
  `threejs-materials-lighting`, `threejs-gltf-loading`, `game-feel`, `camera-systems`, `physics-tuning`, `level-design`,
  `audio-design`, `game-ui-ux`, `procedural-gen`, `performance-optimization`, `shader-programming`, `create-game-assets`,
  `prototype-fast`, genre guides (`platformer`, `roguelike`, `puzzle`, `card-game`, …), `itch-publish` / `steam-publish`.
  Also Phaser / PixiJS (2D web), Godot, Unity, Unreal, Roblox. Some skills ship Python/Go helper scripts (Unity, Ebitengine) -
  check those before use; the three.js ones are what we'd take.
- **earshot** (github.com/leonxlnx/earshot): gives the agent "ears". Makes sound effects from words (922 designs: UI sounds,
  footsteps, impacts, game and film effects, rendered from public-domain recordings, free to use) and **listens to any sound file
  and describes it in words and numbers**. Useful for JAVEDA level sounds and for checking music timing (Claude can't hear).
  It's a real program (Python, ~250 files, runs on the CPU): install = `pip install` from GitHub, so it needs a proper code
  review first, ideally in a separate environment. Site with all sounds: leonxlnx.github.io/earshot-site
