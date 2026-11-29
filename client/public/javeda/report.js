/* JAVEDA - when something breaks in a level or on the JAVEDA page, Lazy Jo hears about it.
   Catches the errors the page doesn't catch itself and hands them to the JAVEDA page (a level runs in its frame),
   which sends them on (javeda_report). What goes: the error and where in the code, the page, the kind of phone and
   browser, the language, and whether it's the installed app. Nothing else (the privacy page says the same).
   Loaded first by every level page and by the JAVEDA page. */
(function(){
  const sent = new Set(); let n = 0;
  // the phone and browser in a few words: 'iPhone · iOS 17.4 · Safari', 'Android 14 · Samsung Internet 25', 'Windows · Chrome 129'
  function device(){
    const u = navigator.userAgent, m = (re) => (u.match(re) || [])[1];
    const ipad = /iPad/.test(u) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const os = /iPhone/.test(u) ? "iPhone · iOS " + (m(/OS (\d+[_.]\d+)/) || "").replace("_", ".")
      : ipad ? "iPad · iPadOS " + (m(/OS (\d+[_.]\d+)/) || m(/Version\/(\d+\.\d+)/) || "").replace("_", ".")
      : /Android/.test(u) ? "Android " + (m(/Android (\d+)/) || "")
      : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /CrOS/.test(u) ? "Chromebook" : /Linux/.test(u) ? "Linux" : "other";
    const br = /SamsungBrowser\/(\d+)/.test(u) ? "Samsung Internet " + m(/SamsungBrowser\/(\d+)/)
      : /Instagram/.test(u) ? "Instagram" : /FBAN|FBAV/.test(u) ? "Facebook" : /TikTok|musical_ly/.test(u) ? "TikTok"
      : /Edg\/(\d+)/.test(u) ? "Edge " + m(/Edg\/(\d+)/) : /OPR\/(\d+)/.test(u) ? "Opera"
      : /CriOS\/(\d+)/.test(u) ? "Chrome " + m(/CriOS\/(\d+)/) : /FxiOS|Firefox/.test(u) ? "Firefox"
      : /Chrome\/(\d+)/.test(u) ? "Chrome " + m(/Chrome\/(\d+)/) : /Safari/.test(u) ? "Safari" : "browser";
    return os.trim() + " · " + br;
  }
  window.JAVEDA_DEVICE = device;
  // noise that isn't a bug in JAVEDA: blocked autoplay, an extension, a browser quirk
  const NOISE = /^Script error\.?$|ResizeObserver loop|NotAllowedError|AbortError|The play\(\) request was interrupted|play\(\) failed|chrome-extension|moz-extension|safari-extension|Non-Error promise rejection|_AutofillCallbackHandler|webkit\.messageHandlers|__firefox__|window\.ethereum|ethereum\.selectedAddress/i;   // the last ones: what Instagram's, Facebook's and Firefox's
  // own browsers (and crypto wallet apps) add to every page
  function report(message, detail){
    message = String(message || "").replace(/^Uncaught (?:exception: )?/, "").slice(0, 400); if (!message || NOISE.test(message) || NOISE.test(detail || "")) return;
    // a stack that never passes through a file: code the browser put in the page itself (Chrome on iPhone does that), not JAVEDA's
    if (/\n/.test(detail || "") && !/https?:|\.js|\.html|\/javeda\//.test(detail)) return;
    // code another app put in the page: it runs as if it were the page's own line 1 ("global code@…/javeda/:1:16"), and
    // JAVEDA's pages have nothing there but <!doctype html>
    if (/^global code@\S+:1:\d+$/.test(String(detail || "").trim())) return;
    if (sent.has(message) || ++n > 5) return; sent.add(message);
    const r = { kind:"error", message, detail:String(detail || "").slice(0, 2000), page:location.pathname + location.search.replace(/[?&](room|rides)=[^&]*/g, ""),
      device:device(), lang:window.JAVEDA_LANG || "", app:matchMedia("(display-mode: standalone)").matches || navigator.standalone === true };
    try {
      if (window.parent !== window) window.parent.postMessage({ type:"javeda:report", report:r }, location.origin);
      else (window.__javedaReports = window.__javedaReports || []).push(r), window.JAVEDA_REPORT && window.JAVEDA_REPORT();
    } catch(e){}
  }
  addEventListener("error", e => {
    if (!e.message && e.target && e.target !== window) return;     // a picture or a sound that didn't load: not a crash
    report(e.message, (e.error && e.error.stack) || (e.filename ? e.filename.split("/").pop() + ":" + e.lineno + ":" + e.colno : ""));
  });
  addEventListener("unhandledrejection", e => {
    const r = e.reason; report(r && (r.message || r.name) || String(r), r && r.stack);
  });

  /* The Google Play and App Store apps open the JAVEDA page at ?src=play or ?src=appstore, and it's kept for the visit
     (javeda.store; a level runs in the page's frame, so it sees the same). There, no link to EVEN or to Lazy Jo's Universe
     (True Fans): EVEN gives a Pass code, the Universe sells music, and the stores want their own payment for that. Merch stays. */
  try {
    const src = new URLSearchParams(location.search).get("src");
    if (/^(play|appstore)$/.test(src || "") || /^(play|appstore)$/.test(sessionStorage.getItem("javeda.store") || "")){
      const off = () => document.querySelectorAll('a[data-link="even"], a[data-link="universe"]').forEach(a => a.remove());
      if (document.readyState === "loading") addEventListener("DOMContentLoaded", off); else off();
    }
  } catch(e){}

  /* Where players get stuck: in a level (in the JAVEDA page's frame), keep an eye on the run - how far into the song
     it is while it's going, and why it ended. The JAVEDA page asks (JAVEDA_RUN) when a run ends or is left, and sends
     only that: the level, cleared / out / gave up, the second in the song and the reason. Every level keeps its run in
     S (S.started, S.t, and S.fail / S.done / S.end once it's over). */
  if (window.parent === window) return;
  const st = { run:0, live:false, t:0, quits:[], h:null, hurt:false };
  const hearts = s => typeof s.hearts === "number" ? s.hearts : typeof s.lives === "number" ? s.lives : null;   // for "no heart lost"
  const peek = () => { try { return typeof S === "object" && S ? S : null; } catch(e){ return null; } };
  const practice = () => { try { return typeof PRACTICE !== "undefined" && !!PRACTICE; } catch(e){ return false; } };   // a practice run isn't a try
  const going = s => !!s && !practice() && !!s.started && !s.fail && !s.done && !(s.end >= 0) && typeof s.t === "number" && isFinite(s.t);
  setInterval(() => {
    const s = peek(), on = going(s);
    const fresh = on && (!st.live || s.t < st.t - 2);
    if (on){
      if (!st.live) st.run++;                                            // a new run
      else if (s.t < st.t - 2){ if (st.t > 3) st.quits.push(st.t); st.run++; }   // started over in the middle of one
      st.t = Math.max(0, s.t);
    }
    // a run has begun: tell the JAVEDA page (it starts a daily or weekly run with the database even when the level only
    // says javeda:start for its endless modes)
    if (fresh) try { window.parent.postMessage({ type:"javeda:begun", run:st.run }, location.origin); } catch(e){}
    if (fresh){ st.h = hearts(s); st.hurt = false; }
    else if (s && st.run) st.hurt = hurt(s);
    st.live = on;
  }, 250);
  // a heart lost since the run started (a heart picked up later doesn't undo it)
  function hurt(s){ const h = hearts(s); if (st.hurt || h === null || st.h === null) return st.hurt; if (h < st.h) return true; st.h = h; return false; }
  window.JAVEDA_RUN = () => { const s = peek(), q = st.quits; st.quits = [];
    const flawless = !!s && st.run > 0 && st.h !== null && !hurt(s);
    return { run:st.run, live:going(s), t:Math.round(st.t * 10) / 10, why:s && typeof s.why === "string" ? s.why.slice(0, 60) : null, quits:q, flawless }; };
})();
