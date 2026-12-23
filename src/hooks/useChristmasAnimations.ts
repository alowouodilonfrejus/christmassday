import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";
import type { ChristmasEngine } from "../three/engine";

gsap.registerPlugin(ScrollTrigger);

const SECTIONS = ["magie", "voeux", "final"];

/** Relie le défilement à la caméra et révèle les contenus en douceur. */
export function useChristmasAnimations(engine: ChristmasEngine | null, ready: boolean, onFinal: () => void) {
  useEffect(() => {
    const ctx = gsap.context(() => {
      SECTIONS.forEach((id, i) => {
        ScrollTrigger.create({
          trigger: `#${id}`,
          start: "top bottom",
          end: "top top",
          onUpdate: (self) => {
            if (self.progress > 0 || i === 0) engine?.setScroll(i + self.progress);
          },
          onLeaveBack: () => engine?.setScroll(i),
        });
      });
      ScrollTrigger.create({ trigger: "#final", start: "top 45%", onEnter: onFinal, onEnterBack: onFinal });
      gsap.to("#progression", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
      });
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set("[data-reveal]", { opacity: 0 });
        ScrollTrigger.batch("[data-reveal]", {
          start: "top 92%",
          once: true,
          onEnter: (els) =>
            gsap.fromTo(els, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.09, ease: "power3.out", clearProps: "transform" }),
        });
      }
    });
    const refresh = () => ScrollTrigger.refresh();
    void document.fonts?.ready.then(refresh);
    const observer = new ResizeObserver(refresh);
    const main = document.querySelector("main");
    if (main) observer.observe(main);
    return () => {
      observer.disconnect();
      ctx.revert();
    };
  }, [engine, onFinal]);

  // Le défilement se débloque à la fin de l'introduction : la hauteur utile change.
  useEffect(() => {
    if (!ready) return;
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [engine, ready]);
}
