/* The old site (Studio, Wolf Hub, Map, Versus, sign-in, admin), hidden at /invincible-wolf since the new homepage took / (Jo 2026-12-30).
   Loaded on its own so the homepage never ships its code or its global styles. */
import { StrictMode } from "react";
import { I18nProvider } from "./lib/i18n";
import App from "./App";
import "./globals.css";

// the old site is dark: the phone's status bar follows it
document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0a0a0c");
// hidden: Google shouldn't list the old site (it isn't in the sitemap or robots.txt either, so the address isn't advertised)
const noindex = document.createElement("meta");
noindex.name = "robots"; noindex.content = "noindex";
document.head.appendChild(noindex);

export default function OldSite() {
  return (
    <StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </StrictMode>
  );
}
