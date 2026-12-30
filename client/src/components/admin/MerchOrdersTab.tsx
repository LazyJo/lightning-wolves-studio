import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2, RefreshCw, Search, Send, Truck } from "lucide-react";

/** Admin tab: every paid Lightning Wolves Merch order (Stripe) with its Printify state, tracking and the actions Jo needs. */

interface OrderItem { title: string; colour: string | null; size: string | null; qty: number; image: string | null }
interface Order {
  session: string;
  label: string;
  created: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  address: string[];
  country: string | null;
  total: number | null;
  shipping: number | null;
  currency: string;
  items: OrderItem[];
  state: "none" | "creating" | "created" | "held" | "sent" | "failed";
  error: string | null;
  printifyOrder: string | null;
  printifyStatus: string | null;
  tracking: { carrier: string | null; number: string | null; url: string | null }[];
  stripeUrl: string | null;
}

type Filter = "all" | "todo" | "production" | "shipped";

const money = (cents: number | null, cur: string) =>
  cents == null ? "–" : new Intl.NumberFormat(undefined, { style: "currency", currency: cur.toUpperCase() }).format(cents / 100);
const when = (d: string) =>
  new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** what the order needs, in Jo's words */
function status(o: Order): { label: string; cls: string; todo: boolean; group: Filter } {
  const gold = "border-wolf-gold/60 bg-wolf-gold/10 text-wolf-gold";
  const red = "border-red-400/50 bg-red-500/10 text-red-300";
  const quiet = "border-wolf-border text-wolf-muted";
  if (o.state === "failed") return { label: "Failed", cls: red, todo: true, group: "todo" };
  if (o.state === "none") return { label: "Not in Printify yet", cls: red, todo: true, group: "todo" };
  if (o.state === "creating") return { label: "Creating…", cls: quiet, todo: false, group: "todo" };
  if (o.state === "held" || o.state === "created") return { label: "Waiting for you", cls: gold, todo: true, group: "todo" };
  const s = o.printifyStatus || "";
  if (s === "fulfilled") return { label: "Shipped", cls: "border-emerald-400/50 bg-emerald-500/10 text-emerald-300", todo: false, group: "shipped" };
  if (s === "partially-fulfilled") return { label: "Partly shipped", cls: "border-emerald-400/40 text-emerald-300", todo: false, group: "shipped" };
  if (s === "canceled") return { label: "Cancelled", cls: quiet, todo: false, group: "all" };
  if (s === "had-issues" || s === "payment-not-received") return { label: s === "had-issues" ? "Printify: issue" : "Printify: wallet empty", cls: red, todo: true, group: "todo" };
  return { label: "In production", cls: "border-sky-300/50 bg-sky-400/10 text-sky-200", todo: false, group: "production" };
}

