import { Menu, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { SoundManager } from "../../hooks/useSoundManager";
import { SoundControl } from "../ui/SoundControl";
import { StarMark } from "../ui/StarMark";

const LINKS = [
  { href: "#accueil", label: "Accueil" },
  { href: "#magie", label: "La magie de Noël" },
  { href: "#voeux", label: "Mes vœux" },
];

interface Props {
  visible: boolean;
  sound: SoundManager;
  /** Absent quand la 3D n'est pas disponible. */
  onReplay?: () => void;
}

export function AppHeader({ visible, sound, onReplay }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const replay = () => {
    setOpen(false);
    onReplay?.();
  };

  return (
    <header
      inert={!visible}
      className={`fixed inset-x-0 top-0 z-30 transition-opacity duration-1000 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      <div
        className={`transition-colors duration-500 ${scrolled || open ? "bg-night/80 backdrop-blur-xl" : "bg-transparent"}`}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-6 px-5 sm:px-8 lg:h-[72px]">
          <a href="#accueil" className="flex items-center gap-2.5 text-[0.8125rem] font-semibold tracking-[0.08em] whitespace-nowrap">
            <StarMark className="size-5 text-gold" />
            CHRISTMAS GALAXY
          </a>
          <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="btn-quiet text-mist hover:text-snow">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-1 lg:flex">
            <SoundControl sound={sound} />
            {onReplay && (<button type="button" className="btn-quiet" onClick={replay}>
              <RotateCcw className="size-4" aria-hidden />
              Revoir l'intro
            </button>)}
          </div>
          <button
            type="button"
            className="-mr-2 grid size-11 place-items-center rounded-full lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
        {open && (
          <nav id="menu-mobile" aria-label="Menu" className="rise-in border-t border-white/10 px-5 pt-3 pb-6 lg:hidden">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 text-xl font-medium">
                {l.label}
              </a>
            ))}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
              <SoundControl sound={sound} />
              {onReplay && (<button type="button" className="btn-quiet" onClick={replay}>
                <RotateCcw className="size-4" aria-hidden />
                Revoir l'intro
              </button>)}
            </div>
          </nav>
        )}
      </div>
      <div id="progression" aria-hidden className="h-px origin-left scale-x-0 bg-gold" />
    </header>
  );
}
