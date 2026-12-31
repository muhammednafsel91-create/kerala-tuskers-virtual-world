import * as THREE from "three";
import { KTFC_CONFIG, MASTER_PLAN_ZONES, CAMPUS_ROADS } from "./config.js";
import {
  createGrassTextures,
  createLateriteTextures,
  createRoadTextures,
  createConcreteTextures,
  createWoodTextures,
  createPalmBarkTextures,
  createTrainingPitchTexture,
  createParkingLotTexture,
  createFanPlazaTexture,
  createSignboardTexture,
} from "./textures.js";
import { buildConstructionZone, buildSignboard } from "./construction.js";
import { buildRainAndDrainage } from "./rainfx.js";
import { buildLivingCampus } from "./livingCampus.js";
import { createCollisionWorld } from "./collision.js";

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

function isInsideClearZone(x, z, margin = 4.5) {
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
  // Keep Main Gate plaza, signboard, drainage gutter & rainwater pond free of trees
  if (Math.abs(x) < 22 && z > 120) return true;
  if (Math.hypot(x - 15, z - 38.5) < 9) return true;
  if (x >= 62 && x <= 102 && z >= 72 && z <= 100) return true;
  if (x >= 4 && x <= 86 && z >= 52 && z <= 58) return true;
  if (x >= 79 && x <= 85 && z >= 52 && z <= 78) return true;
  return false;
}

export function getZoneNameAt(x, z) {
  if (z >= 62 && z <= 134) {
    if (x > 5 && x <= 60) return "FAN PLAZA";
    if (x < -5 && x >= -60) return "PARKING LOT";
  }
  if (z >= 32 && z <= 150 && Math.abs(x) <= 5) return "MAIN APPROACH ROAD";
  for (const zone of MASTER_PLAN_ZONES) {
    if (Math.abs(x - zone.cx) <= zone.w / 2 && Math.abs(z - zone.cz) <= zone.d / 2) {
      return zone.label;
    }
  }
  return "MAIN GROUNDS";
}

