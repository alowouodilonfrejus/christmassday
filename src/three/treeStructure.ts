import * as THREE from "three";
import type { Quality } from "../types/christmas";
import { clamp, createRandom, lerp } from "./shared";

/** Dimensions du sapin, en unités monde. La base est au centre de la galaxie (y = 0). */
export const TREE = {
  trunkHeight: 9.9,
  crownBottom: 2.85,
  crownTop: 9.45,
  maxRadius: 3.5,
  starY: 10.45,
} as const;

export interface Branch {
  origin: THREE.Vector3;
  azimuth: number;
  length: number;
  slope: number;
  birth: number;
  /** Hauteur relative dans le sapin, 0 = bas, 1 = cime. */
  level: number;
}

export interface Sprig {
  position: THREE.Vector3;
  direction: THREE.Vector3;
  origin: THREE.Vector3;
  scale: number;
  birth: number;
  /** Position le long de la branche, 0 = tronc, 1 = pointe. */
  t: number;
}

const TIERS = 12;

export function branchPoint(b: Branch, t: number, out = new THREE.Vector3()) {
  const r = b.length * t;
  const y = b.length * ((b.slope + 0.1) * t - 0.4 * t * t + 0.3 * t * t * t);
  return out.set(
    b.origin.x + Math.sin(b.azimuth) * r,
    b.origin.y + y,
    b.origin.z + Math.cos(b.azimuth) * r,
  );
}

/** Rayon du feuillage à une hauteur donnée : sert à draper guirlandes et poussières. */
export function crownRadius(y: number) {
  const f = clamp((y - 2.25) / (TREE.crownTop - 2.25), 0, 1);
  return lerp(TREE.maxRadius, 0.42, Math.pow(f, 0.94));
}

export function buildBranches(): Branch[] {
  const rand = createRandom(25122026);
  const branches: Branch[] = [];
  for (let i = 0; i < TIERS; i++) {
    const f = i / (TIERS - 1);
    const y = lerp(TREE.crownBottom, TREE.crownTop, Math.pow(f, 0.95));
    const length = lerp(TREE.maxRadius, 0.44, Math.pow(f, 0.94));
    const count = Math.round(lerp(18, 6, f));
    const slope = lerp(-0.17, 0.8, Math.pow(f, 1.6));
    // Deux couches par étage : une grande, et une plus courte qui remplit l'intérieur.
    for (let layer = 0; layer < 2; layer++) {
      for (let k = 0; k < count; k++) {
        const azimuth =
          ((k + layer * 0.5 + (rand() - 0.5) * 0.35) / count) * Math.PI * 2 + i * 1.37;
        const yy = y + layer * lerp(0.3, 0.12, f) + (rand() - 0.5) * 0.12;
        const relative = yy / TREE.trunkHeight;
        branches.push({
          origin: new THREE.Vector3(0, yy, 0),
          azimuth,
          length: length * (layer ? 0.74 : 1) * lerp(0.9, 1.07, rand()),
          slope: slope + layer * 0.2 + (rand() - 0.5) * 0.1,
          birth: 0.05 + 0.66 * relative + rand() * 0.04,
          level: f,
        });
      }
    }
  }
  return branches;
}

export function buildSprigs(branches: Branch[], q: Quality): Sprig[] {
  const rand = createRandom(1225);
  const up = new THREE.Vector3(0, 1, 0);
  const sprigs: Sprig[] = [];
  const p = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const tangent = new THREE.Vector3();

  for (const b of branches) {
    const step = q.sprigSpacing / b.length;
    for (let t = Math.min(0.2, step); t < 1; t += step) {
      branchPoint(b, t, p);
      branchPoint(b, Math.min(1, t + 0.05), p2);
      tangent.subVectors(p2, p).normalize();
      const size = clamp(b.length * 0.3 * (1 - 0.5 * t) + 0.2, 0.3, 0.95);

      for (const side of [-1, 1]) {
        const angle = side * lerp(1.05, 0.55, t) * lerp(0.85, 1.15, rand());
        const direction = tangent.clone().applyAxisAngle(up, angle);
        direction.y += (rand() - 0.55) * 0.3;
        sprigs.push({
          position: p.clone(),
          direction: direction.normalize(),
          origin: b.origin,
          scale: size * lerp(0.8, 1.15, rand()),
          birth: b.birth,
          t,
        });
      }
      if (rand() < 0.5) {
        const direction = tangent.clone();
        direction.y += 0.45 + rand() * 0.4;
        sprigs.push({
          position: p.clone(),
          direction: direction.normalize(),
          origin: b.origin,
          scale: size * 0.62,
          birth: b.birth,
          t,
        });
      }
    }
    // Pousse terminale
    branchPoint(b, 0.94, p);
    branchPoint(b, 1, p2);
    sprigs.push({
      position: p.clone(),
      direction: p2.clone().sub(p).normalize(),
      origin: b.origin,
      scale: clamp(b.length * 0.18, 0.3, 0.55),
      birth: b.birth,
      t: 1,
    });
  }

  // La flèche : quelques pousses verticales qui portent l'étoile.
  const tip = new THREE.Vector3(0, 9.35, 0);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const spread = 0.12 + (i % 4) * 0.13;
    sprigs.push({
      position: new THREE.Vector3(0, 9.3 + (i % 5) * 0.09, 0),
      direction: new THREE.Vector3(Math.sin(a) * spread, 1, Math.cos(a) * spread).normalize(),
      origin: tip,
      scale: 0.52,
      birth: 0.7,
      t: 0.9,
    });
  }
  return sprigs;
}
