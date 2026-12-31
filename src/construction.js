import * as THREE from "three";
import { KTFC_CONFIG } from "./config.js";
import {
  createLateriteTextures,
  createConcreteTextures,
  createCorrugatedTextures,
  createWoodTextures,
  createBarricadeStripeTexture,
} from "./textures.js";

export function buildSignboard(texture, woodMat, darkSteelMat, width = 7.8, height = 2.9) {
  const g = new THREE.Group();
  const postGeo = new THREE.BoxGeometry(0.24, height + 2.1, 0.24);
  for (const px of [-width * 0.42, width * 0.42]) {
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.3, 0.75), darkSteelMat);
    footing.position.set(px, 0.15, 0);
    g.add(footing);

    const post = new THREE.Mesh(postGeo, darkSteelMat);
    post.position.set(px, (height + 2.1) / 2, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);
  }
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.26, height + 0.26, 0.22), woodMat);
  boardFrame.position.set(0, height / 2 + 1.9, 0.08);
  boardFrame.castShadow = true;
  g.add(boardFrame);

  const faceMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.45, metalness: 0.1 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(width, height), faceMat);
  front.position.set(0, height / 2 + 1.9, 0.21);
  g.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), faceMat);
  back.position.set(0, height / 2 + 1.9, -0.05);
  back.rotation.y = Math.PI;
  g.add(back);
  return g;
}

function createExcavator(yellowMat, darkSteelMat, rubberMat, glassMat) {
  const root = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 3.6), darkSteelMat);
  chassis.position.y = 0.75; chassis.castShadow = true; root.add(chassis);
  for (const sx of [-1.45, 1.45]) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.88, 4.7), rubberMat);
    track.position.set(sx, 0.46, 0); track.castShadow = true; track.receiveShadow = true; root.add(track);
    for (const tz of [-2.3, 2.3]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.74, 14), darkSteelMat);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(sx, 0.45, tz); root.add(wheel);
    }
  }
  const turret = new THREE.Group(); turret.position.y = 1.15; root.add(turret);
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.45, 3.7), yellowMat);
  body.position.set(0, 0.72, -0.45); body.castShadow = true; turret.add(body);
  const cw = new THREE.Mesh(new THREE.BoxGeometry(2.95, 1.15, 0.9), darkSteelMat);
  cw.position.set(0, 0.62, -2.5); cw.castShadow = true; turret.add(cw);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.9, 1.85), yellowMat);
  cab.position.set(-0.78, 1.45, 0.55); cab.castShadow = true; turret.add(cab);
  const cabG = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.25, 1.5), glassMat);
  cabG.position.set(-0.78, 1.65, 0.62); turret.add(cabG);

  const boomPivot = new THREE.Group(); boomPivot.position.set(0.35, 1.1, 1.15); turret.add(boomPivot);
  const boomLen = 5.4;
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, boomLen), yellowMat);
  boom.position.set(0, 0.25, boomLen / 2); boom.castShadow = true; boomPivot.add(boom);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.2, 8), darkSteelMat);
  cyl.rotation.x = Math.PI / 2 - 0.18; cyl.position.set(0, -0.35, 1.75); boomPivot.add(cyl);

  const armPivot = new THREE.Group(); armPivot.position.set(0, 0.25, boomLen - 0.2); boomPivot.add(armPivot);
  const armLen = 3.8;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, armLen), yellowMat);
  arm.position.set(0, 0, armLen / 2); arm.castShadow = true; armPivot.add(arm);

  const bucketPivot = new THREE.Group(); bucketPivot.position.set(0, 0, armLen - 0.15); armPivot.add(bucketPivot);
  const bucket = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.92, 1.32), darkSteelMat);
  bucket.position.set(0, -0.25, 0.45); bucket.castShadow = true; bucketPivot.add(bucket);
  for (let i = -2; i <= 2; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.34), yellowMat);
    t.position.set(i * 0.27, -0.62, 1.18); bucketPivot.add(t);
  }
  return { root, turret, boomPivot, armPivot, bucketPivot };
}

