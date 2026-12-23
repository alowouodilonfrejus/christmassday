import gsap from "gsap";
import type { IntroPhase, TreeZone } from "../types/christmas";
import { FINAL_STATE, START_STATE, type ChristmasEngine } from "./engine";

export interface IntroHooks {
  onPhase: (phase: IntroPhase) => void;
  onStrike: (strength: number) => void;
  onStarBorn: () => void;
  onFireworks: (pops: number[]) => void;
}

const FULL: TreeZone = { x0: 0, x1: 1, y0: 0.07, y1: 0.93 };

function merryZone(): TreeZone {
  const wide = window.innerWidth >= 700 && window.innerWidth / window.innerHeight >= 1.25;
  return wide ? { x0: 0.28, x1: 0.72, y0: 0.06, y1: window.innerHeight <= 520 ? 0.7 : 0.8 } : { x0: 0.02, x1: 0.98, y0: 0.05, y1: 0.64 };
}

/** Acte I : le silence, puis la cloche. Se termine en attendant que la cloche soit sonnée. */
export function createPrologue(engine: ChristmasEngine, hooks: IntroHooks) {
  const s = engine.state;
  gsap.killTweensOf(s);
  Object.assign(s, START_STATE);
  engine.introZone = { ...FULL };
  return gsap
    .timeline()
    .to(s, { stars: 1, duration: 3.2, ease: "sine.inOut" }, 0.3)
    .call(() => hooks.onPhase("silence"), undefined, 0.8)
    .call(() => hooks.onPhase("dark"), undefined, 3.0)
    .to(s, { bell: 1, duration: 1.7, ease: "power3.out" }, 3.2)
    .to(s, { bellGlow: 1, duration: 1.4, ease: "sine.inOut" }, 3.5)
    .call(() => hooks.onPhase("bell"), undefined, 4.3);
}

/** Acte II : la cloche sonne, la galaxie se forme, le sapin naît, l'étoile s'éveille. */
export function createBirth(engine: ChristmasEngine, hooks: IntroHooks) {
  const s = engine.state;
  const tl = gsap.timeline();

  // Trois coups de cloche, de plus en plus doux
  tl.call(() => {
    hooks.onPhase("forming");
    engine.ringBell();
    hooks.onStrike(1);
  }, undefined, 0)
    .to(s, { shake: 1, duration: 0.08 }, 0.02)
    .to(s, { shake: 0, duration: 1.3, ease: "power2.out" }, 0.12)
    .to(s, { flash: 1, bellGlow: 3, duration: 0.18 }, 0.02)
    .to(s, { flash: 0.15, bellGlow: 1.2, duration: 1.4, ease: "power2.out" }, 0.2)
    .call(() => {
      engine.ripple();
      hooks.onStrike(0.6);
    }, undefined, 1.17)
    .to(s, { flash: 0.7, duration: 0.12 }, 1.17)
    .to(s, { flash: 0, duration: 1.6 }, 1.3);

  // La cloche se change en graine de lumière, qui tombe et ouvre la galaxie
  tl.to(s, { bell: 0, duration: 0.9, ease: "power3.in" }, 1.5)
    .to(s, { bellGlow: 6, duration: 0.8, ease: "power2.in" }, 1.6)
    .to(s, { seed: 1.2, duration: 0.5, ease: "power2.out" }, 1.95)
    .to(s, { seedY: 0.1, duration: 0.85, ease: "power2.in" }, 2.15)
    .to(s, { seed: 2.4, duration: 0.15 }, 2.95)
    .to(s, { seed: 0, duration: 1.8, ease: "power2.out" }, 3.1)
    .to(s, { galaxy: 1, duration: 4.4, ease: "power2.out" }, 2.6)
    .to(s, { el: 0.62, focusY: 1.6, zoom: 0.86, az: -0.5, duration: 2.6, ease: "sine.inOut" }, 1.7);

  // Le sapin pousse ; la caméra redescend et s'élève avec lui
  tl.to(s, { flow: 1, duration: 5.4, ease: "none" }, 3.3)
    .to(s, { beam: 1, duration: 1.4, ease: "sine.out" }, 4.1)
    .to(s, { grow: 1, duration: 5.4, ease: "sine.inOut" }, 4.4)
    .to(s, { el: 0.13, az: 0.42, zoom: 0.8, focusY: 4.4, duration: 3.9, ease: "sine.inOut" }, 4.4)
    .to(s, { rings: 0.55, duration: 3, ease: "sine.inOut" }, 5.6)
    .to(s, { beam: 0, duration: 2, ease: "sine.inOut" }, 8.2)
    .to(s, { decor: 1, duration: 2.1, ease: "sine.inOut" }, 8.0)
    .to(s, { el: FINAL_STATE.el, az: 0.12, zoom: 0.98, focusY: 5.7, duration: 2.3, ease: "sine.inOut" }, 8.3);

  // L'étoile
  tl.to(s, { star: 1, duration: 0.9, ease: "back.out(2.2)" }, 9.5)
    .to(s, { starPower: 0.7, duration: 0.7, ease: "sine.in" }, 9.6)
    .call(hooks.onStarBorn, undefined, 9.6)
    .to(s, { starPower: 2.1, rings: 1, duration: 0.6, ease: "power2.in" }, 10.3)
    .call(() => engine.starBurst(), undefined, 10.9)
    .to(s, { flash: 0.8, duration: 0.1 }, 10.9)
    .to(s, { flash: 0, duration: 1.4 }, 11.0)
    .to(s, { starPower: FINAL_STATE.starPower, duration: 2.2, ease: "power2.out" }, 11.1)
    .to(s, { ambient: 1, wishes: 1, duration: 2, ease: "sine.inOut" }, 10.8);

  // Joyeux Noël
  tl.call(() => {
    engine.introZone = merryZone();
  }, undefined, 11.1)
    .to(s, { az: FINAL_STATE.az, zoom: 1, focusY: FINAL_STATE.focusY, duration: 2.6, ease: "sine.inOut" }, 11.1)
    .call(() => hooks.onFireworks(engine.launchFireworks(6, 2.4)), undefined, 11.5)
    .call(() => hooks.onPhase("merry"), undefined, 12.3);
  return tl;
}

/** Entrée courte : visiteur déjà venu, introduction passée ou animations réduites. */
export function createShortcut(engine: ChristmasEngine, onDone: () => void) {
  const s = engine.state;
  gsap.killTweensOf(s);
  engine.introZone = null;
  if (engine.reducedMotion) {
    Object.assign(s, FINAL_STATE);
    onDone();
    return gsap.timeline();
  }
  const { grow, decor, star, starPower, bell, bellGlow, seed, flow, beam, shake, flash, ...rest } = FINAL_STATE;
  return gsap
    .timeline()
    .to(s, { bell, bellGlow, seed, beam, shake, flash, flow, duration: 0.5, ease: "power2.out" }, 0)
    .to(s, { ...rest, duration: 1.8, ease: "power2.inOut" }, 0)
    .to(s, { grow, duration: 1.9, ease: "sine.inOut" }, 0.15)
    .to(s, { decor, duration: 0.9 }, 1.4)
    .to(s, { star, duration: 0.6, ease: "back.out(2)" }, 1.8)
    .to(s, { starPower, duration: 0.6 }, 1.8)
    .call(onDone, undefined, 1.9);
}
