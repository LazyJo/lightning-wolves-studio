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
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, 100
sc.cycles.samples = 48
try: sc.cycles.denoiser = "OPTIX" if ok and prefs.compute_device_type == "OPTIX" else "OPENIMAGEDENOISE"
except Exception: pass
try: sc.render.compositor_device = "GPU" if ok else "CPU"
except Exception: pass
