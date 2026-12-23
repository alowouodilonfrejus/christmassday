import * as THREE from "three";
import type { BuildContext } from "./shared";
import { createBranchWood, createFoliage, createInnerShadow, createTrunk } from "./treeFoliage";
import { createBeads, createLights, createOrnaments } from "./treeOrnaments";
import { buildBranches, buildSprigs, TREE } from "./treeStructure";

export { TREE, crownRadius } from "./treeStructure";

/** Assemble le sapin : tronc, bois, feuillage, boules, perles et lumières. */
export function createTree(ctx: BuildContext) {
  const group = new THREE.Group();
  const branches = buildBranches();
  const sprigs = buildSprigs(branches, ctx.q);
  const { points, lights } = createLights(sprigs, ctx);

  group.add(
    createTrunk(ctx),
    createInnerShadow(ctx),
    createBranchWood(branches, ctx),
    createFoliage(sprigs, lights, ctx),
    createBeads(sprigs, ctx),
    createOrnaments(branches, ctx),
    points,
  );

  // Volume invisible utilisé uniquement pour détecter les clics.
  const hit = new THREE.Mesh(
    new THREE.ConeGeometry(TREE.maxRadius + 0.2, 8.6, 14),
    new THREE.MeshBasicMaterial(),
  );
  hit.position.y = 5.7;
  hit.visible = false;
  group.add(hit);
  return { group, hit };
}
