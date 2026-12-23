import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ChristmasEngine } from "../../three/engine";
import { ChristmasCountdown } from "../ui/ChristmasCountdown";

interface Props {
  engine: ChristmasEngine | null;
  visible: boolean;
}

export function HeroSection({ engine, visible }: Props) {
  const zone = useRef<HTMLDivElement>(null);

  // L'espace laissé libre par la mise en page devient le cadre du sapin.
  useEffect(() => {
    const el = zone.current;
    if (!el || !engine) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const y = window.scrollY;
      engine.setHeroRect({ left: r.left, right: r.right, top: r.top + y, bottom: r.bottom + y });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [engine]);

  const fade = `transition-[opacity,translate] duration-1000 ease-out ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`;

  return (
    <section
      id="accueil"
      inert={!visible}
      className="relative flex min-h-svh flex-col px-5 pt-16 pb-5 sm:px-8 wide:grid wide:h-svh wide:min-h-[340px] wide:grid-cols-[minmax(0,1fr)_minmax(0,34vw)_minmax(0,1fr)] wide:items-center wide:px-[clamp(1.5rem,4vw,5rem)] wide:pt-[72px] wide:pb-6"
    >
      <div ref={zone} aria-hidden className="-mx-5 min-h-[44svh] flex-1 sm:-mx-8 wide:order-2 wide:mx-0 wide:h-full wide:min-h-0" />

      <div className={`${fade} [text-shadow:0_0_18px_#050609] wide:order-1`}>
        <h1 className="max-w-[15ch] text-[clamp(1.75rem,7.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-balance wide:text-[clamp(1.5rem,3.5vw,4rem)]">
          Un univers de magie vous attend.
        </h1>
        <p className="mt-3 max-w-[34ch] text-[0.9375rem] leading-relaxed text-mist wide:mt-5 wide:text-[clamp(0.875rem,1.2vw,1.125rem)]">
          Cette année, Noël prend une nouvelle dimension.
        </p>
        <a href="#magie" className="btn-gold pointer-events-auto mt-6 hidden [text-shadow:none] wide:mt-8 wide:inline-flex">
          Explorer l'univers
        </a>
      </div>

      <div className={`${fade} mt-5 delay-150 [text-shadow:0_0_14px_#050609,0_0_4px_#050609] wide:order-3 wide:mt-0 wide:justify-self-end`}>
        <ChristmasCountdown />
        <a href="#magie" className="btn-gold pointer-events-auto mt-5 w-full [text-shadow:none] wide:hidden">
          Explorer l'univers
        </a>
      </div>

      <a
        href="#magie"
        aria-label="Défiler vers la suite"
        className={`${fade} pointer-events-auto absolute right-[clamp(1.5rem,4vw,5rem)] bottom-5 hidden size-11 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-snow wide:grid`}
      >
        <ChevronDown className="size-5 motion-safe:animate-bounce" aria-hidden />
      </a>
    </section>
  );
}
