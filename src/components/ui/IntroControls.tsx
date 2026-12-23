import { Bell, SkipForward, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import type { ChristmasIntro } from "../../hooks/useChristmasIntro";

function Act({ show, className, children }: { show: boolean; className: string; children: ReactNode }) {
  return (
    <div
      inert={!show}
      className={`absolute transition-[opacity,translate,filter] duration-1000 ease-out ${
        show ? "translate-y-0 opacity-100 blur-none" : "translate-y-3 opacity-0 blur-sm duration-700"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** Textes et commandes affichés pendant l'introduction. */
export function IntroControls({ intro }: { intro: ChristmasIntro }) {
  const { phase, ring, skip, discover } = intro;
  const running = phase !== "done";
  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 transition-opacity duration-700 ${running ? "opacity-100" : "opacity-0"}`}
      inert={!running}
    >
      <Act show={phase === "silence"} className="inset-0 grid place-items-center px-6">
        <p className="max-w-[20ch] text-center text-[clamp(1.5rem,3.4vw,3rem)] leading-tight font-light text-balance">
          Quelque chose de magique se prépare...
        </p>
      </Act>

      <Act show={phase === "bell"} className="inset-x-0 bottom-[9svh] flex flex-col items-center gap-2 px-6">
        <button type="button" className="btn-gold pointer-events-auto" onClick={() => void ring(true)}>
          <Bell className="size-4" aria-hidden />
          Faire sonner la cloche
        </button>
        <button type="button" className="btn-quiet pointer-events-auto text-mist" onClick={() => void ring(false)}>
          Continuer sans le son
        </button>
      </Act>

      <Act show={phase === "merry"} className="inset-0">
        <h2 className="absolute inset-x-0 bottom-[calc(8svh+8.5rem)] flex justify-center gap-[0.3em] text-[11vw] leading-none font-bold tracking-[-0.02em] wide:top-[36%] wide:bottom-auto wide:grid wide:grid-cols-[1fr_30vw_1fr] wide:gap-0 wide:text-[6.3vw]">
          <span className="wide:text-right">JOYEUX</span>
          <span className="text-gold wide:col-start-3">NOËL</span>
        </h2>
        <div className="absolute inset-x-0 bottom-[5svh] flex flex-col items-center gap-5 px-6 wide:bottom-[4svh] wide:gap-4">
          <p className="text-center text-base text-balance text-snow [text-shadow:0_0_14px_#050609,0_0_4px_#050609] wide:text-lg">
            Que la magie de Noël illumine ton monde.
          </p>
          <button type="button" className="btn-gold pointer-events-auto" onClick={discover}>
            <Sparkles className="size-4" aria-hidden />
            DÉCOUVRIR LA MAGIE
          </button>
        </div>
      </Act>

      <Act show={running && phase !== "merry"} className="top-3 right-3 sm:top-5 sm:right-6">
        <button type="button" className="btn-quiet pointer-events-auto text-mist hover:text-snow" onClick={skip}>
          Passer l'introduction
          <SkipForward className="size-4" aria-hidden />
        </button>
      </Act>
    </div>
  );
}