function createDumpTruck(yellowMat, cabWhiteMat, darkSteelMat, rubberMat, glassMat, soilMat) {
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 8.6), darkSteelMat);
  chassis.position.y = 1.05; chassis.castShadow = true; g.add(chassis);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.68, 2.2, 2.5), cabWhiteMat);
  cab.position.set(0, 2.35, 3.0); cab.castShadow = true; g.add(cab);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 0.1), glassMat);
  ws.position.set(0, 2.75, 4.26); g.add(ws);
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 5.5), yellowMat);
  bedFloor.position.set(0, 1.45, -1.25); bedFloor.castShadow = true; g.add(bedFloor);
  for (const sx of [-1.32, 1.32]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 5.5), yellowMat);
    w.position.set(sx, 2.22, -1.25); w.castShadow = true; g.add(w);
  }
  const fw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.75, 0.18), yellowMat);
  fw.position.set(0, 2.32, 1.42); g.add(fw);
  const tg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.16), yellowMat);
  tg.position.set(0, 2.2, -3.92); g.add(tg);
  const load = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), soilMat);
  load.scale.set(0.84, 0.62, 1.65); load.position.set(0, 2.6, -1.3); load.castShadow = true; g.add(load);
  const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.48, 14); wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [3.0, -0.8, -2.55]) {
    for (const sx of [-1.32, 1.32]) {
      const tire = new THREE.Mesh(wheelGeo, rubberMat);
      tire.position.set(sx, 0.62, wz); tire.castShadow = true; g.add(tire);
    }
  }
  return g;
}

function createTowerCrane(yellowMat, darkSteelMat, concreteMat, beaconMat) {
  const root = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.4, 9.0), concreteMat);
  pad.position.y = 0.7; pad.castShadow = true; pad.receiveShadow = true; root.add(pad);
  const mastH = 42;
  const chordGeo = new THREE.BoxGeometry(0.3, mastH, 0.3);
  for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const ch = new THREE.Mesh(chordGeo, yellowMat);
    ch.position.set(cx, mastH / 2 + 1.2, cz); ch.castShadow = true; root.add(ch);
  }
  const collarGeo = new THREE.BoxGeometry(2.3, 0.22, 2.3);
  for (let y = 4; y < mastH + 1; y += 4.2) {
    const c = new THREE.Mesh(collarGeo, yellowMat); c.position.y = y; root.add(c);
  }
  const jibGroup = new THREE.Group(); jibGroup.position.y = mastH + 1.4; root.add(jibGroup);
  const peak = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5.4, 4), yellowMat);
  peak.rotation.y = Math.PI / 4; peak.position.y = 2.9; jibGroup.add(peak);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), beaconMat);
  beacon.position.y = 5.85; jibGroup.add(beacon);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.1, 2.1), yellowMat);
  cab.position.set(1.5, -0.8, 1.4); jibGroup.add(cab);
  const mainBoom = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.7, 38), yellowMat);
  mainBoom.position.set(0, 0.85, 19); mainBoom.castShadow = true; jibGroup.add(mainBoom);
  const cJib = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 13), yellowMat);
  cJib.position.set(0, 0.7, -6.5); jibGroup.add(cJib);
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.3, 4.6), concreteMat);
  ballast.position.set(0, 0.9, -11); jibGroup.add(ballast);

  const trolley = new THREE.Group(); trolley.position.set(0, -0.05, 22); jibGroup.add(trolley);
  trolley.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 1.8), darkSteelMat));
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 18, 6), darkSteelMat);
  cable.position.y = -9; trolley.add(cable);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.75), yellowMat);
  hook.position.y = -18.1; trolley.add(hook);
  return { root, jibGroup, trolley };
}

/**
 * Sleek Phase-1 Retractable Roof Arch Truss Preview inside the Main Stadium Zone.
 * Smooth OPEN -> CLOSING -> CLOSED -> OPENING state machine driven by rain weather.
 */
