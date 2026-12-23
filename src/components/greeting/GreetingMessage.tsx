import { useEffect, useRef } from "react";
import { Star, ArrowRight, Heart } from "lucide-react";
import gsap from "gsap";

interface GreetingMessageProps {
  greeting: {
    senderName: string;
    recipientName: string;
    message: string;
  };
  onDiscoverGalaxy: () => void;
}

/**
 * Révélation du message personnalisé avec animations typographiques.
 * Univers Christmas Galaxy : nébuleuse, étoiles, décorations de Noël.
 */
export function GreetingMessage({
  greeting,
  onDiscoverGalaxy,
}: GreetingMessageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const senderRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const tl = gsap.timeline();

    tl.from(titleRef.current, {
      y: 30,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out",
    })
      .from(
        messageRef.current,
        {
          y: 30,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
        },
        "-=0.4",
      )
      .from(senderRef.current, {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
      }, "-=0.4");

    return () => {
      tl.kill();
    };
  }, []);

  return (
    <section className="relative min-h-[60svh] px-6 py-12 sm:px-8 lg:px-12 z-10 max-w-2xl mx-auto">
      {/* Fond nébuleuse léger */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-rose-500/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-[100px]" />
        <div className="absolute top-1/3 left-1/3 w-72 h-72 bg-emerald-500/10 rounded-full blur-[80px]" />
      </div>

      {/* Étoiles décoratives flottantes */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none select-none">
        <div className="absolute top-1/6 left-1/12 text-rose-400/30 text-[4rem] font-bold" style={{ animation: "float 6s ease-in-out infinite" }}>❄</div>
        <div className="absolute bottom-1/6 right-1/12 text-amber-400/25 text-[3.5rem] font-bold" style={{ animation: "float 5s ease-in-out infinite reverse", animationDelay: "1s" }}>★</div>
        <div className="absolute top-1/3 right-1/5 text-emerald-400/20 text-[3rem] font-bold" style={{ animation: "float 7s ease-in-out infinite", animationDelay: "2s" }}>✨</div>
        <div className="absolute top-2/5 left-1/5 text-rose-300/15 text-[2.5rem] font-bold" style={{ animation: "float 4s ease-in-out infinite", animationDelay: "3s" }}>🎄</div>
      </div>

      <div className="text-center space-y-8">
        <div className="inline-flex items-center gap-2 mb-8">
          <Star className="size-5 text-rose-400 animate-bounce drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]" />
          <span className="text-rose-300 text-xs font-semibold tracking-widest uppercase drop-shadow-[0_0_6px_rgba(0,0,0,0.8)]">
            joyeux noël
          </span>
          <Star
            className="size-5 text-rose-400 animate-bounce drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]"
            style={{ animationDelay: "0.2s" }}
          />
        </div>

        <h1
          ref={titleRef}
          className="text-[clamp(1.75rem,6vw,2.75rem)] font-bold text-white tracking-tight leading-tight mb-6 drop-shadow-[0_0_14px_rgba(0,0,0,0.9)]"
        >
          Joyeux Noël,{" "}
          <span className="text-rose-400 drop-shadow-[0_0_10px_rgba(236,72,153,0.5)]">
            {greeting.recipientName}
          </span>
          !
        </h1>

        {/* Carte du message */}
        <div
          ref={messageRef}
          className="relative rounded-3xl bg-white/6 border border-white/10 p-8 sm:p-12 shadow-2xl backdrop-blur-md overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-rose-500/8 via-amber-500/5 to-transparent pointer-events-none" />
          <p className="text-white text-lg sm:text-xl leading-relaxed italic relative z-10 drop-shadow-[0_0_8px_rgba(0,0,0,0.8)]">
            {greeting.message}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
          <p ref={senderRef} className="text-slate-300 text-sm font-medium text-right sm:text-right">
            Avec toute mon affection,<br />
            <span className="text-white font-semibold block drop-shadow-[0_0_8px_rgba(0,0,0,0.8)]">
              {greeting.senderName}
            </span>
          </p>
          <Heart className="size-5 text-rose-400 self-end sm:self-start mt-2 sm:mt-0 drop-shadow-[0_0_8px_rgba(236,72,153,0.5)]" />
        </div>
      </div>

      <div className="mt-12 text-center">
        <button
          onClick={onDiscoverGalaxy}
          className="inline-flex items-center gap-2 btn-gold px-9 py-4 rounded-xl font-semibold text-[#1b1204] tracking-wider shadow-[0_0_35px_rgba(255,216,138,0.5)] hover:shadow-[0_0_50px_rgba(255,216,138,0.7)] hover:scale-[1.02] transition-all"
        >
          Découvrir CHRISTMAS GALAXY <ArrowRight className="size-4" />
        </button>
        <p className="mt-5 text-xs text-slate-400 drop-shadow-[0_0_6px_rgba(0,0,0,0.8)]">
          Tu pourras revenir à ce message à tout moment via ce lien.
        </p>
      </div>
    </section>
  );
}
