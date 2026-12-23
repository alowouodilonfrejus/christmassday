import * as THREE from "three";
import { createRandom, GLSL_NOISE, GLSL_OUTPUT, lerp, type BuildContext } from "./shared";

/** Ciel profond : dôme nébuleux et étoiles scintillantes sur plusieurs profondeurs. */
export function createCosmos({ u, q }: BuildContext) {
  const group = new THREE.Group();
  const local = { uStars: { value: 0 }, uFlash: { value: 0 } };

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(190, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...local },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uStars, uFlash;
        varying vec3 vDir;
        ${GLSL_NOISE}
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = mix(vec3(0.0022, 0.0042, 0.0115), vec3(0.0014, 0.0017, 0.0028), smoothstep(-0.05, 0.75, abs(h)));
          vec2 p = vec2(atan(d.x, -d.z) * 2.2, h * 4.0);
          float n = vnoise(p * 1.4 + 3.0) * 0.6 + vnoise(p * 3.4) * 0.4;
          float band = exp(-pow((h - 0.16 - 0.22 * sin(p.x * 0.6)) * 3.2, 2.0));
          col += vec3(0.010, 0.022, 0.062) * band * smoothstep(0.32, 0.9, n);
          col += vec3(0.030, 0.013, 0.008) * band * smoothstep(0.62, 1.0, n) * 0.6;
          col *= uStars * (1.0 + uFlash * 1.4);
          col += (hash21(gl_FragCoord.xy) - 0.5) * 0.0011 * uStars;
          gl_FragColor = vec4(max(col, 0.0), 1.0);
          ${GLSL_OUTPUT}
        }
      `,
    }),
  );
  dome.renderOrder = -2;
  group.add(dome);

  const rand = createRandom(606);
  const n = q.stars;
  const pos = new Float32Array(n * 3);
  const data = new Float32Array(n * 2);
  const color = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = rand() * 2 - 1;
    const a = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - y * y);
    const r = lerp(48, 170, rand());
    pos.set([Math.cos(a) * s * r, y * r, Math.sin(a) * s * r], i * 3);
    data.set([rand(), lerp(0.8, 2.4, Math.pow(rand(), 5))], i * 2);
    c.set(rand() < 0.22 ? "#ffdca6" : rand() < 0.5 ? "#a9c8ff" : "#ffffff");
    c.multiplyScalar(lerp(0.25, 1, Math.pow(rand(), 2))).toArray(color, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aData", new THREE.BufferAttribute(data, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const stars = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...u, ...local, uDpr: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uTime, uStars, uFlash, uDpr, uShake;
        attribute vec2 aData;
        attribute vec3 color;
        varying vec3 vCol;
        void main() {
          vec3 p = position + sin(uTime * 34.0 + aData.x * 90.0) * 0.12 * uShake;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          float on = smoothstep(aData.x * 0.7, aData.x * 0.7 + 0.3, uStars);
          float tw = 0.7 + 0.3 * sin(uTime * (0.6 + aData.x * 2.0) + aData.x * 80.0);
          gl_PointSize = (aData.y * 1.7 + 0.6) * uDpr * (1.0 + uFlash * 0.35);
          vCol = color * on * tw * (1.0 + uFlash * 1.5);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vCol;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vCol * smoothstep(1.0, 0.0, d) * 1.4, 1.0);
          ${GLSL_OUTPUT}
        }
      `,
    }),
  );
  stars.frustumCulled = false;
  stars.renderOrder = -1;
  group.add(stars);

  return { group, uniforms: local, starMaterial: stars.material };
}
