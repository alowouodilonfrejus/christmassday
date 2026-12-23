import { ArrowUp } from "lucide-react";

export function FinalSection() {
  return (
    <section id="final" className="relative flex min-h-svh flex-col items-center justify-end px-5 pb-[7svh] text-center sm:px-8 short:justify-center short:pb-0 short:pl-[42%]">
      <p data-reveal className="max-w-[40ch] text-base leading-relaxed text-balance text-snow [text-shadow:0_0_16px_#050609,0_0_5px_#050609] sm:text-lg">
        Noël est un moment pour aimer, partager et donner.
      </p>
      <h2 data-reveal className="mt-3 text-[clamp(2.25rem,min(6.4vw,10svh),6rem)] leading-[1.02] font-bold tracking-[-0.03em] text-balance text-gold">
        JOYEUX NOËL À TOUS !
      </h2>
      <a data-reveal href="#accueil" className="btn-gold pointer-events-auto mt-6">
        <ArrowUp className="size-4" aria-hidden />
        Revenir à l'accueil
      </a>
    </section>
  );
}
