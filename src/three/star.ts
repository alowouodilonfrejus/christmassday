import * as THREE from "three";
import { createGlow, createStarGeometry, GLSL_OUTPUT, type BuildContext } from "./shared";
import { TREE } from "./treeStructure";

/** L'étoile du sommet : volume doré facetté, halo et rayons doux. */
export function createStar({ u }: BuildContext) {
  const group = new THREE.Group();
  group.position.y = TREE.starY;

  const material = new THREE.MeshStandardMaterial({
    color: "#ffc95a",
    metalness: 0.85,
    roughness: 0.22,
    emissive: "#ff9d1e",
    emissiveIntensity: 0,
    flatShading: true,
    envMapIntensity: 1.6,
  });
  const body = new THREE.Mesh(createStarGeometry(0.72, 0.31, 0.24), material);
  const socket = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.5, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: "#e0a640", metalness: 1, roughness: 0.3, side: THREE.DoubleSide }),
  );
  socket.position.y = -0.6;
  body.add(socket);

  const halo = createGlow("#ffc566", 5.2, false);
  halo.renderOrder = 4;

  const rays = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 8.5),
    new THREE.ShaderMaterial({
      uniforms: { uTime: u.uTime, uPower: { value: 0 } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime, uPower;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          float a = atan(vUv.y, vUv.x);
          float fine = pow(0.5 + 0.5 * cos(a * 11.0 + uTime * 0.21), 5.0) * 0.4
                     + pow(0.5 + 0.5 * cos(a * 7.0 - uTime * 0.13 + 1.0), 7.0) * 0.6;
          // Scintillement en croix, long et très fin
          float cross1 = exp(-abs(vUv.x) * 70.0) * exp(-abs(vUv.y) * 3.4)
                       + exp(-abs(vUv.y) * 70.0) * exp(-abs(vUv.x) * 2.6);
          float fall = pow(max(0.0, 1.0 - r), 2.4);
          float i = (fine * fall * 0.22 + cross1 * 0.55 * max(0.0, 1.0 - r)) * uPower;
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.42) * i, 1.0);
          ${GLSL_OUTPUT}
        }
      `,
    }),
  );
  rays.renderOrder = 4;

  const light = new THREE.PointLight("#ffcf7a", 0, 14, 1.6);
  light.position.set(0, 0.1, 0.9);
  group.add(body, halo, rays, light);
  body.scale.setScalar(0);

  return {
    group,
    /** scale : apparition 0..1 ; power : intensité lumineuse ; hover : 0..1 */
    update(time: number, camera: THREE.Camera, azimuth: number, scale: number, power: number, hover: number) {
      const s = Math.max(0.0001, scale * (1 + hover * 0.12));
      body.scale.setScalar(s);
      body.rotation.y = azimuth + Math.sin(time * 0.6) * 0.32;
      const twinkle = 1 + Math.sin(time * 2.3) * 0.05 + Math.sin(time * 5.1) * 0.03;
      const p = power * twinkle * (1 + hover * 0.7);
      material.emissiveIntensity = 0.05 + p * 0.3;
      (halo.material as THREE.SpriteMaterial).opacity = Math.min(1, p * 0.26);
      halo.scale.setScalar((4.2 + p * 1.1) * Math.min(1, scale + 0.001));
      rays.quaternion.copy(camera.quaternion);
      (rays.material as THREE.ShaderMaterial).uniforms.uPower.value = p * scale;
      light.intensity = p * 14 * scale;
    },
  };
}
