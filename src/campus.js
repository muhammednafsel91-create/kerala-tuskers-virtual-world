import * as THREE from "three";
import { KTFC_CONFIG, MASTER_PLAN_ZONES, CAMPUS_ROADS } from "./config.js";
import {
  createGrassTextures,
  createLateriteTextures,
  createRoadTextures,
  createConcreteTextures,
  createWoodTextures,
  createPalmBarkTextures,
  createParkingLotTexture,
  createFanPlazaTexture,
  createSignboardTexture,
} from "./textures.js";
import { buildConstructionZone, buildSignboard } from "./construction.js";
import { buildRainAndDrainage } from "./rainfx.js";
import { buildLivingCampus } from "./livingCampus.js";
import { buildWayfindingSignposts } from "./wayfinding.js";
import { createCollisionWorld } from "./collision.js";
import { createBillboardSystem } from "./billboards.js";
import { buildCampusProps } from "./campusProps.js";
import { createEndlessSouthAvenue } from "./endlessSouth.js";
import { createGeometricFountain, getVolumetricHaloTexture } from "./geometricStyle.js";

function createRng(seed = 5055) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function mergeSimple(geometries) {
  const arr = geometries.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  let total = 0;
  for (const g of arr) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nrm = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let off = 0;
  for (const g of arr) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, off * 3);
    nrm.set(g.attributes.normal.array, off * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
    off += c;
    g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  m.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return m;
}

function createPalmTrunkGeo() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, 3.2, 0.2),
    new THREE.Vector3(1.1, 6.6, 0.3),
    new THREE.Vector3(1.6, 9.8, 0.14),
    new THREE.Vector3(1.8, 12.2, 0.0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 12, 0.26, 7, false);
  const p = geo.attributes.position;
  const pt = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = THREE.MathUtils.clamp(y / 12.2, 0, 1);
    curve.getPointAt(t, pt);
    dir.set(x - pt.x, y - pt.y, z - pt.z);
    const taper = THREE.MathUtils.lerp(1.48, 0.56, t) + (t < 0.08 ? (0.08 - t) * 3.0 : 0);
    p.setXYZ(i, pt.x + dir.x * taper, pt.y + dir.y * taper, pt.z + dir.z * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPalmCrownGeo() {
  const parts = [];
  const count = 11;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.12;
    const tier = i % 3 === 0 ? 0.38 : i % 3 === 1 ? 0.12 : -0.18;
    const len = i % 3 === 0 ? 4.4 : 5.0;
    const droop = i % 3 === 0 ? 1.2 : 2.25;
    const plane = new THREE.PlaneGeometry(0.95, len, 2, 7);
    const p = plane.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const px = p.getX(v), py = p.getY(v);
      const t = (py + len / 2) / len;
      const wScale = Math.sin(t * Math.PI) * 0.94 + 0.14;
      const archY = Math.sin(t * Math.PI * 0.88) * (1.25 + tier * 1.4) - t * t * droop;
      p.setXYZ(v, px * wScale, archY - Math.abs(px) * 0.28, t * len);
    }
    plane.rotateY(angle);
    plane.computeVertexNormals();
    parts.push(plane);
  }
  return mergeSimple(parts);
}

function createLeafyTrunkGeo() {
  const main = new THREE.CylinderGeometry(0.28, 0.46, 3.6, 8); main.translate(0, 1.8, 0);
  const b1 = new THREE.CylinderGeometry(0.14, 0.22, 2.5, 6); b1.rotateZ(0.45); b1.translate(-0.65, 3.8, 0.25);
  const b2 = new THREE.CylinderGeometry(0.13, 0.2, 2.4, 6); b2.rotateZ(-0.48); b2.rotateY(0.4); b2.translate(0.7, 3.7, -0.2);
  const b3 = new THREE.CylinderGeometry(0.12, 0.18, 2.1, 6); b3.rotateX(0.46); b3.translate(0.1, 3.9, 0.65);
  return mergeSimple([main, b1, b2, b3]);
}

function createLeafyCanopyGeo() {
  const puffs = [
    [0, 5.2, 0, 2.5, 1.6, 2.4],
    [-1.65, 4.75, 0.55, 1.85, 1.35, 1.75],
    [1.6, 4.85, -0.45, 1.9, 1.35, 1.8],
    [0.25, 4.9, 1.55, 1.7, 1.25, 1.6],
    [-0.35, 5.0, -1.5, 1.75, 1.3, 1.65],
    [0.15, 6.25, 0.15, 1.75, 1.15, 1.65],
  ];
  return mergeSimple(puffs.map(([x, y, z, sx, sy, sz]) => {
    const s = new THREE.IcosahedronGeometry(1, 1);
    s.scale(sx, sy, sz); s.translate(x, y, z); return s;
  }));
}

function isInsideAnyPlotOrRoad(x, z, margin = 3.5) {
  for (const zDef of MASTER_PLAN_ZONES) {
    if (
      Math.abs(x - zDef.cx) <= zDef.w / 2 + margin &&
      Math.abs(z - zDef.cz) <= zDef.d / 2 + margin
    ) {
      return true;
    }
  }
  for (const r of CAMPUS_ROADS) {
    if (
      Math.abs(x - r.cx) <= r.w / 2 + margin &&
      Math.abs(z - r.cz) <= r.d / 2 + margin
    ) {
      return true;
    }
  }
  // Keep Main Gate plaza & South Endless Highway corridor clear
  if (Math.abs(x) < 16 && z >= 130 && z <= 700) return true;
  // Keep P06 driveway apron clear (x ∈ [-130..-114], z ∈ [145..160])
  if (x >= -132 && x <= -112 && z >= 144 && z <= 162) return true;
  // Keep P08 fast-exit apron clear
  if (x >= 4 && x <= 16 && z >= 170 && z <= 200) return true;
  return false;
}

/**
 * Dynamically identifies all 26 Master Plan v2 plots and primary avenues for the bottom-left HUD.
 */
