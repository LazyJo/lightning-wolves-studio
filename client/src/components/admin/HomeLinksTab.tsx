import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

/** Admin tab: which links bring people to the homepage (?src=ig-bio and the like; supabase-home-links.sql). */

interface LinkRow { src: string; people: number; clicks: number; week: number; jo_people: number; first_day: string; last_day: string }
interface Stats { since?: string | null; links: LinkRow[]; setup?: boolean }

const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
// friendly names for the tags Jo uses; any other tag shows as it is
const NAMES: Record<string, string> = { "ig-bio": "Instagram bio", ig: "Instagram", "ig-story": "Instagram story", tiktok: "TikTok", yt: "YouTube", discord: "Discord", komi: "komi page", lazyjomusic: "lazyjomusic.com", "lazyjo-music": "lazyjo.music" };

export default function HomeLinksTab({ accessToken }: { accessToken: string | null }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // this device is Lazy Jo's: his own visits by a link never count (home/visits.ts)
  useEffect(() => { try { localStorage.setItem("lw-home-creator", "1"); } catch { /* private mode */ } }, []);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setBusy(true); setError(null);
    const r = await fetch("/api/home/admin/links", { headers: { Authorization: `Bearer ${accessToken}` } }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) setError(d.error || `Could not load${r ? ` (${r.status})` : ""}`);
    else setStats(d as Stats);
    setBusy(false);
  }, [accessToken]);
  useEffect(() => { void load(); }, [load]);

  if (error) return <p className="rounded-lg border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>;
  if (!stats) return <div className="flex justify-center p-10 text-white/50"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Homepage links</h2>
          <p className="mt-1 max-w-2xl text-sm text-white/60">
            Put <code className="rounded bg-white/10 px-1">&amp;src=name</code> at the end of a homepage link and it's counted here:
            <span className="text-white/80"> lightningwolves.studio/?a=lazy-jo&amp;src=ig-bio</span>. People = devices that came by that link
            (each once), Opens = every time it was opened. Only the link is counted, never who. Your own devices don't count.
          </p>
        </div>
        <button onClick={() => void load()} disabled={busy}
          className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 disabled:opacity-50">
          <RefreshCw size={13} className={busy ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {stats.setup ? (
        <p className="rounded-lg border border-wolf-gold/40 bg-wolf-gold/10 p-4 text-sm text-wolf-gold">
          One step left: run <code>supabase-home-links.sql</code> once in the Supabase SQL editor. Counting starts right after.
        </p>
      ) : stats.links.length === 0 ? (
        <p className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-white/60">
          Nobody has come by a link yet. Counting is on: the first visit by your Instagram bio link shows up here.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-white/[0.04] text-left text-xs uppercase tracking-wide text-white/50">
              <tr>
                <th className="px-4 py-2.5">Link</th>
                <th className="px-4 py-2.5 text-right">People</th>
                <th className="px-4 py-2.5 text-right">Last 7 days</th>
                <th className="px-4 py-2.5 text-right">Opens</th>
                <th className="px-4 py-2.5 text-right">On your page</th>
                <th className="px-4 py-2.5">Since</th>
              </tr>
            </thead>
            <tbody>
              {stats.links.map((l) => (
                <tr key={l.src} className="border-t border-white/5">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-white">{NAMES[l.src] || l.src}</div>
                    <div className="text-xs text-white/40">src={l.src}</div>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-wolf-gold">{l.people.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right text-white/80">{l.week.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right text-white/60">{l.clicks.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right text-white/60">{l.jo_people.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-white/50">{fmt(l.first_day)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
