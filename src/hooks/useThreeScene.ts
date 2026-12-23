import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { ChristmasEngine } from "../three/engine";

/** Crée la scène une seule fois et la garde vivante pendant toute la visite. */
export function useThreeScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<ChristmasEngine | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let instance: ChristmasEngine;
    try {
      instance = new ChristmasEngine(container);
    } catch (error) {
      console.warn("WebGL indisponible, affichage de la version illustrée.", error);
      container.replaceChildren();
      setFailed(true);
      return;
    }
    setEngine(instance);
    if (import.meta.env.DEV) Object.assign(window, { __engine: instance, __gsap: gsap });
    return () => {
      instance.dispose();
      setEngine(null);
    };
  }, []);

  return { containerRef, engine, failed };
}
