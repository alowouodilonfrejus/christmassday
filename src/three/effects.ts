import * as THREE from "three";
import { createRandom, GLSL_OUTPUT, type BuildContext } from "./shared";
import { crownRadius } from "./treeStructure";

const SLOTS = 10;
export const FIREWORK_RISE = 0.85;

/** 0 : fusée classique ; 1 : explosion de l'étoile ; 2 : pluie de paillettes. */
type BurstKind = 0 | 1 | 2;

/** Feux d'artifice entièrement calculés sur le GPU, dans un tampon fixe et réutilisé. */
export function createFireworks({ u, q }: BuildContext) {
  const rand = createRandom(314);
  const TRAIL = q.level === "high" ? 7 : 5;
  const perSlot = q.sparks * TRAIL;
  const n = SLOTS * perSlot;
  const dir = new Float32Array(n * 3);
  const data = new Float32Array(n * 3);
  let i = 0;
  for (let s = 0; s < SLOTS; s++) {
    for (let p = 0; p < q.sparks; p++) {
      const y = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(1 - y * y);
      // Deux coquilles : une grande sphère nette et un coeur plus petit
      const speed = p % 4 === 0 ? 0.35 + rand() * 0.25 : 0.86 + rand() * 0.18;
      const rnd = rand();
      for (let k = 0; k < TRAIL; k++, i++) {
        dir.set([Math.cos(a) * r * speed, y * speed, Math.sin(a) * r * speed], i * 3);
        data.set([s, k / TRAIL, rnd], i * 3);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(dir, 3));
  geo.setAttribute("aData", new THREE.BufferAttribute(data, 3));

  const origins = Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 0, 0, -1000));
  const colorsA = Array.from({ length: SLOTS }, () => new THREE.Color());
  const colorsB = Array.from({ length: SLOTS }, () => new THREE.Color());
  const kinds = new Float32Array(SLOTS);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: u.uTime,
      uPx: u.uPx,
      uOrigin: { value: origins },
      uColA: { value: colorsA },
      uColB: { value: colorsB },
      uKind: { value: kinds },
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uPx;
      uniform vec4 uOrigin[${SLOTS}];
      uniform vec3 uColA[${SLOTS}];
      uniform vec3 uColB[${SLOTS}];
      uniform float uKind[${SLOTS}];
      attribute vec3 aData;
      varying vec3 vCol;
      void main() {
        int s = int(aData.x + 0.5);
        vec4 o = uOrigin[s];
        float kind = uKind[s];
        float lag = aData.y, rnd = aData.z;
        float t = uTime - o.w;
        vec3 p = o.xyz;
        float alpha = 0.0;
        float size = 0.17;
        vec3 col = mix(uColA[s], uColB[s], step(0.62, rnd));

        if (t > 0.0 && t < 6.0) {
          if (kind < 0.5 && t < ${FIREWORK_RISE.toFixed(2)}) {
            // Montée de la fusée
            float rt = clamp((t - lag * 0.22) / ${FIREWORK_RISE.toFixed(2)}, 0.0, 1.0);
            p.y -= 9.0 * pow(1.0 - rt, 2.0);
            p.xz += (rnd - 0.5) * 0.12;
            alpha = step(rnd, 0.08) * (1.0 - lag) * 1.4 * smoothstep(0.0, 0.1, t);
            col = vec3(1.0, 0.8, 0.5);
          } else {
            float et = t - (kind < 0.5 ? ${FIREWORK_RISE.toFixed(2)} : 0.0);
            float lt = max(0.0, et - lag * (kind < 0.5 ? 0.2 : 0.1));
            float life = (kind < 0.5 ? 2.5 : kind < 1.5 ? 3.0 : 4.6) * (0.65 + 0.5 * rnd);
            float reach = kind < 0.5 ? 3.9 : kind < 1.5 ? 4.6 : 3.4;
            float drag = kind < 0.5 ? 2.3 : kind < 1.5 ? 2.0 : 1.3;
            vec3 d = position;
            if (kind > 1.5) d.y = d.y * 0.4 + 0.25;
            p += d * reach * (1.0 - exp(-drag * lt));
            float g = kind < 0.5 ? 0.34 : kind < 1.5 ? 0.42 : 0.62;
            p.y -= g * lt * lt;
            if (kind > 1.5) p.x += sin(lt * 3.0 + rnd * 40.0) * 0.12 * lt;
            float a = clamp(1.0 - et / life, 0.0, 1.0);
            // Étincelles en fin de course
            float crackle = mix(1.0, step(0.45, fract(sin(rnd * 91.7 + floor(uTime * 16.0)) * 437.5)) * 1.7,
                                smoothstep(0.65, 0.25, a));
            alpha = pow(a, 1.3) * (1.0 - lag * 0.9) * crackle;
            col = mix(col, vec3(1.0, 0.95, 0.85), exp(-et * 5.0));
            alpha *= mix(0.03, 1.0, smoothstep(0.0, 0.3, et)) * (1.0 + 1.2 * exp(-et * 4.0));
            size = mix(0.2, 0.12, lag);
          }
        }
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = alpha > 0.003 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = clamp(size * uPx / -mv.z, 1.8, 24.0);
        vCol = col * alpha;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vCol;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        gl_FragColor = vec4(vCol * (pow(1.0 - d, 2.0) + smoothstep(0.4, 0.0, d)), 1.0);
        ${GLSL_OUTPUT}
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;

  let next = 0;
  return {
    points,
    burst(position: THREE.Vector3, kind: BurstKind, a: string, b: string, delay = 0) {
      const s = next;
      next = (next + 1) % SLOTS;
      origins[s].set(position.x, position.y, position.z, u.uTime.value + delay);
      colorsA[s].set(a);
      colorsB[s].set(b);
      kinds[s] = kind;
    },
  };
}

/** Ondes lumineuses circulaires (cloche, étoile, sapin). */
export function createShockwaves() {
  const group = new THREE.Group();
  const waves = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uP: { value: 1 }, uColor: { value: new THREE.Color() } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uP;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float r = length(vUv);
            float e = 1.0 - pow(1.0 - uP, 2.4);
            float d = r - e * 0.94;
            float ring = exp(-d * d * 26000.0) * 1.3 + exp(-abs(d) * 46.0) * 0.3 + exp(-max(-d, 0.0) * 7.0) * step(d, 0.0) * 0.09;
            float i = ring * pow(1.0 - uP, 1.6) * step(r, 1.0);
            gl_FragColor = vec4(uColor * i, 1.0);
            ${GLSL_OUTPUT}
          }
        `,
      }),
    );
    mesh.visible = false;
    mesh.renderOrder = 4;
    group.add(mesh);
    return { mesh, start: -100, duration: 1, billboard: true };
  });
  let next = 0;
  return {
    group,
    fire(time: number, position: THREE.Vector3, size: number, duration: number, color: string, billboard: boolean) {
      const w = waves[next];
      next = (next + 1) % waves.length;
      w.start = time;
      w.duration = duration;
      w.billboard = billboard;
      w.mesh.position.copy(position);
      w.mesh.scale.setScalar(size);
      w.mesh.rotation.set(-Math.PI / 2, 0, 0);
      (w.mesh.material as THREE.ShaderMaterial).uniforms.uColor.value.set(color);
    },
    update(time: number, camera: THREE.Camera) {
      for (const w of waves) {
        const p = (time - w.start) / w.duration;
        w.mesh.visible = p >= 0 && p < 1;
        if (!w.mesh.visible) continue;
        if (w.billboard) w.mesh.quaternion.copy(camera.quaternion);
        (w.mesh.material as THREE.ShaderMaterial).uniforms.uP.value = p;
      }
    },
  };
}

const MAX_WISHES = 40;

/** Chaque voeu devient une petite lumière en orbite autour du sapin. */
export function createWishLights({ u }: BuildContext) {
  const rand = createRandom(99);
  const from = new Float32Array(MAX_WISHES * 3);
  const orbit = new Float32Array(MAX_WISHES * 4);
  const life = new Float32Array(MAX_WISHES * 2).fill(-1000);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(from, 3));
  geo.setAttribute("aOrbit", new THREE.BufferAttribute(orbit, 4));
  geo.setAttribute("aLife", new THREE.BufferAttribute(life, 2));
  geo.setDrawRange(0, 0);
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: u.uTime, uPx: u.uPx, uShow: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime, uPx, uShow;
        attribute vec4 aOrbit;
        attribute vec2 aLife;
        varying float vPower;
        void main() {
          float age = uTime - aLife.x;
          float pulse = exp(-max(0.0, uTime - aLife.y) * 1.1) * step(aLife.y, uTime);
          float k = smoothstep(0.0, 2.6, age);
          float a = aOrbit.z + uTime * aOrbit.w;
          vec3 home = vec3(cos(a) * aOrbit.x, aOrbit.y + sin(uTime * 0.5 + aOrbit.z * 5.0) * 0.25, sin(a) * aOrbit.x);
          vec3 p = mix(position, home, k);
          p.y += sin(3.14159 * k) * 2.2;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vPower = uShow * (0.8 + 0.2 * sin(uTime * 2.0 + aOrbit.z * 9.0)) * (1.0 + (1.0 - k) * 1.2 + pulse * 2.0);
          gl_PointSize = clamp((0.62 + (1.0 - k) * 0.7 + pulse * 1.2) * uPx / -mv.z, 6.0, 110.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vPower;
        void main() {
          vec2 p = (gl_PointCoord - 0.5) * 2.0;
          float d = length(p);
          if (d > 1.0) discard;
          float cross1 = exp(-abs(p.x) * 26.0) * (1.0 - abs(p.y)) + exp(-abs(p.y) * 26.0) * (1.0 - abs(p.x));
          float i = smoothstep(0.2, 0.0, d) * 1.6 + pow(1.0 - d, 3.5) * 0.5 + cross1 * 0.5 * (1.0 - d);
          gl_FragColor = vec4(mix(vec3(1.0, 0.76, 0.36), vec3(1.0, 0.96, 0.88), smoothstep(0.3, 0.0, d)) * i * vPower, 1.0);
          ${GLSL_OUTPUT}
        }
      `,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 5;

  const slots: string[] = [];
  const flush = () => {
    for (const key of ["position", "aOrbit", "aLife"]) geo.attributes[key].needsUpdate = true;
    geo.setDrawRange(0, slots.length);
  };
  return {
    points,
    /** Synchronise les lumières avec la liste de voeux ; les nouvelles partent de `origin`. */
    sync(ids: string[], origin: THREE.Vector3 | null) {
      const wanted = ids.slice(0, MAX_WISHES);
      for (let i = slots.length - 1; i >= 0; i--) {
        if (wanted.includes(slots[i])) continue;
        const last = slots.length - 1;
        from.copyWithin(i * 3, last * 3, last * 3 + 3);
        orbit.copyWithin(i * 4, last * 4, last * 4 + 4);
        life.copyWithin(i * 2, last * 2, last * 2 + 2);
        slots[i] = slots[last];
        slots.pop();
      }
      for (const id of wanted) {
        if (slots.includes(id)) continue;
        const i = slots.length;
        slots.push(id);
        const y = 2.4 + rand() * 6.6;
        orbit.set([crownRadius(y) + 1.0 + rand() * 1.3, y, rand() * 6.28, (0.07 + rand() * 0.06) * (rand() < 0.5 ? -1 : 1)], i * 4);
        if (origin) origin.toArray(from, i * 3);
        life.set([origin ? u.uTime.value : u.uTime.value - 100, 1e6], i * 2);
      }
      flush();
    },
    pulse(id: string) {
      const i = slots.indexOf(id);
      if (i < 0) return;
      life[i * 2 + 1] = u.uTime.value;
      flush();
    },
  };
}