export function getZoneNameAt(x, z) {
  for (const zone of MASTER_PLAN_ZONES) {
    if (Math.abs(x - zone.cx) <= zone.w / 2 && Math.abs(z - zone.cz) <= zone.d / 2) {
      return `${zone.id} · ${zone.label}`;
    }
  }
  for (const r of CAMPUS_ROADS) {
    if (Math.abs(x - r.cx) <= r.w / 2 && Math.abs(z - r.cz) <= r.d / 2) {
      return r.label;
    }
  }
  if (Math.abs(x) <= 9 && z > 250) return "SOUTH MAIN AVENUE";
  return "MAIN GROUNDS";
}

export function buildCampus(scene, renderer, { isMobile = false, isSoftwareGl = false } = {}) {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy() || 4, isMobile ? 4 : 8);
  const root = new THREE.Group();
  root.name = "KTFC_640x540_MasterPlanV2";
  scene.add(root);

  const collision = createCollisionWorld();
  const wettableMats = [];
  const byId = Object.fromEntries(MASTER_PLAN_ZONES.map((z) => [z.id, z]));

  const grassTex = createGrassTextures(maxAniso, [74, 62]);
  const lateriteTex = createLateriteTextures(maxAniso, [12, 9], "#945b3e");
  const roadTexNS = createRoadTextures(maxAniso, [1, 14], true);
  const roadTexEW = createRoadTextures(maxAniso, [1, 42], true);
  const plainRoadTex = createRoadTextures(maxAniso, [1, 1], false);
  const concreteTex = createConcreteTextures(maxAniso, [10, 4], "#8c8f8a");
  const woodTex = createWoodTextures(maxAniso, [2, 2]);
  const barkTex = createPalmBarkTextures(maxAniso);
  const parkingTex = createParkingLotTexture(maxAniso);
  const fanPlazaTex = createFanPlazaTexture(maxAniso);

  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex.map, bumpMap: grassTex.bumpMap, bumpScale: 0.14,
    roughnessMap: grassTex.roughnessMap, vertexColors: true, roughness: 0.94,
  });
  const lateriteMat = new THREE.MeshStandardMaterial({
    map: lateriteTex.map, bumpMap: lateriteTex.bumpMap, bumpScale: 0.12, roughness: 0.92,
  });
  lateriteMat.userData.dryRoughness = 0.92;
  wettableMats.push(lateriteMat);

  const roadNSMat = new THREE.MeshStandardMaterial({
    map: roadTexNS.map, bumpMap: roadTexNS.bumpMap, bumpScale: 0.04,
    roughnessMap: roadTexNS.roughnessMap, roughness: 0.86,
  });
  roadNSMat.userData.dryRoughness = 0.86;
  const roadEWMat = new THREE.MeshStandardMaterial({
    map: roadTexEW.map, bumpMap: roadTexEW.bumpMap, bumpScale: 0.04,
    roughnessMap: roadTexEW.roughnessMap, roughness: 0.86,
  });
  roadEWMat.userData.dryRoughness = 0.86;
  const plainAsphaltMat = new THREE.MeshStandardMaterial({
    map: plainRoadTex.map, bumpMap: plainRoadTex.bumpMap, bumpScale: 0.04,
    roughnessMap: plainRoadTex.roughnessMap, roughness: 0.86,
  });
  plainAsphaltMat.userData.dryRoughness = 0.86;
  const wettableRoadMats = [roadNSMat, roadEWMat, plainAsphaltMat];
  wettableMats.push(...wettableRoadMats);
  const signEmissiveMats = [];

  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map, bumpMap: concreteTex.bumpMap, bumpScale: 0.06, roughness: 0.9,
  });
  concreteMat.userData.dryRoughness = 0.9;
  wettableMats.push(concreteMat);

  const darkMetalMat = new THREE.MeshStandardMaterial({ color: "#1b2421", roughness: 0.36, metalness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.28, metalness: 0.82 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.06, roughness: 0.84 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: "#fff4d2", emissive: new THREE.Color("#ffd889"), emissiveIntensity: 0.12, roughness: 0.2,
  });

  // 1. 640m x 540m Flat Campus Ground + Endless South Highway Corridor + Rolling Kerala Hills
  const terrainGeo = new THREE.PlaneGeometry(1420, 1780, 96, 104);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(0, 0, 180);
  const tPos = terrainGeo.attributes.position;
  const tCol = new Float32Array(tPos.count * 3);
  const cFlat = new THREE.Color("#aeb9a2");
  const cHill = new THREE.Color("#6e8c67");
  const cFar = new THREE.Color("#5a785e");
  const tmpC = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i), z = tPos.getZ(i);
    const dxOut = Math.max(KTFC_CONFIG.CAMPUS_MIN_X - x, x - KTFC_CONFIG.CAMPUS_MAX_X, 0);
    const dzOut = Math.max(KTFC_CONFIG.CAMPUS_MIN_Z - z, z - KTFC_CONFIG.CAMPUS_MAX_Z, 0);
    const flatDist = Math.max(dxOut, dzOut);
    const onHighway = z >= 220 && z <= 1070;
    const hwyBlend = onHighway ? THREE.MathUtils.smoothstep(Math.abs(x), 58, 115) : 1.0;
    let y = 0;
    if (flatDist > 0) {
      const b = THREE.MathUtils.smoothstep(flatDist, 0, 90) * hwyBlend;
      const r1 = Math.sin(x * 0.012 + 0.7) * Math.cos(z * 0.011 - 0.2) * 26;
      const r2 = Math.sin((x - z) * 0.008) * 18 + Math.cos(x * 0.022 + z * 0.02) * 8;
      const outer = THREE.MathUtils.smoothstep(flatDist, 35, 320) * 56;
      y = Math.max(0, (r1 + r2 + outer) * b);
    }
    tPos.setY(i, y);
    tmpC.copy(cFlat).lerp(cHill, THREE.MathUtils.clamp(y / 36, 0, 1));
    if (flatDist > 120) tmpC.lerp(cFar, THREE.MathUtils.smoothstep(flatDist, 120, 340));
    tCol[i * 3] = tmpC.r; tCol[i * 3 + 1] = tmpC.g; tCol[i * 3 + 2] = tmpC.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, grassMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  // 2. Complete Zero-Overlap Road Grid (10–16m wide avenues + Endless South Avenue to z=+660)
  for (const r of CAMPUS_ROADS) {
    if (r.dir === "ns") {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), roadNSMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(r.cx, 0.034, r.cz);
      m.receiveShadow = true;
      root.add(m);
    } else {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r.d, r.w), roadEWMat);
      m.rotation.order = "YXZ";
      m.rotation.x = -Math.PI / 2;
      m.rotation.y = Math.PI / 2;
      m.position.set(r.cx, 0.034, r.cz);
      m.receiveShadow = true;
      root.add(m);
    }
  }

  // Plain line-free asphalt intersection boxes at EVERY EW/NS junction
  const junctions = [
    [0, 140, 16.4, 16.4], [-66, 140, 10.4, 16.4], [66, 140, 10.4, 16.4], [202.5, 140, 12.4, 16.4],
    [-108, 52.5, 16.4, 12.4], [-66, 52.5, 10.4, 12.4], [66, 52.5, 10.4, 12.4], [104, 52.5, 12.4, 12.4], [202.5, 52.5, 12.4, 12.4],
    [-166, -106, 10.4, 14.4], [-108, -106, 16.4, 14.4], [104, -106, 12.4, 14.4], [202.5, -106, 12.4, 14.4],
    [-166, -216, 10.4, 14.4], [104, -216, 12.4, 14.4], [202.5, -216, 12.4, 14.4],
  ];
  for (const [ix, iz, iw, id] of junctions) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(iw, id), plainAsphaltMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(ix, 0.037, iz);
    pad.receiveShadow = true;
    root.add(pad);
  }

  // Endless South City Avenue road material (1 tile repeat per 60m recycled chunk)
  const hwyTex = createRoadTextures(maxAniso, [1, 6], true);
  const hwyMat = new THREE.MeshStandardMaterial({
    map: hwyTex.map, bumpMap: hwyTex.bumpMap, bumpScale: 0.04,
    roughnessMap: hwyTex.roughnessMap, roughness: 0.86,
  });
  hwyMat.userData.dryRoughness = 0.86;
  wettableRoadMats.push(hwyMat);
  wettableMats.push(hwyMat);

  // P06 North Parking Driveway Apron (x = -122, z ∈ [148..158.2]) & P08 Fast-Exit Apron (x ∈ [8..13.5], z = 185)
  const p06Apron = new THREE.Mesh(new THREE.PlaneGeometry(12, 11.2), plainAsphaltMat);
  p06Apron.rotation.x = -Math.PI / 2;
  p06Apron.position.set(-122, 0.036, 153);
  p06Apron.receiveShadow = true;
  root.add(p06Apron);

  const p08Apron = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 16), plainAsphaltMat);
  p08Apron.rotation.x = -Math.PI / 2;
  p08Apron.position.set(10.6, 0.036, 185);
  p08Apron.receiveShadow = true;
  root.add(p08Apron);

  // Flush interval-clipped sidewalks along main avenues (ZERO concrete crossing junctions!)
  const clipIntervals = (start, end, blocked) => {
    let segs = [[start, end]];
    for (const [bMin, bMax] of blocked) {
      const next = [];
      for (const [s, e] of segs) {
        if (bMax <= s || bMin >= e) next.push([s, e]);
        else {
          if (bMin > s + 0.5) next.push([s, bMin]);
          if (bMax < e - 0.5) next.push([bMax, e]);
        }
      }
      segs = next;
    }
    return segs;
  };
  const addSidewalkEW = (z, x1, x2, blocked) => {
    for (const [a, b] of clipIntervals(x1, x2, blocked)) {
      if (b - a <= 0.8) continue;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.07, 1.5), concreteMat);
      sw.position.set((a + b) / 2, 0.035, z);
      sw.receiveShadow = true;
      root.add(sw);
    }
  };
  addSidewalkEW(131.2, -302, 302, [[-71.5, -60.5], [60.5, 71.5], [196, 209]]);
  addSidewalkEW(148.8, -302, 302, [[-129, -115], [-8.5, 8.5]]);

  // 3. Instanced Streetlamps along primary avenues & Endless South Highway
  const lampCoords = [];
  for (let x = -280; x <= 280; x += 40) {
    if (Math.abs(x) < 12 || Math.abs(x + 66) < 10 || Math.abs(x - 66) < 10 || Math.abs(x - 202.5) < 10) continue;
    lampCoords.push([x, 149.4], [x, 130.6]);
  }
  for (let x = -280; x <= 280; x += 56) {
    if (Math.abs(x + 108) < 12 || Math.abs(x - 104) < 12 || Math.abs(x - 202.5) < 12) continue;
    lampCoords.push([x, -98.0], [x, -224.2]);
  }
  for (let z = 166; z <= 246; z += 40) {
    if (z >= 174 && z <= 198) {
      lampCoords.push([-9.4, z]);
      continue;
    }
    lampCoords.push([-9.4, z], [9.4, z]);
  }
  const poleGeo = new THREE.CylinderGeometry(0.095, 0.16, 7.2, 7);
  const armGeo = new THREE.BoxGeometry(1.15, 0.11, 0.14);
  const bulbGeo = new THREE.CylinderGeometry(0.28, 0.42, 0.18, 6);
  const lampPostInst = new THREE.InstancedMesh(poleGeo, darkMetalMat, lampCoords.length);
  const lampArmInst = new THREE.InstancedMesh(armGeo, darkMetalMat, lampCoords.length);
  const lampBulbInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampCoords.length);
  const dummy = new THREE.Object3D();
  lampCoords.forEach(([lx, lz], i) => {
    const faceDir = lx < 0 ? 1 : -1;
    dummy.position.set(lx, 3.6, lz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    lampPostInst.setMatrixAt(i, dummy.matrix);
    // Angled geometric mast arm reaching slightly over road shoulder
    dummy.position.set(lx + faceDir * 0.45, 7.18, lz); dummy.rotation.set(0, 0, faceDir * 0.16); dummy.updateMatrix();
    lampArmInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx + faceDir * 0.92, 7.22, lz); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    lampBulbInst.setMatrixAt(i, dummy.matrix);
    collision.addCircle(lx, lz, 0.3, "lamp_post");
  });
  lampPostInst.instanceMatrix.needsUpdate = true;
  lampArmInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampPostInst.computeBoundingSphere();
  lampArmInst.computeBoundingSphere();
  lampBulbInst.computeBoundingSphere();
  root.add(lampPostInst, lampArmInst, lampBulbInst);

  // Soft additive volumetric halo cards around streetlamp heads (toggled smoothly with lampsOn)
  const haloTex = getVolumetricHaloTexture();
  const lampHaloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const haloPlaneGeo = new THREE.PlaneGeometry(3.8, 3.8);
  const lampHaloInst = new THREE.InstancedMesh(haloPlaneGeo, lampHaloMat, lampCoords.length * 2);
  lampCoords.forEach(([lx, lz], i) => {
    const faceDir = lx < 0 ? 1 : -1;
    dummy.position.set(lx + faceDir * 0.92, 7.05, lz);
    dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    lampHaloInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.rotation.set(0, Math.PI / 2, 0); dummy.updateMatrix();
    lampHaloInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  lampHaloInst.instanceMatrix.needsUpdate = true;
  lampHaloInst.computeBoundingSphere();
  root.add(lampHaloInst);

  // Subtle radial-gradient LED ground light pools under every streetlight (zero PointLight cost on mobile!)
  const poolCanvas = document.createElement("canvas");
  poolCanvas.width = 128;
  poolCanvas.height = 128;
  const pCtx = poolCanvas.getContext("2d");
  if (pCtx) {
    const grad = pCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, "rgba(255, 224, 150, 0.72)");
    grad.addColorStop(0.45, "rgba(255, 206, 118, 0.28)");
    grad.addColorStop(1, "rgba(255, 198, 108, 0.0)");
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 128, 128);
  }
  const poolTex = new THREE.CanvasTexture(poolCanvas);
  const lampPoolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const poolGeo = new THREE.PlaneGeometry(15.5, 15.5);
  poolGeo.rotateX(-Math.PI / 2);
  const lampPoolInst = new THREE.InstancedMesh(poolGeo, lampPoolMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 0.062, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoolInst.setMatrixAt(i, dummy.matrix);
  });
  lampPoolInst.instanceMatrix.needsUpdate = true;
  lampPoolInst.computeBoundingSphere();
  root.add(lampPoolInst);

  // Reusable slim gold perimeter border + corner bollards + grounded signboard helper
  const plotBorderMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.42, metalness: 0.56 });
  const bollGeo = new THREE.CylinderGeometry(0.19, 0.27, 1.32, 6);
  const bollCapGeo = new THREE.OctahedronGeometry(0.18, 0);
  const bollRingGeo = new THREE.TorusGeometry(0.22, 0.032, 5, 6);
  const addPlotBorder = (z) => {
    const n = new THREE.Mesh(new THREE.BoxGeometry(z.w, 0.22, 0.26), plotBorderMat); n.position.set(z.cx, 0.11, z.cz - z.d / 2);
    const s = n.clone(); s.position.z = z.cz + z.d / 2;
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, z.d), plotBorderMat); e.position.set(z.cx + z.w / 2, 0.11, z.cz);
    const wt = e.clone(); wt.position.x = z.cx - z.w / 2;
    root.add(n, s, e, wt);
    for (const [bx, bz] of [
      [z.cx - z.w / 2, z.cz - z.d / 2], [z.cx + z.w / 2, z.cz - z.d / 2],
      [z.cx - z.w / 2, z.cz + z.d / 2], [z.cx + z.w / 2, z.cz + z.d / 2],
    ]) {
      const b = new THREE.Mesh(bollGeo, darkMetalMat); b.position.set(bx, 0.66, bz); b.castShadow = !isSoftwareGl; root.add(b);
      const ring = new THREE.Mesh(bollRingGeo, goldMat); ring.rotation.x = Math.PI / 2; ring.position.set(bx, 1.12, bz); root.add(ring);
      const cap = new THREE.Mesh(bollCapGeo, goldMat); cap.position.set(bx, 1.44, bz); root.add(cap);
    }
  };

  // 4. P01: Main Stadium Zone (0, -25), 180 x 140m — Construction preview + Retractable Roof state machine
  const stadiumZone = byId.P01;
  const construction = buildConstructionZone(root, stadiumZone, { maxAniso, isSoftwareGl, collision });
  wettableMats.push(...construction.wettableMats);
  const stadiumSign = buildSignboard(
    createSignboardTexture("MAIN STADIUM ZONE", "TARGET 60K → 90K+  ·  RETRACTABLE ROOF", "P01", maxAniso),
    woodMat, darkMetalMat, 9.2, 3.1,
  );
  stadiumSign.position.set(16.5, 0, stadiumZone.cz + stadiumZone.d / 2 - 2.2);
  stadiumSign.traverse((obj) => {
    if (obj.isMesh && obj.material?.map) {
      obj.material.emissive = new THREE.Color("#d9c275");
      obj.material.emissiveMap = obj.material.map;
      obj.material.emissiveIntensity = 0.08;
      signEmissiveMats.push(obj.material);
    }
  });
  root.add(stadiumSign);
  collision.addBoxCentered(16.5, stadiumZone.cz + stadiumZone.d / 2 - 2.2, 9.4, 0.9, "p01_sign");

  // 5. P02: Fan Plaza surface (0, +95, 120 x 70m) — matte stone tiles + gold border trim
  const p02 = byId.P02;
  const fanPlazaMat = new THREE.MeshStandardMaterial({ map: fanPlazaTex, roughness: 0.91 });
  fanPlazaMat.userData.dryRoughness = 0.91;
  wettableMats.push(fanPlazaMat);
  const p02Plane = new THREE.Mesh(new THREE.PlaneGeometry(p02.w, p02.d), fanPlazaMat);
  p02Plane.rotation.x = -Math.PI / 2;
  p02Plane.position.set(p02.cx, 0.032, p02.cz);
  p02Plane.receiveShadow = true;
  root.add(p02Plane);
  addPlotBorder(p02);

  // Stylized Multi-Tier Geometric Fountain centerpiece in P02 Fan Plaza (clear of stage, crowd, scuffles & shelter!)
  const fountain = createGeometricFountain(root, { x: 0, z: 106.5, concreteMat, darkMetalMat, goldMat, isSoftwareGl });
  collision.addCircle(0, 106.5, 4.45, "p02_fountain");

  // 6. P06: Walled Car Parking Lot asphalt pad (-122, +190, 115 x 65m)
  const p06 = byId.P06;
  const parkMat = new THREE.MeshStandardMaterial({ map: parkingTex, roughness: 0.88 });
  parkMat.userData.dryRoughness = 0.88;
  wettableMats.push(parkMat);
  const p06Plane = new THREE.Mesh(new THREE.PlaneGeometry(p06.w, p06.d), parkMat);
  p06Plane.rotation.x = -Math.PI / 2;
  p06Plane.position.set(p06.cx, 0.032, p06.cz);
  p06Plane.receiveShadow = true;
  root.add(p06Plane);

  // 7. P07, P08 & P18 leveled pads
  for (const pid of ["P07", "P08", "P18"]) {
    const z = byId[pid];
    const pad = new THREE.Mesh(new THREE.BoxGeometry(z.w, 0.06, z.d), concreteMat);
    pad.position.set(z.cx, 0.025, z.cz);
    pad.receiveShadow = true;
    root.add(pad);
    addPlotBorder(z);
  }

  // 8. ALL 19 Reserved Plots: Clean leveled pad + slim gold perimeter border + grounded black-and-gold signboard
  for (const zone of MASTER_PLAN_ZONES) {
    if (zone.phase !== "reserved") continue;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(zone.w, 0.06, zone.d), lateriteMat);
    pad.position.set(zone.cx, 0.015, zone.cz);
    pad.receiveShadow = true;
    root.add(pad);

    const innerPad = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(10, zone.w - 8), 0.1, Math.max(10, zone.d - 8)),
      concreteMat,
    );
    innerPad.position.set(zone.cx, 0.04, zone.cz);
    innerPad.receiveShadow = true;
    root.add(innerPad);

    addPlotBorder(zone);

    // Grounded black-and-gold signboard facing nearest avenue
    const signW = Math.min(9.2, Math.max(6.8, zone.w * 0.16));
    const sign = buildSignboard(
      createSignboardTexture(zone.label, zone.subtitle, zone.id, maxAniso),
      woodMat, darkMetalMat, signW, 2.8,
    );
    let sx = zone.cx, sz = zone.cz + zone.d / 2 - 2.2, ry = 0;
    if (zone.cz >= 160) {
      sz = zone.cz - zone.d / 2 + 2.2;
      ry = Math.PI;
    } else if (zone.cz <= -220) {
      sz = zone.cz + zone.d / 2 - 2.2;
      ry = 0;
    }
    sign.position.set(sx, 0, sz);
    sign.rotation.y = ry;
    if (["P03", "P04", "P05", "P09", "P10", "P14", "P15"].includes(zone.id)) {
      sign.traverse((obj) => {
        if (obj.isMesh && obj.material?.map) {
          obj.material.emissive = new THREE.Color("#d9c275");
          obj.material.emissiveMap = obj.material.map;
          obj.material.emissiveIntensity = 0.06;
          signEmissiveMats.push(obj.material);
        }
      });
    }
    root.add(sign);
    collision.addBoxCentered(sx, sz, signW + 0.4, 0.9, `${zone.id}_sign`);
  }

  // 9. P26 Rainwater Harvesting Pond (+230, -250, 110 x 48m) + Grounded Signboard
  const rainfx = buildRainAndDrainage(root, { concreteMat, isSoftwareGl, maxAniso });
  collision.addBoxCentered(rainfx.pondBounds.x, rainfx.pondBounds.z, rainfx.pondBounds.w, rainfx.pondBounds.d, "p26_pond");
  const p26Sign = buildSignboard(
    createSignboardTexture("RAINWATER HARVESTING POND", "MONSOON RETENTION & DRAINAGE BASIN", "P26", maxAniso),
    woodMat, darkMetalMat, 8.8, 2.8,
  );
  p26Sign.position.set(174, 0, -225.2);
  root.add(p26Sign);
  collision.addBoxCentered(174, -225.2, 9.0, 0.9, "p26_sign");

  // 10. Grand Matte Black & Gold Entrance Arch at (0, 0, +232) spanning 16m South Entrance Road
  const gateZ = 232;
  const gate = new THREE.Group();
  gate.position.set(0, 0, gateZ);

  const archGlowMat = new THREE.MeshStandardMaterial({
    color: "#f7dc7e", emissive: new THREE.Color("#d4af37"), emissiveIntensity: 0.25, roughness: 0.24, metalness: 0.5,
  });
  signEmissiveMats.push(archGlowMat);

  for (const sx of [-10.8, 10.8]) {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.75, 0.85, 8), darkMetalMat);
    plinth.position.set(sx, 0.425, 0); plinth.receiveShadow = true; gate.add(plinth);
    const plinthCap = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 5, 8), goldMat);
    plinthCap.rotation.x = Math.PI / 2; plinthCap.rotation.z = Math.PI / 8; plinthCap.position.set(sx, 0.88, 0); gate.add(plinthCap);
    // Tapered beveled pier core
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.88, 9.6, 8), darkMetalMat);
    pier.position.set(sx, 5.15, 0); pier.castShadow = !isSoftwareGl; gate.add(pier);
    for (const by of [2.4, 5.2, 7.6, 9.5]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.94 - by * 0.025, 1.98 - by * 0.025, 0.3, 8), goldMat);
      band.position.set(sx, by, 0); gate.add(band);
    }
    // Angled steel truss X-braces flanking North/South faces of each pier
    for (const gz of [-1.72, 1.72]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 8.2, 0.12), archGlowMat);
      rib.position.set(sx, 5.2, gz); gate.add(rib);
      for (const tilt of [-0.46, 0.46]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.8, 0.1), goldMat);
        brace.position.set(sx, 3.8, gz * 1.03);
        brace.rotation.z = tilt;
        gate.add(brace);
      }
    }
    collision.addBoxCentered(sx, gateZ, 3.8, 3.8, "main_gate_pier");
  }

  // Grand spanning steel beam + glowing gold top/bottom accent rails
  const arch = new THREE.Mesh(new THREE.BoxGeometry(25.6, 3.0, 3.1), darkMetalMat);
  arch.position.set(0, 10.6, 0); arch.castShadow = !isSoftwareGl; gate.add(arch);
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.32, 3.32), goldMat);
  topTrim.position.set(0, 12.2, 0); gate.add(topTrim);
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.24, 3.28), archGlowMat);
  botTrim.position.set(0, 9.04, 0); gate.add(botTrim);

  // Subtle curved crown crest pedestal & official circular Kerala Tuskers FC logo medallion
  const medHousing = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.72, 28), darkMetalMat);
  medHousing.rotation.x = Math.PI / 2;
  medHousing.position.set(0, 13.7, 0);
  gate.add(medHousing);
  const medRim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.16, 12, 32), goldMat);
  medRim.position.set(0, 13.7, 0.36);
  const medRimBack = medRim.clone();
  medRimBack.position.z = -0.36;
  gate.add(medRim, medRimBack);

  const logoFallbackTex = (() => {
    const lc = document.createElement("canvas");
    lc.width = 256; lc.height = 256;
    const lctx = lc.getContext("2d");
    lctx.fillStyle = "#101010";
    lctx.beginPath(); lctx.arc(128, 128, 124, 0, Math.PI * 2); lctx.fill();
    lctx.strokeStyle = "#d4af37"; lctx.lineWidth = 10; lctx.stroke();
    lctx.textAlign = "center"; lctx.font = "900 88px Georgia, serif"; lctx.fillStyle = "#f4d778";
    lctx.fillText("KT", 128, 156);
    const lt = new THREE.CanvasTexture(lc);
    lt.colorSpace = THREE.SRGBColorSpace;
    return lt;
  })();
  const medLogoMat = new THREE.MeshStandardMaterial({
    map: logoFallbackTex, emissive: new THREE.Color("#d4af37"), emissiveMap: logoFallbackTex, emissiveIntensity: 0.28, roughness: 0.28,
  });
  signEmissiveMats.push(medLogoMat);
  new THREE.TextureLoader().load(
    "./assets/aistudio/IMG_20261229_204927_088_7e5e7756.jpg",
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      medLogoMat.map = tex;
      medLogoMat.emissiveMap = tex;
      medLogoMat.needsUpdate = true;
    },
    undefined,
    () => {},
  );
  const logoDiscGeo = new THREE.CircleGeometry(2.18, 28);
  const logoFront = new THREE.Mesh(logoDiscGeo, medLogoMat);
  logoFront.position.set(0, 13.7, 0.39);
  const logoBack = new THREE.Mesh(logoDiscGeo, medLogoMat);
  logoBack.position.set(0, 13.7, -0.39);
  logoBack.rotation.y = Math.PI;
  gate.add(logoFront, logoBack);
  // Subtle additive volumetric glow halo behind circular crest medallion at night
  const archHalo = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), lampHaloMat);
  archHalo.position.set(0, 13.7, 0.0);
  gate.add(archHalo);

  // Illuminated "WELCOME TO NAMUKKORU CLUB!" arch banner (both South approach & North exit faces!)
  const gateTex = createSignboardTexture("WELCOME TO NAMUKKORU CLUB!", "KERALA TUSKERS FC  ·  OFFICIAL CAMPUS", "EST. 2026", maxAniso);
  for (const [gz, rot] of [[1.58, 0], [-1.58, Math.PI]]) {
    const gMat = new THREE.MeshStandardMaterial({
      map: gateTex,
      emissive: new THREE.Color("#f0d884"),
      emissiveMap: gateTex,
      emissiveIntensity: 0.22,
      roughness: 0.3,
    });
    signEmissiveMats.push(gMat);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(20.6, 2.55), gMat);
    s.position.set(0, 10.6, gz); s.rotation.y = rot; gate.add(s);
  }
  root.add(gate);

  // 11. Active Phase-1 Built Zones & Living AI (P02, P06, P07, P08, P18)
  const living = buildLivingCampus(root, { concreteMat, darkMetalMat, goldMat, woodMat, isSoftwareGl, maxAniso, collision });

  // 12. Perimeter Buffer Coconut Palms & Tropical Trees (ZERO trees inside ANY plot or road!)
  const rng = createRng(7421);
  const palmPositions = [];
  const treePositions = [];

  // North, West, East, and South perimeter greenbelts strictly outside campus plots
  for (let x = -312; x <= 312; x += 22) {
    if (!isInsideAnyPlotOrRoad(x, -284, 1.5)) palmPositions.push([x, -284]);
    if (!isInsideAnyPlotOrRoad(x, -296, 1.5)) treePositions.push([x, -296]);
    if (Math.abs(x) > 20 && !isInsideAnyPlotOrRoad(x, 238, 1.5)) palmPositions.push([x, 238]);
  }
  for (let z = -270; z <= 230; z += 22) {
    if (!isInsideAnyPlotOrRoad(-312, z, 1.5)) palmPositions.push([-312, z]);
    if (!isInsideAnyPlotOrRoad(312, z, 1.5)) palmPositions.push([312, z]);
    if (!isInsideAnyPlotOrRoad(-326, z, 1.5)) treePositions.push([-326, z]);
    if (!isInsideAnyPlotOrRoad(326, z, 1.5)) treePositions.push([326, z]);
  }
  // Keep static palms inside campus borders (Endless South Avenue chunks own palms for z >= 250)
  // Subtle outer scenic buffer clusters
  let tries = 0;
  while (treePositions.length < 150 && tries < 2500) {
    tries++;
    const x = (rng() - 0.5) * 760;
    const z = -290 + rng() * 640;
    if (x > -304 && x < 304 && z > -278 && z < 232) continue;
    if (isInsideAnyPlotOrRoad(x, z, 5)) continue;
    treePositions.push([x, z]);
  }

  const swayUniforms = { uTime: { value: 0 }, uWind: { value: 0.75 } };
  const addWindSway = (mat, strength = 0.1) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = swayUniforms.uTime;
      shader.uniforms.uWind = swayUniforms.uWind;
      shader.vertexShader = `uniform float uTime;\nuniform float uWind;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        float d = length(transformed.xz);
        float ph = 0.0;
        #ifdef USE_INSTANCING
          ph = instanceMatrix[3][0] * 0.11 + instanceMatrix[3][2] * 0.14;
        #endif
        transformed.y += sin(uTime * (1.2 + uWind * 0.45) + ph + d * 0.55) * ${(strength * 0.52).toFixed(3)} * uWind * d;
        transformed.x += sin(uTime * (0.8 + uWind * 0.35) + ph) * ${(strength * 0.42).toFixed(3)} * uWind * d;
        `,
      );
    };
  };

  const palmTrunkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map, bumpMap: barkTex.bumpMap, bumpScale: 0.12, roughness: 0.92,
  });
  const palmCrownMat = new THREE.MeshStandardMaterial({
    color: "#ffffff", roughness: 0.78, side: THREE.DoubleSide,
  });
  addWindSway(palmCrownMat, 0.12);

  const palmTrunkGeoShared = createPalmTrunkGeo();
  const palmCrownGeoShared = createPalmCrownGeo();
  const pTrunkInst = new THREE.InstancedMesh(palmTrunkGeoShared, palmTrunkMat, palmPositions.length);
  const pCrownInst = new THREE.InstancedMesh(palmCrownGeoShared, palmCrownMat, palmPositions.length);
  pTrunkInst.castShadow = !isSoftwareGl;
  pCrownInst.castShadow = !isSoftwareGl;
  pCrownInst.receiveShadow = true;

  const euler = new THREE.Euler(), quat = new THREE.Quaternion(), scaleV = new THREE.Vector3();
  const hubOffset = new THREE.Vector3(1.8, 12.2, 0), hubWorld = new THREE.Vector3();
  const palmTints = [new THREE.Color("#3c7435"), new THREE.Color("#528a3d"), new THREE.Color("#2d5e31")];

  palmPositions.forEach(([x, z], i) => {
    const s = 0.8 + rng() * 0.5;
    const ry = rng() * Math.PI * 2;
    const lz = (rng() - 0.5) * 0.14;
    euler.set(0, ry, lz); quat.setFromEuler(euler); scaleV.setScalar(s);
    dummy.position.set(x, 0, z); dummy.quaternion.copy(quat); dummy.scale.copy(scaleV); dummy.updateMatrix();
    pTrunkInst.setMatrixAt(i, dummy.matrix);
    hubWorld.copy(hubOffset).multiplyScalar(s).applyQuaternion(quat);
    dummy.position.set(x + hubWorld.x, hubWorld.y, z + hubWorld.z); dummy.updateMatrix();
    pCrownInst.setMatrixAt(i, dummy.matrix);
    pCrownInst.setColorAt(i, palmTints[i % palmTints.length]);
    collision.addCircle(x, z, 0.48 * s, "palm_trunk");
  });
  pTrunkInst.instanceMatrix.needsUpdate = true;
  pCrownInst.instanceMatrix.needsUpdate = true;
  if (pCrownInst.instanceColor) pCrownInst.instanceColor.needsUpdate = true;
  pTrunkInst.computeBoundingSphere();
  pCrownInst.computeBoundingSphere();
  root.add(pTrunkInst, pCrownInst);

  const lTrunkMat = new THREE.MeshStandardMaterial({ color: "#5c4632", roughness: 0.94 });
  const lCanopyMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.84 });
  addWindSway(lCanopyMat, 0.06);

  const lTrunkInst = new THREE.InstancedMesh(createLeafyTrunkGeo(), lTrunkMat, treePositions.length);
  const lCanopyInst = new THREE.InstancedMesh(createLeafyCanopyGeo(), lCanopyMat, treePositions.length);
  lTrunkInst.castShadow = !isSoftwareGl;
  lCanopyInst.castShadow = !isSoftwareGl;
  lCanopyInst.receiveShadow = true;

  const leafyTints = [new THREE.Color("#2c6230"), new THREE.Color("#3a7536"), new THREE.Color("#497e38"), new THREE.Color("#25532c")];
  treePositions.forEach(([x, z], i) => {
    const s = 0.86 + rng() * 0.65;
    dummy.position.set(x, 0, z); dummy.rotation.set(0, rng() * Math.PI * 2, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
    lTrunkInst.setMatrixAt(i, dummy.matrix);
    lCanopyInst.setMatrixAt(i, dummy.matrix);
    lCanopyInst.setColorAt(i, leafyTints[i % leafyTints.length]);
    collision.addCircle(x, z, 0.62 * s, "tree_trunk");
  });
  lTrunkInst.instanceMatrix.needsUpdate = true;
  lCanopyInst.instanceMatrix.needsUpdate = true;
  if (lCanopyInst.instanceColor) lCanopyInst.instanceColor.needsUpdate = true;
  lTrunkInst.computeBoundingSphere();
  lCanopyInst.computeBoundingSphere();
  root.add(lTrunkInst, lCanopyInst);

  // 12b. Stylized Faceted Distant Kerala Hills (terraced low-poly ridges strictly outside borders & South corridor)
  const hillMat = new THREE.MeshStandardMaterial({ color: "#4e734c", roughness: 0.96, flatShading: true });
  const hillCapMat = new THREE.MeshStandardMaterial({ color: "#3d6140", roughness: 0.95, flatShading: true });
  const hillGeo = new THREE.CylinderGeometry(1, 2.2, 1, 7);
  const hillDefs = [
    [-380, -340, 56, 32], [-220, -370, 68, 42], [-60, -385, 74, 48], [110, -375, 66, 38], [290, -355, 62, 34],
    [-420, -140, 52, 28], [-440, 60, 60, 32], [-410, 260, 58, 30],
    [420, -120, 54, 28], [435, 85, 62, 34], [415, 250, 58, 28],
    [-260, 380, 62, 30], [260, 380, 62, 30], [-190, 490, 54, 26], [190, 490, 54, 26],
  ];
  for (let i = 0; i < hillDefs.length; i++) {
    const [hx, hz, hr, hh] = hillDefs[i];
    const hMesh = new THREE.Mesh(hillGeo, i % 2 === 0 ? hillMat : hillCapMat);
    hMesh.scale.set(hr, hh, hr * 0.85);
    hMesh.position.set(hx, hh * 0.42, hz);
    hMesh.rotation.y = i * 0.7;
    root.add(hMesh);
  }

  // 12c. Instanced Faceted Geometric Rocks/Boulders & Low-Poly Bushes along perimeter buffer & P26 pond rim
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92, metalness: 0.04, flatShading: true });
  const rockPositions = [];
  let rTries = 0;
  while (rockPositions.length < (isSoftwareGl ? 64 : 112) && rTries < 1800) {
    rTries++;
    const x = (rng() - 0.5) * 700;
    const z = -295 + rng() * 590;
    if (x > -296 && x < 296 && z > -272 && z < 236) continue;
    if (isInsideAnyPlotOrRoad(x, z, 6)) continue;
    rockPositions.push([x, z, 0.55 + rng() * 1.15]);
  }
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockPositions.length);
  const rockTints = [new THREE.Color("#7f6a5c"), new THREE.Color("#8d796a"), new THREE.Color("#6b6e6a"), new THREE.Color("#946246")];
  rockPositions.forEach(([x, z, s], i) => {
    dummy.position.set(x, s * 0.34, z);
    dummy.rotation.set(rng() * 1.5, rng() * Math.PI * 2, rng() * 1.2);
    dummy.scale.set(s * (0.85 + rng() * 0.4), s * 0.62, s * (0.8 + rng() * 0.4));
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    rockInst.setColorAt(i, rockTints[i % rockTints.length]);
  });
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  root.add(rockInst);

  const bushGeo = new THREE.IcosahedronGeometry(1, 0);
  const bushMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88, flatShading: true });
  const bushPositions = [];
  let bTries = 0;
  while (bushPositions.length < (isSoftwareGl ? 72 : 124) && bTries < 2200) {
    bTries++;
    const x = (rng() - 0.5) * 690;
    const z = -292 + rng() * 560;
    if (isInsideAnyPlotOrRoad(x, z, 4.5)) continue;
    bushPositions.push([x, z, 0.72 + rng() * 0.85]);
  }
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushPositions.length);
  const bushTints = [new THREE.Color("#2e6632"), new THREE.Color("#3c7a38"), new THREE.Color("#48823c"), new THREE.Color("#25572c")];
  bushPositions.forEach(([x, z, s], i) => {
    dummy.position.set(x, s * 0.52, z);
    dummy.rotation.set(rng() * 0.6, rng() * Math.PI * 2, rng() * 0.4);
    dummy.scale.set(s * 1.25, s * 0.72, s * 1.15);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
    bushInst.setColorAt(i, bushTints[i % bushTints.length]);
  });
  bushInst.instanceMatrix.needsUpdate = true;
  if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
  bushInst.computeBoundingSphere();
  root.add(bushInst);

  buildWayfindingSignposts(root, { darkMetalMat, goldMat, isSoftwareGl, maxAniso, collision });

  // 13. Sponsor LED Billboards, Campus Street Props (Arrows/STOP/Speed Bumps/Curbs/Flags/Benches/Planters) & True Endless South Avenue
  const billboards = createBillboardSystem({ darkMetalMat, goldMat, maxAniso, isSoftwareGl });
  const campusProps = buildCampusProps(root, {
    concreteMat, darkMetalMat, goldMat, woodMat, billboards, collision, isSoftwareGl,
  });
  const endlessSouth = createEndlessSouthAvenue(root, {
    hwyMat,
    grassMat,
    concreteMat,
    darkMetalMat,
    goldMat,
    woodMat,
    lampBulbMat,
    lampPoolMat,
    palmTrunkMat,
    palmCrownMat,
    palmTrunkGeo: palmTrunkGeoShared,
    palmCrownGeo: palmCrownGeoShared,
    billboards,
    isSoftwareGl,
  });

  const blockedAt = (x, z) => collision.blockedAt(x, z, 0.48);
  const resolvePlayerCollision = (x, z, radius = 0.48) => collision.resolveCircle(x, z, radius);
  const slidePlayerMove = (ox, oz, nx, nz, radius = 0.48) => collision.slideMove(ox, oz, nx, nz, radius);

  const update = (dt, elapsed, sim, playerState) => {
    swayUniforms.uTime.value = elapsed;
    swayUniforms.uWind.value = sim.gustWind ?? sim.currentWind;
    lampHaloMat.opacity = THREE.MathUtils.lerp(lampHaloMat.opacity, sim.lampsOn ? (sim.isLow ? 0.24 : 0.42) : 0.0, 1 - Math.exp(-3.2 * dt));
    fountain.update(elapsed, sim.lampsOn);
    construction.update(dt, elapsed, sim.weather.isRain, sim.drySeconds);
    rainfx.update(dt, elapsed, sim, playerState);
    living.update(dt, elapsed, sim, playerState);
    billboards.update(dt, sim.lampsOn);
    campusProps.update(elapsed, sim.gustWind ?? sim.currentWind);
    endlessSouth.update(playerState?.z ?? 254, sim.lampsOn);
  };

  return {
    root,
    lampBulbMat,
    lampPoolMat,
    craneBeaconMat: construction.craneBeaconMat,
    siteFloodMats: construction.siteFloodMats,
    siteFloodLight: construction.siteFloodLight,
    pressRoomWinMat: construction.pressRoomWinMat,
    securityNightLights: living.securityNightLights || [],
    signEmissiveMats: [...signEmissiveMats, ...(living.signEmissiveMats || [])],
    wettableMats,
    wettableRoadMats,
    roofState: construction.roofState,
    photoWallPos: living.photoWallPos,
    statsBoardPos: { x: 30, z: 112 },
    securityOfficePos: { x: -20, z: 175 },
    shelterBounds: living.shelterBounds,
    isPartyActive: living.isPartyActive,
    getPatrolMarkers: living.getPatrolMarkers,
    getCameraBoxes: collision.getCameraBoxes,
    blockedAt,
    resolvePlayerCollision,
    slidePlayerMove,
    getZoneNameAt,
    update,
  };
}
