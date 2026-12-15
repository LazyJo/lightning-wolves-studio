/* JAVEDA - "Own this song" (Jo, 2026-12-15): on a level's end screen, one button in the song's own colours that opens
   that song in Lazy Jo's Universe with Buy ready (/lazyjo/?single=<id>&own=1: no email form first, Stripe asks for the
   email at checkout). A plain link: the Universe sells the song, JAVEDA only points at it.
   - The song: this level's file name is its id in the Universe (la-vibe.html -> la-vibe); a level with another song
     says so in OWN_LEVEL below. Title, colours, price and "for sale" come from /javeda/own-songs.json, made at build
     time from the Universe's catalogue (vite.config.ts), so they always match the shop.
   - Not for sale yet (no WAV): no button. The free gift (I'm Lost): a "Free gift" button that explains it comes with
     any song you buy. No list, offline, or a level the Universe doesn't have: nothing, the end screen stays as it was.
   - The Google Play / App Store apps: never (their rules: no selling outside their own payment; same as True Fans,
     see report.js).
   - No points, keys or prizes for buying: it never helps anyone win. */
(() => {
  const OWN_LEVEL = { "zirkas-ride": "somebody" };       // a level whose song has another id
  const NO_SONG = new Set(["hyperdrive", "swarmfall"]);    // levels without one of Lazy Jo's songs

  const file = (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
  if (!file || NO_SONG.has(file)) return;
  const id = OWN_LEVEL[file] || file;
  try {
    const src = new URLSearchParams(location.search).get("src");
    if (/^(play|appstore)$/.test(src || "") || /^(play|appstore)$/.test(sessionStorage.getItem("javeda.store") || "")) return;
  } catch(e){}

  // text on the button: dark or white, whichever reads better on both colours (the same rule as the Universe's player)
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
  const con = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  const ink = (a, b) => { const la = lum(a), lb = lum(b);
    return Math.min(con(la, .005), con(lb, .005)) >= Math.min(con(la, 1), con(lb, 1)) ? "#05070d" : "#fff"; };
  const hexOk = h => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h);
  const lang = () => { try { return localStorage.getItem("javeda.lang") || document.documentElement.lang || navigator.language || "en"; } catch(e){ return "en"; } };
  const money = (cents, cur) => { try { return new Intl.NumberFormat(lang(), { style:"currency", currency:(cur || "eur").toUpperCase() }).format(cents / 100); }
    catch(e){ return "€" + (cents / 100).toFixed(2); } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" })[c]);

  const CSS = `
#outs a.jv-own{flex:1 0 100%; max-width:360px; box-sizing:border-box; display:flex; align-items:center; gap:12px; text-align:left;
  padding:8px 16px 8px 8px; border:0; border-radius:6px; letter-spacing:0; text-transform:none; color:var(--jo-ink);
  background:linear-gradient(120deg, var(--jo-a), var(--jo-b)); box-shadow:0 0 0 1px #ffffff26 inset, 0 6px 26px -6px var(--jo-a);
  -webkit-tap-highlight-color:transparent; touch-action:manipulation; user-select:none; -webkit-user-select:none;
  transition:transform .12s ease-out, box-shadow .2s ease-out; animation:jvOwnIn .42s cubic-bezier(.2,.8,.2,1) .25s both}
#outs a.jv-own:active{transform:scale(.97)}
@media (hover:hover) and (pointer:fine){ #outs a.jv-own:hover{box-shadow:0 0 0 1px #ffffff40 inset, 0 8px 34px -4px var(--jo-a)} }
#outs a.jv-own:focus-visible{outline:2px solid #fff; outline-offset:3px}
.jv-own img{width:48px; height:48px; flex:none; border-radius:4px; object-fit:cover; box-shadow:0 2px 10px #0006; background:#0003}
.jv-own .jo-t{display:flex; flex-direction:column; min-width:0; flex:1; line-height:1.1}
.jv-own .jo-k{font:700 11px/1.2 "Barlow Condensed",system-ui,sans-serif; letter-spacing:.16em; text-transform:uppercase; opacity:.82}
.jv-own .jo-n{font:700 19px/1.15 "Barlow Condensed",system-ui,sans-serif; letter-spacing:.04em; text-transform:uppercase;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
.jv-own .jo-s{font:600 12px/1.25 "Barlow Condensed",system-ui,sans-serif; letter-spacing:.04em; opacity:.85}
.jv-own .jo-p{flex:none; font:700 17px/1 "Barlow Condensed",system-ui,sans-serif; letter-spacing:.02em; padding:8px 10px;
  border-radius:4px; background:color-mix(in srgb, var(--jo-ink) 14%, transparent)}
@keyframes jvOwnIn{from{opacity:0; transform:translateY(6px) scale(.98)} to{opacity:1; transform:none}}
@media (prefers-reduced-motion:reduce){ #outs a.jv-own{animation:none; transition:none} }
@media (max-height:520px){ #outs a.jv-own{padding:5px 12px 5px 5px; gap:10px} .jv-own img{width:36px; height:36px} .jv-own .jo-n{font-size:16px}
  .jv-own .jo-k{font-size:10px} .jv-own .jo-s{display:none} }`;

  function add(data){
    const outs = document.getElementById("outs");
    const s = data && data.songs && data.songs[id];
    if (!outs || !s || outs.querySelector(".jv-own")) return;
    if (!s.gift && !(s.sale && s.p > 0)) return;                     // not for sale yet: no button
    const [a, b] = hexOk(s.c && s.c[0]) && hexOk(s.c[1]) ? s.c : ["#f5c518", "#ff9a3c"];
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    const el = document.createElement("a");
    el.className = "jv-own"; el.target = "_blank"; el.rel = "noopener";
    el.href = "/lazyjo/?single=" + encodeURIComponent(id) + "&own=1&src=javeda-own";
    el.style.setProperty("--jo-a", a); el.style.setProperty("--jo-b", b); el.style.setProperty("--jo-ink", ink(a, b));
    const cover = s.cv ? '<img src="' + esc(encodeURI(s.cv)) + '" alt="" decoding="async">' : "";
    el.innerHTML = s.gift
      ? cover + '<span class="jo-t"><span class="jo-k">&#127873; Free gift</span><span class="jo-n" data-i18n-skip>' + esc(s.t) +
        '</span><span class="jo-s">with any song you buy</span></span>'
      : cover + '<span class="jo-t"><span class="jo-k">Own this song</span><span class="jo-n" data-i18n-skip>' + esc(s.t) +
        '</span></span><span class="jo-p" data-i18n-skip>' + esc(money(s.p, data.cur)) + '+</span>';
    outs.insertBefore(el, outs.firstChild);
  }

  let tries = 0;
  const load = () => fetch("/javeda/own-songs.json", { cache:"no-cache" }).then(r => r.ok ? r.json() : null).then(d => {
    if (!d) return;
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", () => add(d)); else add(d);
  }).catch(() => { if (++tries < 3) setTimeout(load, 4000 * tries); });
  load();
})();
