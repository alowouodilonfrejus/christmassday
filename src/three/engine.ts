import gsap from "gsap";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { MoodId, Quality, TreeZone } from "../types/christmas";
import { createBell } from "./bell";
import { createCosmos } from "./cosmos";
import { createFireworks, createShockwaves, createWishLights, FIREWORK_RISE } from "./effects";
import { createGalaxy } from "./galaxy";
import { clamp, createGlow, createUniforms, lerp, PALETTE, releaseGlowTexture } from "./shared";
import { createStar } from "./star";
import { createTree, TREE } from "./tree";

export const MOOD_COLORS: Record<MoodId, string> = {
  amour: "#ff4a5e",
  famille: "#ffc65c",
  partage: "#5b9dff",
  espoir: "#4dffab",
};

const FIREWORK_COLORS: [string, string][] = [
  ["#ffd88a", "#fff3d6"],
  ["#ff5264", "#ffd88a"],
  ["#5b9dff", "#e6f0ff"],
  ["#35e08f", "#ffe9b8"],
  ["#ffb04a", "#ff5264"],
];

/** Tout ce que l'introduction anime. Les matériaux lisent ces valeurs à chaque image. */
export const START_STATE = {
  stars: 0,
  flash: 0,
  galaxy: 0,
  rings: 0,
  flow: 0,
  ambient: 0,
  beam: 0,
  grow: 0,
  decor: 0,
  star: 0,
  starPower: 0,
  bell: 0,
  bellGlow: 0,
  seed: 0,
  seedY: 5.3,
  shake: 0,
  wishes: 0,
  az: 0,
  el: 0.06,
  zoom: 0.92,
  focusY: 5.3,
};
export type SceneState = typeof START_STATE;

export const FINAL_STATE: SceneState = {
  ...START_STATE,
  stars: 1,
  galaxy: 1,
  rings: 1,
  ambient: 1,
  grow: 1,
  decor: 1,
  star: 1,
  starPower: 1,
  wishes: 1,
  seedY: 0,
  az: 0,
  el: 0.155,
  zoom: 1,
  focusY: 5.38,
};

interface Pose {
  zone: TreeZone;
  az: number;
  el: number;
}

export interface EngineEvents {
  onStar?: () => void;
  onTree?: () => void;
  onBell?: () => void;
}

export function detectQuality(): Quality {
  const forced = new URLSearchParams(window.location.search).get("q");
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const weak = (navigator.hardwareConcurrency ?? 8) <= 2;
  const low = forced ? forced === "low" : (touch && small) || weak;
  return low
    ? { level: "low", needles: 24, sprigSpacing: 0.3, galaxy: 8500, stars: 1300, dust: 700, bulbs: 170, rings: 2, sparks: 70, bloom: false, maxDpr: 1.75 }
    : { level: "high", needles: 44, sprigSpacing: 0.2, galaxy: 24000, stars: 3200, dust: 1900, bulbs: 290, rings: 3, sparks: 130, bloom: true, maxDpr: 2 };
}

export class ChristmasEngine {
  readonly state: SceneState = { ...START_STATE };
  readonly quality = detectQuality();
  readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  events: EngineEvents = {};
  /** Active les clics sur l'étoile et le sapin (désactivés pendant l'introduction). */
  interactive = false;
  /** Zone imposée par l'introduction ; null = cadrage de la section visible. */
  introZone: TreeZone | null = { x0: 0, x1: 1, y0: 0.06, y1: 0.92 };

