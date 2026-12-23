import { Gift, Heart, Sparkle, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { MOOD_COLORS } from "../../three/engine";
import type { MoodId } from "../../types/christmas";

const VALUES: { id: MoodId; icon: LucideIcon; title: string; text: string }[] = [
  { id: "amour", icon: Heart, title: "L'amour", text: "Un mot, un regard, une main tendue. Tout commence là." },
  { id: "famille", icon: Users, title: "La famille", text: "Celle qui nous a vus grandir, et celle que l'on se choisit." },
  { id: "partage", icon: Gift, title: "Le partage", text: "Une place de plus à table, et la joie se multiplie." },
  { id: "espoir", icon: Sparkle, title: "L'espoir", text: "Une seule étoile suffit à éclairer la plus longue nuit." },
];

export function MagicSection({ onMood }: { onMood: (mood: MoodId | null) => void }) {
  const [hovered, setHovered] = useState<MoodId | null>(null);
  const [pinned, setPinned] = useState<MoodId | null>(null);
  const active = hovered ?? pinned;

  useEffect(() => onMood(active), [active, onMood]);

  return (
    <section id="magie" className="relative flex min-h-svh items-center pt-[44svh] pb-24 wide:py-28 wide:px-[clamp(1.5rem,5vw,6rem)]">
      <div className="w-full px-5 bg-linear-to-b from-transparent via-night/85 via-[7rem] to-night/85 pt-14 pb-16 wide:bg-none wide:py-0 sm:px-8 wide:ml-auto wide:w-[54%] wide:px-0">
        <h2 data-reveal className="text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.04] font-semibold tracking-[-0.03em] text-balance">
          La magie de Noël
        </h2>
        <p data-reveal className="mt-4 max-w-[44ch] text-base leading-relaxed text-mist sm:text-lg">
          Quatre valeurs, quatre lumières. Choisissez-en une et regardez le sapin changer de couleur.
        </p>
        <ul className="mt-9 grid gap-3 sm:grid-cols-2 sm:gap-4">
          {VALUES.map(({ id, icon: Icon, title, text }) => {
            const on = active === id;
            return (
              <li key={id} data-reveal>
                <button
                  type="button"
                  aria-pressed={pinned === id}
                  onClick={() => setPinned(pinned === id ? null : id)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(id)}
                  onPointerLeave={() => setHovered(null)}
                  style={{ "--c": MOOD_COLORS[id] } as CSSProperties}
                  className={`glass group pointer-events-auto relative flex h-full w-full items-start gap-5 overflow-hidden rounded-2xl p-6 text-left transition-[border-color,background-color] duration-500 sm:min-h-56 sm:flex-col sm:justify-between sm:gap-8 ${
                    on ? "border-(--c)!" : ""
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-0 bg-[radial-gradient(circle_at_12%_0%,var(--c),transparent_62%)] transition-opacity duration-500 ${on ? "opacity-25" : "opacity-0"}`}
                  />
                  <Icon
                    aria-hidden
                    strokeWidth={1.4}
                    className={`relative size-9 shrink-0 text-(--c) transition-transform duration-500 ease-out ${on ? "scale-115 -rotate-6" : ""}`}
                  />
                  <span className="relative block">
                    <span className="block text-xl font-semibold tracking-[-0.01em]">{title}</span>
                    <span className="mt-2 block text-[0.9375rem] leading-relaxed text-mist">{text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
