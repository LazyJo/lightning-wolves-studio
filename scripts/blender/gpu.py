# Runs inside Blender before the render: use the graphics card (NVIDIA RTX = OptiX), full HD, final quality.
import bpy
sc = bpy.context.scene
prefs = bpy.context.preferences.addons["cycles"].preferences
ok = False
for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        prefs.compute_device_type = kind
        for fn in ("refresh_devices", "get_devices"):
            if hasattr(prefs, fn): getattr(prefs, fn)(); break
        devs = [d for d in prefs.devices if d.type == kind]
        if devs:
            for d in prefs.devices: d.use = (d.type == kind)
            sc.cycles.device = "GPU"; ok = True
            print("\n*** Rendering on your graphics card:", kind, ", ".join(d.name for d in devs), "***\n"); break
    except Exception:
        pass
if not ok: print("\n*** No graphics card found for Blender - rendering on the processor (much slower) ***\n")
# 1280x720 = the size the website plays (full HD was 2.25x the work for nothing), 24 samples + the graphics card's denoiser,
# and a coarser step through the haze (the slowest part): ~5x faster than the first settings, the same look on a phone
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1280, 720, 100
sc.cycles.samples = 24
sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.05
try: sc.cycles.volume_step_rate = 8.0; sc.cycles.volume_max_steps = 128
except Exception: pass
sc.render.use_persistent_data = True
try: sc.cycles.denoiser = "OPTIX" if ok and prefs.compute_device_type == "OPTIX" else "OPENIMAGEDENOISE"
except Exception: pass
try: sc.render.compositor_device = "GPU" if ok else "CPU"
except Exception: pass