  private readonly u = createUniforms();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.5, 420);
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private readonly tree;
  private readonly star;
  private readonly bell = createBell();
  private readonly galaxy;
  private readonly cosmos;
  private readonly fireworks;
  private readonly shockwaves = createShockwaves();
  private readonly wishes;
  private readonly seed = createGlow("#ffb04a", 3, false);
  private readonly seedCore = createGlow("#fff4dc", 0.75, false);
  private readonly env: THREE.WebGLRenderTarget;
  private readonly raycaster = new THREE.Raycaster();
  private readonly observer: ResizeObserver;

  private width = 1;
  private height = 1;
  private dpr = 1;
  private readonly pointer = new THREE.Vector2(9, 9);
  private readonly parallax = new THREE.Vector2();
  private pointerMoved = false;
  private starHover = 0;
  private starHoverTarget = 0;
  private ringBoost = 0;
  private scroll = 0;
  private scrollSmooth = 0;
  /** Zone réservée au sapin dans l'accueil, en pixels, mesurée dans la page. */
  private heroRect = { left: 0, right: 0, top: 0, bottom: 0 };
  private readonly zone: TreeZone = { x0: 0, x1: 1, y0: 0.06, y1: 0.92 };
  private anchor: HTMLElement | null = null;
  private moodTween: gsap.core.Tween | null = null;
  private frameCost = 0;
  private frameCount = 0;
  private lastFrame = 0;
  private degradeStep = 0;
  private disposed = false;
  private readonly tmp = new THREE.Vector3();
  private readonly target = new THREE.Vector3();

  constructor(private readonly container: HTMLElement) {
    const q = this.quality;
    this.renderer = new THREE.WebGLRenderer({
      antialias: !q.bloom,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setClearColor(PALETTE.night, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    const canvas = this.renderer.domElement;
    canvas.className = "block h-full w-full";
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);

    const ctx = { u: this.u, q };
    this.env = this.createEnvironment();
    this.scene.environment = this.env.texture;
    this.cosmos = createCosmos(ctx);
    this.galaxy = createGalaxy(ctx);
    this.tree = createTree(ctx);
    this.star = createStar(ctx);
    this.fireworks = createFireworks(ctx);
    this.wishes = createWishLights(ctx);
    this.seed.renderOrder = this.seedCore.renderOrder = 4;
    this.scene.add(
      this.cosmos.group,
      this.galaxy.group,
      this.tree.group,
      this.star.group,
      this.bell.group,
      this.fireworks.points,
      this.wishes.points,
      this.shockwaves.group,
      this.seed,
      this.seedCore,
    );
    this.addLights();

    if (q.bloom) this.createComposer();
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    canvas.addEventListener("click", this.onClick);
    this.renderer.compile(this.scene, this.camera);
    // Sur une machine lente, l'introduction garde un rythme acceptable au lieu de passer au ralenti.
    gsap.ticker.lagSmoothing(500, 160);
    gsap.ticker.add(this.tick);
  }

  // --- Mise en place --------------------------------------------------------

  /** Petit studio virtuel : donne de vrais reflets aux métaux sans image HDR externe. */
  private createEnvironment() {
    const studio = new THREE.Scene();
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const panel = (color: string, power: number, p: number[], s: number[]) => {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }),
      );
      m.position.set(p[0], p[1], p[2]);
      m.scale.set(s[0], s[1], s[2]);
      studio.add(m);
    };
    const room = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ color: "#0b1228", side: THREE.BackSide }),
    );
    studio.add(room);
    panel("#fff0d6", 14, [4, 9, 5], [6, 0.4, 5]);
    panel("#ffd08a", 9, [9, 1, 4], [0.4, 9, 2.2]);
    panel("#5b9dff", 9, [-9, 2, -2], [0.4, 10, 3]);
    panel("#ffffff", 16, [-4, 5, 9], [1.2, 3.4, 0.4]);
    panel("#b5621e", 3, [0, -9, 2], [12, 0.4, 12]);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const target = pmrem.fromScene(studio, 0.03);
    pmrem.dispose();
    this.disposeTree(studio);
    return target;
  }

  private addLights() {
    const key = new THREE.DirectionalLight("#ffe6c0", 2.1);
    key.position.set(6, 8, 9);
    const rim = new THREE.DirectionalLight("#5b9dff", 2.2);
    rim.position.set(-9, 4, -5);
    const base = new THREE.PointLight("#ffb765", 16, 9, 1.7);
    base.position.set(0.6, 0.5, 2.4);
    this.scene.add(key, rim, base, new THREE.HemisphereLight("#5f7fc0", "#2a1a0c", 0.5));
  }

  private createComposer() {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.26, 0.6, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  private resize = () => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.width = w;
    this.height = h;
    const cap = [this.quality.maxDpr, 1, 1, 0.7][this.degradeStep];
    this.dpr = Math.min(window.devicePixelRatio || 1, cap);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.dpr);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.u.uPx.value = (h * this.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    (this.cosmos.starMaterial as THREE.ShaderMaterial).uniforms.uDpr.value = this.dpr;
  };

  // --- Boucle de rendu : une seule, celle de GSAP ----------------------------

  private tick = (_time: number, deltaMs: number) => {
    if (this.disposed || document.hidden) return;
    const dt = Math.min(deltaMs / 1000, 0.16);
    this.update(dt);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.watchPerformance();
  };

  /** Si l'appareil peine, on allège par étapes : résolution, post-traitement, puis résolution encore. */
  private watchPerformance() {
    const now = performance.now();
    const ms = now - this.lastFrame;
    this.lastFrame = now;
    // Les longues pauses (onglet masqué, compilation des shaders) ne comptent pas.
    if (this.degradeStep >= 3 || ms > 1500) return;
    this.frameCost += ms;
    this.frameCount++;
    if (this.frameCount < 90 && this.frameCost < 3000) return;
    const avg = this.frameCost / this.frameCount;
    this.frameCost = this.frameCount = 0;
    if (avg < 27) return;
    this.degradeStep = avg > 90 ? 3 : this.degradeStep + 1;
    if (this.degradeStep >= 2 && this.composer) {
      this.composer.dispose();
      this.bloom?.dispose();
      this.composer = null;
    }
    this.resize();
  }

  private update(dt: number) {
    const { u, state: s } = this;
    const motion = this.reducedMotion ? 0.25 : 1;
    u.uTime.value += dt * motion;
    const time = u.uTime.value;
    const smooth = (rate: number) => 1 - Math.exp(-dt * rate);

    u.uGrow.value = s.grow;
    u.uDecor.value = s.decor;
    u.uStar.value = s.starPower * s.star;
    u.uShake.value = this.reducedMotion ? 0 : s.shake;
    this.cosmos.uniforms.uStars.value = s.stars;
    this.cosmos.uniforms.uFlash.value = s.flash;
    const g = this.galaxy.uniforms;
    g.uForm.value = s.galaxy;
    g.uRings.value = s.rings;
    g.uFlow.value = s.flow;
    g.uAmbient.value = s.ambient;
    g.uSpin.value += dt * motion * (0.05 + (1 - s.galaxy) * 0.25 + this.ringBoost * 0.05);
    g.uRingSpin.value += dt * motion * (1 + this.ringBoost * 2.2);
    this.galaxy.setBeam(s.beam);
    this.wishes.points.material.uniforms.uShow.value = s.wishes;
    this.tree.group.visible = s.grow > 0.0005;

    this.updateCamera(smooth);
    this.updateHover(smooth);

    this.star.group.visible = s.star > 0.001;
    const azimuth = Math.atan2(this.camera.position.x, this.camera.position.z);
    this.star.update(time, this.camera, azimuth, s.star, s.starPower + u.uBoost.value * 0.7, this.starHover);
    this.bell.update(time, s.bell, s.bellGlow);
    this.shockwaves.update(time, this.camera);
    this.seed.visible = s.seed > 0.002;
    this.seed.position.y = s.seedY;
    this.seed.material.opacity = Math.min(1, s.seed);
    this.seed.scale.setScalar(1 + s.seed * 1.8);
    this.seedCore.position.copy(this.seed.position);
    this.seedCore.visible = this.seed.visible;
    this.seedCore.material.opacity = Math.min(1, s.seed);
    this.updateAnchor();
  }

  private poses(): Pose[] {
    const wide = this.isWide;
    const r = this.heroRect;
    const measured = r.right > r.left && r.bottom > r.top;
    const hero: Pose = {
      zone: measured
        ? { x0: r.left / this.width, x1: r.right / this.width, y0: r.top / this.height, y1: r.bottom / this.height }
        : { x0: 0.05, x1: 0.95, y0: 0.1, y1: 0.95 },
      az: 0,
      el: FINAL_STATE.el,
    };
    // Le sapin reste toujours sous l'en-tête, même sur un écran très bas.
    const top = Math.max(0.12, 78 / this.height);
    if (wide) {
      const side = { x0: 0.01, x1: 0.42, y0: top, y1: 0.95 };
      return [
        hero,
        { zone: side, az: 0.75, el: 0.2 },
        { zone: { x0: 0.58, x1: 0.99, y0: top, y1: 0.95 }, az: -0.65, el: 0.2 },
        { zone: this.height <= 520 ? side : { x0: 0.2, x1: 0.8, y0: 0.1, y1: 0.66 }, az: 0.15, el: 0.14 },
      ];
    }
    return [
      hero,
      { zone: { x0: 0.02, x1: 0.98, y0: 0.085, y1: 0.47 }, az: 0.75, el: 0.2 },
      { zone: { x0: 0.02, x1: 0.98, y0: 0.085, y1: 0.47 }, az: -0.65, el: 0.2 },
      { zone: { x0: 0.02, x1: 0.98, y0: 0.1, y1: 0.62 }, az: 0.15, el: 0.14 },
    ];
  }

  private get isWide() {
    return this.width >= 700 && this.width / this.height >= 1.25;
  }

  /**
   * Cadrage : calcule la distance à laquelle le sapin entier (base et étoile comprises)
   * tient dans la zone réservée, puis décale la vue pour l'y centrer.
   */
  private updateCamera(smooth: (rate: number) => number) {
    const s = this.state;
    this.scrollSmooth += (this.scroll - this.scrollSmooth) * smooth(5);
    const poses = this.poses();
    const i = clamp(Math.floor(this.scrollSmooth), 0, poses.length - 2);
    const raw = clamp(this.scrollSmooth - i, 0, 1);
    const k = raw * raw * (3 - 2 * raw);
    const a = poses[i];
    const b = poses[i + 1];

    const settle = smooth(this.introZone ? 2.2 : 4);
    for (const key of ["x0", "x1", "y0", "y1"] as const) {
      const goal = this.introZone ? this.introZone[key] : lerp(a.zone[key], b.zone[key], k);
      this.zone[key] += (goal - this.zone[key]) * settle;
    }

    const zw = Math.max(0.1, this.zone.x1 - this.zone.x0);
    const zh = Math.max(0.1, this.zone.y1 - this.zone.y0);
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const fit = Math.max(12.3 / (2 * tan * zh), 8.3 / (2 * tan * this.camera.aspect * zw)) + 1.2;

    const px = this.reducedMotion || this.pointer.x > 5 ? 0 : this.pointer.x;
    const py = this.reducedMotion || this.pointer.y > 5 ? 0 : this.pointer.y;
    this.parallax.x += (px - this.parallax.x) * smooth(2.4);
    this.parallax.y += (py - this.parallax.y) * smooth(2.4);

    const drift = this.reducedMotion ? 0 : Math.sin(this.u.uTime.value * 0.09) * 0.16;
    const inPlay = this.introZone ? 0 : 1;
    const az = s.az + (lerp(a.az, b.az, k) + drift) * inPlay + this.parallax.x * 0.08;
    const el = s.el + (lerp(a.el, b.el, k) - FINAL_STATE.el) * inPlay + this.parallax.y * 0.03;
    const dist = fit * s.zoom;
    this.target.set(0, s.focusY, 0);
    this.camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      s.focusY + Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    );
    this.camera.lookAt(this.target);
    const cx = (this.zone.x0 + this.zone.x1) / 2;
    const cy = (this.zone.y0 + this.zone.y1) / 2;
    this.camera.setViewOffset(
      this.width, this.height,
      (0.5 - cx) * this.width, (0.5 - cy) * this.height,
      this.width, this.height,
    );
    this.camera.updateMatrixWorld();
  }

  /** Place le bouton HTML accessible exactement sur l'étoile. */
  private updateAnchor() {
    if (!this.anchor) return;
    this.tmp.set(0, TREE.starY, 0).project(this.camera);
    const x = (this.tmp.x * 0.5 + 0.5) * this.width;
    const y = (-this.tmp.y * 0.5 + 0.5) * this.height;
    this.anchor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }

  // --- Interactions ------------------------------------------------------------

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    this.pointer.set((e.clientX / this.width) * 2 - 1, -(e.clientY / this.height) * 2 + 1);
    this.pointerMoved = true;
  };

  private hits(object: THREE.Object3D) {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObject(object, false).length > 0;
  }

  private updateHover(smooth: (rate: number) => number) {
    this.starHover += (this.starHoverTarget - this.starHover) * smooth(7);
    if (!this.pointerMoved) return;
    this.pointerMoved = false;
    const canvas = this.renderer.domElement;
    const active = this.interactive ? this.hits(this.tree.hit) : this.events.onBell ? this.hits(this.bell.hit) : false;
    canvas.style.cursor = active ? "pointer" : "";
  }

  private onClick = (e: MouseEvent) => {
    const saved = this.pointer.clone();
    this.pointer.set((e.clientX / this.width) * 2 - 1, -(e.clientY / this.height) * 2 + 1);
    if (this.interactive) {
      if (this.hits(this.tree.hit)) this.events.onTree?.();
    } else if (this.events.onBell && this.hits(this.bell.hit)) {
      this.events.onBell();
    }
    this.pointer.copy(saved);
  };

  setStarHover(on: boolean) {
    if (on && !this.starHoverTarget && !this.reducedMotion) {
      this.fireworks.burst(this.tmp.set(0, TREE.starY - 0.2, 0.3).clone(), 2, "#ffe2a4", "#fff6e0");
    }
    this.starHoverTarget = on ? 1 : 0;
  }

  // --- Actions publiques ----------------------------------------------------------

  /** La cloche sonne : balancement et onde circulaire. */
  ringBell() {
    const t = this.u.uTime.value;
    this.bell.strike(t);
    this.ripple();
  }

  ripple() {
    this.shockwaves.fire(this.u.uTime.value, this.tmp.set(0, 5.2, 0), 13, 2.4, "#ffcf80", true);
  }

  /** Explosion lumineuse autour de l'étoile. */
  starBurst() {
    const p = new THREE.Vector3(0, TREE.starY, 0);
    const t = this.u.uTime.value;
    this.shockwaves.fire(t, p, 9, 1.7, "#ffdc9a", true);
    this.fireworks.burst(p, 1, "#ffd27a", "#fff4d8");
    this.fireworks.burst(p.clone().setY(TREE.starY - 0.4), 2, "#ffc65c", "#fff0cc", 0.1);
    this.boost(1, 2.8);
    this.wave(9.8, -1.5, 2.2, 0.9);
  }

  /** Vague lumineuse sur les branches, anneaux accélérés. */
  treeWave() {
    this.wave(0.8, 12, 1.9, 1.1);
    this.boost(0.55, 2.2);
    this.shockwaves.fire(this.u.uTime.value, this.tmp.set(0, 0.25, 0), 12, 2.2, "#ffc878", false);
    gsap.killTweensOf(this, "ringBoost");
    gsap.timeline().to(this, { ringBoost: 1, duration: 0.5, ease: "power2.out" }).to(this, { ringBoost: 0, duration: 3.2, ease: "power1.inOut" });
  }

  wave(from: number, to: number, duration: number, power: number) {
    const { uWaveY, uWaveAmp } = this.u;
    gsap.killTweensOf([uWaveY, uWaveAmp]);
    gsap.fromTo(uWaveY, { value: from }, { value: to, duration, ease: "sine.inOut" });
    gsap.timeline()
      .fromTo(uWaveAmp, { value: 0 }, { value: power, duration: 0.25 })
      .to(uWaveAmp, { value: 0, duration: 0.4 }, Math.max(0.3, duration - 0.4));
  }

  private boost(power: number, duration: number) {
    gsap.killTweensOf(this.u.uBoost);
    gsap.timeline()
      .to(this.u.uBoost, { value: power, duration: 0.12, ease: "power2.out" })
      .to(this.u.uBoost, { value: 0, duration, ease: "power2.out" });
  }

  /** Lance une salve dans le ciel, de part et d'autre du sapin. Renvoie les instants d'explosion (s). */
  launchFireworks(count: number, spread = 1.6) {
    const wide = this.isWide;
    const pops: number[] = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * (wide ? lerp(0.32, 0.8, Math.random()) : lerp(0.35, 0.75, Math.random()));
      const y = lerp(0.3, 0.72, Math.random());
      const ray = this.tmp.set(x, y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
      const depth = this.camera.position.length() + lerp(5, 14, Math.random());
      const p = this.camera.position.clone().addScaledVector(ray, depth);
      const [a, b] = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      const delay = count > 1 ? (i / (count - 1)) * spread + Math.random() * 0.15 : 0;
      this.fireworks.burst(p, 0, a, b, delay);
      pops.push(delay + FIREWORK_RISE);
    }
    return pops;
  }

  setMood(mood: MoodId | null) {
    this.moodTween?.kill();
    const { uMood, uMoodMix } = this.u;
    if (mood) {
      const c = new THREE.Color(MOOD_COLORS[mood]);
      if (uMoodMix.value < 0.05) uMood.value.copy(c);
      else gsap.to(uMood.value, { r: c.r, g: c.g, b: c.b, duration: 0.7, overwrite: true });
      this.moodTween = gsap.to(uMoodMix, { value: 0.92, duration: 0.7, ease: "power2.out" });
      this.wave(0.5, 11.5, 1.4, 0.7);
    } else {
      this.moodTween = gsap.to(uMoodMix, { value: 0, duration: 1.2, ease: "power2.inOut" });
    }
  }

  /** `from` : position écran (px) d'où part la nouvelle lumière. */
  syncWishes(ids: string[], from: { x: number; y: number } | null) {
    let origin: THREE.Vector3 | null = null;
    if (from) {
      const ray = new THREE.Vector3((from.x / this.width) * 2 - 1, -(from.y / this.height) * 2 + 1, 0.5)
        .unproject(this.camera)
        .sub(this.camera.position)
        .normalize();
      origin = this.camera.position.clone().addScaledVector(ray, this.camera.position.length() * 0.72);
    }
    this.wishes.sync(ids, origin);
  }

  pulseWish(id: string) {
    this.wishes.pulse(id);
  }

  setHeroRect(rect: { left: number; right: number; top: number; bottom: number }) {
    this.heroRect = rect;
  }

  /** Progression du défilement : 0 = accueil, 1 = magie, 2 = voeux, 3 = final. */
  setScroll(value: number) {
    this.scroll = value;
  }

  setStarAnchor(el: HTMLElement | null) {
    this.anchor = el;
  }

  /** Fractions d'écran occupées par la base et l'étoile : utilisé pour vérifier le cadrage. */
  measure() {
    const at = (x: number, y: number) => {
      this.tmp.set(x, y, 0).project(this.camera);
      return [this.tmp.x * 0.5 + 0.5, -this.tmp.y * 0.5 + 0.5].map((v) => +v.toFixed(3));
    };
    return { star: at(0, 11.2), base: at(0, 0), left: at(-3.7, 2), right: at(3.7, 2), zone: { ...this.zone } };
  }

  // --- Nettoyage -----------------------------------------------------------------

  private disposeTree(root: THREE.Object3D) {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mat) => mat.dispose());
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
  }

  dispose() {
    this.disposed = true;
    gsap.ticker.remove(this.tick);
    gsap.killTweensOf([this, this.state, this.u.uBoost, this.u.uMood.value, this.u.uMoodMix, this.u.uWaveY, this.u.uWaveAmp]);
    this.observer.disconnect();
    window.removeEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.removeEventListener("click", this.onClick);
    this.disposeTree(this.scene);
    releaseGlowTexture();
    this.env.dispose();
    this.composer?.dispose();
    this.bloom?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