function createRetractableRoofPreview(parent, cx, cz, steelMat, goldMat, concreteMat, isSoftwareGl) {
  const roofGroup = new THREE.Group();
  roofGroup.position.set(cx, 0.06, cz);
  parent.add(roofGroup);

  const archSpanX = 114; // grounded piers at x = ±57
  const halfX = archSpanX / 2;
  const archZOffsets = [-26, 26];
  const archHeight = 26;

  // Two monumental curved steel arch trusses spanning East-West
  for (const az of archZOffsets) {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = THREE.MathUtils.lerp(-halfX, halfX, t);
      const y = Math.sin(t * Math.PI) * archHeight + 3.0;
      pts.push(new THREE.Vector3(x, y, az));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.88, 8, false), steelMat);
    tube.castShadow = !isSoftwareGl;
    roofGroup.add(tube);

    // Parallel gold accent crown chord
    const goldPts = pts.map((p) => new THREE.Vector3(p.x, p.y + 1.15, p.z));
    const goldTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(goldPts), 24, 0.28, 6, false), goldMat);
    roofGroup.add(goldTube);

    // Heavy concrete anchor piers grounded flush at y = 0
    for (const sx of [-halfX, halfX]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.6, 4.8), concreteMat);
      pier.position.set(sx, 2.2, az);
      pier.castShadow = true;
      pier.receiveShadow = true;
      roofGroup.add(pier);
    }
  }

  // Longitudinal guide beams connecting the two arches along top ridge & shoulders
  for (const gx of [-32, 0, 32]) {
    const normT = (gx + halfX) / archSpanX;
    const gy = Math.sin(normT * Math.PI) * archHeight + 2.55;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 53), steelMat);
    rail.position.set(gx, gy, 0);
    roofGroup.add(rail);
  }

  // Two retractable translucent polycarbonate & gold-framed roof canopy panels
  const panelMat = new THREE.MeshPhysicalMaterial({
    color: "#d4e6f0",
    roughness: 0.16,
    metalness: 0.15,
    clearcoat: 0.9,
    transparent: true,
    opacity: isSoftwareGl ? 0.56 : 0.68,
    side: THREE.DoubleSide,
  });

  const leafW = 30;
  const leafD = 51;
  const makeLeaf = () => {
    const g = new THREE.Group();
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.24, leafD), panelMat);
    sheet.castShadow = !isSoftwareGl;
    g.add(sheet);
    for (const rz of [-leafD / 2, 0, leafD / 2]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(leafW + 0.4, 0.42, 0.55), goldMat);
      rib.position.set(0, 0.12, rz);
      g.add(rib);
    }
    return g;
  };

  const westLeaf = makeLeaf();
  const eastLeaf = makeLeaf();
  roofGroup.add(westLeaf, eastLeaf);

  // State machine: OPEN (0) -> CLOSING -> CLOSED (1) -> OPENING
  const roofState = {
    status: "OPEN", // "OPEN" | "CLOSING" | "CLOSED" | "OPENING"
    progress: 0,    // 0 = fully open, 1 = fully closed
  };

  const applyPositions = (p) => {
    // Slide leaves along X from parked shoulders (±41) to meeting cleanly at center (±15)
    const xOffset = THREE.MathUtils.lerp(41, 15.05, p);
    const yHeight = THREE.MathUtils.lerp(18.6, 26.8, Math.sin(p * Math.PI * 0.5));
    const tilt = THREE.MathUtils.lerp(0.42, 0.09, p);

    westLeaf.position.set(-xOffset, yHeight, 0);
    westLeaf.rotation.z = tilt;

    eastLeaf.position.set(xOffset, yHeight, 0);
    eastLeaf.rotation.z = -tilt;
  };
  applyPositions(0);

  const update = (dt, isRain, drySeconds) => {
    const step = dt / KTFC_CONFIG.ROOF_ANIM_SECONDS;

    if (isRain) {
      if (roofState.progress < 1) {
        roofState.status = "CLOSING";
        roofState.progress = Math.min(1, roofState.progress + step);
        if (roofState.progress >= 1) roofState.status = "CLOSED";
      } else {
        roofState.status = "CLOSED";
      }
    } else if (drySeconds >= KTFC_CONFIG.ROOF_REOPEN_DRY_SECONDS) {
      if (roofState.progress > 0) {
        roofState.status = "OPENING";
        roofState.progress = Math.max(0, roofState.progress - step);
        if (roofState.progress <= 0) roofState.status = "OPEN";
      } else {
        roofState.status = "OPEN";
      }
    } else if (roofState.progress > 0 && roofState.progress < 1) {
      roofState.status = "CLOSING";
      roofState.progress = Math.min(1, roofState.progress + step);
      if (roofState.progress >= 1) roofState.status = "CLOSED";
    }

    // Smooth ease-in-out curve for architectural motion
    const eased = roofState.progress * roofState.progress * (3 - 2 * roofState.progress);
    applyPositions(eased);
  };

  return { state: roofState, update };
}

