import * as THREE from "three";
import { createRandom, GLSL_GROW, GLSL_OUTPUT, type BuildContext } from "./shared";
import { branchPoint, crownRadius, TREE, type Branch, type Sprig } from "./treeStructure";

export interface BakedLight {
  position: THREE.Vector3;
  color: THREE.Color;
}

/** Un rameau : une fine tige entourée d'aiguilles, une par triangle. Axe +Z, longueur 1. */
function createSprigGeometry(needles: number) {
  const rand = createRandom(77);
  const position: number[] = [];
  const normal: number[] = [];
  const tip: number[] = [];
  const width = needles > 34 ? 0.034 : 0.046;
  const d = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i < needles; i++) {
    const u = (i + 0.5) / needles;
    const a = i * 2.39996 + rand() * 0.4;
    const rx = Math.cos(a);
    const ry = Math.sin(a) * 0.72;
    const forward = 0.62 + u * 0.7 + rand() * 0.25;
    d.set(rx, ry, forward).normalize();
    const len = (0.3 - 0.1 * u) * (0.8 + rand() * 0.4);
    side.set(-ry, rx, 0).normalize().multiplyScalar(width * 0.5);
    const z = u * 0.94;
    position.push(-side.x, -side.y, z, side.x, side.y, z, d.x * len, d.y * len, z + d.z * len);
    for (let k = 0; k < 3; k++) normal.push(rx, ry, 0.35);
    tip.push(0, 0, 1);
  }
  // Tige
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const b = ((i + 1) / 3) * Math.PI * 2;
    const r = 0.017;
    position.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0, 0, 0, 1);
    normal.push(Math.cos(a), Math.sin(a), 0, Math.cos(b), Math.sin(b), 0, 0, 0, 1);
    tip.push(-0.4, -0.4, -0.2);
  }
  return { position, normal, tip };
}

/**
 * Le feuillage : un seul appel de dessin instancié.
 * L'éclairage est calculé par sommet, et la lueur des ampoules voisines est précalculée par rameau.
 */
