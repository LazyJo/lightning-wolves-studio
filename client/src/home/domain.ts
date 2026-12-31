/* Lazy Jo's own domain (2026-12-31, his Instagram bio). It serves this same site; on it his page is the front door at a clean
   "/" (no ?a=lazy-jo in the address bar) and the pack page is "/?a=pack". Its visits count in admin "Homepage links" under
   the domain's own name. Google keeps lightningwolves.studio as the address (Home's canonical). */
const OWN_DOMAINS: Record<string, string> = { "lazyjomusic.com": "lazyjomusic", "lazyjo.music": "lazyjo-music" };

/** The link-counter name of the own domain this page is on, or null on lightningwolves.studio. */
export function ownDomain(): string | null {
  try { return OWN_DOMAINS[location.hostname.replace(/^www\./, "")] ?? null; } catch { return null; }
}

/** Which page the address asks for: on the own domain Lazy Jo's unless ?a=pack, elsewhere the pack unless ?a=lazy-jo. */
export function joInAddress(q: URLSearchParams): boolean {
  return ownDomain() ? q.get("a") !== "pack" : q.get("a") === "lazy-jo";
}
