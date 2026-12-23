import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createRandom, createStarGeometry, GLSL_OUTPUT, lerp, PALETTE, type BuildContext } from "./shared";
import { branchPoint, crownRadius, type Branch, type Sprig } from "./treeStructure";
import type { BakedLight } from "./treeFoliage";

const relative = (y: number) => (y - 1.7) / 8;

/** Matériau instancié : apparition progressive, balancement léger, illumination. */
function decorMaterial(params: THREE.MeshPhysicalMaterialParameters, u: BuildContext["u"], sway: number, glow: number) {
  const mat = new THREE.MeshPhysicalMaterial(params);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uDecor: u.uDecor,
      uTime: u.uTime,
      uBoost: u.uBoost,
      uWaveY: u.uWaveY,
      uWaveAmp: u.uWaveAmp,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aBirth;\nuniform float uDecor, uTime;\nvarying float vWy;",
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        float appear = smoothstep(aBirth, aBirth + 0.25, uDecor);
        transformed *= appear * (1.0 + 0.35 * appear * (1.0 - appear) * 4.0);
        float swing = sin(uTime * 1.3 + aBirth * 91.0) * ${sway.toFixed(3)};
        transformed.x += (transformed.y - 1.2) * swing;
        vWy = (instanceMatrix * vec4(transformed, 1.0)).y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uBoost, uWaveY, uWaveAmp, uDecor;\nvarying float vWy;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        float w = exp(-pow((vWy - uWaveY) * 1.1, 2.0)) * uWaveAmp;
        totalEmissiveRadiance += diffuseColor.rgb * (${glow.toFixed(2)} * uDecor + uBoost * 0.55 + w * 1.1);`,
      );
  };
  return mat;
}

/** Boules, gouttes et petites étoiles suspendues aux branches. */
export function createOrnaments(branches: Branch[], { u, q }: BuildContext) {
  const rand = createRandom(31);
  const group = new THREE.Group();

  // Échantillonnage espacé des emplacements au bout des branches
  interface Slot { p: THREE.Vector3; r: number; kind: number; birth: number; color: THREE.Color }
  const slots: Slot[] = [];
  const candidates = branches
    .flatMap((b) => [0.97, 0.8].map((t) => ({ b, t, key: rand() })))
    .sort((a, b) => a.key - b.key);
  const max = q.level === "high" ? 92 : 64;
  const colors = {
    red: new THREE.Color(PALETTE.red),
    ruby: new THREE.Color("#8f1322"),
    gold: new THREE.Color("#ffc65c"),
    champagne: new THREE.Color("#f6dfb4"),
  };
  for (const { b, t } of candidates) {
    if (slots.length >= max) break;
    const size = lerp(0.225, 0.12, b.level) * lerp(0.8, 1.18, rand());
    const p = branchPoint(b, t);
    p.y -= size + 0.09;
    // Le poids de la boule l'écarte un peu du feuillage
    p.x += Math.sin(b.azimuth) * 0.1;
    p.z += Math.cos(b.azimuth) * 0.1;
    if (b.level > 0.94) continue;
    const spacing = lerp(0.95, 0.52, b.level);
    if (slots.some((s) => s.p.distanceTo(p) < spacing)) continue;
    const roll = rand();
    const kind = roll < 0.74 ? 0 : roll < 0.9 ? 1 : 2;
    const c = rand();
    const color =
      kind === 2 ? colors.gold
      : c < 0.42 ? colors.red
      : c < 0.56 ? colors.ruby
      : c < 0.86 ? colors.gold
      : colors.champagne;
    slots.push({ p, r: size, kind, birth: 0.12 + relative(p.y) * 0.5 + rand() * 0.1, color });
  }

  const seg = q.level === "high" ? 32 : 20;
  const ball = new THREE.SphereGeometry(1, seg, seg * 0.75);
  const dropProfile = [
    [0, -1.75], [0.05, -1.6], [0.14, -1.3], [0.42, -0.95], [0.72, -0.5], [0.82, -0.05],
    [0.7, 0.38], [0.4, 0.68], [0.22, 0.85], [0.18, 1.0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const drop = new THREE.LatheGeometry(new THREE.SplineCurve(dropProfile).getPoints(28), seg);
  const star = createStarGeometry(1.25, 0.55, 0.36);

  const gloss = { metalness: 0.72, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 };
  const materials = [
    decorMaterial(gloss, u, 0.05, 0.1),
    decorMaterial({ ...gloss, roughness: 0.28 }, u, 0.05, 0.1),
    decorMaterial({ metalness: 1, roughness: 0.25, flatShading: true, envMapIntensity: 1.6 }, u, 0.05, 0.16),
  ];
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const quat = new THREE.Quaternion();
  const s = new THREE.Vector3();

  [ball, drop, star].forEach((geo, kind) => {
    const list = slots.filter((o) => o.kind === kind);
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, materials[kind], list.length);
    const birth = new Float32Array(list.length);
    list.forEach((o, i) => {
      quat.setFromEuler(e.set(0, kind === 2 ? Math.atan2(o.p.x, o.p.z) : rand() * 6, 0));
      mesh.setMatrixAt(i, m.compose(o.p, quat, s.setScalar(o.r)));
      mesh.setColorAt(i, o.color);
      birth[i] = o.birth;
    });
    geo.setAttribute("aBirth", new THREE.InstancedBufferAttribute(birth, 1));
    mesh.frustumCulled = false;
    group.add(mesh);
  });

  // Attaches dorées
  const cap = new THREE.CylinderGeometry(0.24, 0.27, 0.24, 14);
  cap.translate(0, 1.06, 0);
  const loop = new THREE.TorusGeometry(0.13, 0.035, 6, 14);
  loop.translate(0, 1.28, 0);
  const capGeo = mergeGeometries([cap, loop])!;
  cap.dispose();
  loop.dispose();
  const caps = new THREE.InstancedMesh(
    capGeo,
    decorMaterial({ color: "#ffcf77", metalness: 1, roughness: 0.3 }, u, 0.05, 0.05),
    slots.length,
  );
  const capBirth = new Float32Array(slots.length);
  slots.forEach((o, i) => {
    caps.setMatrixAt(i, m.compose(o.p, quat.identity(), s.setScalar(o.r)));
    capBirth[i] = o.birth;
  });
  capGeo.setAttribute("aBirth", new THREE.InstancedBufferAttribute(capBirth, 1));
  caps.frustumCulled = false;
  group.add(caps);
  return group;
}

/** Points d'une guirlande en hélice, posée sur l'extérieur du feuillage. */
function helix(count: number, turns: number, phase: number, y0: number, y1: number, sprigs: Sprig[], snap: number) {
  const tips = sprigs
    .filter((s) => s.t > 0.55)
    .map((s) => s.position.clone().addScaledVector(s.direction, s.scale * 0.75));
  const out: { p: THREE.Vector3; f: number }[] = [];
  const near = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    // Plus de points en bas, où la circonférence est plus grande
    const f = 1 - Math.sqrt(1 - (i / (count - 1)) * 0.985);
    const a = phase + f * turns * Math.PI * 2;
    const y = lerp(y0, y1, f) - Math.pow(Math.abs(Math.sin(a * 3.5)), 2) * lerp(0.2, 0.04, f);
    const r = crownRadius(y + 0.15) * 1.0 + 0.06;
    const p = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    if (snap > 0) {
      let best = 0.55;
      for (const t of tips) {
        const d = t.distanceTo(p);
        if (d < best) {
          best = d;
          near.copy(t);
        }
      }
      if (best < 0.55) p.lerp(near, snap);
    }
    out.push({ p, f });
  }
  return out;
}

/** Guirlande lumineuse : ampoules scintillantes. Renvoie aussi les sources à précalculer sur le feuillage. */
export function createLights(sprigs: Sprig[], { u, q }: BuildContext) {
  const rand = createRandom(8);
  const strand = helix(q.bulbs, 8.5, 0.4, 2.4, 9.45, sprigs, 0.62);
  const warm = new THREE.Color("#ffc774");
  const tones = [warm, warm, warm, new THREE.Color("#fff0d0"), new THREE.Color("#ff6a4d"), new THREE.Color("#7fb2ff")];

  const position = new Float32Array(strand.length * 3);
  const color = new Float32Array(strand.length * 3);
  const data = new Float32Array(strand.length * 2);
  const lights: BakedLight[] = [];
  strand.forEach(({ p, f }, i) => {
    const c = tones[Math.floor(rand() * tones.length)];
    p.toArray(position, i * 3);
    c.toArray(color, i * 3);
    data.set([rand(), f], i * 2);
    lights.push({ position: p, color: c });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geo.setAttribute("aData", new THREE.BufferAttribute(data, 2));

  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...u },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime, uPx, uDecor, uBoost, uWaveY, uWaveAmp, uMoodMix;
        uniform vec3 uMood;
        attribute vec3 color;
        attribute vec2 aData;
        varying vec3 vCol;
        void main() {
          float on = smoothstep(aData.y * 0.7, aData.y * 0.7 + 0.22, uDecor);
          float tw = 0.72 + 0.28 * sin(uTime * (1.4 + aData.x * 2.2) + aData.x * 40.0);
          float chase = pow(0.5 + 0.5 * sin(aData.y * 60.0 - uTime * 1.1), 8.0) * 0.5;
          float wave = exp(-pow((position.y - uWaveY) * 1.1, 2.0)) * uWaveAmp;
          float power = on * (tw + chase + uBoost * 1.2 + wave * 1.8);
          vCol = mix(color, uMood * 2.1, uMoodMix) * power;
          vec4 mv = viewMatrix * vec4(position, 1.0);
          mv.xyz += normalize(-mv.xyz) * 0.16;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(2.0, (0.36 + 0.14 * min(power, 2.0) + 0.16 * uMoodMix) * on * uPx / -mv.z);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vCol;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = smoothstep(0.26, 0.08, d);
          float halo = pow(1.0 - d, 2.8) * 0.55;
          float lum = max(vCol.r, max(vCol.g, vCol.b));
          gl_FragColor = vec4(vCol * (halo * 0.62 + core * 0.95) + mix(vec3(1.0, 0.86, 0.62), vec3(0.8), step(1.0, lum)) * core * min(lum, 1.6) * 0.3, 1.0);
          ${GLSL_OUTPUT}
        }
      `,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 3;
  return { points, lights };
}

/** Guirlande de perles dorées, décalée par rapport aux lumières. */
export function createBeads(sprigs: Sprig[], { u, q }: BuildContext) {
  const count = q.level === "high" ? 760 : 380;
  const strand = helix(count, 6.5, 2.2, 2.6, 9.1, sprigs, 0);
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(
    geo,
    decorMaterial({ color: "#ffcb6b", metalness: 1, roughness: 0.22, envMapIntensity: 1.7 }, u, 0, 0.18),
    count,
  );
  const birth = new Float32Array(count);
  const m = new THREE.Matrix4();
  const base = q.level === "high" ? 0.042 : 0.055;
  strand.forEach(({ p, f }, i) => {
    const r = base * (i % 6 === 0 ? 1.55 : 1) * lerp(1, 0.75, f);
    mesh.setMatrixAt(i, m.makeScale(r, r, r).setPosition(p));
    birth[i] = f * 0.7;
  });
  geo.setAttribute("aBirth", new THREE.InstancedBufferAttribute(birth, 1));
  mesh.frustumCulled = false;
  return mesh;
}