export function createFoliage(sprigs: Sprig[], lights: BakedLight[], { u, q }: BuildContext) {
  const rand = createRandom(4242);
  const base = createSprigGeometry(q.needles);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(base.position, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(base.normal, 3));
  geo.setAttribute("aTip", new THREE.Float32BufferAttribute(base.tip, 1));

  const n = sprigs.length;
  const iPos = new Float32Array(n * 3);
  const iQuat = new Float32Array(n * 4);
  const iOrigin = new Float32Array(n * 3);
  const iData = new Float32Array(n * 4);
  const iGlow = new Float32Array(n * 3);
  const quat = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const z = new THREE.Vector3(0, 0, 1);
  const mid = new THREE.Vector3();
  const reach = 0.95;

  sprigs.forEach((s, i) => {
    s.position.toArray(iPos, i * 3);
    quat.setFromUnitVectors(z, s.direction);
    roll.setFromAxisAngle(z, rand() * Math.PI * 2);
    quat.multiply(roll).toArray(iQuat, i * 4);
    s.origin.toArray(iOrigin, i * 3);
    iData.set([s.scale, s.birth, s.t, rand()], i * 4);

    mid.copy(s.position).addScaledVector(s.direction, s.scale * 0.6);
    let r = 0;
    let g = 0;
    let b = 0;
    for (const l of lights) {
      const dist = l.position.distanceTo(mid);
      if (dist > reach) continue;
      const w = Math.pow(1 - dist / reach, 2);
      r += l.color.r * w;
      g += l.color.g * w;
      b += l.color.b * w;
    }
    iGlow.set([r, g, b], i * 3);
  });

  geo.setAttribute("iPos", new THREE.InstancedBufferAttribute(iPos, 3));
  geo.setAttribute("iQuat", new THREE.InstancedBufferAttribute(iQuat, 4));
  geo.setAttribute("iOrigin", new THREE.InstancedBufferAttribute(iOrigin, 3));
  geo.setAttribute("iData", new THREE.InstancedBufferAttribute(iData, 4));
  geo.setAttribute("iGlow", new THREE.InstancedBufferAttribute(iGlow, 3));
  geo.instanceCount = n;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...u,
      uStarPos: { value: new THREE.Vector3(0, TREE.starY, 0) },
    },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime, uGrow, uDecor, uBoost, uWaveY, uWaveAmp, uStar, uMoodMix;
      uniform vec3 uMood, uStarPos;
      attribute vec3 iPos, iOrigin, iGlow;
      attribute vec4 iQuat, iData;
      attribute float aTip;
      varying vec3 vCol;
      ${GLSL_GROW}
      vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

      void main() {
        float t = iData.z, rnd = iData.w;
        float k = branchGrowth(iData.y, uGrow);
        float ks = smoothstep(t * 0.45, t * 0.45 + 0.55, k);
        vec3 p = growAt(iPos, iOrigin, k) + qrot(iQuat, position * iData.x * ks);

        float r = length(p.xz);
        p.x += sin(uTime * 0.9 + p.y * 1.3 + rnd * 2.0) * 0.007 * r;
        p.y += sin(uTime * 1.1 + rnd * 6.28) * 0.006 * r;

        vec3 needleN = qrot(iQuat, normal);
        vec3 outward = normalize(vec3(p.x, r * 0.45 + 0.05, p.z));
        vec3 N = normalize(mix(needleN, outward, 0.55));
        vec3 V = normalize(cameraPosition - p);

        // Émeraude : profond près du tronc, plus vif et légèrement givré aux pointes
        vec3 deep = vec3(0.001, 0.040, 0.020);
        vec3 emerald = vec3(0.002, 0.150, 0.050);
        vec3 fresh = vec3(0.018, 0.290, 0.085);
        float tip = clamp(aTip, 0.0, 1.0);
        vec3 albedo = mix(deep, emerald, smoothstep(0.1, 0.75, t + (rnd - 0.5) * 0.35));
        albedo = mix(albedo, fresh, tip * smoothstep(0.35, 1.0, t) * (0.35 + 0.5 * rnd));
        albedo = mix(albedo, vec3(0.55, 0.72, 0.78), tip * smoothstep(0.45, 1.0, N.y) * t * 0.13);
        albedo = mix(albedo, vec3(0.055, 0.03, 0.014), step(aTip, -0.1));

        float ao = mix(0.10, 1.0, pow(clamp(t, 0.0, 1.0), 1.25)) * mix(0.62, 1.0, tip);

        // Lumière principale chaude, contre-jour bleu de l'espace, reflet de la galaxie
        vec3 light = vec3(0.15, 0.22, 0.30);
        light += vec3(1.75, 1.55, 1.25) * pow(max(dot(N, normalize(vec3(0.55, 0.62, 0.75))), 0.0), 1.25);
        light += vec3(0.32, 0.62, 1.35) * max(dot(N, normalize(vec3(-0.9, 0.25, -0.35))), 0.0) * 1.35;
        light += vec3(0.30, 0.55, 1.10) * pow(1.0 - abs(dot(N, V)), 3.0) * 0.7;
        light += vec3(1.0, 0.72, 0.36) * exp(-p.y * 0.5) * (0.4 - 0.4 * N.y) * 1.6;

        vec3 toStar = uStarPos - p;
        float ds = length(toStar);
        light += vec3(1.0, 0.74, 0.34) * uStar * (1.1 + uBoost * 1.6)
               * (0.55 + 0.45 * dot(N, toStar / ds)) * 3.2 / (1.0 + ds * ds * 0.6);

        vec3 col = albedo * light * ao;

        // Lueur des ampoules voisines, teintée par l'ambiance choisie
        float lum = dot(iGlow, vec3(0.45, 0.4, 0.15));
        vec3 glow = mix(iGlow, uMood * lum * 1.7, uMoodMix);
        float pulse = 0.82 + 0.18 * sin(uTime * 1.6 + rnd * 6.28);
        col += (albedo * 1.15 + 0.004 + uMoodMix * 0.05 * (0.3 + 0.7 * tip)) * (1.0 + uMoodMix * 1.6) * glow * uDecor * pulse * (1.0 + uBoost * 1.5) * mix(0.35, 1.0, tip);

        // Vague lumineuse qui parcourt les branches
        float wave = exp(-pow((p.y - uWaveY) * 1.15, 2.0)) * uWaveAmp;
        float spark = step(0.72, fract(rnd * 17.0 + uTime * 1.5));
        col += mix(vec3(1.0, 0.72, 0.32), uMood, uMoodMix)
             * wave * (0.10 + 0.75 * tip * spark) * (0.3 + 0.7 * t);

        // Les jeunes pousses naissent lumineuses
        float birthGlow = k * (1.0 - k) * 4.0;
        col += vec3(1.0, 0.75, 0.35) * birthGlow * (0.06 + 0.32 * tip);

        vCol = col;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vCol;
      void main() {
        gl_FragColor = vec4(vCol, 1.0);
        ${GLSL_OUTPUT}
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/** Volume sombre à l'intérieur du feuillage : évite de voir le ciel à travers le sapin. */
export function createInnerShadow({ u }: BuildContext) {
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const y = THREE.MathUtils.lerp(2.75, 9.3, i / 24);
    profile.push(new THREE.Vector2(i === 0 ? 0.02 : crownRadius(y) * 0.42, y));
  }
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 28),
    new THREE.ShaderMaterial({
      uniforms: { ...u },
      vertexShader: /* glsl */ `
        uniform float uGrow;
        ${GLSL_GROW}
        void main() {
          float k = branchGrowth(0.12 + 0.68 * position.y / ${TREE.trunkHeight.toFixed(2)}, uGrow);
          vec3 p = position;
          p.xz *= k;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        void main() {
          gl_FragColor = vec4(0.0012, 0.0085, 0.0055, 1.0);
          ${GLSL_OUTPUT}
        }
      `,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

/** Tronc à l'écorce sculptée, avec un évasement de racines à la base. */
export function createTrunk({ u }: BuildContext) {
  const h = TREE.trunkHeight;
  const geo = new THREE.CylinderGeometry(1, 1, h, 56, 90, true);
  geo.translate(0, h / 2, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const dark = new THREE.Color("#2a170c");
  const light = new THREE.Color("#8a5a34");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const f = y / h;
    const ridge =
      Math.abs(Math.sin(a * 7 + Math.sin(y * 1.9) * 0.9 + Math.sin(y * 5.1 + a * 2) * 0.35)) * 0.65 +
      Math.abs(Math.sin(a * 13 - y * 1.1 + Math.sin(y * 3.3) * 0.8)) * 0.35;
    const flare = Math.exp(-y * 2.6) * (0.26 + 0.2 * Math.pow(Math.abs(Math.cos(a * 2.5 + 0.4)), 2));
    const r = (0.4 * Math.pow(1 - f, 0.85) + 0.035) * (0.86 + ridge * 0.2) + flare;
    pos.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    c.copy(dark).lerp(light, Math.pow(ridge, 1.6)).toArray(colors, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
    envMapIntensity: 0.5,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrow = u.uGrow;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uGrow;")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        float trunkK = smoothstep(0.0, 0.7, uGrow);
        transformed.y *= trunkK;
        transformed.xz *= mix(0.25, 1.0, smoothstep(0.0, 0.5, uGrow)) * step(0.001, uGrow);`,
      );
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/** Le bois des branches : tubes effilés fusionnés en une seule géométrie. */
export function createBranchWood(branches: Branch[], { u }: BuildContext) {
  const RINGS = 6;
  const SIDES = 5;
  const position: number[] = [];
  const normal: number[] = [];
  const origin: number[] = [];
  const birth: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const n = new THREE.Vector3();

  for (const b of branches) {
    const start = position.length / 3;
    side.set(Math.cos(b.azimuth), 0, -Math.sin(b.azimuth));
    for (let i = 0; i <= RINGS; i++) {
      const t = i / RINGS;
      branchPoint(b, t, p);
      const r = THREE.MathUtils.lerp(0.02 + b.length * 0.014, 0.01, t);
      for (let s = 0; s < SIDES; s++) {
        const a = (s / SIDES) * Math.PI * 2;
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        position.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
        normal.push(n.x, n.y, n.z);
        origin.push(b.origin.x, b.origin.y, b.origin.z);
        birth.push(b.birth);
        if (i < RINGS) {
          const a0 = start + i * SIDES + s;
          const a1 = start + i * SIDES + ((s + 1) % SIDES);
          index.push(a0, a0 + SIDES, a1, a1, a0 + SIDES, a1 + SIDES);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute("aOrigin", new THREE.Float32BufferAttribute(origin, 3));
  geo.setAttribute("aBirth", new THREE.Float32BufferAttribute(birth, 1));
  geo.setIndex(index);

  const mat = new THREE.MeshStandardMaterial({
    color: "#4a2d18",
    roughness: 0.9,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrow = u.uGrow;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uGrow;\nattribute vec3 aOrigin;\nattribute float aBirth;\n${GLSL_GROW}`,
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = growAt(position, aOrigin, branchGrowth(aBirth, uGrow));",
      );
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}
