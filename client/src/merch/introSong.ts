// A world's intro song (Lazy Jo: Insane). It's started straight from the tap that opens the world (the door, "Watch the intro"),
// because phones only allow sound that starts from a tap - so the music already kicks in under the bolt and the fade.
let el: HTMLAudioElement | null = null;

export function primeSong(src: string): HTMLAudioElement {
  if (el && el.src === new URL(src, location.href).href && !el.ended) { if (el.paused) el.play().catch(() => {}); return el; }
  stopSong(0);
  el = new Audio(src); el.preload = "auto"; el.play().catch(() => {});
  return el;
}
export const currentSong = () => el;
/** fade it out (volume is fixed on iPhones: there it just stops at the end of the fade) */
export function stopSong(fade = 1.2) {
  const a = el; el = null; if (!a) return;
  if (!fade) { a.pause(); return; }
  const v0 = a.volume, t0 = performance.now();
  const step = () => { const k = (performance.now() - t0) / (fade * 1000); if (k >= 1) { a.pause(); return; } try { a.volume = Math.max(0, v0 * (1 - k)); } catch { /* read-only */ } requestAnimationFrame(step); };
  step();
}