/**
 * Builds the official Main Stadium Construction Zone (center: 0, -35; size: 172 x 140m).
 */
export function buildConstructionZone(parent, zone, { maxAniso = 4, isSoftwareGl = false, collision = null } = {}) {
  const { cx, cz, w, d } = zone;
  const minX = cx - w / 2;
  const maxX = cx + w / 2;
  const minZ = cz - d / 2;
  const maxZ = cz + d / 2;

  const site = new THREE.Group();
  site.name = "MainStadiumZone";
  parent.add(site);

  const lateriteTex = createLateriteTextures(maxAniso, [16, 14], "#8f5538");
  const sandTex = createLateriteTextures(maxAniso, [6, 6], "#b89a69");
  const concreteTex = createConcreteTextures(maxAniso, [8, 2], "#9a9d97");
  const fenceTex = createCorrugatedTextures(maxAniso, "#8a949c", [3, 1]);
  const containerTex = createCorrugatedTextures(maxAniso, "#1c4d78", [4, 1]);
  const woodTex = createWoodTextures(maxAniso, [2, 2]);
  const stripeTex = createBarricadeStripeTexture(maxAniso);

  const lateriteMat = new THREE.MeshStandardMaterial({
    map: lateriteTex.map,
    bumpMap: lateriteTex.bumpMap,
    bumpScale: 0.14,
    roughnessMap: lateriteTex.roughnessMap,
    roughness: 0.94,
  });
  lateriteMat.userData.dryRoughness = 0.94;

  const sandMat = new THREE.MeshStandardMaterial({
    map: sandTex.map, bumpMap: sandTex.bumpMap, bumpScale: 0.12, roughness: 0.92,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map, bumpMap: concreteTex.bumpMap, bumpScale: 0.08, roughness: 0.9,
  });
  concreteMat.userData.dryRoughness = 0.9;

  const fenceMat = new THREE.MeshStandardMaterial({
    map: fenceTex.map, bumpMap: fenceTex.bumpMap, bumpScale: 0.08,
    roughness: 0.45, metalness: 0.65, side: THREE.DoubleSide,
  });
  const containerMat = new THREE.MeshStandardMaterial({
    map: containerTex.map, bumpMap: containerTex.bumpMap, bumpScale: 0.08,
    roughness: 0.46, metalness: 0.45,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.06, roughness: 0.85,
  });
  const yellowMat = new THREE.MeshStandardMaterial({ color: "#e6b422", roughness: 0.34, metalness: 0.38 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: "#2b3034", roughness: 0.42, metalness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.3, metalness: 0.82 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: "#1b1c1e", roughness: 0.92 });
  const cabWhiteMat = new THREE.MeshStandardMaterial({ color: "#e8eae6", roughness: 0.36, metalness: 0.24 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#7eb4cc", roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: isSoftwareGl ? 0.5 : 0.62,
  });
  const brickMat = new THREE.MeshStandardMaterial({ color: "#9d4630", roughness: 0.88 });
  const cementMat = new THREE.MeshStandardMaterial({ color: "#b4b2a9", roughness: 0.95 });
  const stripeMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.45 });
  const coneMat = new THREE.MeshStandardMaterial({ color: "#ef5b1f", roughness: 0.48 });
  const craneBeaconMat = new THREE.MeshStandardMaterial({
    color: "#ff3322", emissive: new THREE.Color("#ff2a18"), emissiveIntensity: 1.0, roughness: 0.2,
  });

  // 1. Graded Laterite Site Pad (172 x 140m)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), lateriteMat);
  pad.position.set(cx, 0.02, cz);
  pad.receiveShadow = true;
  site.add(pad);

  // Subtle green pitch center layout pad hinting at future 60k -> 90k pitch
  const pitchHint = new THREE.Mesh(
    new THREE.PlaneGeometry(82, 54),
    new THREE.MeshStandardMaterial({ color: "#3b6b33", roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  pitchHint.rotation.x = -Math.PI / 2;
  pitchHint.position.set(cx, 0.075, cz);
  pitchHint.receiveShadow = true;
  site.add(pitchHint);

  // 2. Phase-1 Retractable Roof Arch Truss Preview
  const roof = createRetractableRoofPreview(site, cx, cz, darkSteelMat, goldMat, concreteMat, isSoftwareGl);

  // 3. Instanced Corrugated Perimeter Fence (South Gate open at x ∈ [-7, +7], z = maxZ)
  const fencePanels = [];
  const fencePosts = [];
  const addRun = (x1, z1, x2, z2, panelLen = 4.5) => {
    const dx = x2 - x1, dz = z2 - z1, dist = Math.hypot(dx, dz);
    const count = Math.max(1, Math.round(dist / panelLen));
    const actualLen = dist / count;
    const angle = Math.atan2(dx, dz) - Math.PI / 2;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      fencePanels.push({ x: x1 + dx * t, z: z1 + dz * t, len: actualLen, rotY: angle });
      fencePosts.push({ x: x1 + dx * (i / count), z: z1 + dz * (i / count) });
    }
    fencePosts.push({ x: x2, z: z2 });
  };
  addRun(minX, minZ, maxX, minZ);
  addRun(maxX, minZ, maxX, maxZ);
  addRun(minX, minZ, minX, maxZ);
  addRun(minX, maxZ, -7.2, maxZ);
  addRun(7.2, maxZ, maxX, maxZ);

  const dummy = new THREE.Object3D();
  const panelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.5, 2.7, 0.08), fenceMat, fencePanels.length);
  panelInst.castShadow = !isSoftwareGl;
  panelInst.receiveShadow = true;
  fencePanels.forEach((p, idx) => {
    dummy.position.set(p.x, 1.4, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.len / 4.5, 1, 1);
    dummy.updateMatrix();
    panelInst.setMatrixAt(idx, dummy.matrix);
  });
  panelInst.instanceMatrix.needsUpdate = true;
  panelInst.computeBoundingSphere();
  site.add(panelInst);

  const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 2.9, 0.16), darkSteelMat, fencePosts.length);
  fencePosts.forEach((p, idx) => {
    dummy.position.set(p.x, 1.45, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  site.add(postInst);

  for (const gx of [-7.2, 7.2]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.7), darkSteelMat);
    gp.position.set(gx, 2.1, maxZ); gp.castShadow = true; site.add(gp);
    const gc = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 0.88), goldMat);
    gc.position.set(gx, 4.25, maxZ); site.add(gc);
  }

  const oz = cz + 35; // Offset so props built for cz=-35 center accurately at any zone.cz (e.g. -25)

  // 4. Site Floodlight Masts (auto ON at 18:15, OFF at 06:00)
  const siteFloodMats = [];
  for (const [fx, fz] of [[-52, 22 + oz], [52, 22 + oz], [-52, -92 + oz], [52, -92 + oz]]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 22, 8), darkSteelMat);
    mast.position.set(fx, 11, fz); mast.castShadow = true; site.add(mast);
    const pMat = new THREE.MeshStandardMaterial({
      color: "#fff8e8", emissive: new THREE.Color("#ffeec2"), emissiveIntensity: 0.14, roughness: 0.2,
    });
    siteFloodMats.push(pMat);
    const head = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.6), pMat);
    head.position.set(fx, 22.5, fz);
    head.lookAt(cx, 0, cz);
    site.add(head);
  }
  const siteFloodLight = new THREE.SpotLight(0xfff0cc, 0, 210, Math.PI * 0.46, 0.65, 1.3);
  siteFloodLight.position.set(0, 44, 16 + oz);
  siteFloodLight.target.position.set(cx, 0, cz);
  site.add(siteFloodLight, siteFloodLight.target);

  // 5. Soil & Sand Mounds
  const addMound = (x, z, rx, ry, rz, mat) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mat);
    m.scale.set(rx, ry, rz); m.position.set(x, 0.02, z); m.castShadow = true; m.receiveShadow = true; site.add(m);
  };
  addMound(-36, 12 + oz, 9.0, 3.6, 6.8, lateriteMat);
  addMound(-48, 2 + oz, 5.4, 2.2, 4.4, lateriteMat);
  addMound(38, 12 + oz, 7.2, 2.8, 5.8, sandMat);
  addMound(48, 4 + oz, 5.0, 2.0, 4.2, sandMat);

  // 6. Yellow Hydraulic Excavator, Loaded Dump Truck & Rotating Tower Crane
  const excavator = createExcavator(yellowMat, darkSteelMat, rubberMat, glassMat);
  excavator.root.position.set(-24, 0.06, 10 + oz);
  excavator.root.rotation.y = -Math.PI * 0.55;
  site.add(excavator.root);

  const dumpTruck = createDumpTruck(yellowMat, cabWhiteMat, darkSteelMat, rubberMat, glassMat, lateriteMat);
  dumpTruck.position.set(-12, 0.06, 18 + oz);
  dumpTruck.rotation.y = Math.PI * 0.14;
  site.add(dumpTruck);

  const crane = createTowerCrane(yellowMat, darkSteelMat, concreteMat, craneBeaconMat);
  crane.root.position.set(32, 0.05, -72 + oz);
  site.add(crane.root);

  // 7. Blue Corrugated Site Office Container
  const office = new THREE.Group();
  office.position.set(56, 0.06, 20 + oz);
  office.rotation.y = -Math.PI / 2;
  const cBox = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.0, 3.4), containerMat);
  cBox.position.y = 1.65; cBox.castShadow = true; cBox.receiveShadow = true; office.add(cBox);
  const rTrim = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.18, 3.6), darkSteelMat);
  rTrim.position.y = 3.2; office.add(rTrim);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.2, 0.1), darkSteelMat);
  door.position.set(-3.4, 1.28, 1.72); office.add(door);
  const pressRoomWinMat = new THREE.MeshStandardMaterial({
    color: "#223344",
    emissive: new THREE.Color("#ffd89a"),
    emissiveIntensity: 0.08,
    roughness: 0.14,
    metalness: 0.55,
  });
  for (const wx of [0.2, 3.2]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.08), pressRoomWinMat);
    win.position.set(wx, 1.85, 1.72); office.add(win);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.08, 1.2), yellowMat);
  awning.position.set(0.2, 2.68, 2.28); awning.rotation.x = 0.16; office.add(awning);
  const ac = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 1.1), cabWhiteMat);
  ac.position.set(5.98, 2.25, 0); office.add(ac);
  site.add(office);

  // 8. Brick Pallets, Cement Bag Stacks & Steel Rebar Bundles
  for (let i = 0; i < 4; i++) {
    const px = 22 + (i % 2) * 2.4, pz = 22 - Math.floor(i / 2) * 2.0 + oz;
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.4), woodMat);
    pallet.position.set(px, 0.12, pz); site.add(pallet);
    const stack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.1, 1.25), brickMat);
    stack.position.set(px, 0.75, pz); stack.castShadow = true; site.add(stack);
  }
  for (let i = 0; i < 3; i++) {
    const px = 14 + i * 2.3, pz = 16 + oz;
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.4), woodMat);
    pallet.position.set(px, 0.12, pz); site.add(pallet);
    for (let l = 0; l < 4; l++) {
      const bags = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 1.2), cementMat);
      bags.position.set(px, 0.3 + l * 0.2, pz); bags.castShadow = true; site.add(bags);
    }
  }
  const rebarGeo = new THREE.CylinderGeometry(0.055, 0.055, 8.6, 6);
  rebarGeo.rotateZ(Math.PI / 2);
  for (let b = 0; b < 3; b++) {
    for (let r = 0; r < 5; r++) {
      const bar = new THREE.Mesh(rebarGeo, darkSteelMat);
      bar.position.set(-28, 0.14 + (r > 2 ? 0.1 : 0), 22 + oz + b * 0.8 + (r % 3) * 0.13);
      site.add(bar);
    }
  }

  // 9. Striped Barricades & Instanced Orange Cones
  for (const [bx, bz, rot] of [[-9.5, 37.2 + oz, 0], [9.5, 37.2 + oz, 0], [-18, 22 + oz, 0.2], [12, 26 + oz, -0.2]]) {
    const bg = new THREE.Group(); bg.position.set(bx, 0.04, bz); bg.rotation.y = rot;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 0.1), stripeMat);
    bar.position.y = 0.85; bar.castShadow = true; bg.add(bar);
    for (const lx of [-1.15, 1.15]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.55), darkSteelMat);
      leg.position.set(lx, 0.52, 0); bg.add(leg);
    }
    site.add(bg);
  }
  const conePositions = [
    [-6.2, 36.2 + oz], [-4.5, 36.2 + oz], [4.5, 36.2 + oz], [6.2, 36.2 + oz],
    [-16, 12 + oz], [-28, 18 + oz], [16, 22 + oz], [28, 18 + oz], [-8, 26 + oz], [8, 26 + oz],
  ];
  const coneInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.24, 0.72, 10), coneMat, conePositions.length);
  conePositions.forEach(([x, z], idx) => {
    dummy.position.set(x, 0.4, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    coneInst.setMatrixAt(idx, dummy.matrix);
  });
  coneInst.instanceMatrix.needsUpdate = true;
  coneInst.computeBoundingSphere();
  site.add(coneInst);

  // Register solid colliders in unified 2D collision registry (clear opening at South gate x ∈ [-6.8, +6.8])
  if (collision) {
    collision.addBox(minX - 0.35, minZ - 0.35, maxX + 0.35, minZ + 0.35, "stadium_fence_n");
    collision.addBox(minX - 0.35, minZ - 0.35, minX + 0.35, maxZ + 0.35, "stadium_fence_w");
    collision.addBox(maxX - 0.35, minZ - 0.35, maxX + 0.35, maxZ + 0.35, "stadium_fence_e");
    collision.addBox(minX - 0.35, maxZ - 0.35, -7.2, maxZ + 0.35, "stadium_fence_sw");
    collision.addBox(7.2, maxZ - 0.35, maxX + 0.35, maxZ + 0.35, "stadium_fence_se");
    // Gate pillars
    collision.addBoxCentered(-7.2, maxZ, 1.0, 1.0, "gate_pillar_w");
    collision.addBoxCentered(7.2, maxZ, 1.0, 1.0, "gate_pillar_e");
    // Site floodlight masts
    for (const [fx, fz] of [[-52, 22 + oz], [52, 22 + oz], [-52, -92 + oz], [52, -92 + oz]]) {
      collision.addCircle(fx, fz, 0.75, "flood_mast");
    }
    // Crane concrete pad, excavator, dump truck, blue site office container
    collision.addBoxCentered(32, -72 + oz, 9.2, 9.2, "crane_pad");
    collision.addCircle(-24, 10 + oz, 3.2, "excavator");
    collision.addBoxCentered(-12, 18 + oz, 3.2, 8.8, "dump_truck");
    collision.addBoxCentered(56, 20 + oz, 3.8, 12.0, "site_office_container");
    // Brick & cement material stacks
    collision.addBoxCentered(23.2, 21.0 + oz, 4.4, 3.6, "brick_stacks");
    collision.addBoxCentered(16.3, 16.0 + oz, 6.4, 1.8, "cement_stacks");
  }

  const blockedAt = (x, z) => {
    // Fence collision walls (open South gate x ∈ [-6.6, +6.6], z = maxZ)
    if (z >= minZ - 0.8 && z <= maxZ + 0.8 && (Math.abs(x - minX) < 0.85 || Math.abs(x - maxX) < 0.85)) return true;
    if (x >= minX - 0.8 && x <= maxX + 0.8 && Math.abs(z - minZ) < 0.85) return true;
    if (Math.abs(z - maxZ) < 0.85 && Math.abs(x) > 6.6 && Math.abs(x) < maxX + 0.8) return true;
    return false;
  };

  const update = (dt, elapsed, isRain, drySeconds) => {
    crane.jibGroup.rotation.y += dt * 0.14;
    crane.trolley.position.z = 20 + Math.sin(elapsed * 0.18) * 9.5;
    const cyc = elapsed * 0.55;
    excavator.turret.rotation.y = Math.sin(cyc * 0.7) * 0.34;
    excavator.boomPivot.rotation.x = -0.35 + Math.sin(cyc) * 0.24;
    excavator.armPivot.rotation.x = 0.65 + Math.cos(cyc) * 0.28;
    excavator.bucketPivot.rotation.x = 0.45 + Math.sin(cyc * 1.4) * 0.42;
    roof.update(dt, isRain, drySeconds);
  };

  return {
    craneBeaconMat,
    siteFloodMats,
    siteFloodLight,
    pressRoomWinMat,
    wettableMats: [lateriteMat, concreteMat],
    roofState: roof.state,
    blockedAt,
    update,
  };
}
