import * as THREE from "three";
import { createRandom, GLSL_NOISE, GLSL_OUTPUT, lerp, type BuildContext } from "./shared";
import { crownRadius } from "./treeStructure";

const POINT_FRAGMENT = /* glsl */ `
  varying vec3 vCol;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = pow(1.0 - d, 2.0) + smoothstep(0.35, 0.0, d) * 0.8;
    gl_FragColor = vec4(vCol * a, 1.0);
    ${GLSL_OUTPUT}
  }
`;

const additive = {
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
} as const;

/** Disque galactique : bras spiraux, poussières, anneaux orbitaux. */
export function createGalaxy({ u, q }: BuildContext) {
  const rand = createRandom(1995);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const group = new THREE.Group();
  const disc = new THREE.Group();
  disc.rotation.set(0.1, 0, -0.05);
  group.add(disc);

  const local = {
    uForm: { value: 0 },
    uSpin: { value: 0 },
    uRingSpin: { value: 0 },
    uRings: { value: 0 },
    uFlow: { value: 0 },
    uAmbient: { value: 0 },
  };

  // --- Bras spiraux -------------------------------------------------------
  {
    const n = q.galaxy;
    const pos = new Float32Array(n * 3);
    const orbit = new Float32Array(n * 4);
    const color = new Float32Array(n * 3);
    const gold = new THREE.Color("#ffcf7d");
    const white = new THREE.Color("#fff6e6");
    const blue = new THREE.Color("#5b9dff");
    const deep = new THREE.Color("#2f55d8");
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const arm = i % 4;
      const x = rand();
      const r = 0.55 + Math.pow(x, 0.72) * 14.5;
      const scatter = gauss() * (0.42 + 0.35 * Math.exp(-r * 0.3)) + (rand() < 0.16 ? gauss() * 2.4 : 0);
      const angle = (arm / 4) * Math.PI * 2 + Math.log(r / 0.55) * 1.75 + scatter;
      const thick = 0.12 + 0.55 * Math.exp(-r * 0.55);
      pos.set([gauss() * 0.25, gauss() * thick * (1 + r * 0.05), gauss() * 0.25], i * 3);
      const special = rand();
      orbit.set([r, angle, lerp(0.055, 0.13, Math.pow(rand(), 3)) * (special > 0.985 ? 2.6 : 1), rand()], i * 4);
      const f = r / 15;
      if (f < 0.26) c.copy(gold).lerp(white, rand() * 0.6);
      else c.copy(rand() < 0.2 ? gold : blue).lerp(rand() < 0.35 ? white : deep, rand() * 0.65);
      if (special > 0.985) c.copy(white);
      c.multiplyScalar(lerp(1.0, 0.42, Math.pow(f, 0.8)) * lerp(0.55, 1.1, rand())).toArray(color, i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aOrbit", new THREE.BufferAttribute(orbit, 4));
    geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        ...additive,
        uniforms: { ...u, ...local },
        vertexShader: /* glsl */ `
          uniform float uTime, uPx, uForm, uSpin, uShake, uBoost;
          attribute vec4 aOrbit;
          attribute vec3 color;
          varying vec3 vCol;
          void main() {
            float rnd = aOrbit.w;
            float f = smoothstep(rnd * 0.35, rnd * 0.35 + 0.65, uForm);
            float ang = aOrbit.y - uSpin - (1.0 - f) * (3.5 + 3.0 * rnd);
            float r = aOrbit.x * f + (1.0 - f) * f * 3.0 * sin(rnd * 30.0);
            vec3 p = vec3(cos(ang) * r, 0.0, sin(ang) * r) + position * f;
            p.y += (1.0 - f) * f * sin(rnd * 71.0) * 6.0;
            p += sin(uTime * 38.0 + rnd * 90.0) * 0.05 * uShake;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float px = aOrbit.z * uPx / -mv.z;
            gl_PointSize = clamp(px, 1.4, 26.0);
            float tw = 0.75 + 0.25 * sin(uTime * (0.8 + rnd * 2.0) + rnd * 50.0);
            vCol = color * tw * smoothstep(0.0, 0.12, f) * min(1.0, px / 1.4) * (1.0 + uBoost * 0.5)
                 * (1.0 + (1.0 - f) * 0.9);
          }
        `,
        fragmentShader: POINT_FRAGMENT,
      }),
    );
    points.frustumCulled = false;
    disc.add(points);
  }

  // --- Nappe de poussière et coeur lumineux ---------------------------------
  {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.ShaderMaterial({
        ...additive,
        side: THREE.DoubleSide,
        uniforms: { ...u, ...local },
        vertexShader: /* glsl */ `
          varying vec2 vP;
          void main() {
            vP = position.xy;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uForm, uSpin, uBoost, uDecor;
          varying vec2 vP;
          ${GLSL_NOISE}
          void main() {
            float r = length(vP);
            if (r > 18.0) discard;
            float a = atan(vP.y, vP.x);
            float arms = 0.5 + 0.5 * cos(4.0 * (a + uSpin * -1.0 + log(max(r, 0.5) / 0.55) * 1.75));
            float cs = cos(uSpin), sn = sin(uSpin);
            vec2 q = mat2(cs, -sn, sn, cs) * vP;
            float n = vnoise(q * 0.7) * 0.6 + vnoise(q * 1.7 + 7.0) * 0.4;
            float edge = smoothstep(17.0 * uForm + 0.01, 3.0 * uForm, r);
            float dust = pow(arms, 1.6) * n * edge * smoothstep(0.4, 3.0, r);
            vec3 col = mix(vec3(0.75, 0.42, 0.16), vec3(0.07, 0.16, 0.52), smoothstep(1.0, 6.5, r)) * dust * 0.26;
            float core = exp(-r * 1.05) * 0.75 + exp(-r * r * 2.2) * 0.8;
            col += vec3(1.0, 0.70, 0.34) * core * uForm * (0.8 + uBoost * 0.5);
            col += (hash21(gl_FragCoord.xy) - 0.5) / 400.0;
            gl_FragColor = vec4(max(col, 0.0) * uForm, 1.0);
            ${GLSL_OUTPUT}
          }
        `,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    disc.add(plane);
  }

  // --- Anneaux orbitaux ----------------------------------------------------
  const ringSpecs = [
    { r: 5.3, y: 0.7, tilt: [0.1, 0.13], speed: 0.42, color: "#ffd88a", power: 1.0 },
    { r: 6.7, y: 2.3, tilt: [0.05, -0.24], speed: -0.27, color: "#8fbcff", power: 0.72 },
    { r: 8.4, y: 3.6, tilt: [-0.1, 0.36], speed: 0.17, color: "#fff0d2", power: 0.5 },
  ].slice(0, q.rings);
  for (const spec of ringSpecs) {
    const holder = new THREE.Group();
    holder.position.y = spec.y;
    holder.rotation.set(spec.tilt[0], 0, spec.tilt[1]);
    const n = q.level === "high" ? 620 : 300;
    const data = new Float32Array(n * 4);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      data.set([rand() * Math.PI * 2, gauss() * 0.13, gauss() * 0.05, rand()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aData", new THREE.BufferAttribute(data, 4));
    const uniforms = {
      ...u,
      ...local,
      uR: { value: spec.r },
      uSpeed: { value: spec.speed },
      uColor: { value: new THREE.Color(spec.color) },
      uPower: { value: spec.power },
    };
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        ...additive,
        uniforms,
        vertexShader: /* glsl */ `
          uniform float uTime, uPx, uR, uSpeed, uPower, uRings, uRingSpin, uBoost;
          uniform vec3 uColor;
          attribute vec4 aData;
          varying vec3 vCol;
          void main() {
            float head = uRingSpin * uSpeed;
            float ang = aData.x + head * 0.6;
            float r = (uR + aData.y) * mix(0.35, 1.0, smoothstep(0.0, 0.8, uRings));
            vec3 p = vec3(cos(ang) * r, aData.z, sin(ang) * r);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            // Une comète parcourt l'anneau et laisse une traînée
            float trail = fract((head * 1.6 - ang) / 6.28318 * sign(uSpeed));
            float comet = pow(1.0 - trail, 5.0);
            float px = (0.045 + 0.06 * aData.w * aData.w + comet * 0.05) * uPx / -mv.z;
            gl_PointSize = clamp(px, 1.4, 20.0);
            vCol = uColor * (0.16 + comet * 1.35) * uPower * uRings
                 * (0.6 + 0.4 * sin(uTime * 2.0 + aData.w * 40.0)) * (1.0 + uBoost);
          }
        `,
        fragmentShader: POINT_FRAGMENT,
      }),
    );
    const line = new THREE.Mesh(
      new THREE.TorusGeometry(spec.r, 0.009, 4, 220),
      new THREE.ShaderMaterial({
        ...additive,
        uniforms,
        vertexShader: /* glsl */ `
          uniform float uRings, uR, uRingSpin, uSpeed;
          varying float vA;
          void main() {
            vA = atan(position.y, position.x);
            vec3 p = position * mix(0.35, 1.0, smoothstep(0.0, 0.8, uRings));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uRings, uPower, uRingSpin, uSpeed, uBoost;
          uniform vec3 uColor;
          varying float vA;
          void main() {
            float trail = fract((uRingSpin * uSpeed * 1.6 - vA) / 6.28318 * sign(uSpeed));
            float i = 0.1 + pow(1.0 - trail, 5.0) * 1.1;
            gl_FragColor = vec4(uColor * i * uPower * uRings * (1.0 + uBoost), 1.0);
            ${GLSL_OUTPUT}
          }
        `,
      }),
    );
    line.rotation.x = Math.PI / 2;
    points.frustumCulled = false;
    holder.add(points, line);
    group.add(holder);
  }

  // --- Poussière d'or : converge vers le centre, puis flotte autour du sapin ----
  {
    const n = q.dust;
    const pos = new Float32Array(n * 3);
    const data = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const y = 0.4 + rand() * 10.6;
      pos.set([rand() * Math.PI * 2, y, crownRadius(y) + 0.35 + Math.pow(rand(), 2) * 2.4], i * 3);
      data.set([rand(), rand(), rand(), rand()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aData", new THREE.BufferAttribute(data, 4));
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        ...additive,
        uniforms: { ...u, ...local },
        vertexShader: /* glsl */ `
          uniform float uTime, uPx, uFlow, uAmbient, uGrow, uBoost, uShake;
          attribute vec4 aData;
          varying vec3 vCol;
          void main() {
            // Phase 1 : spirale vers le centre, puis montée le long du tronc
            float w = clamp(uFlow * 1.7 - aData.x * 0.7, 0.0, 1.0);
            float inward = smoothstep(0.0, 0.62, w);
            float climb = smoothstep(0.55, 1.0, w);
            float a1 = position.x + inward * 5.5 + climb * 5.0;
            float r1 = mix(5.0 + aData.y * 9.0, 0.12, inward)
                     + climb * (0.35 + aData.z * 0.5) * (1.0 - climb * 0.6);
            vec3 p1 = vec3(cos(a1) * r1, (aData.z - 0.5) * 2.2 * (1.0 - inward) + climb * (2.0 + aData.y * 7.5), sin(a1) * r1);
            float alpha1 = sin(3.14159 * w) * 1.5;

            // Phase 2 : lucioles en orbite lente autour du feuillage
            float a2 = position.x + uTime * (0.05 + 0.06 * aData.y);
            float y2 = position.y + sin(uTime * 0.35 + aData.z * 30.0) * 0.35;
            float r2 = position.z + sin(uTime * 0.28 + aData.w * 30.0) * 0.2;
            vec3 p2 = vec3(cos(a2) * r2, y2, sin(a2) * r2);
            float keep = step(aData.w, 0.42);
            float alpha2 = uAmbient * keep * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.3 + aData.x * 60.0), 2.0));

            float isFlow = step(0.0001, w) * step(w, 0.9999);
            vec3 p = mix(p2, p1, isFlow);
            p += sin(uTime * 40.0 + aData.w * 90.0) * 0.05 * uShake;
            float alpha = mix(alpha2, alpha1, isFlow);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float px = (0.07 + 0.09 * aData.y * aData.y) * uPx / -mv.z;
            gl_PointSize = clamp(px, 1.5, 22.0) * step(0.001, alpha);
            vCol = mix(vec3(1.0, 0.70, 0.30), vec3(1.0, 0.92, 0.74), aData.z) * alpha * (1.0 + uBoost);
          }
        `,
        fragmentShader: POINT_FRAGMENT,
      }),
    );
    points.frustumCulled = false;
    points.renderOrder = 2;
    group.add(points);
  }

  // --- Faisceau vertical pendant la naissance du sapin -------------------------
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 0.35, 13, 40, 1, true),
    new THREE.ShaderMaterial({
      ...additive,
      side: THREE.DoubleSide,
      uniforms: { uTime: u.uTime, uPower: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying float vFace;
        void main() {
          vUv = uv;
          vec3 n = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vFace = abs(dot(n, normalize(-mv.xyz)));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uPower;
        varying vec2 vUv;
        varying float vFace;
        void main() {
          float v = pow(1.0 - vUv.y, 1.8) * smoothstep(0.0, 0.02, vUv.y) * pow(vFace, 3.6);
          gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * v * uPower * 0.34, 1.0);
          ${GLSL_OUTPUT}
        }
      `,
    }),
  );
  beam.position.y = 6.5;
  group.add(beam);

  return {
    group,
    uniforms: local,
    setBeam(power: number) {
      beam.visible = power > 0.002;
      (beam.material as THREE.ShaderMaterial).uniforms.uPower.value = power;
    },
  };
}
