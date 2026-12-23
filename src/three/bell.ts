import * as THREE from "three";
import { createGlow, createStarGeometry } from "./shared";

/** Cloche de Noël dorée, tournée au profil, avec battant et frise d'étoiles. */
export function createBell() {
  const group = new THREE.Group();
  group.position.y = 5.3;
  const pivot = new THREE.Group();
  pivot.position.y = 1.25;
  group.add(pivot);
  const bell = new THREE.Group();
  bell.position.y = -1.25;
  pivot.add(bell);

  const gold = new THREE.MeshPhysicalMaterial({
    color: "#eba23a",
    metalness: 1,
    roughness: 0.2,
    clearcoat: 0.35,
    clearcoatRoughness: 0.15,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
    emissive: "#ff9a20",
    emissiveIntensity: 0,
  });
  const deepGold = new THREE.MeshStandardMaterial({ color: "#c98428", metalness: 1, roughness: 0.32, envMapIntensity: 0.9 });

  const outer = new THREE.SplineCurve(
    [
      [0.0, 1.0], [0.2, 0.985], [0.36, 0.92], [0.46, 0.78], [0.51, 0.55], [0.56, 0.25],
      [0.64, -0.05], [0.77, -0.32], [0.92, -0.5], [1.0, -0.6],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  ).getPoints(60);
  const inner = new THREE.SplineCurve(
    [
      [0.99, -0.67], [0.88, -0.6], [0.72, -0.38], [0.58, -0.08], [0.49, 0.25], [0.43, 0.6], [0.3, 0.82], [0.0, 0.88],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  ).getPoints(40);
  bell.add(new THREE.Mesh(new THREE.LatheGeometry([...outer, ...inner], 96), gold));

  const band = (radius: number, y: number, tube: number) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 96), deepGold);
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    bell.add(m);
  };
  band(0.5, 0.62, 0.018);
  band(0.525, 0.52, 0.011);
  band(0.715, -0.2, 0.016);
  band(0.765, -0.29, 0.024);
  band(0.985, -0.6, 0.026);

  const starGeo = createStarGeometry(0.105, 0.045, 0.03);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const s = new THREE.Mesh(starGeo, deepGold);
    s.position.set(Math.sin(a) * 0.592, 0.14, Math.cos(a) * 0.592);
    s.rotation.set(-0.18, a, 0, "YXZ");
    bell.add(s);
  }

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 14, 40), gold);
  crown.position.y = 1.15;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.1, 24), deepGold);
  neck.position.y = 1.02;
  bell.add(crown, neck);

  const clapper = new THREE.Group();
  clapper.position.y = 0.8;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 8), deepGold);
  rod.position.y = -0.68;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), gold);
  ball.position.y = -1.46;
  clapper.add(rod, ball);
  bell.add(clapper);

  const aura = createGlow("#ffb84f", 8, true);
  aura.position.z = -1.5;
  group.add(aura);

  const hit = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 8), new THREE.MeshBasicMaterial());
  hit.visible = false;
  group.add(hit);

  let struck = -100;
  return {
    group,
    hit,
    strike(time: number) {
      struck = time;
    },
    update(time: number, scale: number, glow: number) {
      group.visible = scale > 0.002;
      if (!group.visible) return;
      group.scale.setScalar(scale * 1.65);
      const t = time - struck;
      const swing = t < 9 ? 0.52 * Math.exp(-t * 0.62) * Math.sin(t * 5.4) : 0;
      pivot.rotation.z = swing + Math.sin(time * 1.15) * 0.035;
      pivot.rotation.x = Math.sin(time * 0.8 + 1) * 0.03 + 0.06;
      bell.rotation.y = time * 0.22;
      clapper.rotation.z = -swing * 0.95;
      gold.emissiveIntensity = glow * 0.05;
      (aura.material as THREE.SpriteMaterial).opacity = Math.min(0.8, 0.05 + glow * 0.2) * Math.min(1, scale);
    },
  };
}
