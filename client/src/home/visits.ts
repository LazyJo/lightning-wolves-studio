/* Where homepage visitors come from (supabase-home-links.sql, admin tab "Homepage links").
   A link with ?src=<a short name> at its end (the Instagram bio: /?a=lazy-jo&src=ig-bio) is counted: a device's first
   visit by that link = 'person', opened again after 30 minutes = 'click'. The server gets only the link name, never who
   it was; this browser keeps the note that makes a device count once. Devices where Lazy Jo opened the admin tab
   (lw-home-creator) or is a JAVEDA creator (javeda.creatorDevice) are never counted. The tag then leaves the address bar
   so a shared or bookmarked link doesn't carry it. */
import { joInAddress } from "./domain";

const KEY = "lw-home-link";
const SRC = /^[a-z0-9][a-z0-9_-]{0,23}$/;

export function countVisit() {
  try {
    const q = new URLSearchParams(location.search);
    const raw = q.get("src");
    if (raw == null) return;
    q.delete("src");
    const rest = q.toString();
    history.replaceState(history.state, "", location.pathname + (rest ? `?${rest}` : "") + location.hash);
    const src = raw.toLowerCase();
    if (!SRC.test(src)) return;
    if (localStorage.getItem("lw-home-creator") || localStorage.getItem("javeda.creatorDevice")) return;
    let seen: Record<string, number> = {};
    try { seen = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { seen = {}; }
    const now = Date.now();
    let what: "person" | "click" | null = null;
    if (!seen[src]) what = "person";
    else if (now - seen[src] > 30 * 60e3) what = "click";
    if (!what) return;
    seen[src] = now;
    localStorage.setItem(KEY, JSON.stringify(seen));
    const page = joInAddress(q) ? "lazy-jo" : "home";
    void fetch("/api/home/visit", {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ src, what, page }),
    }).catch(() => { /* no signal: not counted rather than counted twice */ });
  } catch { /* private mode or no storage: not counted */ }
}
