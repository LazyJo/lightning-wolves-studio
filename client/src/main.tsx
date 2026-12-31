import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { countVisit } from "./home/visits";
import { ownDomain } from "./home/domain";

/* lightningwolves.studio/ = the homepage (src/home). The old site lives at /invincible-wolf (Jo 2026-12-30: hidden, not linked).
   Old links that still point at / are sent on: ?wolf=lazy-jo opens Lazy Jo on the homepage; any other old link
   (another wolf, a challenge, a Studio payment return, a sign-in email) opens the old site, as before. */
export const OLD_SITE = "/invincible-wolf";

function route(): "home" | "old" {
  const { pathname, search, hash } = window.location;
  if (pathname === OLD_SITE || pathname.startsWith(OLD_SITE + "/")) return "old";
  const q = new URLSearchParams(search);
  // Lazy Jo's own domain (home/domain.ts): its front door is counted under the domain's name; countVisit() then takes the tag away
  const own = ownDomain();
  if (own && pathname === "/" && !q.has("a") && !q.has("wolf") && !q.has("src")) {
    q.set("src", own);
    history.replaceState(null, "", `/?${q}${hash}`);
  }
  const wolf = q.get("wolf");
  if (wolf === "lazy-jo") {
    q.delete("wolf"); q.set("a", "lazy-jo");
    history.replaceState(null, "", `/?${q}${hash}`);
    return "home";
  }
  const legacy = !!wolf || q.has("checkout") || q.has("challenge") || q.has("reset") || q.has("code")
    || /(^|[#&])(access_token|error_description|type=recovery)/.test(hash);
  if (legacy) { history.replaceState(null, "", `${OLD_SITE}/${search}${hash}`); return "old"; }
  return "home";
}

const Home = lazy(() => import("./home/Home"));
const OldSite = lazy(() => import("./OldSite"));
const which = route();

if (which === "home") {
  countVisit();   // ?src=ig-bio and the like: which link brought them (home/visits.ts)
  // the page behind the homepage matches its day/night look, so nothing flashes white or black around it
  let dark = false;
  try { dark = localStorage.getItem("lw-home-theme") === "dark"; } catch { /* private mode */ }
  const bg = dark ? "#07080d" : "#f3f3f1";
  document.documentElement.style.background = bg;
  document.body.style.margin = "0";
  document.body.style.background = bg;
}

createRoot(document.getElementById("root")!).render(
  which === "home"
    ? <StrictMode><Suspense fallback={null}><Home /></Suspense></StrictMode>
    : <Suspense fallback={null}><OldSite /></Suspense>,
);
