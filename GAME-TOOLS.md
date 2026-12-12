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

From "5 repos to turn Claude Code into a game studio" (2026-12-01):

- **Claude-Code-Game-Studios** (github.com/Donchitos/Claude-Code-Game-Studios): a whole studio of ~49 agents (creative director,
  designers, programmers, QA testers) in one Claude Code session. Ideas worth borrowing for a big JAVEDA upgrade (director → specialists
  → QA), but it installs many agents/hooks: full scan first, take only what we need.
- **UnrealClaude** (Unreal Engine 5 editor plugin) and **godot-mcp** (Claude runs/debugs Godot projects, reads the errors): only if a
  game moves to Unreal / Godot. JAVEDA stays browser three.js.
- **ACE-Step 1.5** (github.com/ace-step/ACE-Step-1.5): open-source music generation on your own GPU (fast on an RTX card like Jo's
  3060). Useful for **game background loops / menu music** - never to replace Jo's own songs.
- **NVIDIA Audio2Face-3D**: makes a 3D character's face lip-sync to a voice. For talking characters in cutscenes (e.g. a 3D Lazy Jo
  or wolf speaking); needs an NVIDIA GPU.

## 3D assets with Claude (Jo's video "5 outils", 2026-12-12) - for SWARMFALL's models

A French reel listing 5 tools that turn Claude into a 3D artist. Not installed; what each means for us:

1. **Blender MCP** - Claude drives a live Blender ("build a snowy chalet" → it builds it). We don't install the MCP (it
   downloads and runs `blender-mcp` via uvx, see CLAUDE.md); we run Blender's Python (bpy) ourselves in the scratchpad, same
   result without a live window (the merch city intro was made that way). On Jo's PC the MCP would be the live version.
2. **blender-skills** (`npx @l4cteo/blender-skills`, 28 skills: modelling, materials, rigging, animation, game export, …) -
   a different, bigger pack than the 11 we vetted (arjun988). Its animation/rigging/game-export skills are the new part.
   Scan every file before installing (npx runs code).
3. **Hunyuan3D 2.1** (Tencent) - one photo → a 3D model with real PBR materials (albedo, metal, roughness). **Licence
   problem: Tencent's Hunyuan community licence excludes the EU, the UK and South Korea** - Jo is in Belgium, so check the
   current licence before using it for anything published. Also needs far more GPU memory than the laptop's RTX 3060 (6 GB).
   Alternatives to check: Microsoft TRELLIS (MIT), Stability's SPAR3D/SF3D, or modelling in Blender ourselves.
4. **UniRig** (VAST) - puts a skeleton into a character automatically so it can move (walk cycles, attacks). Useful for the
   heroes (Lazy Jo, Zirka) and the bigger aliens; small aliens can be animated in code (bob, squash, legs).
5. **dream-loop** - Claude renders, a second agent critiques the render against a target picture, Claude fixes, repeat until
   it matches. We already work like this (screenshot → score → fix); for asset work use a separate critic agent so the
   judge isn't the one who built it.

For the browser: models go out as small `.glb` (meshopt/`gltfpack`, see above) in Supabase `media/javeda/swarmfall/…`,
never in `client/public` (deployment size rule), loaded with three.js `GLTFLoader`. Show Jo a preview before wiring any in.
