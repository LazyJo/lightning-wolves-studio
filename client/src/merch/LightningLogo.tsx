import { useEffect, useRef } from "react";
import { createStorm, type Storm } from "./storm";

// The first section of the merch page: the Lightning Wolves logo struck into a stormy night (storm.ts).
// It waits for the intro film to finish (`ready`), only draws while it's on screen, and a tap calls a bolt down.
// PACK = the wolves' colours (each intro bolt is a wolf, the last one Lazy Jo in gold); false = plain electric blue.
const LOGO = "/LightningWolvesLogoTransparentBG.png";
export const PACK_COLOURS = true;

export default function LightningLogo({ ready }: { ready: boolean }) {
  const section = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ready) return;
    let dead = false, storm: Storm | null = null, io: IntersectionObserver | null = null, rt = 0;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(() => storm?.resize(), 150); };
    const onTap = (e: MouseEvent) => { const r = canvas.current!.getBoundingClientRect(); storm?.tap(e.clientX - r.left, e.clientY - r.top); };
    (async () => {
      const img = new Image(); img.src = LOGO;
      await img.decode().catch(() => {});
      await document.fonts?.load("700 12px Syncopate").catch(() => {});
      if (dead || !canvas.current || !img.naturalWidth) return;
      storm = createStorm(canvas.current, img, { pack: PACK_COLOURS, calm: matchMedia("(prefers-reduced-motion: reduce)").matches });
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? storm?.resume() : storm?.pause()));
      if (section.current) io.observe(section.current);
      addEventListener("resize", onResize);
      canvas.current.addEventListener("click", onTap);
    })();
    return () => { dead = true; clearTimeout(rt); io?.disconnect(); removeEventListener("resize", onResize); canvas.current?.removeEventListener("click", onTap); storm?.destroy(); };
  }, [ready]);
  return (
    <section ref={section} className="mr-storm" aria-label="Lightning Wolves">
      <canvas ref={canvas} className="mr-storm-canvas" aria-hidden="true" />
      <p className="mr-storm-cap">Lightning Wolves <i>·</i> Merch</p>
      <a className="mr-storm-down" href="#mr-h1" aria-label="Scroll to the shop"><span />Scroll</a>
    </section>
  );
}
