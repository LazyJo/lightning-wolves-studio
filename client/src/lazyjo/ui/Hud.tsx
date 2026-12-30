import type { MutableRefObject } from "react";
import { Bell, ChevronsUp, ListMusic, Sparkles, Volume2, VolumeX } from "lucide-react";
import type { Single } from "../catalog";
import { formatPrice, releaseLabel } from "../catalog";

interface Props {
  soundOn: boolean;
  onToggleSound(): void;
  onOpenList(): void;
  onOpenNearest(): void;
  onBeam(): void;
  onJoin(): void;
  ufoHover: boolean;
  javedaHover: boolean;
  onJaveda(): void;
  galaxyHover: boolean;
  onGalaxy(): void;
  hovered: Single | null;
  nearest: Single | null;
  showHint: boolean;
  noWebgl: boolean;
  telemetryRef: MutableRefObject<{ speed: HTMLElement | null; dist: HTMLElement | null }>;
}

export default function Hud({
  soundOn,
  onToggleSound,
  onOpenList,
  onOpenNearest,
  onBeam,
  onJoin,
  ufoHover,
  javedaHover,
  onJaveda,
  galaxyHover,
  onGalaxy,
  hovered,
  nearest,
  showHint,
  noWebgl,
  telemetryRef,
}: Props) {
  const focus = hovered || nearest;
  return (
    <div className="lj-hud">
      <header className="lj-hud-top">
        <a className="lj-wordmark" href="/" aria-label="Lightning Wolves home">
          <span className="lj-wordmark-name">Lazy Jo&rsquo;s</span>
          <span className="lj-wordmark-sub">Universe</span>
        </a>
        <div className="lj-hud-actions">
          <button className="lj-chip" onClick={onJoin} aria-label="Join Lazy Jo's list">
            <Bell size={16} aria-hidden /> <span className="lj-hide-sm">Join</span>
          </button>
          {!noWebgl && (
            <button className="lj-chip" onClick={onBeam} aria-label="Beam me a random song">
              <Sparkles size={16} aria-hidden /> <span className="lj-hide-sm">Beam me a song</span>
            </button>
          )}
          <button className="lj-chip" onClick={onOpenList} aria-label="Open singles list">
            <ListMusic size={16} aria-hidden /> <span className="lj-hide-sm">Singles</span>
          </button>
          <button
            className={`lj-chip lj-icon ${soundOn ? "is-on" : ""}`}
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Mute ambient sound" : "Turn on ambient sound"}
          >
            {soundOn ? <Volume2 size={16} aria-hidden /> : <VolumeX size={16} aria-hidden />}
          </button>
        </div>
      </header>

      {!noWebgl && (
        <>
          <div className="lj-telemetry" aria-hidden>
            <div>
              <span className="lj-tel-label">Velocity</span>
              <span className="lj-tel-value">
                <span ref={(el) => { telemetryRef.current.speed = el; }}>0.00</span>c
              </span>
            </div>
            <div>
              <span className="lj-tel-label">Distance</span>
              <span className="lj-tel-value">
                <span ref={(el) => { telemetryRef.current.dist = el; }}>0.0</span> ly
              </span>
            </div>
          </div>

          <div className={`lj-target ${focus || ufoHover || javedaHover || galaxyHover ? "is-visible" : ""}`} aria-live="polite">
            {galaxyHover ? (
              <button className="lj-target-inner lj-target-javeda" onClick={onGalaxy} tabIndex={-1}>
                <span className="lj-target-label">Click the galaxy</span>
                <span className="lj-target-title">Lazy Jo</span>
                <span className="lj-target-meta">the story, the co-signs, the merch</span>
              </button>
            ) : javedaHover ? (
              <button className="lj-target-inner lj-target-javeda" onClick={onJaveda} tabIndex={-1}>
                <span className="lj-target-label">Click to travel</span>
                <span className="lj-target-title">JAVEDA</span>
                <span className="lj-target-meta">Lazy Jo's playable album · 28 songs, 28 levels</span>
              </button>
            ) : ufoHover ? (
              <button className="lj-target-inner" onClick={onBeam} tabIndex={-1}>
                <span className="lj-target-label">Click the UFO</span>
                <span className="lj-target-title">Beam me a song</span>
                <span className="lj-target-meta">a random single, straight to you</span>
              </button>
            ) : focus && (
              <button className="lj-target-inner" onClick={onOpenNearest} tabIndex={hovered ? -1 : 0}>
                <span className="lj-target-label">{hovered ? "Click to open" : "Approaching"}</span>
                <span className="lj-target-title">{focus.title}</span>
                <span className="lj-target-meta">
                  {focus.track ? `Track ${String(focus.track).padStart(2, "0")}` : releaseLabel(focus)} · {focus.gift ? "free gift" : focus.forSale ? `from ${formatPrice(focus.priceCents)}` : "unavailable"}
                </span>
              </button>
            )}
          </div>

          <div className={`lj-hint ${showHint ? "is-visible" : ""}`} aria-hidden={!showHint}>
            <ChevronsUp size={20} className="lj-hint-icon" aria-hidden />
            <span className="lj-hide-touch">Scroll to fly · ↑ ↓ keys · Enter to open</span>
            <span className="lj-show-touch">Swipe up to fly · tap a cover</span>
          </div>
        </>
      )}
    </div>
  );
}
