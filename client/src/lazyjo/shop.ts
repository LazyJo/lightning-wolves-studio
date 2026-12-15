// Client side of the single-sales flow. The server owns the price list
// (it reads the same singles.json) and talks to Stripe; the browser only
// ever sends a single id + an optional "pay more to support" amount.

export class CheckoutUnavailableError extends Error {}

// Where this visit came from (?src= on the link, kept for the visit): goes with the checkout, so the creator panel
// can show what the links sell ('javeda-own' = JAVEDA's "Own this song" button).
const SRC_KEY = "lj-src";
export function rememberSource(src: string | null): void {
  if (!src || !/^[a-z0-9][a-z0-9_-]{0,23}$/.test(src)) return;
  try {
    sessionStorage.setItem(SRC_KEY, src);
  } catch {
    /* private mode: the purchase just isn't tied to a link */
  }
}
function visitSource(): string | undefined {
  try {
    return sessionStorage.getItem(SRC_KEY) || undefined;
  } catch {
    return undefined;
  }
}

/** JAVEDA's "Own this song" opened this song: counted once per song per visit (never blocks anything). */
export function countOwnTap(singleId: string): void {
  const k = "lj-own-tap:" + singleId;
  try {
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
  } catch {
    /* counted anyway */
  }
  fetch("/api/lazyjo/own-tap", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ singleId }),
    keepalive: true,
  }).catch(() => {});
}

export async function startSingleCheckout(singleId: string, amountCents: number): Promise<void> {
  const res = await fetch("/api/lazyjo/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ singleId, amountCents, src: visitSource() }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 503 || res.status === 404) {
    throw new CheckoutUnavailableError(data.error || "Checkout isn't live yet");
  }
  if (!res.ok || !data.url) throw new Error(data.error || `Checkout failed (${res.status})`);
  window.location.assign(data.url);
}

export interface DownloadResult {
  status: "ready" | "pending";
  title: string;
  singleId?: string;
  /** buyer number in order of first purchase (#1 = first ever) */
  supporterNo?: number | null;
  /** how many different songs this buyer owns */
  records?: number | null;
  /** the buyer's first name from Stripe */
  name?: string | null;
  purchasedAt?: string;
  url?: string;
  email?: string | null;
  message?: string;
  /** opens the buyer's private room on this device (/lazyjo/room/) */
  roomToken?: string | null;
}

export async function fetchDownload(sessionId: string): Promise<DownloadResult> {
  const res = await fetch(`/api/lazyjo/download?session_id=${encodeURIComponent(sessionId)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Couldn't verify purchase (${res.status})`);
  return data as DownloadResult;
}

export type JoinSource = "universe" | "purchase" | "profile" | "card" | "gate";

export class JoinError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Join Lazy Jo's own fan list (double opt-in: a confirmation email follows). */
export async function joinList(input: { name: string; email: string; consent: boolean; source: JoinSource; website?: string }): Promise<"check-email" | "saved"> {
  let res: Response;
  try {
    res = await fetch("/api/lazyjo/fans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new JoinError("No connection right now.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new JoinError(data.error || `Couldn't sign you up (${res.status})`, res.status);
  return data.status === "saved" ? "saved" : "check-email";
}