export default function MerchOrdersTab({ accessToken }: { accessToken: string | null }) {
  const [data, setData] = useState<{ orders: Order[]; hold: boolean; connected: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ session: string; text: string; bad?: boolean } | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null); setLoading(true);
    try {
      const r = await fetch("/api/merch/admin/orders", { headers: { Authorization: `Bearer ${accessToken}` } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setError(d.error || `Could not load (${r.status})`);
      else setData(d);
    } finally { setLoading(false); }
  }, [accessToken]);
  useEffect(() => { void load(); }, [load]);

  const act = async (o: Order, what: "send" | "retry") => {
    if (what === "send" && !window.confirm(`Send ${o.label} to production? Printify prints and ships it and charges your Printify wallet.`)) return;
    setBusy(o.session); setNote(null);
    try {
      const r = await fetch(`/api/merch/admin/orders/${o.session}/${what}`, { method: "POST", headers: { Authorization: `Bearer ${accessToken}` } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setNote({ session: o.session, text: d.error || `Failed (${r.status})`, bad: true });
      else { setNote({ session: o.session, text: what === "send" ? "Sent to production." : "Done." }); await load(); }
    } finally { setBusy(null); }
  };

  const orders = data?.orders || [];
  const shown = useMemo(() => orders.filter((o) => {
    const st = status(o);
    if (filter === "todo" && !st.todo) return false;
    if (filter === "production" && st.group !== "production") return false;
    if (filter === "shipped" && st.group !== "shipped") return false;
    const t = q.trim().toLowerCase();
    return !t || [o.label, o.email, o.name, o.country, ...o.items.map((i) => i.title)].some((x) => (x || "").toLowerCase().includes(t));
  }), [orders, filter, q]);

  if (error) return <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-5 text-sm text-red-300">{error}</div>;
  if (!data) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-wolf-muted" /></div>;

  const todo = orders.filter((o) => status(o).todo).length;
  const items = orders.reduce((n, o) => n + o.items.reduce((m, i) => m + i.qty, 0), 0);
  const cur = orders[0]?.currency || "eur";
  const revenue = orders.filter((o) => o.printifyStatus !== "canceled").reduce((n, o) => n + (o.total || 0), 0);
  const counts: Record<Filter, number> = {
    all: orders.length,
    todo,
    production: orders.filter((o) => status(o).group === "production").length,
    shipped: orders.filter((o) => status(o).group === "shipped").length,
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Orders", orders.length, `${items} piece${items === 1 ? "" : "s"}`],
          ["Needs you", todo, todo ? "send or fix below" : "all clear"],
          ["Taken in", money(revenue, cur), "incl. shipping + VAT"],
          ["Shipped", counts.shipped, "with tracking"],
        ].map(([label, n, sub]) => (
          <div key={label as string} className={`rounded-2xl border bg-wolf-card p-4 ${label === "Needs you" && todo ? "border-wolf-gold/50" : "border-wolf-border"}`}>
            <p className="text-xs uppercase tracking-wider text-wolf-muted">{label}</p>
            <p className={`mt-1 text-3xl ${label === "Needs you" && todo ? "text-wolf-gold" : "text-white"}`} style={{ fontFamily: "var(--font-display)" }}>{n}</p>
            <p className="text-xs text-wolf-muted">{sub}</p>
          </div>
        ))}
      </div>

      {data.hold && (
        <p className="rounded-xl border border-wolf-gold/40 bg-wolf-gold/5 px-4 py-3 text-sm text-wolf-muted">
          <span className="text-wolf-gold">Hold is on</span> (MERCH_HOLD_ORDERS=1): new orders wait here as Printify drafts until you press
          <span className="text-white"> Send to production</span>. Check the address first.
        </p>
      )}
      {!data.connected && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-300">Printify isn’t connected (PRINTIFY_API_TOKEN missing): product names and Printify status can’t load.</p>
      )}

      <div className="rounded-2xl border border-wolf-border bg-wolf-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg text-white">Merch orders</h3>
            <p className="text-sm text-wolf-muted">Paid in Stripe, printed and shipped by Printify. Newest first.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-wolf-border bg-wolf-surface px-3 py-2 text-sm text-wolf-muted">
              <Search size={14} aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, LW code" className="w-40 bg-transparent text-white outline-none" aria-label="Search orders" />
            </label>
            <button onClick={() => void load()} disabled={loading} className="flex items-center gap-1.5 rounded-lg border border-wolf-border px-3 py-2 text-sm text-wolf-muted hover:text-white disabled:opacity-50" aria-label="Refresh orders">
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden /> Refresh
            </button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders">
          {([["all", "All"], ["todo", "Needs you"], ["production", "In production"], ["shipped", "Shipped"]] as [Filter, string][]).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
              className={`rounded-full border px-3 py-1 text-xs ${filter === k ? "border-white/60 bg-white/10 text-white" : "border-wolf-border text-wolf-muted hover:text-white"}`}>
              {label} <span className="opacity-60">{counts[k]}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <p className="py-10 text-center text-sm text-wolf-muted">
            {orders.length ? "No order matches that." : "No orders yet. The first one shows up here the moment it’s paid."}
          </p>
        ) : (
          <ul className="space-y-3">
            {shown.map((o) => {
              const st = status(o);
              return (
                <li key={o.session} className={`rounded-xl border bg-wolf-surface/60 p-4 ${st.todo ? "border-wolf-gold/30" : "border-wolf-border/70"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm text-white">{o.label}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[11px] ${st.cls}`}>{st.label}</span>
                        <span className="text-xs text-wolf-muted">{when(o.created)}</span>
                      </div>
                      <p className="mt-1 truncate text-sm text-white">
                        {o.name || "–"} <span className="text-wolf-muted">· {o.email || "no email"}{o.country ? ` · ${o.country}` : ""}</span>
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>{money(o.total, o.currency)}</p>
                      {o.shipping != null && <p className="text-xs text-wolf-muted">incl. {money(o.shipping, o.currency)} shipping</p>}
                    </div>
                  </div>

                  <ul className="mt-3 flex flex-wrap gap-2">
                    {o.items.map((i, k) => (
                      <li key={k} className="flex items-center gap-2 rounded-lg border border-wolf-border/60 bg-black/20 py-1 pl-1 pr-3 text-sm">
                        {i.image ? <img src={i.image} alt="" className="h-10 w-10 rounded-md bg-white object-contain" loading="lazy" /> : <span className="h-10 w-10 rounded-md bg-wolf-border/40" />}
                        <span className="text-white">{i.qty} × {i.title}</span>
                        <span className="text-wolf-muted">{[i.colour, i.size].filter(Boolean).join(" · ")}</span>
                      </li>
                    ))}
                  </ul>

                  {o.error && <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-300">{o.error}</p>}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <details className="text-xs text-wolf-muted">
                      <summary className="cursor-pointer select-none hover:text-white">Ship to</summary>
                      <p className="mt-1 leading-relaxed text-white/80">
                        {o.name}<br />{o.address.map((l, k) => <span key={k}>{l}<br /></span>)}{o.phone && <>{o.phone}</>}
                      </p>
                    </details>
                    <div className="flex flex-wrap items-center gap-2">
                      {o.tracking.filter((t) => t.url || t.number).map((t, k) => (
                        <a key={k} href={t.url || undefined} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 rounded-lg border border-emerald-400/40 px-3 py-1.5 text-xs text-emerald-300 hover:bg-emerald-500/10">
                          <Truck size={13} aria-hidden /> {t.carrier || "Track"} {t.number}
                        </a>
                      ))}
                      {o.stripeUrl && (
                        <a href={o.stripeUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-lg border border-wolf-border px-3 py-1.5 text-xs text-wolf-muted hover:text-white">
                          Stripe <ExternalLink size={12} aria-hidden />
                        </a>
                      )}
                      {(o.state === "failed" || o.state === "none") && (
                        <button onClick={() => void act(o, "retry")} disabled={busy === o.session}
                          className="flex items-center gap-1.5 rounded-lg border border-red-400/50 px-3 py-1.5 text-xs text-red-200 hover:bg-red-500/10 disabled:opacity-50">
                          {busy === o.session ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} aria-hidden />} Retry
                        </button>
                      )}
                      {(o.state === "held" || o.state === "created") && (
                        <button onClick={() => void act(o, "send")} disabled={busy === o.session}
                          className="flex items-center gap-1.5 rounded-lg bg-wolf-gold px-3 py-1.5 text-xs font-semibold text-black hover:brightness-110 disabled:opacity-50">
                          {busy === o.session ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} aria-hidden />} Send to production
                        </button>
                      )}
                    </div>
                  </div>
                  {note && note.session === o.session && (
                    <p role="status" className={`mt-2 text-xs ${note.bad ? "text-red-300" : "text-emerald-300"}`}>{note.text}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <PrintersPanel accessToken={accessToken} />
    </div>
  );
}

/* ---------- Printers (2026-12-30): who prints each piece, where, and the other printers Printify has for it ---------- */

interface Money { cents: number; currency: string }
interface PrinterOption { id: number; title: string; country: string | null; city: string | null; madeIn?: string[] | null; eu: boolean; days: string | null; shipBE: Money | null; shipUS: Money | null }
interface PrinterRow {
  id: string; title: string; visible: boolean; region: "US" | "EU" | null; product: string; brandModel: string;
  printer: PrinterOption; costCents: number | null; priceCents: number | null; options: PrinterOption[];
}

/** "made in CN" when Printify's catalogue says where it produces, else the company's address */
const madeIn = (o: { madeIn?: string[] | null; country: string | null; city?: string | null }) =>
  o.madeIn && o.madeIn.length ? `made in ${o.madeIn.join(", ")}${o.country && !o.madeIn.includes(o.country) ? ` (office ${o.country})` : ""}` : [o.city, o.country].filter(Boolean).join(", ") || "location unknown";
const usd = (m: Money | null) => (m ? new Intl.NumberFormat(undefined, { style: "currency", currency: m.currency }).format(m.cents / 100) : "–");

function PrintersPanel({ accessToken }: { accessToken: string | null }) {
  const [rows, setRows] = useState<PrinterRow[] | null>(null);
  const [cur, setCur] = useState("eur");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null); setLoading(true);
    try {
      const r = await fetch("/api/merch/admin/printers", { headers: { Authorization: `Bearer ${accessToken}` } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setError(d.error || `Could not load (${r.status})`);
      else if (!d.connected) setError("Printify isn’t connected (PRINTIFY_API_TOKEN missing).");
      else { setRows(d.products || []); setCur(d.currency || "eur"); }
    } finally { setLoading(false); }
  }, [accessToken]);

  return (
    <div className="rounded-2xl border border-wolf-border bg-wolf-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg text-white">Printers</h3>
          <p className="max-w-2xl text-sm text-wolf-muted">
            Who prints each piece and where. A parcel printed outside the EU pays an EU customs fee and takes longer, so European buyers
            should get a piece printed in Europe: make an <span className="text-white">[EU]</span> copy of it in Printify with a printer that makes it in the EU
            below (same price, colours and sizes) and the shop sends EU orders there by itself.
          </p>
        </div>
        <button onClick={() => void load()} disabled={loading}
          className="flex items-center gap-1.5 rounded-lg border border-wolf-border px-3 py-2 text-sm text-wolf-muted hover:text-white disabled:opacity-50">
          {loading ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <RefreshCw size={14} aria-hidden />} {rows ? "Refresh" : "Check printers"}
        </button>
      </div>
      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-300">{error}</p>}
      {!rows && !error && !loading && <p className="text-sm text-wolf-muted">Press “Check printers” (it asks Printify, takes a few seconds).</p>}
      {rows && rows.length === 0 && <p className="text-sm text-wolf-muted">No products in the Printify store.</p>}
      <FindEu accessToken={accessToken} />
      {rows && rows.length > 0 && (
        <ul className="space-y-3">
          {rows.map((p) => {
            const euHere = p.printer.eu;
            const euOptions = p.options.filter((o) => o.eu);
            return (
              <li key={p.id} className="rounded-xl border border-wolf-border/70 bg-wolf-surface/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-white">{p.title} {!p.visible && <span className="text-xs text-wolf-muted">(hidden)</span>}</p>
                    <p className="text-xs text-wolf-muted">{p.product}{p.brandModel ? ` · ${p.brandModel}` : ""}</p>
                  </div>
                  <div className="text-sm sm:text-right">
                    <p className="text-white">{p.printer.title}</p>
                    <p className="text-xs text-wolf-muted">
                      {madeIn(p.printer)}
                      {p.costCents != null && p.priceCents != null && <> · Printify charges {money(p.costCents, cur)} · you sell at {money(p.priceCents, cur)}</>}
                    </p>
                  </div>
                </div>
                <p className={`mt-2 text-xs ${euHere ? "text-emerald-300" : p.region === "US" ? "text-sky-200" : "text-wolf-gold"}`}>
                  {euHere ? "Prints in the EU: good for European buyers."
                    : p.region === "US" ? "US copy: prints for buyers in the USA and Canada."
                    : euOptions.length ? `Prints outside the EU. ${euOptions.length} printer${euOptions.length === 1 ? "" : "s"} in the EU can make this product (below).`
                    : "Prints outside the EU, and Printify has no EU printer for this exact product: pick a similar product that has one."}
                </p>
                <details className="mt-2 text-xs text-wolf-muted">
                  <summary className="cursor-pointer select-none hover:text-white">All {p.options.length} printers for this product</summary>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left">
                      <thead><tr className="text-wolf-muted"><th className="py-1 pr-3 font-normal">Printer</th><th className="py-1 pr-3 font-normal">Made in</th><th className="py-1 pr-3 font-normal">Makes it in</th><th className="py-1 pr-3 font-normal">Ship to 🇧🇪</th><th className="py-1 font-normal">Ship to 🇺🇸</th></tr></thead>
                      <tbody>
                        {p.options.map((o) => (
                          <tr key={o.id} className={`border-t border-wolf-border/40 ${o.id === p.printer.id ? "text-white" : ""}`}>
                            <td className="py-1 pr-3">{o.title}{o.id === p.printer.id && " ← now"}</td>
                            <td className="py-1 pr-3">{madeIn(o)}{o.eu && " · EU"}</td>
                            <td className="py-1 pr-3">{o.days || "–"}</td>
                            <td className="py-1 pr-3">{usd(o.shipBE)}</td>
                            <td className="py-1">{usd(o.shipUS)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* search Printify's catalogue for products that a printer in the EU makes (default: all-over-print shirts + jerseys) */
interface EuMatch { blueprint: number; title: string; brandModel: string; image: string | null; printers: { id: number; title: string; country: string | null; city: string | null; madeIn?: string[] | null }[] }
function FindEu({ accessToken }: { accessToken: string | null }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ searched: number; matches: EuMatch[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const run = async () => {
    if (!accessToken) return;
    setError(null); setLoading(true);
    try {
      const r = await fetch(`/api/merch/admin/printers/find?q=${encodeURIComponent(q.trim())}`, { headers: { Authorization: `Bearer ${accessToken}` } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setError(d.error || `Could not search (${r.status})`);
      else if (!d.connected) setError("Printify isn’t connected (PRINTIFY_API_TOKEN missing).");
      else setRes(d);
    } finally { setLoading(false); }
  };
  return (
    <div className="mb-5 rounded-xl border border-wolf-border/70 bg-black/20 p-4">
      <p className="text-sm text-white">Find printers in the EU</p>
      <p className="mb-3 text-xs text-wolf-muted">Searches Printify’s catalogue. Empty = all-over-print shirts and jerseys. Or type e.g. “jersey”, “hoodie”, “cap”.</p>
      <form onSubmit={(e) => { e.preventDefault(); void run(); }} className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="all-over-print shirts + jerseys" aria-label="What to search"
          className="min-w-0 flex-1 rounded-lg border border-wolf-border bg-wolf-surface px-3 py-2 text-base text-white outline-none sm:text-sm" />
        <button type="submit" disabled={loading} className="flex items-center gap-1.5 rounded-lg border border-wolf-border px-3 py-2 text-sm text-wolf-muted hover:text-white disabled:opacity-50">
          {loading ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Search size={14} aria-hidden />} Find EU printers
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      {res && (
        <div className="mt-3">
          <p className="text-xs text-wolf-muted">{res.matches.length} of {res.searched} matching products have a printer in the EU.</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {res.matches.map((m) => (
              <li key={m.blueprint} className="flex gap-3 rounded-lg border border-wolf-border/60 bg-wolf-surface/60 p-2">
                {m.image ? <img src={m.image} alt="" loading="lazy" className="h-16 w-16 flex-none rounded-md bg-white object-contain" /> : <span className="h-16 w-16 flex-none rounded-md bg-wolf-border/40" />}
                <div className="min-w-0 text-xs">
                  <p className="text-sm text-white">{m.title}</p>
                  <p className="text-wolf-muted">{m.brandModel} · Printify #{m.blueprint}</p>
                  <p className="mt-1 text-emerald-300">{m.printers.map((p) => `${p.title} (${madeIn(p)})`).join(", ")}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

