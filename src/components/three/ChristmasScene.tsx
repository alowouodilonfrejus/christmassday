import type { RefObject } from "react";
import type { ChristmasEngine } from "../../three/engine";

interface Props {
  containerRef: RefObject<HTMLDivElement | null>;
  engine: ChristmasEngine | null;
  failed: boolean;
  interactive: boolean;
  hint: boolean;
  onStar: () => void;
}

/** Hôte du canvas persistant et bouton accessible posé sur l'étoile. */
export function ChristmasScene({ containerRef, engine, failed, interactive, hint, onStar }: Props) {
  return (
    <div className="fixed inset-x-0 top-0 z-0 h-lvh overflow-hidden bg-night">
      <div ref={containerRef} className="absolute inset-0" />
      {failed && <FallbackTree />}
      {engine && (
        <div ref={(el) => engine.setStarAnchor(el)} className="absolute top-0 left-0">
          <button
            type="button"
            hidden={!interactive}
            aria-label="Toucher l'étoile"
            className="absolute -top-9 -left-9 size-[72px] rounded-full"
            onClick={onStar}
            onPointerEnter={() => engine.setStarHover(true)}
            onPointerLeave={() => engine.setStarHover(false)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && engine.setStarHover(true)}
            onBlur={() => engine.setStarHover(false)}
          >
            {hint && <span aria-hidden className="star-ping absolute inset-0 rounded-full border border-gold" />}
          </button>
        </div>
      )}
    </div>
  );
}

/** Repli sans WebGL : un sapin dessiné, par étages. */
function FallbackTree() {
  const tiers = [0, 1, 2, 3, 4, 5];
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_80%,#1b2b5c_0%,#080d1c_45%,#050609_80%)]">
      <svg viewBox="0 0 400 560" className="h-[72%] max-w-[80%] opacity-80" role="img" aria-label="Sapin de Noël décoré, surmonté d'une étoile dorée">
        <ellipse cx="200" cy="520" rx="190" ry="22" fill="#ffd88a" opacity=".16" />
        <rect x="184" y="440" width="32" height="84" rx="5" fill="#5b3a20" />
        {tiers.map((i) => {
          const w = 168 - i * 25;
          const y = 460 - i * 66;
          return (
            <g key={i}>
              <path d={`M200 ${y - 118} C ${200 + w * 0.35} ${y - 50}, ${200 + w * 0.8} ${y - 18}, ${200 + w} ${y} Q 200 ${y + 26} ${200 - w} ${y} C ${200 - w * 0.8} ${y - 18}, ${200 - w * 0.35} ${y - 50}, 200 ${y - 118}Z`} fill={i % 2 ? "#0a8a4f" : "#087a45"} stroke="#04331f" strokeWidth="2" />
              <path d={`M${200 - w * 0.82} ${y - 14} Q 200 ${y + 16} ${200 + w * 0.82} ${y - 14}`} fill="none" stroke="#ffd88a" strokeWidth="3" strokeDasharray="1 11" strokeLinecap="round" />
              <circle cx={200 - w * 0.5} cy={y + 6} r="8" fill="#c52b3a" />
              <circle cx={200 + w * 0.42} cy={y + 8} r="8" fill="#ffd88a" />
            </g>
          );
        })}
        <path d="M200 -4l9.500 21 23 2.300-17.300 15.300 5 22.500L200 45l-20.200 12.100 5-22.500L167.500 19.300l23-2.300z" fill="#ffd88a" />
      </svg>
    </div>
  );
}