export function buildCampus(scene, renderer, { isMobile = false, isSoftwareGl = false } = {}) {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy() || 4, isMobile ? 4 : 8);
  const root = new THREE.Group();
  root.name = "KTFC_400x300_MasterPlanCampus";
  scene.add(root);

  const obstacles = [];
  const collision = createCollisionWorld();
  const wettableMats = [];
  const byId = Object.fromEntries(MASTER_PLAN_ZONES.map((z) => [z.id, z]));

  const grassTex = createGrassTextures(maxAniso, [52, 42]);
  const lateriteTex = createLateriteTextures(maxAniso, [10, 8], "#945b3e");
  const roadTexNS = createRoadTextures(maxAniso, [1, 12], true);
  const roadTexEW = createRoadTextures(maxAniso, [1, 28], true);
  const plainRoadTex = createRoadTextures(maxAniso, [1, 1], false);
  const concreteTex = createConcreteTextures(maxAniso, [8, 2], "#8c8f8a");
  const woodTex = createWoodTextures(maxAniso, [2, 2]);
  const barkTex = createPalmBarkTextures(maxAniso);
  const trainingTex = createTrainingPitchTexture(maxAniso);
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
  wettableMats.push(roadNSMat, roadEWMat);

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

  // 1. 400m x 300m Flat Campus Ground + Endless South Highway Corridor + Rolling Kerala Hills
  const terrainGeo = new THREE.PlaneGeometry(980, 1240, 88, 92);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(0, 0, 160);
  const tPos = terrainGeo.attributes.position;
  const tCol = new Float32Array(tPos.count * 3);
  const cFlat = new THREE.Color("#aeb9a2");
  const cHill = new THREE.Color("#708d69");
  const cFar = new THREE.Color("#5c7a60");
  const tmpC = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i), z = tPos.getZ(i);
    const flatDist = Math.max(Math.abs(x) - KTFC_CONFIG.CAMPUS_WIDTH / 2, Math.abs(z) - KTFC_CONFIG.CAMPUS_DEPTH / 2, 0);
    // Keep a smooth flat corridor along the endless entrance highway (z ∈ [134..560], |x| <= 16)
    const onHighway = z >= 134 && z <= 560;
    const hwyBlend = onHighway ? THREE.MathUtils.smoothstep(Math.abs(x), 14, 48) : 1.0;
    let y = 0;
    if (flatDist > 0) {
      const b = THREE.MathUtils.smoothstep(flatDist, 0, 75) * hwyBlend;
      const r1 = Math.sin(x * 0.015 + 0.7) * Math.cos(z * 0.014 - 0.2) * 20;
      const r2 = Math.sin((x - z) * 0.01) * 14 + Math.cos(x * 0.028 + z * 0.024) * 6;
      const outer = THREE.MathUtils.smoothstep(flatDist, 25, 240) * 44;
      y = Math.max(0, (r1 + r2 + outer) * b);
    }
    tPos.setY(i, y);
    tmpC.copy(cFlat).lerp(cHill, THREE.MathUtils.clamp(y / 30, 0, 1));
    if (flatDist > 90) tmpC.lerp(cFar, THREE.MathUtils.smoothstep(flatDist, 90, 260));
    tCol[i * 3] = tmpC.r; tCol[i * 3 + 1] = tmpC.g; tCol[i * 3 + 2] = tmpC.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, grassMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  const plainAsphaltMat = new THREE.MeshStandardMaterial({
    map: plainRoadTex.map, bumpMap: plainRoadTex.bumpMap, bumpScale: 0.04,
    roughnessMap: plainRoadTex.roughnessMap, roughness: 0.86,
  });
  plainAsphaltMat.userData.dryRoughness = 0.86;
  wettableMats.push(plainAsphaltMat);

  // 2. Paved 10m Approach Roads + Clean Line-Free Asphalt Intersection Pads + Clipped Sidewalks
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

  // Solid plain asphalt intersection boxes covering all 3 T-junctions so edge lines never cut across asphalt
  for (const [ix, iz] of [[-93, 47], [0, 47], [93, 47]]) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(10.1, 10.1), plainAsphaltMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(ix, 0.036, iz);
    pad.receiveShadow = true;
    root.add(pad);
  }

  // Endless South Entrance Highway extension (z = 150 -> z = 540, 390m straight into hills & fog!)
  const hwyTex = createRoadTextures(maxAniso, [1, 39], true);
  const hwyMat = new THREE.MeshStandardMaterial({
    map: hwyTex.map, bumpMap: hwyTex.bumpMap, bumpScale: 0.04,
    roughnessMap: hwyTex.roughnessMap, roughness: 0.86,
  });
  hwyMat.userData.dryRoughness = 0.86;
  wettableMats.push(hwyMat);
  const hwyMesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 390), hwyMat);
  hwyMesh.rotation.x = -Math.PI / 2;
  hwyMesh.position.set(0, 0.034, 345);
  hwyMesh.receiveShadow = true;
  root.add(hwyMesh);

  // Mathematical interval clipper: removes every overlap with perpendicular roads + buffer
  const clipIntervals = (start, end, blocked) => {
    let segs = [[start, end]];
    for (const [bMin, bMax] of blocked) {
      const next = [];
      for (const [s, e] of segs) {
        if (bMax <= s || bMin >= e) {
          next.push([s, e]);
        } else {
          if (bMin > s + 0.4) next.push([s, bMin]);
          if (bMax < e - 0.4) next.push([bMax, e]);
        }
      }
      segs = next;
    }
    return segs;
  };

  const addSidewalkNS = (x, z1, z2, extraBlocked = []) => {
    const blocked = [[41.8, 52.2], ...extraBlocked];
    for (const [a, b] of clipIntervals(z1, z2, blocked)) {
      const len = b - a;
      if (len <= 0.5) continue;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.075, len), concreteMat);
      sw.position.set(x, 0.038, (a + b) / 2);
      sw.receiveShadow = true;
      root.add(sw);
    }
  };
  const addSidewalkEW = (z, x1, x2) => {
    // Strictly exclude ALL 3 NS road boxes + 0.25m margin so zero concrete crosses any junction
    const blocked = [[-98.25, -87.75], [-5.25, 5.25], [87.75, 98.25]];
    for (const [a, b] of clipIntervals(x1, x2, blocked)) {
      const len = b - a;
      if (len <= 0.5) continue;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(len, 0.075, 1.7), concreteMat);
      sw.position.set((a + b) / 2, 0.038, z);
      sw.receiveShadow = true;
      root.add(sw);
    }
  };

  // Main NS Approach Road (x = 0): clipped cleanly at EW Boulevard & Parking Gate opening (z ∈ [81.8..94.2])
  addSidewalkNS(-5.95, 32, 150, [[81.8, 94.2]]);
  addSidewalkNS(5.95, 32, 150);

  // EW Cross Boulevard (z = 47): clipped cleanly at West, Main NS, and East junctions
  for (const sz of [40.95, 53.05]) {
    addSidewalkEW(sz, -188, 188);
  }

  // West Connector (x = -93) & East Connector (x = +93): clipped north of EW Boulevard
  addSidewalkNS(-98.95, -80, 41.8);
  addSidewalkNS(-87.05, -80, 41.8);
  addSidewalkNS(87.05, -68, 41.8);
  addSidewalkNS(98.95, -68, 41.8);

  // 3. Auto-Scheduled Streetlamps (ON at 18:15, OFF at 06:00)
  const lampCoords = [];
  for (let x = -175; x <= 175; x += 35) {
    if (Math.abs(x) < 12 || Math.abs(Math.abs(x) - 93) < 10) continue;
    lampCoords.push([x, 53.2], [x, 40.8]);
  }
  for (let z = 62; z <= 132; z += 22) {
    if (z >= 80 && z <= 96) {
      lampCoords.push([6.3, z]);
      continue;
    }
    lampCoords.push([-6.3, z], [6.3, z]);
  }
  // Subtle streetlamps continuing down the endless South entrance highway
  for (let z = 162; z <= 466; z += 38) {
    lampCoords.push([-6.4, z], [6.4, z]);
  }
  const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 6.4, 7);
  const lampPostInst = new THREE.InstancedMesh(poleGeo, darkMetalMat, lampCoords.length);
  const bulbGeo = new THREE.BoxGeometry(0.72, 0.18, 0.38);
  const lampBulbInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampCoords.length);
  const dummy = new THREE.Object3D();
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 3.2, lz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    lampPostInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, 6.45, lz); dummy.updateMatrix();
    lampBulbInst.setMatrixAt(i, dummy.matrix);
    collision.addCircle(lx, lz, 0.28, "lamp_post");
  });
  lampPostInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampPostInst.computeBoundingSphere();
  lampBulbInst.computeBoundingSphere();
  root.add(lampPostInst, lampBulbInst);

  // Reusable clean gold plot border & corner bollards helper
  const addPlotBorder = (z, colorHex = "#d4af37") => {
    const bMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45, metalness: 0.5 });
    const n = new THREE.Mesh(new THREE.BoxGeometry(z.w, 0.24, 0.24), bMat); n.position.set(z.cx, 0.12, z.cz - z.d / 2);
    const s = n.clone(); s.position.z = z.cz + z.d / 2;
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, z.d), bMat); e.position.set(z.cx + z.w / 2, 0.12, z.cz);
    const wt = e.clone(); wt.position.x = z.cx - z.w / 2;
    root.add(n, s, e, wt);
    const bollGeo = new THREE.CylinderGeometry(0.2, 0.24, 1.4, 8);
    for (const [bx, bz] of [
      [z.cx - z.w / 2, z.cz - z.d / 2], [z.cx + z.w / 2, z.cz - z.d / 2],
      [z.cx - z.w / 2, z.cz + z.d / 2], [z.cx + z.w / 2, z.cz + z.d / 2],
    ]) {
      const b = new THREE.Mesh(bollGeo, goldMat); b.position.set(bx, 0.7, bz); b.castShadow = true; root.add(b);
    }
  };

  // 4. ZONE 1: Main Stadium Zone (0, -35), 172 x 140m — Construction + Phase-1 Retractable Roof
  const stadiumZone = byId.stadium;
  const construction = buildConstructionZone(root, stadiumZone, { maxAniso, isSoftwareGl, collision });
  wettableMats.push(...construction.wettableMats);

  // Grounded Entrance Signboard placed cleanly OUTSIDE the South Fence (zero tree clipping!)
  const stadiumSign = buildSignboard(
    createSignboardTexture("MAIN STADIUM ZONE", "TARGET 60,000  ·  EXPANDABLE 90,000", "PHASE 1", maxAniso),
    woodMat, darkMetalMat, 8.6, 3.1,
  );
  stadiumSign.position.set(14.5, 0, stadiumZone.cz + stadiumZone.d / 2 + 3.8);
  root.add(stadiumSign);
  collision.addBoxCentered(14.5, stadiumZone.cz + stadiumZone.d / 2 + 3.8, 8.8, 0.9, "stadium_sign");

  // 5. ZONE 2: Training Grounds (-130, 95), 120 x 80m
  const tr = byId.training;
  const trainPad = new THREE.Mesh(
    new THREE.PlaneGeometry(tr.w, tr.d),
    new THREE.MeshStandardMaterial({ color: "#2d5f29", roughness: 0.94 }),
  );
  trainPad.rotation.x = -Math.PI / 2;
  trainPad.position.set(tr.cx, 0.025, tr.cz);
  trainPad.receiveShadow = true;
  root.add(trainPad);

  const pitchMat = new THREE.MeshStandardMaterial({
    map: trainingTex, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  for (const px of [tr.cx - 28, tr.cx + 28]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(66, 52), pitchMat);
    p.rotation.order = "YXZ";
    p.rotation.x = -Math.PI / 2;
    p.rotation.y = Math.PI / 2;
    p.position.set(px, 0.05, tr.cz);
    p.receiveShadow = true;
    root.add(p);
  }
  addPlotBorder(tr);
  const trainSign = buildSignboard(
    createSignboardTexture("TRAINING GROUNDS", "RESERVED PRACTICE PITCHES", "ZONE 02", maxAniso),
    woodMat, darkMetalMat, 7.6, 2.8,
  );
  trainSign.position.set(tr.cx + 38, 0, tr.cz - tr.d / 2 - 2.0);
  trainSign.rotation.y = Math.PI;
  root.add(trainSign);

  // 6. ZONE 3: Split into West Walled Parking Lot (clean asphalt) & East Fan Plaza (stone tiles + gold trim)
  const pk = byId.parking;
  const parkMat = new THREE.MeshStandardMaterial({
    map: parkingTex, roughness: 0.88,
  });
  parkMat.userData.dryRoughness = 0.88;
  wettableMats.push(parkMat);
  const westParkPlane = new THREE.Mesh(new THREE.PlaneGeometry(55, pk.d), parkMat);
  westParkPlane.rotation.x = -Math.PI / 2;
  westParkPlane.position.set(-32.5, 0.030, pk.cz);
  westParkPlane.receiveShadow = true;
  root.add(westParkPlane);

  // Driveway apron linking Main NS Road (x = -5) straight through open Parking Gate (x = -10, z ∈ [82..94])
  const gateApron = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 11.4), plainAsphaltMat);
  gateApron.rotation.x = -Math.PI / 2;
  gateApron.position.set(-7.6, 0.0335, 88);
  gateApron.receiveShadow = true;
  root.add(gateApron);

  // Clean matte sandstone/slate Fan Plaza (ZERO parking lines, yellow dividers, or bus bay text!)
  const fanPlazaMat = new THREE.MeshStandardMaterial({
    map: fanPlazaTex, roughness: 0.91,
  });
  fanPlazaMat.userData.dryRoughness = 0.91;
  wettableMats.push(fanPlazaMat);
  const eastPlazaPlane = new THREE.Mesh(new THREE.PlaneGeometry(55, pk.d), fanPlazaMat);
  eastPlazaPlane.rotation.x = -Math.PI / 2;
  eastPlazaPlane.position.set(32.5, 0.031, pk.cz);
  eastPlazaPlane.receiveShadow = true;
  root.add(eastPlazaPlane);

  // Gold perimeter trim split around Main NS Road (x ∈ [-5.2..+5.2]) so zero bars cross asphalt
  const pkBorderMat = new THREE.MeshStandardMaterial({ color: "#c8a951", roughness: 0.45, metalness: 0.5 });
  for (const bz of [pk.cz - pk.d / 2, pk.cz + pk.d / 2]) {
    for (const bx of [-32.6, 32.6]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(54.8, 0.22, 0.24), pkBorderMat);
      seg.position.set(bx, 0.11, bz);
      root.add(seg);
    }
  }
  for (const bx of [-pk.w / 2, pk.w / 2]) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, pk.d), pkBorderMat);
    seg.position.set(bx, 0.11, pk.cz);
    root.add(seg);
  }
  const bollGeoPk = new THREE.CylinderGeometry(0.2, 0.24, 1.4, 8);
  for (const [bx, bz] of [
    [-pk.w / 2, pk.cz - pk.d / 2], [pk.w / 2, pk.cz - pk.d / 2],
    [-pk.w / 2, pk.cz + pk.d / 2], [pk.w / 2, pk.cz + pk.d / 2],
  ]) {
    const b = new THREE.Mesh(bollGeoPk, goldMat); b.position.set(bx, 0.7, bz); b.castShadow = true; root.add(b);
  }

  // Main Gate Entrance Arch at (0, +134)
  const gateZ = pk.cz + pk.d / 2;
  const gate = new THREE.Group();
  gate.position.set(0, 0, gateZ);
  for (const sx of [-8.8, 8.8]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.0, 2.6), darkMetalMat);
    pier.position.set(sx, 4.0, 0); pier.castShadow = true; gate.add(pier);
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 2.8), goldMat);
    band.position.set(sx, 6.4, 0); gate.add(band);
    obstacles.push({ x: sx, z: gateZ, r: 1.8 });
    collision.addBoxCentered(sx, gateZ, 2.8, 2.8, "main_gate_pier");
  }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(20.6, 2.2, 2.2), darkMetalMat);
  arch.position.set(0, 8.6, 0); arch.castShadow = true; gate.add(arch);
  const gateTex = createSignboardTexture("KERALA TUSKERS FC", "OFFICIAL CAMPUS  ·  400m × 300m", "MAIN GATE", maxAniso);
  for (const [gz, rot] of [[1.14, 0], [-1.14, Math.PI]]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 1.9), new THREE.MeshStandardMaterial({ map: gateTex, roughness: 0.35 }));
    s.position.set(0, 8.6, gz); s.rotation.y = rot; gate.add(s);
  }
  root.add(gate);

  // 7. ZONE 4: Club HQ & Medical (145, -35), 78 x 70m
  const hq = byId.club_hq;
  const hqPad = new THREE.Mesh(new THREE.BoxGeometry(hq.w, 0.08, hq.d), lateriteMat);
  hqPad.position.set(hq.cx, 0.02, hq.cz); hqPad.receiveShadow = true; root.add(hqPad);
  const hqFoot = new THREE.Mesh(new THREE.BoxGeometry(46, 0.14, 34), concreteMat);
  hqFoot.position.set(hq.cx, 0.08, hq.cz); hqFoot.receiveShadow = true; root.add(hqFoot);
  addPlotBorder(hq);
  const hqSign = buildSignboard(
    createSignboardTexture("CLUB HQ & MEDICAL", "ADMIN, SPORTS SCIENCE & RECOVERY", "ZONE 04", maxAniso),
    woodMat, darkMetalMat, 7.6, 2.8,
  );
  hqSign.position.set(hq.cx - hq.w / 2 - 2.6, 0, hq.cz + 18);
  hqSign.rotation.y = -Math.PI / 2;
  root.add(hqSign);
  collision.addBoxCentered(hq.cx - hq.w / 2 - 2.6, hq.cz + 18, 0.9, 7.8, "hq_sign");

  // 8. ZONE 5: Academy & Hostel (146, 93), 80 x 70m
  const ac = byId.academy;
  const acPad = new THREE.Mesh(new THREE.BoxGeometry(ac.w, 0.08, ac.d), lateriteMat);
  acPad.position.set(ac.cx, 0.02, ac.cz); acPad.receiveShadow = true; root.add(acPad);
  const acFoot = new THREE.Mesh(new THREE.BoxGeometry(48, 0.14, 32), concreteMat);
  acFoot.position.set(ac.cx, 0.08, ac.cz); acFoot.receiveShadow = true; root.add(acFoot);
  addPlotBorder(ac);
  const acSign = buildSignboard(
    createSignboardTexture("ACADEMY & HOSTEL", "YOUTH DEVELOPMENT & RESIDENCES", "ZONE 05", maxAniso),
    woodMat, darkMetalMat, 7.6, 2.8,
  );
  acSign.position.set(ac.cx - 18, 0, ac.cz - ac.d / 2 - 2.2);
  acSign.rotation.y = Math.PI;
  root.add(acSign);
  collision.addBoxCentered(ac.cx - 18, ac.cz - ac.d / 2 - 2.2, 7.8, 0.9, "academy_sign");

  // 9. ZONE 6: Retail & Museum (-145, -50), 78 x 60m
  const rt = byId.retail;
  const rtPad = new THREE.Mesh(new THREE.BoxGeometry(rt.w, 0.08, rt.d), lateriteMat);
  rtPad.position.set(rt.cx, 0.02, rt.cz); rtPad.receiveShadow = true; root.add(rtPad);
  const rtFoot = new THREE.Mesh(new THREE.BoxGeometry(44, 0.14, 28), concreteMat);
  rtFoot.position.set(rt.cx, 0.08, rt.cz); rtFoot.receiveShadow = true; root.add(rtFoot);
  addPlotBorder(rt);
  const rtSign = buildSignboard(
    createSignboardTexture("RETAIL & MUSEUM", "MEGASTORE, TROPHY HALL & CAFE", "ZONE 06", maxAniso),
    woodMat, darkMetalMat, 7.6, 2.8,
  );
  rtSign.position.set(rt.cx + rt.w / 2 + 2.6, 0, rt.cz + 14);
  rtSign.rotation.y = Math.PI / 2;
  root.add(rtSign);
  collision.addBoxCentered(rt.cx + rt.w / 2 + 2.6, rt.cz + 14, 0.9, 7.8, "retail_sign");
  collision.addBoxCentered(tr.cx + 38, tr.cz - tr.d / 2 - 2.0, 7.8, 0.9, "training_sign");

  // 9b. Automatic Rain Physics, Puddles, Ripples, Flush Slotted Drain Grates & Retention Pond
  const rainfx = buildRainAndDrainage(root, { concreteMat, isSoftwareGl, maxAniso });
  collision.addBoxCentered(rainfx.pondBounds.x, rainfx.pondBounds.z, 33.4, 23.4, "retention_pond");

  // 9c. Living Autonomous Campus AI (Walled Parking Gate, Civilian Cars, Security Wing, Fan NPCs, Media Crew)
  const living = buildLivingCampus(root, { concreteMat, darkMetalMat, goldMat, woodMat, isSoftwareGl, maxAniso, collision });

  // 10. Kerala Coconut Palms & Leafy Tropical Trees (ZERO pine cones, ZERO trees inside plots/roads!)
  const rng = createRng(7421);
  const palmPositions = [];
  const treePositions = [];

  // Scenic avenues outside the campus perimeter roads + palms lining the endless South highway
  for (let x = -180; x <= 180; x += 18) {
    if (!isInsideClearZone(x, -124, 1)) palmPositions.push([x, -124]);
    if (!isInsideClearZone(x, -138, 1)) treePositions.push([x, -138]);
  }
  for (let z = 158; z <= 470; z += 24) {
    palmPositions.push([-11.5 - (rng() * 5.5), z]);
    palmPositions.push([11.5 + (rng() * 5.5), z + (rng() - 0.5) * 6]);
  }
  let tries = 0;
  while (palmPositions.length < 130 && tries < 3000) {
    tries++;
    const x = (rng() - 0.5) * 410;
    const z = (rng() - 0.5) * 320;
    if (isInsideClearZone(x, z, 3.8)) continue;
    palmPositions.push([x, z]);
  }
  tries = 0;
  while (treePositions.length < 96 && tries < 3000) {
    tries++;
    const x = (rng() - 0.5) * 420;
    const z = (rng() - 0.5) * 330;
    if (isInsideClearZone(x, z, 4.8)) continue;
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

  const pTrunkInst = new THREE.InstancedMesh(createPalmTrunkGeo(), palmTrunkMat, palmPositions.length);
  const pCrownInst = new THREE.InstancedMesh(createPalmCrownGeo(), palmCrownMat, palmPositions.length);
  pTrunkInst.castShadow = !isSoftwareGl;
  pCrownInst.castShadow = !isSoftwareGl;
  pCrownInst.receiveShadow = true;

  const euler = new THREE.Euler(), quat = new THREE.Quaternion(), scaleV = new THREE.Vector3();
  const hubOffset = new THREE.Vector3(1.8, 12.2, 0), hubWorld = new THREE.Vector3();
  const palmTints = [new THREE.Color("#3c7435"), new THREE.Color("#528a3d"), new THREE.Color("#2d5e31")];

  palmPositions.forEach(([x, z], i) => {
    const s = 0.78 + rng() * 0.52;
    const ry = rng() * Math.PI * 2;
    const lz = (rng() - 0.5) * 0.14;
    euler.set(0, ry, lz); quat.setFromEuler(euler); scaleV.setScalar(s);

    dummy.position.set(x, 0, z); dummy.quaternion.copy(quat); dummy.scale.copy(scaleV); dummy.updateMatrix();
    pTrunkInst.setMatrixAt(i, dummy.matrix);

    hubWorld.copy(hubOffset).multiplyScalar(s).applyQuaternion(quat);
    dummy.position.set(x + hubWorld.x, hubWorld.y, z + hubWorld.z); dummy.updateMatrix();
    pCrownInst.setMatrixAt(i, dummy.matrix);
    pCrownInst.setColorAt(i, palmTints[i % palmTints.length]);
    obstacles.push({ x, z, r: 0.65 * s });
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
    const s = 0.82 + rng() * 0.66;
    dummy.position.set(x, 0, z); dummy.rotation.set(0, rng() * Math.PI * 2, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
    lTrunkInst.setMatrixAt(i, dummy.matrix);
    lCanopyInst.setMatrixAt(i, dummy.matrix);
    lCanopyInst.setColorAt(i, leafyTints[i % leafyTints.length]);
    obstacles.push({ x, z, r: 0.85 * s });
    collision.addCircle(x, z, 0.62 * s, "tree_trunk");
  });
  lTrunkInst.instanceMatrix.needsUpdate = true;
  lCanopyInst.instanceMatrix.needsUpdate = true;
  if (lCanopyInst.instanceColor) lCanopyInst.instanceColor.needsUpdate = true;
  lTrunkInst.computeBoundingSphere();
  lCanopyInst.computeBoundingSphere();
  root.add(lTrunkInst, lCanopyInst);

  const blockedAt = (x, z) => collision.blockedAt(x, z, 0.48);
  const resolvePlayerCollision = (x, z, radius = 0.48) => collision.resolveCircle(x, z, radius);

  const update = (dt, elapsed, sim, playerState) => {
    swayUniforms.uTime.value = elapsed;
    swayUniforms.uWind.value = sim.gustWind ?? sim.currentWind;
    construction.update(dt, elapsed, sim.weather.isRain, sim.drySeconds);
    rainfx.update(dt, elapsed, sim, playerState);
    living.update(dt, elapsed, sim, playerState);
  };

  return {
    root,
    lampBulbMat,
    craneBeaconMat: construction.craneBeaconMat,
    siteFloodMats: construction.siteFloodMats,
    siteFloodLight: construction.siteFloodLight,
    pressRoomWinMat: construction.pressRoomWinMat,
    wettableMats,
    roofState: construction.roofState,
    blockedAt,
    resolvePlayerCollision,
    getZoneNameAt,
    update,
  };
}
