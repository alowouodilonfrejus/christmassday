import * as THREE from "three";
import type { Quality } from "../types/christmas";

export const PALETTE = {
  night: "#050609",
  navy: "#080D1C",
  blue: "#5B9DFF",
  emerald: "#087A45",
  gold: "#FFD88A",
  white: "#F5F5F7",
  red: "#C52B3A",
} as const;

/** Uniformes communs : un seul objet, partagé par référence entre tous les matériaux. */
export function createUniforms() {
  return {
    uTime: { value: 0 },
    /** Conversion taille monde -> pixels pour les gl.POINTS. */
    uPx: { value: 800 },
    uGrow: { value: 0 },
    uDecor: { value: 0 },
    /** Surcroît de lumière temporaire (clics, explosion de l'étoile). */
    uBoost: { value: 0 },
    uWaveY: { value: -5 },
    uWaveAmp: { value: 0 },
    uStar: { value: 0 },
    uMood: { value: new THREE.Color(PALETTE.gold) },
    uMoodMix: { value: 0 },
    uShake: { value: 0 },
  };
}
export type SharedUniforms = ReturnType<typeof createUniforms>;

export interface BuildContext {
  u: SharedUniforms;
  q: Quality;
}

/** Générateur pseudo-aléatoire déterministe : le sapin est identique à chaque visite. */
export function createRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Fin de fragment shader commune : même rendu avec ou sans post-traitement. */
export const GLSL_OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/** Croissance d'une branche : elle sort du tronc repliée vers le haut puis se déploie. */
export const GLSL_GROW = /* glsl */ `
  float branchGrowth(float birth, float grow) {
    return smoothstep(birth, birth + 0.24, grow);
  }
  vec3 growAt(vec3 p, vec3 o, float k) {
    vec3 d = p - o;
    float len = length(d.xz);
    d *= k;
    d.y += (1.0 - k) * k * len * 1.5;
    return o + d;
  }
`;

export const GLSL_NOISE = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
               mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
`;

let glowTexture: THREE.CanvasTexture | null = null;
export function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    grad.addColorStop(t, `rgba(255,255,255,${Math.pow(1 - t, 2.6).toFixed(4)})`);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}
export function releaseGlowTexture() {
  glowTexture?.dispose();
  glowTexture = null;
}

export function createGlow(color: string, size: number, depthTest = true) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      depthTest,
      opacity: 0,
    }),
  );
  sprite.scale.setScalar(size);
  return sprite;
}

/** Étoile à cinq branches facettée, en volume. */
export function createStarGeometry(outer: number, inner: number, depth: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  const pos: number[] = [];
  const front = [0, 0, depth];
  const back = [0, 0, -depth];
  for (let i = 0; i < 10; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 10];
    pos.push(...front, a.x, a.y, 0, b.x, b.y, 0);
    pos.push(...back, b.x, b.y, 0, a.x, a.y, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}
