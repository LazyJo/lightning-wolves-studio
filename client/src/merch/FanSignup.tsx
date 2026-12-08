import { useState } from "react";
import { t } from "./i18n";

/* The merch shop's sign-ups (Jo 2026-12-01): never a gate, only where the fan gets something back -
   a locked wolf ("tell me when Zirka drops"), the thank-you after an order, and the bottom of a world.
   They all join the same fan list as Lazy Jo's Universe (POST /api/lazyjo/fans: double opt-in, one-click
   unsubscribe); `wolf` also puts them on that wolf's waiting list (merch_waitlist). */

/** keep identical to MERCH_CONSENT_TEXT in server.js (it's stored with every sign-up) */
export const MERCH_CONSENT_TEXT = "Yes, send me news from Lightning Wolves and Lazy Jo: new merch drops, music and shows. I can unsubscribe anytime.";
export type FanSource = "merch-wolf" | "merch-thanks" | "merch-drop";

const get = (k: string) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
/** this device already joined (here, in the Universe or by buying a record) - the shared `lj-fan` flag */
export const isFan = () => get("lj-fan") === "1";
const markFan = (email: string) => { try { localStorage.setItem("lj-fan", "1"); localStorage.setItem("lj-fan-email", email.trim().toLowerCase()); } catch { /* private mode */ } };

export default function FanSignup({ source, wolf, title, line, button = "Notify me", email: prefill, compact }: {
  source: FanSource; wolf?: string; title: string; line?: string; button?: string; email?: string | null; compact?: boolean;
}) {
  const [email, setEmail] = useState(() => prefill || get("lj-fan-email"));
  const [ok, setOk] = useState(false), [bot, setBot] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle"), [err, setErr] = useState("");
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) { setState("error"); setErr(t("Tick the box so we can email you.")); return; }
    setState("sending"); setErr("");
    try {
      const r = await fetch("/api/lazyjo/fans", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent: true, source, wolf, website: bot }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || t("Couldn’t sign you up. Try again in a minute."));
      markFan(email); setState("done");
    } catch (x) { setState("error"); setErr(x instanceof Error ? x.message : t("Couldn’t sign you up.")); }
  };
  if (state === "done") return (
    <div className={"mr-fan is-done" + (compact ? " is-compact" : "")} role="status">
      <p className="mr-fan-title">{t("You’re on the list")}</p>
      <p className="mr-fan-line">{t("Check your inbox and tap the link to confirm. Already on the list? Then you’re set.")}</p>
    </div>
  );
  return (
    <form className={"mr-fan" + (compact ? " is-compact" : "")} onSubmit={send} noValidate>
      <p className="mr-fan-title">{title}</p>
      {line && <p className="mr-fan-line">{line}</p>}
      <div className="mr-fan-row">
        <input type="email" size={1} inputMode="email" autoComplete="email" required placeholder={t("Your email")} aria-label={t("Your email")}
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" disabled={state === "sending"}>{state === "sending" ? "…" : button}</button>
      </div>
      <label className="mr-fan-ok"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>{t(MERCH_CONSENT_TEXT)}{compact && <> <a href="/lazyjo/privacy.html" target="_blank" rel="noopener">{t("Privacy")}</a></>}</span></label>
      <input className="mr-fan-bot" tabIndex={-1} autoComplete="off" aria-hidden="true" value={bot} onChange={(e) => setBot(e.target.value)} name="website" />
      {state === "error" && <p className="mr-fan-err" role="alert">{err}</p>}
      {!compact && <p className="mr-fan-fine"><a href="/lazyjo/privacy.html" target="_blank" rel="noopener">{t("Privacy")}</a> · {t("one email to confirm, unsubscribe in one click")}</p>}
    </form>
  );
}
