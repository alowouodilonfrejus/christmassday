import gsap from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";
import { soundEngine } from "../audio/soundEngine";
import type { ChristmasEngine } from "../three/engine";
import { createBirth, createPrologue, createShortcut, type IntroHooks } from "../three/introTimeline";
import type { IntroPhase } from "../types/christmas";
import type { SoundManager } from "./useSoundManager";

const KEY = "christmas-galaxy:intro-vue";
/** Sans action du visiteur, la cloche sonne d'elle-même, en silence. */
const AUTO_RING_SECONDS = 8;

const wasSeen = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* sans stockage, l'introduction sera simplement rejouée */
  }
};

/** Une seule timeline active à la fois ; la scène 3D n'est jamais recréée. */
export function useChristmasIntro(engine: ChristmasEngine | null, sound: SoundManager) {
  const [phase, setPhase] = useState<IntroPhase>("loading");
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const autoRing = useRef<gsap.core.Tween | null>(null);
  const encore = useRef<gsap.core.Tween | null>(null);
  const { enable } = sound;

  const stop = useCallback(() => {
    timeline.current?.kill();
    autoRing.current?.kill();
    encore.current?.kill();
    timeline.current = autoRing.current = encore.current = null;
    if (engine) engine.events.onBell = undefined;
  }, [engine]);

  const settle = useCallback(() => {
    if (!engine) return;
    engine.introZone = null;
    engine.interactive = true;
    markSeen();
    setPhase("done");
    soundEngine.startMusic();
  }, [engine]);

  const hooks = useCallback(
    (target: ChristmasEngine): IntroHooks => ({
      onPhase: (next) => {
        setPhase(next);
        if (next === "merry") {
          markSeen();
          const again = () => {
            target.launchFireworks(2, 0.8).forEach((t) => soundEngine.explosion(t, 0.5));
            encore.current = gsap.delayedCall(3.6, again);
          };
          encore.current = gsap.delayedCall(3.4, again);
        }
      },
      onStrike: (strength) => soundEngine.bell(strength),
      onStarBorn: () => {
        soundEngine.chime(6);
        soundEngine.startMusic();
      },
      onFireworks: (pops) => pops.forEach((t) => soundEngine.explosion(t, 0.8)),
    }),
    [],
  );

  const ring = useCallback(
    async (withSound: boolean) => {
      if (!engine || !engine.events.onBell) return;
      engine.events.onBell = undefined;
      autoRing.current?.kill();
      if (withSound) await enable(false);
      timeline.current?.kill();
      const birth = createBirth(engine, hooks(engine));
      birth.call(() => soundEngine.rise(4.6), undefined, 4.4);
      timeline.current = birth;
    },
    [engine, enable, hooks],
  );

  const begin = useCallback(() => {
    if (!engine) return;
    stop();
    engine.interactive = false;
    setPhase("loading");
    const base = hooks(engine);
    timeline.current = createPrologue(engine, {
      ...base,
      onPhase: (next) => {
        base.onPhase(next);
        if (next === "bell") {
          engine.events.onBell = () => void ring(true);
          autoRing.current = gsap.delayedCall(AUTO_RING_SECONDS, () => void ring(false));
        }
      },
    });
  }, [engine, hooks, ring, stop]);

  const skip = useCallback(() => {
    if (!engine) return;
    stop();
    engine.interactive = false;
    timeline.current = createShortcut(engine, settle);
  }, [engine, settle, stop]);

  const discover = useCallback(() => {
    encore.current?.kill();
    timeline.current?.progress(1);
    settle();
  }, [settle]);

  const replay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    engine?.setScroll(0);
    begin();
  }, [begin, engine]);

  useEffect(() => {
    if (!engine) return;
    if (wasSeen() || engine.reducedMotion) skip();
    else begin();
    return stop;
    // Ne démarre qu'à la création de la scène.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  return { phase, ring, skip, discover, replay };
}
export type ChristmasIntro = ReturnType<typeof useChristmasIntro>;
