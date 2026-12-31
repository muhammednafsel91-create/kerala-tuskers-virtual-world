import * as THREE from "three";
import {
  createSecurityDecalTexture,
  createAlertBadgeTexture,
  createSponsorWallTexture,
  createRedGlowTexture,
  createBlueGlowTexture,
  createStageLedTexture,
  createStatsBoardTexture,
  createSecurityOfficeSignTexture,
  createHelpDeskTexture,
} from "./textures.js";

function dampAngle(current, target, lambda, dt) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function angleDiff(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/**
 * Standardized 1.75m human NPC matching exact TUSKERS #10 player scale & proportions:
 * - Slim rounded torso & shoulders (zero boxy silhouette!)
 * - Head center y = 1.62, oval cranium crown ~1.75m
 * - Shoulders y = 1.375, Hips y = 0.85, Soles flush at y = 0.0
 * Supports roles: "fan" | "guard" | "reporter" | "cameraman" | "interviewee"
 */
function createNpcMesh({
  shirtColor = "#2c6b8e",
  pantsColor = "#1a1d20",
  hairColor = "#181513",
  skinColor = "#a87450",
  vestColor = null,
  role = "fan",
}) {
  const isGuard = role === "guard";
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.64 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#15181a", roughness: 0.42, metalness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.3, metalness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: "#eae9e3", roughness: 0.48 });

  // Slim athletic torso + smooth rounded shoulder bridge (faces +Z forward)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.20), shirtMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  root.add(torso);

  const shoulderBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.26, 6, 10), shirtMat);
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.scale.set(1.0, 1.0, 1.08);
  shoulderBridge.position.y = 1.375;
  shoulderBridge.castShadow = true;
  root.add(shoulderBridge);

  // Tapered pelvis / waistband
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.145, 0.14, 12), pantsMat);
  pelvis.position.y = 0.90;
  root.add(pelvis);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.11, 10), skinMat);
  neck.position.y = 1.465;
  root.add(neck);

  if (vestColor) {
    const vest = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.38, 0.222),
      new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.62 }),
    );
    vest.position.y = 1.19;
    root.add(vest);
  }
  if (isGuard) {
    for (const sx of [-0.17, 0.17]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.032, 0.12), goldMat);
      ep.position.set(sx, 1.455, 0);
      root.add(ep);
    }
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.068, 0.022), goldMat);
    badge.position.set(0.095, 1.24, 0.108);
    root.add(badge);
  }

  // Head matching exact 1.75m player cranium height (y = 1.62, crown ~1.75m)
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  root.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.114, 14, 12), skinMat);
  skull.scale.set(0.90, 1.10, 0.98);
  skull.castShadow = true;
  head.add(skull);

  if (isGuard) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.108, 0.072, 12), darkMat);
    cap.position.y = 0.092;
    head.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.02, 0.11), darkMat);
    brim.position.set(0, 0.064, 0.092);
    head.add(brim);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.016), goldMat);
    crest.position.set(0, 0.098, 0.114);
    head.add(crest);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hair.scale.set(0.96, 1.06, 1.02);
    hair.position.set(0, 0.018, -0.008);
    hair.rotation.x = -0.2;
    head.add(hair);
  }

  // Slim proportional arms (shoulder y = 1.375)
  const armL = new THREE.Group();
  armL.position.set(-0.228, 1.375, 0);
  const aLUp = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 4, 8), shirtMat);
  aLUp.position.y = -0.10;
  armL.add(aLUp);
  const aLLow = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.21, 4, 8), skinMat);
  aLLow.position.y = -0.33;
  armL.add(aLLow);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.043, 7, 6), skinMat);
  handL.position.y = -0.47;
  armL.add(handL);
  root.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.228, 1.375, 0);
  const aRUp = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 4, 8), shirtMat);
  aRUp.position.y = -0.10;
  armR.add(aRUp);
  const aRLow = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.21, 4, 8), skinMat);
  aRLow.position.y = -0.33;
  armR.add(aRLow);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.043, 7, 6), skinMat);
  handR.position.y = -0.47;
  armR.add(handR);
  root.add(armR);

  // Proportional legs (hip y = 0.85, soles flush at y = 0.0!)
  const legL = new THREE.Group();
  legL.position.set(-0.092, 0.85, 0);
  const lMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.62, 4, 8), pantsMat);
  lMesh.position.y = -0.39;
  lMesh.castShadow = true;
  legL.add(lMesh);
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.072, 0.23), shoeMat);
  shoeL.position.set(0, -0.80, 0.05);
  legL.add(shoeL);
  root.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.092, 0.85, 0);
  const rMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.62, 4, 8), pantsMat);
  rMesh.position.y = -0.39;
  rMesh.castShadow = true;
  legR.add(rMesh);
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.072, 0.23), shoeMat);
  shoeR.position.set(0, -0.80, 0.05);
  legR.add(shoeR);
  root.add(legR);

  // Role props scaled cleanly for 1.75m humans
  let recMat = null;
  if (role === "cameraman") {
    const camRig = new THREE.Group();
    camRig.position.set(0.155, 1.49, 0.12);
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.36), darkMat);
    camRig.add(camBody);
    const topHandle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.042, 0.20), darkMat);
    topHandle.position.set(0, 0.088, -0.01);
    camRig.add(topHandle);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.058, 0.16, 10), darkMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.25);
    camRig.add(lens);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.045), darkMat);
    hood.position.set(0, 0, 0.34);
    camRig.add(hood);
    recMat = new THREE.MeshStandardMaterial({
      color: "#ff2a2a",
      emissive: new THREE.Color("#ff1f1f"),
      emissiveIntensity: 3.0,
      roughness: 0.2,
    });
    const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), recMat);
    recLed.position.set(-0.06, 0.058, 0.19);
    camRig.add(recLed);
    root.add(camRig);
    armR.rotation.x = -1.02;
    armL.rotation.x = -0.78;
    armL.rotation.z = 0.24;
  } else if (role === "reporter") {
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.21, 7), darkMat);
    mic.rotation.x = Math.PI / 2;
    mic.position.set(0, -0.47, 0.10);
    armR.add(mic);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.058, 0.058), goldMat);
    flag.position.set(0, -0.47, 0.16);
    armR.add(flag);
    const micHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 7),
      new THREE.MeshStandardMaterial({ color: "#2b2e30", roughness: 0.85 }),
    );
    micHead.position.set(0, -0.47, 0.23);
    armR.add(micHead);
    armR.rotation.x = -1.0;
    armL.rotation.x = -0.35;
  }

  return { root, armL, armR, legL, legR, recMat, role };
}

/**
 * 1:1 Metric Vehicles proportional to 1.75m humans:
 * - Sedan: 1.82m W x 4.48m L x ~1.42m H
 * - Civilian SUV: 1.98m W x 4.72m L x ~1.72m H
 * - KTFC Security Patrol SUV: 2.05m W x 4.82m L x ~1.80m H
 */
function createVehicle({
  bodyColor = "#c7cfd6",
  style = "sedan",
  isSecurity = false,
  securityDecalTex = null,
  redGlowTex = null,
  blueGlowTex = null,
  headlightMat,
  taillightMat,
  isSoftwareGl = false,
}) {
  const root = new THREE.Group();
  const isSuv = isSecurity || style === "suv";
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: isSecurity ? 0.34 : 0.24,
    metalness: isSecurity ? 0.62 : 0.66,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.26, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#1d2a33", roughness: 0.1, metalness: 0.8 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: "#181a1c", roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: "#b6bcc2", roughness: 0.28, metalness: 0.82 });

  const w = isSecurity ? 2.05 : isSuv ? 1.98 : 1.82;
  const len = isSecurity ? 4.82 : isSuv ? 4.72 : 4.48;
  const bodyH = isSecurity ? 0.76 : isSuv ? 0.72 : 0.56;
  const cabH = isSecurity ? 0.68 : isSuv ? 0.64 : 0.48;
  const cabL = isSecurity ? 2.88 : isSuv ? 2.75 : 2.18;
  const cabZ = isSuv ? -0.24 : -0.14;
  const groundClear = isSuv ? 0.38 : 0.34;

  const lower = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, len), bodyMat);
  lower.position.y = groundClear + bodyH / 2;
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, cabH, cabL), bodyMat);
  cabin.position.set(0, groundClear + bodyH + cabH / 2 - 0.04, cabZ);
  cabin.castShadow = true;
  root.add(cabin);

  const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, cabH - 0.16, cabL - 0.18), glassMat);
  glassWrap.position.set(0, groundClear + bodyH + cabH / 2 - 0.02, cabZ);
  root.add(glassWrap);

  const ws = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, cabH - 0.15, 0.08), glassMat);
  ws.position.set(0, groundClear + bodyH + cabH / 2 - 0.02, cabZ + cabL / 2 - 0.01);
  root.add(ws);
  const rg = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, cabH - 0.15, 0.08), glassMat);
  rg.position.set(0, groundClear + bodyH + cabH / 2 - 0.02, cabZ - cabL / 2 + 0.01);
  root.add(rg);

  const bumperMat = isSecurity ? goldMat : new THREE.MeshStandardMaterial({ color: "#222528", roughness: 0.65 });
  const frontB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.20, 0.16), bumperMat);
  frontB.position.set(0, groundClear + 0.04, len / 2 + 0.03);
  root.add(frontB);
  const rearB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.20, 0.16), bumperMat);
  rearB.position.set(0, groundClear + 0.04, -len / 2 - 0.03);
  root.add(rearB);

  for (const sx of [-w * 0.34, w * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), headlightMat);
    hl.position.set(sx, groundClear + bodyH * 0.56, len / 2 + 0.02);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), taillightMat);
    tl.position.set(sx, groundClear + bodyH * 0.6, -len / 2 - 0.02);
    root.add(tl);
  }

  const wheelR = isSuv ? 0.36 : 0.32;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 0.26, 8);
  hubGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [wx, wz] of [
    [-w / 2 - 0.03, len * 0.31],
    [w / 2 + 0.03, len * 0.31],
    [-w / 2 - 0.03, -len * 0.31],
    [w / 2 + 0.03, -len * 0.31],
  ]) {
    const wg = new THREE.Group();
    wg.position.set(wx, wheelR, wz);
    wg.add(new THREE.Mesh(wheelGeo, rubberMat));
    wg.add(new THREE.Mesh(hubGeo, rimMat));
    root.add(wg);
    wheels.push(wg);
  }

  // KTFC SECURITY tactical trim, decals, alternating flashing RED & BLUE emergency roof beacons & ground glow
  let redMatL = null;
  let blueMatR = null;
  let redGlowMat = null;
  let blueGlowMat = null;
  let beaconLight = null;
  if (isSecurity) {
    const hoodTrim = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.04, 1.12), goldMat);
    hoodTrim.position.set(0, groundClear + bodyH + 0.02, len / 2 - 0.72);
    root.add(hoodTrim);

    if (securityDecalTex) {
      const decalMat = new THREE.MeshStandardMaterial({ map: securityDecalTex, roughness: 0.38, metalness: 0.55 });
      const dL = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.52), decalMat);
      dL.position.set(-w / 2 - 0.015, groundClear + bodyH * 0.52, 0.04);
      dL.rotation.y = -Math.PI / 2;
      root.add(dL);
      const dR = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.52), decalMat);
      dR.position.set(w / 2 + 0.015, groundClear + bodyH * 0.52, 0.04);
      dR.rotation.y = Math.PI / 2;
      root.add(dR);
    }

    const barBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.34, 0.08, 0.30),
      new THREE.MeshStandardMaterial({ color: "#15181a", roughness: 0.4 }),
    );
    barBase.position.set(0, groundClear + bodyH + cabH + 0.02, 0.14);
    root.add(barBase);
    redMatL = new THREE.MeshStandardMaterial({
      color: "#ff2424",
      emissive: new THREE.Color("#ff1f1f"),
      emissiveIntensity: 2.6,
      roughness: 0.18,
    });
    blueMatR = new THREE.MeshStandardMaterial({
      color: "#1f75ff",
      emissive: new THREE.Color("#1f75ff"),
      emissiveIntensity: 0.35,
      roughness: 0.18,
    });
    const lPod = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.26), redMatL);
    lPod.position.set(-0.36, groundClear + bodyH + cabH + 0.10, 0.14);
    root.add(lPod);
    const rPod = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.26), blueMatR);
    rPod.position.set(0.36, groundClear + bodyH + cabH + 0.10, 0.14);
    root.add(rPod);

    if (redGlowTex) {
      redGlowMat = new THREE.MeshBasicMaterial({
        map: redGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.18,
      });
      const glowDiscL = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), redGlowMat);
      glowDiscL.rotation.x = -Math.PI / 2;
      glowDiscL.position.set(-0.9, 0.048, 0.14);
      root.add(glowDiscL);
    }
    if (blueGlowTex) {
      blueGlowMat = new THREE.MeshBasicMaterial({
        map: blueGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.18,
      });
      const glowDiscR = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), blueGlowMat);
      glowDiscR.rotation.x = -Math.PI / 2;
      glowDiscR.position.set(0.9, 0.049, 0.14);
      root.add(glowDiscR);
    }

    if (!isSoftwareGl) {
      beaconLight = new THREE.PointLight("#ff2424", 1.1, 18, 1.8);
      beaconLight.position.set(0, 2.38, 0.14);
      root.add(beaconLight);
    }
  }

  return { root, bodyMat, wheels, isSecurity, style, halfLen: len / 2, redMatL, blueMatR, redGlowMat, blueGlowMat, beaconLight };
}

/**
 * Living autonomous KTFC campus:
 * - Walled Parking Lot with exact 20-bay grid (2.75m x 5.45m), boom barrier & standing guard
 * - Clean matte stone Fan Plaza with Stage, Pavilion & Sponsor Photo Wall
 * - 6 diverse civilian sedans & SUVs with endless highway despawn/respawn lifecycle (LEFT-lane Kerala rule)
 * - 2 matte-black & gold KTFC SECURITY patrol SUVs with always-on flashing amber/gold roof lights
 * - 12 uniformly 1.75m-scaled Fan NPCs distributed campus-wide with live actor-to-actor collision
 * - 3 distinct multi-person Media Crews (2-person Stadium Sign, 3-person Press Room, 3-person Fan Plaza/Main Gate)
 */
export function buildLivingCampus(
  parent,
  { concreteMat, darkMetalMat, goldMat, woodMat, isSoftwareGl = false, maxAniso = 4, collision = null },
) {
  const group = new THREE.Group();
  group.name = "KTFC_LivingCampusAI";
  parent.add(group);

  const wallObstacles = [];
  const vehicleHeadlightMat = new THREE.MeshStandardMaterial({
    color: "#fff8df", emissive: new THREE.Color("#ffebad"), emissiveIntensity: 0.14, roughness: 0.2,
  });
  const vehicleTaillightMat = new THREE.MeshStandardMaterial({
    color: "#7a1414", emissive: new THREE.Color("#ff2a1f"), emissiveIntensity: 0.2, roughness: 0.3,
  });
  const boothWinMat = new THREE.MeshStandardMaterial({
    color: "#223442", emissive: new THREE.Color("#ffda96"), emissiveIntensity: 0.1, roughness: 0.15, metalness: 0.65,
  });
  const stageLightMat = new THREE.MeshStandardMaterial({
    color: "#fff8e8", emissive: new THREE.Color("#ffd97d"), emissiveIntensity: 0.16, roughness: 0.2,
  });
  const redGlowTex = createRedGlowTexture();
  const blueGlowTex = createBlueGlowTexture();

  // ---------------------------------------------------------------------------
  // 1. Walled Parking Lot (x ∈ [-58..-10], z ∈ [64..130]) + Exact 20-Bay Grid (2.75m x 5.45m)
  // ---------------------------------------------------------------------------
  const addWallSeg = (x1, z1, x2, z2) => {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const seg = new THREE.Group();
    seg.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    seg.rotation.y = angle;

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, len), darkMetalMat);
    base.position.y = 0.18; base.castShadow = !isSoftwareGl; base.receiveShadow = true; seg.add(base);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.88, len), concreteMat);
    mid.position.y = 0.8; mid.castShadow = !isSoftwareGl; mid.receiveShadow = true; seg.add(mid);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.11, len + 0.08), goldMat);
    cap.position.y = 1.29; seg.add(cap);
    group.add(seg);

    wallObstacles.push({
      minX: Math.min(x1, x2) - 0.55,
      maxX: Math.max(x1, x2) + 0.55,
      minZ: Math.min(z1, z2) - 0.55,
      maxZ: Math.max(z1, z2) + 0.55,
    });
    collision?.addBox(
      Math.min(x1, x2) - 0.32, Math.min(z1, z2) - 0.32,
      Math.max(x1, x2) + 0.32, Math.max(z1, z2) + 0.32,
      "parking_wall",
    );
  };

  addWallSeg(-58, 64, -10, 64);
  addWallSeg(-58, 130, -10, 130);
  addWallSeg(-58, 64, -58, 130);
  addWallSeg(-10, 64, -10, 82);
  addWallSeg(-10, 94, -10, 130);

  const pillarGeo = new THREE.BoxGeometry(0.76, 1.72, 0.76);
  const pCapGeo = new THREE.BoxGeometry(0.92, 0.14, 0.92);
  for (const [px, pz] of [[-58, 64], [-10, 64], [-58, 130], [-10, 130], [-10, 82], [-10, 94]]) {
    const p = new THREE.Mesh(pillarGeo, darkMetalMat);
    p.position.set(px, 0.86, pz); p.castShadow = !isSoftwareGl; group.add(p);
    const c = new THREE.Mesh(pCapGeo, goldMat);
    c.position.set(px, 1.76, pz); group.add(c);
  }

  // Exact 1:1 metric 16 perpendicular stalls (8 per bank, ~2.75m x 5.45m) along central E-W aisle (z = 88)
  const STALL_W = 2.75;
  const STALL_L = 5.45;
  const STALL_XS = [-18.0, -21.2, -24.4, -27.6, -30.8, -34.0, -37.2, -40.4];
  const PARKING_BAYS = [];
  for (const bx of STALL_XS) {
    PARKING_BAYS.push({ x: bx, z: 76.8, heading: Math.PI, bank: "N", occupiedBy: null });
  }
  for (const bx of STALL_XS) {
    PARKING_BAYS.push({ x: bx, z: 99.2, heading: 0, bank: "S", occupiedBy: null });
  }

  const lineMat = new THREE.MeshStandardMaterial({ color: "#e8e8e0", roughness: 0.72 });
  const centerDashMat = new THREE.MeshStandardMaterial({ color: "#dfc05a", roughness: 0.68 });
  const sideLineGeo = new THREE.PlaneGeometry(0.12, STALL_L);
  const backLineGeo = new THREE.PlaneGeometry(STALL_W + 0.12, 0.12);
  const stopGeo = new THREE.BoxGeometry(1.75, 0.13, 0.20);

  for (const bay of PARKING_BAYS) {
    for (const sx of [-STALL_W / 2, STALL_W / 2]) {
      const l = new THREE.Mesh(sideLineGeo, lineMat);
      l.rotation.x = -Math.PI / 2;
      l.position.set(bay.x + sx, 0.041, bay.z);
      group.add(l);
    }
    const backZ = bay.bank === "N" ? bay.z - STALL_L / 2 : bay.z + STALL_L / 2;
    const bk = new THREE.Mesh(backLineGeo, lineMat);
    bk.rotation.x = -Math.PI / 2;
    bk.position.set(bay.x, 0.041, backZ);
    group.add(bk);

    const stopZ = bay.bank === "N" ? bay.z - STALL_L / 2 + 0.66 : bay.z + STALL_L / 2 - 0.66;
    const stop = new THREE.Mesh(stopGeo, concreteMat);
    stop.position.set(bay.x, 0.065, stopZ);
    group.add(stop);
  }
  for (let dx = -12; dx >= -52; dx -= 4.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.13), centerDashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(dx, 0.041, 88);
    group.add(dash);
  }

  // Security Guard Booth at (-10.2, 79.4)
  const booth = new THREE.Group();
  booth.position.set(-10.2, 0, 79.4);
  const bBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.55, 2.8), darkMetalMat);
  bBody.position.y = 1.28; bBody.castShadow = true; booth.add(bBody);
  const bGlass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.05, 2.4), boothWinMat);
  bGlass.position.y = 1.72; booth.add(bGlass);
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 3.4), darkMetalMat);
  bRoof.position.y = 2.66; bRoof.castShadow = true; booth.add(bRoof);
  const bTrim = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.09, 3.46), goldMat);
  bTrim.position.y = 2.8; booth.add(bTrim);
  group.add(booth);
  wallObstacles.push({ minX: -12.0, maxX: -8.5, minZ: 77.6, maxZ: 81.2 });
  collision?.addBox(-11.6, 77.8, -8.8, 81.0, "parking_guard_booth");

  // Standing Gate Guard outside Parking booth (1.75m, solid actor collision!)
  const gateGuard = createNpcMesh({
    shirtColor: "#141719", pantsColor: "#111315", skinColor: "#a87450", role: "guard",
  });
  gateGuard.root.position.set(-7.9, 0.04, 81.0);
  gateGuard.root.rotation.y = Math.PI * 0.42;
  group.add(gateGuard.root);
  collision?.addDynamicCircle(() => gateGuard.root.position, 0.42, "parking_guard");

  // Striped Animated Boom Barrier Arm pivoted at (-9.9, 1.05, 82.8)
  const barrierPivot = new THREE.Group();
  barrierPivot.position.set(-9.9, 1.05, 82.8);
  const barrierMount = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.45), goldMat);
  barrierMount.position.set(-9.9, 0.57, 82.65);
  group.add(barrierMount);
  collision?.addBoxCentered(-9.9, 82.65, 0.55, 0.55, "barrier_mount");

  const armLen = 9.6;
  const stripeCount = 8;
  const segLen = armLen / stripeCount;
  const redStripeMat = new THREE.MeshStandardMaterial({ color: "#cf3126", roughness: 0.42 });
  const whtStripeMat = new THREE.MeshStandardMaterial({ color: "#f3f1e9", roughness: 0.42 });
  for (let i = 0; i < stripeCount; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.14, segLen),
      i % 2 === 0 ? redStripeMat : whtStripeMat,
    );
    seg.position.set(0, 0, segLen * (i + 0.5));
    seg.castShadow = !isSoftwareGl;
    barrierPivot.add(seg);
  }
  const cwBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.9), darkMetalMat);
  cwBox.position.set(0, 0, -0.45);
  barrierPivot.add(cwBox);
  group.add(barrierPivot);

  let barrierAngle = 0;
  const gateCenter = new THREE.Vector3(-10, 0, 88);

  // ---------------------------------------------------------------------------
  // 2. Fan Plaza: Large Open-Air LED Concert Stage, Live Stats Board & Photo Wall
  //    (Pavilion/Gazebo completely removed!)
  // ---------------------------------------------------------------------------
  const stage = new THREE.Group();
  stage.position.set(34, 0, 80);

  // Raised black & gold platform deck (18m x 9.6m, height 1.0m)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 1.0, 9.6), darkMetalMat);
  deck.position.y = 0.5; deck.castShadow = !isSoftwareGl; deck.receiveShadow = true; stage.add(deck);
  const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(18.24, 0.14, 9.84), goldMat);
  deckTrim.position.y = 0.96; stage.add(deckTrim);

  // Front access steps
  for (const sx of [-5.8, 5.8]) {
    for (let st = 0; st < 3; st++) {
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.25, 0.45 + (2 - st) * 0.35),
        st % 2 === 0 ? darkMetalMat : goldMat,
      );
      stepMesh.position.set(sx, 0.125 + st * 0.28, 4.95 + (2 - st) * 0.22);
      stepMesh.receiveShadow = true;
      stage.add(stepMesh);
    }
  }

  // Open steel side lighting truss towers + overhead front light truss bridge (NO solid roof box!)
  const trussMat = new THREE.MeshStandardMaterial({ color: "#2d3338", roughness: 0.34, metalness: 0.84 });
  for (const side of [-1, 1]) {
    const tx = side * 8.6;
    for (const tz of [-4.1, 4.1]) {
      for (const ox of [-0.22, 0.22]) {
        for (const oz of [-0.22, 0.22]) {
          const chord = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 7.6, 6), trussMat);
          chord.position.set(tx + ox, 4.8, tz + oz);
          chord.castShadow = !isSoftwareGl;
          stage.add(chord);
        }
      }
      for (let ry = 1.6; ry <= 8.2; ry += 1.2) {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.52), trussMat);
        ring.position.set(tx, ry, tz);
        stage.add(ring);
      }
    }
    // Tall line-array speaker stack suspended from side wing
    for (let sp = 0; sp < 5; sp++) {
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.48, 0.72),
        new THREE.MeshStandardMaterial({ color: "#121517", roughness: 0.6, metalness: 0.25 }),
      );
      cab.position.set(side * 8.0, 5.2 - sp * 0.56, 3.2);
      cab.rotation.x = 0.06 + sp * 0.04;
      cab.castShadow = !isSoftwareGl;
      stage.add(cab);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.34, 0.05), goldMat);
      grille.position.set(side * 8.0, 5.2 - sp * 0.56, 3.57);
      stage.add(grille);
    }
  }
  // Open overhead lighting bridge connecting the front truss towers
  for (const oy of [8.25, 8.75]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.7, 0.14, 0.14), trussMat);
    beam.position.set(0, oy, 4.1);
    stage.add(beam);
  }
  for (let bx = -7.6; bx <= 7.6; bx += 1.9) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), trussMat);
    strut.position.set(bx, 8.5, 4.1);
    stage.add(strut);
  }

  // 4 angled stage wedge monitors along front edge
  for (const mx of [-5.2, -1.8, 1.8, 5.2]) {
    const mon = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.36, 0.58),
      new THREE.MeshStandardMaterial({ color: "#16191b", roughness: 0.72 }),
    );
    mon.position.set(mx, 1.18, 4.05);
    mon.rotation.x = -0.32;
    stage.add(mon);
  }

  // Giant glowing LED Backdrop Wall displaying "KERALA TUSKERS FC"
  const ledWall = createStageLedTexture(maxAniso);
  const ledWallMat = new THREE.MeshStandardMaterial({
    map: ledWall.texture,
    emissive: new THREE.Color("#f0d47a"),
    emissiveMap: ledWall.texture,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.12,
  });
  const ledBackFrame = new THREE.Mesh(new THREE.BoxGeometry(16.8, 6.2, 0.34), darkMetalMat);
  ledBackFrame.position.set(0, 4.15, -4.1);
  ledBackFrame.castShadow = !isSoftwareGl;
  stage.add(ledBackFrame);
  const ledFace = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 5.8), ledWallMat);
  ledFace.position.set(0, 4.15, -3.91);
  stage.add(ledFace);

  // Sweeping colored stage spotlights (cones/beams + emissive fixtures + soft party point light)
  const beamColors = ["#e840ac", "#ffd454", "#38d6ff"];
  const partySpotBeams = [];
  const partyBulbMats = [];
  for (let i = 0; i < 3; i++) {
    const bx = (i - 1) * 5.2;
    const bulbMat = new THREE.MeshStandardMaterial({
      color: beamColors[i],
      emissive: new THREE.Color(beamColors[i]),
      emissiveIntensity: 0.2,
      roughness: 0.15,
    });
    partyBulbMats.push(bulbMat);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.28), darkMetalMat);
    housing.position.set(bx, 8.1, 4.1);
    stage.add(housing);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), bulbMat);
    lens.position.set(bx, 7.98, 4.1);
    lens.rotation.x = Math.PI / 2;
    stage.add(lens);

    const beamPivot = new THREE.Group();
    beamPivot.position.set(bx, 8.0, 4.1);
    const coneGeo = new THREE.ConeGeometry(2.8, 12.5, 16, 1, true);
    coneGeo.translate(0, -6.25, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: beamColors[i],
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    beamPivot.add(cone);
    stage.add(beamPivot);
    partySpotBeams.push({ pivot: beamPivot, mat: coneMat, phase: i * 2.1 });
  }
  const partyPointLight = !isSoftwareGl ? new THREE.PointLight("#ffd454", 0, 32, 1.5) : null;
  if (partyPointLight) {
    partyPointLight.position.set(0, 6.2, 5.5);
    stage.add(partyPointLight);
  }
  for (const lx of [-6.8, -3.4, 0, 3.4, 6.8]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.22), stageLightMat);
    bar.position.set(lx, 8.05, 4.35);
    stage.add(bar);
  }

  group.add(stage);
  wallObstacles.push({ minX: 24.7, maxX: 43.3, minZ: 74.8, maxZ: 85.4 });
  collision?.addBox(24.9, 75.1, 43.1, 84.9, "concert_stage");

  // Digital LED Live Stats Board in Fan Plaza (fetches ./data.json with safe defaults)
  const statsBoardTex = createStatsBoardTexture(maxAniso);
  const statsBoardGroup = new THREE.Group();
  statsBoardGroup.position.set(46, 0, 108);
  statsBoardGroup.rotation.y = -Math.PI * 0.65;
  for (const px of [-2.4, 2.4]) {
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.7), darkMetalMat);
    footing.position.set(px, 0.14, 0); statsBoardGroup.add(footing);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.8, 0.24), darkMetalMat);
    post.position.set(px, 2.4, 0); post.castShadow = !isSoftwareGl; statsBoardGroup.add(post);
  }
  const sbCabinet = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.3, 0.34), darkMetalMat);
  sbCabinet.position.y = 3.55; sbCabinet.castShadow = !isSoftwareGl; statsBoardGroup.add(sbCabinet);
  const sbTrim = new THREE.Mesh(new THREE.BoxGeometry(6.78, 4.46, 0.24), goldMat);
  sbTrim.position.y = 3.55; statsBoardGroup.add(sbTrim);
  const sbMat = new THREE.MeshStandardMaterial({
    map: statsBoardTex.texture,
    emissive: new THREE.Color("#d9c275"),
    emissiveMap: statsBoardTex.texture,
    emissiveIntensity: 0.48,
    roughness: 0.22,
  });
  for (const [sz, srot] of [[0.19, 0], [-0.19, Math.PI]]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.0), sbMat);
    face.position.set(0, 3.55, sz); face.rotation.y = srot; statsBoardGroup.add(face);
  }
  group.add(statsBoardGroup);
  collision?.addBoxCentered(46, 108, 4.8, 4.8, "stats_board");

  // Fetch ./data.json asynchronously with safe built-in defaults
  const defaultStats = {
    day: 4,
    audienceFund: "₹1,45,500",
    mysterySponsor: "₹100 Cr",
    squad: "25/25",
    updatedLabel: "KTFC LIVE CAMPUS FEED",
  };
  statsBoardTex.draw(defaultStats);
  if (typeof fetch === "function") {
    fetch("./data.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === "object") {
          statsBoardTex.draw({ ...defaultStats, ...data });
        }
      })
      .catch(() => {});
  }

  // Sponsor Photo Wall (preserved at (20, 0, 67.5) with PNG capture support)
  const photoWallPos = { x: 20, z: 67.5 };
  const photoWall = new THREE.Group();
  photoWall.position.set(photoWallPos.x, 0, photoWallPos.z);
  const pwBase = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.26, 0.72), darkMetalMat);
  pwBase.position.y = 0.13; photoWall.add(pwBase);
  const pwFrame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.4, 0.28), darkMetalMat);
  pwFrame.position.y = 1.85; pwFrame.castShadow = !isSoftwareGl; photoWall.add(pwFrame);
  const pwTex = createSponsorWallTexture(maxAniso);
  const pwMat = new THREE.MeshStandardMaterial({ map: pwTex, roughness: 0.42, metalness: 0.12 });
  for (const [pz, rot] of [[0.16, 0], [-0.16, Math.PI]]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 3.05), pwMat);
    face.position.set(0, 1.85, pz); face.rotation.y = rot; photoWall.add(face);
  }
  group.add(photoWall);
  collision?.addBoxCentered(photoWallPos.x, photoWallPos.z, 9.8, 0.85, "sponsor_photo_wall");

  // KTFC Security Office & Complaints Building near Main Gate / Parking Lot edge (-20, 0, 140)
  const secOffice = new THREE.Group();
  secOffice.position.set(-20, 0, 140);
  const secApron = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.1, 8.6), concreteMat);
  secApron.position.set(0, 0.05, -0.8); secApron.receiveShadow = true; secOffice.add(secApron);
  const secBody = new THREE.Mesh(new THREE.BoxGeometry(10.2, 3.8, 5.8), darkMetalMat);
  secBody.position.set(0, 1.9, 0); secBody.castShadow = !isSoftwareGl; secBody.receiveShadow = true; secOffice.add(secBody);
  const secGlass = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.2, 0.18), boothWinMat);
  secGlass.position.set(0, 1.9, -2.92); secOffice.add(secGlass);
  const secRoof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.3, 6.8), darkMetalMat);
  secRoof.position.set(0, 3.95, -0.1); secRoof.castShadow = !isSoftwareGl; secOffice.add(secRoof);
  const secRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(11.16, 0.1, 6.96), goldMat);
  secRoofTrim.position.set(0, 4.14, -0.1); secOffice.add(secRoofTrim);

  // Roof fascia sign: "KTFC SECURITY OFFICE & COMPLAINTS"
  const secSignTex = createSecurityOfficeSignTexture(maxAniso);
  const secSignMat = new THREE.MeshStandardMaterial({
    map: secSignTex, emissive: new THREE.Color("#d9c275"), emissiveMap: secSignTex, emissiveIntensity: 0.4, roughness: 0.32,
  });
  const secSign = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 1.65), secSignMat);
  secSign.position.set(0, 4.95, -2.8); secSign.rotation.y = Math.PI; secOffice.add(secSign);
  const secSignBack = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 1.65), secSignMat);
  secSignBack.position.set(0, 4.95, -2.62); secOffice.add(secSignBack);

  // Front Complaints / Help Desk Counter clearly labeled
  const helpDesk = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.08, 0.9), darkMetalMat);
  helpDesk.position.set(0, 0.59, -3.55); helpDesk.castShadow = !isSoftwareGl; secOffice.add(helpDesk);
  const helpTop = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.08, 1.02), goldMat);
  helpTop.position.set(0, 1.16, -3.55); secOffice.add(helpTop);
  const helpSignTex = createHelpDeskTexture(maxAniso);
  const helpSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.92),
    new THREE.MeshStandardMaterial({ map: helpSignTex, emissive: new THREE.Color("#d4af37"), emissiveMap: helpSignTex, emissiveIntensity: 0.25, roughness: 0.35 }),
  );
  helpSign.position.set(0, 0.62, -4.02); helpSign.rotation.y = Math.PI; secOffice.add(helpSign);

  group.add(secOffice);
  wallObstacles.push({ minX: -25.4, maxX: -14.6, minZ: 135.8, maxZ: 143.2 });
  collision?.addBox(-25.2, 136.0, -14.8, 143.0, "security_office");

  // 2 Main Campus Gate Security Booths + 2 Standing KTFC Security Guards (1.75m, solid actor collision!)
  for (const side of [-1, 1]) {
    const mb = new THREE.Group();
    mb.position.set(side * 11.8, 0, 134.0);
    const mBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.45, 2.5), darkMetalMat);
    mBody.position.y = 1.225; mBody.castShadow = !isSoftwareGl; mb.add(mBody);
    const mGlass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.96, 2.15), boothWinMat);
    mGlass.position.y = 1.68; mb.add(mGlass);
    const mRoof = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.2, 3.05), darkMetalMat);
    mRoof.position.y = 2.55; mb.add(mRoof);
    const mTrim = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.08, 3.12), goldMat);
    mTrim.position.y = 2.68; mb.add(mTrim);
    group.add(mb);
    collision?.addBoxCentered(side * 11.8, 134.0, 2.6, 2.8, "main_gate_booth");

    const mg = createNpcMesh({
      shirtColor: "#141719", pantsColor: "#111315",
      skinColor: side < 0 ? "#9c6a48" : "#b5825d", role: "guard",
    });
    mg.root.position.set(side * 7.2, 0.04, 131.8);
    mg.root.rotation.y = side < 0 ? 0.35 : -0.35;
    group.add(mg.root);
    collision?.addDynamicCircle(() => mg.root.position, 0.42, "main_gate_guard");
  }

  // ---------------------------------------------------------------------------
  // 3. 6 Civilian Sedans & SUVs — Endless Highway Despawn / Respawn Traffic Loop
  // ---------------------------------------------------------------------------
  const HIGHWAY_DESPAWN_Z = 385;
  const COLOR_POOL = ["#d9dde0", "#1f3c63", "#70242a", "#eef0ec", "#274a38", "#59626a", "#8a6d3b", "#3c2a42"];

  const pickEmptyBay = (car) => {
    const free = PARKING_BAYS.filter((b) => !b.occupiedBy || b.occupiedBy === car);
    const chosen = free.length > 0 ? free[Math.floor(Math.random() * free.length)] : PARKING_BAYS[0];
    chosen.occupiedBy = car;
    return chosen;
  };

  const buildEntrySteps = (bay) => [
    { x: -2.4, z: 90.4, yaw: Math.PI, reverse: false, waitBarrier: false },
    { x: -10.0, z: 90.4, yaw: -Math.PI / 2, reverse: false, waitBarrier: true },
    { x: bay.x, z: 90.4, yaw: -Math.PI / 2, reverse: false, waitBarrier: false },
    { x: bay.x, z: bay.z, yaw: bay.heading, reverse: false, waitBarrier: false },
  ];

  const buildExitSteps = (bay) => [
    { x: bay.x, z: 85.6, yaw: bay.heading, reverse: true, waitBarrier: false },
    { x: -10.0, z: 85.6, yaw: Math.PI / 2, reverse: false, waitBarrier: true },
    { x: 2.4, z: 85.6, yaw: Math.PI / 2, reverse: false, waitBarrier: false },
    { x: 2.4, z: HIGHWAY_DESPAWN_Z, yaw: 0, reverse: false, waitBarrier: false },
  ];

  const fleetDefs = [
    { color: "#c4ccd4", style: "sedan", initMode: "APPROACH", z: 152, bayIdx: 0 },
    { color: "#1f3c63", style: "sedan", initMode: "PARKED", bayIdx: 1 },
    { color: "#70242a", style: "suv", initMode: "PARKED", bayIdx: 10 },
    { color: "#e8eae6", style: "sedan", initMode: "EXIT_HIGHWAY", z: 148, bayIdx: null },
    { color: "#274a38", style: "suv", initMode: "APPROACH", z: 245, bayIdx: 4 },
    { color: "#59626a", style: "sedan", initMode: "PARKED", bayIdx: 3 },
  ];

  const civCars = fleetDefs.map((def, idx) => {
    const v = createVehicle({
      bodyColor: def.color,
      style: def.style,
      isSecurity: false,
      headlightMat: vehicleHeadlightMat,
      taillightMat: vehicleTaillightMat,
      isSoftwareGl,
    });
    const car = {
      ...v,
      style: def.style,
      bay: null,
      mode: def.initMode,
      wpIdx: 0,
      parkTimer: 18 + idx * 7 + Math.random() * 14,
      respawnTimer: 0,
      speed: 0,
      maxSpeed: def.style === "suv" ? 6.4 : 7.0,
      entrySteps: [],
      exitSteps: [],
    };
    if (def.bayIdx !== null) {
      car.bay = PARKING_BAYS[def.bayIdx];
      car.bay.occupiedBy = car;
      car.entrySteps = buildEntrySteps(car.bay);
      car.exitSteps = buildExitSteps(car.bay);
    }
    if (def.initMode === "PARKED" && car.bay) {
      car.root.position.set(car.bay.x, 0.04, car.bay.z);
      car.root.rotation.y = car.bay.heading;
    } else if (def.initMode === "APPROACH") {
      car.root.position.set(-2.4, 0.04, def.z);
      car.root.rotation.y = Math.PI;
    } else {
      car.root.position.set(2.4, 0.04, def.z);
      car.root.rotation.y = 0;
    }
    group.add(car.root);
    return car;
  });

  // ---------------------------------------------------------------------------
  // 4. KTFC Security Wing Patrol SUVs (strict India/Kerala LEFT-lane campus loop)
  // ---------------------------------------------------------------------------
  const securityDecalTex = createSecurityDecalTexture();
  const INTERSECTIONS = [
    { x: 0, z: 47 },
    { x: -93, z: 47 },
    { x: 93, z: 47 },
  ];

  const patrolStops = [
    { pos: new THREE.Vector3(-2.4, 0.04, 126), label: "MAIN GATE IN", pause: 4 },
    { pos: new THREE.Vector3(-2.4, 0.04, 90.4), label: "PARKING GATE", pause: 5 },
    { pos: new THREE.Vector3(-2.4, 0.04, 49.4), label: "CENTER JUNCTION", pause: 0 },
    { pos: new THREE.Vector3(-34, 0.04, 49.4), label: "STADIUM ENTRANCE", pause: 5 },
    { pos: new THREE.Vector3(-95.4, 0.04, 49.4), label: "WEST JUNCTION", pause: 0 },
    { pos: new THREE.Vector3(-95.4, 0.04, -46), label: "RETAIL CHECK", pause: 4 },
    { pos: new THREE.Vector3(-93.0, 0.04, -52), label: "WEST TURN", pause: 0 },
    { pos: new THREE.Vector3(-90.6, 0.04, -46), label: "WEST RETURN", pause: 0 },
    { pos: new THREE.Vector3(-90.6, 0.04, 44.6), label: "WEST EXIT", pause: 0 },
    { pos: new THREE.Vector3(2.4, 0.04, 44.6), label: "PRESS ROOM", pause: 5 },
    { pos: new THREE.Vector3(90.6, 0.04, 44.6), label: "EAST JUNCTION", pause: 0 },
    { pos: new THREE.Vector3(90.6, 0.04, -46), label: "CLUB HQ CHECK", pause: 4 },
    { pos: new THREE.Vector3(93.0, 0.04, -52), label: "EAST TURN", pause: 0 },
    { pos: new THREE.Vector3(95.4, 0.04, -46), label: "EAST RETURN", pause: 0 },
    { pos: new THREE.Vector3(95.4, 0.04, 49.4), label: "EAST EXIT", pause: 0 },
    { pos: new THREE.Vector3(2.4, 0.04, 49.4), label: "SOUTH TURN", pause: 0 },
    { pos: new THREE.Vector3(2.4, 0.04, 126), label: "MAIN GATE OUT", pause: 4 },
    { pos: new THREE.Vector3(0.0, 0.04, 138), label: "SOUTH LOOP", pause: 0 },
  ];

  const patrolSuvs = [0, 1].map((idx) => {
    const v = createVehicle({
      bodyColor: "#141719",
      style: "suv",
      isSecurity: true,
      securityDecalTex,
      redGlowTex,
      blueGlowTex,
      headlightMat: vehicleHeadlightMat,
      taillightMat: vehicleTaillightMat,
      isSoftwareGl,
    });
    const startIdx = idx === 0 ? 1 : 9;
    v.root.position.copy(patrolStops[startIdx].pos);
    const nxt = patrolStops[(startIdx + 1) % patrolStops.length].pos;
    v.root.rotation.y = Math.atan2(nxt.x - v.root.position.x, nxt.z - v.root.position.z);
    group.add(v.root);
    return {
      ...v,
      stopIdx: (startIdx + 1) % patrolStops.length,
      pauseTimer: 0,
      speed: 0,
      responding: false,
      respondPhase: "NONE",
      respondTimer: 0,
      respondTarget: new THREE.Vector3(),
      flashPhase: idx * Math.PI,
    };
  });

  // Wet-road tire spray particle pool
  const sprayCount = 48;
  const sprayGeo = new THREE.SphereGeometry(0.09, 5, 4);
  const sprayMat = new THREE.MeshStandardMaterial({
    color: "#c8dce8", transparent: true, opacity: 0.45, roughness: 0.6,
  });
  const sprayInst = new THREE.InstancedMesh(sprayGeo, sprayMat, sprayCount);
  sprayInst.frustumCulled = false;
  const sprayDummy = new THREE.Object3D();
  const sprays = Array.from({ length: sprayCount }, () => ({
    life: 0, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0,
  }));
  sprays.forEach((_, i) => {
    sprayDummy.position.set(0, -10, 0);
    sprayDummy.scale.setScalar(0.001);
    sprayDummy.updateMatrix();
    sprayInst.setMatrixAt(i, sprayDummy.matrix);
  });
  sprayInst.instanceMatrix.needsUpdate = true;
  group.add(sprayInst);
  let nextSpray = 0;

  const emitTireSpray = (vehPos, headingY, spd) => {
    if (spd < 1.2) return;
    const backX = -Math.sin(headingY), backZ = -Math.cos(headingY);
    const sideX = Math.cos(headingY), sideZ = -Math.sin(headingY);
    for (const s of [-0.9, 0.9]) {
      const p = sprays[nextSpray];
      nextSpray = (nextSpray + 1) % sprayCount;
      p.life = 0.36;
      p.x = vehPos.x + backX * 1.45 + sideX * s;
      p.y = 0.22;
      p.z = vehPos.z + backZ * 1.45 + sideZ * s;
      p.vx = backX * (1.2 + Math.random()) + (Math.random() - 0.5) * 0.5;
      p.vy = 0.9 + Math.random() * 0.6;
      p.vz = backZ * (1.2 + Math.random()) + (Math.random() - 0.5) * 0.5;
    }
  };

  // ---------------------------------------------------------------------------
  // 5. 12 Uniformly Scaled 1.75m Fan NPCs Distributed Campus-Wide (Solid Collision!)
  // ---------------------------------------------------------------------------
  const fanZones = [
    { minX: 13, maxX: 25, minZ: 72, maxZ: 120 },   // Fan Plaza West
    { minX: 43, maxX: 54, minZ: 72, maxZ: 120 },   // Fan Plaza East
    { minX: 16, maxX: 50, minZ: 91, maxZ: 105 },   // Fan Plaza Center
    { minX: -22, maxX: -8, minZ: 134, maxZ: 141 }, // Main Gate West
    { minX: 8, maxX: 26, minZ: 134, maxZ: 141 },   // Main Gate East
    { minX: -62, maxX: -14, minZ: 52.5, maxZ: 53.6 }, // EW Sidewalk West
    { minX: 14, maxX: 68, minZ: 52.5, maxZ: 53.6 },   // EW Sidewalk East
    { minX: -112, maxX: -76, minZ: 55, maxZ: 64 },    // Training Edge East
    { minX: -158, maxX: -120, minZ: 55, maxZ: 62 },   // Training Edge West
    { minX: 52, maxX: 66, minZ: 28, maxZ: 34 },       // Press Room Exterior
    { minX: -48, maxX: -12, minZ: 36.8, maxZ: 39.6 }, // Stadium View West
    { minX: 29, maxX: 56, minZ: 36.8, maxZ: 39.6 },   // Stadium View East
  ];

  const fanPalette = [
    ["#17191a", "#d4af37"], ["#2e6f7a", null], ["#ede6d3", null], ["#7a2c33", null],
    ["#2f5682", null], ["#3c6e3d", null], ["#d4af37", "#17191a"], ["#5d4975", null],
    ["#c25a34", null], ["#2d3338", null], ["#22483c", "#d4af37"], ["#8f5d38", null],
  ];
  const skins = ["#a77452", "#8f5d3e", "#c28f6a", "#9c6b49", "#b5825d"];

  const pickPointInZone = (b) =>
    new THREE.Vector3(
      b.minX + Math.random() * (b.maxX - b.minX),
      0.04,
      b.minZ + Math.random() * (b.maxZ - b.minZ),
    );

  const fans = fanPalette.map(([shirt, vest], idx) => {
    const zone = fanZones[idx % fanZones.length];
    const npc = createNpcMesh({
      shirtColor: shirt, vestColor: vest, skinColor: skins[idx % skins.length], role: "fan",
    });
    const start = pickPointInZone(zone);
    npc.root.position.copy(start);
    group.add(npc.root);
    collision?.addDynamicCircle(() => npc.root.position, 0.42, "fan_npc");
    return {
      ...npc,
      homeZone: zone,
      target: pickPointInZone(zone),
      speed: 1.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      waitTimer: Math.random() * 2.5,
      arguing: false,
    };
  });

  // Harmless verbal argument amber "!" sprite
  const alertTex = createAlertBadgeTexture();
  const alertSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: alertTex, transparent: true, depthWrite: false }),
  );
  alertSprite.scale.set(0.75, 0.75, 0.75);
  alertSprite.visible = false;
  group.add(alertSprite);

  const argState = {
    active: false,
    escorting: false,
    timerUntilNext: 120 + Math.random() * 60, // Every ~2-3 minutes
    pair: [0, 2],
    scenePos: new THREE.Vector3(20, 0.04, 96),
    assignedSuv: null,
  };

  // Automatic Fan Base Party scheduler (every 2-3 in-game days on clear/dry evenings 18:30-22:30)
  const partyState = {
    active: false,
    lastPartyDay: -10,
    cooldownDays: 2,
    lastLedRedraw: -1,
  };
  const SECURITY_OFFICE_WAYPOINT = new THREE.Vector3(2.4, 0.04, 136.5);
  const SECURITY_OFFICE_DROP = new THREE.Vector3(-14.8, 0.04, 134.8);

  // ---------------------------------------------------------------------------
  // 6. Multi-Person Media Crews (8 Press/Interviewee NPCs — 1.75m, solid collision!)
  // ---------------------------------------------------------------------------
  const mediaPeople = [];
  const spawnCrewMember = ({ pos, facePos, shirt, vest, skin, role }) => {
    const m = createNpcMesh({ shirtColor: shirt, vestColor: vest, skinColor: skin, role });
    m.root.position.set(pos[0], 0.04, pos[2]);
    if (facePos) {
      m.root.rotation.y = Math.atan2(facePos[0] - pos[0], facePos[2] - pos[2]);
    }
    group.add(m.root);
    collision?.addDynamicCircle(() => m.root.position, 0.42, `media_${role}`);
    mediaPeople.push({ ...m, baseYaw: m.root.rotation.y, curYaw: m.root.rotation.y, phase: Math.random() * Math.PI * 2 });
  };

  // Crew 1 — Main Stadium Plot Signboard (2-person on clear open ground away from red-white barricade!)
  spawnCrewMember({
    pos: [22.2, 0.04, 38.6],
    facePos: [24.8, 0.04, 38.8],
    shirt: "#141719", vest: "#d49b24", skin: skins[0], role: "reporter",
  });
  spawnCrewMember({
    pos: [24.8, 0.04, 38.8],
    facePos: [22.2, 0.04, 38.6],
    shirt: "#1a2024", vest: "#d49b24", skin: skins[1], role: "cameraman",
  });

  // Crew 2 — Press Conference Room Entrance (3-person: Reporter + Cameraman + Interviewee gesturing)
  spawnCrewMember({
    pos: [49.4, 0.04, 19.6],
    facePos: [49.4, 0.04, 21.8],
    shirt: "#141719", vest: "#d49b24", skin: skins[2], role: "reporter",
  });
  spawnCrewMember({
    pos: [49.4, 0.04, 21.8],
    facePos: [49.4, 0.04, 19.6],
    shirt: "#2f5682", vest: null, skin: skins[3], role: "interviewee",
  });
  spawnCrewMember({
    pos: [46.8, 0.04, 20.7],
    facePos: [49.4, 0.04, 20.7],
    shirt: "#1a2024", vest: "#d49b24", skin: skins[4], role: "cameraman",
  });

  // Crew 3 — Fan Plaza / Main Gate (3-person: Reporter + Cameraman + Fan Visitor interviewee)
  spawnCrewMember({
    pos: [14.8, 0.04, 125.4],
    facePos: [17.0, 0.04, 125.0],
    shirt: "#141719", vest: "#d49b24", skin: skins[3], role: "reporter",
  });
  spawnCrewMember({
    pos: [17.0, 0.04, 125.0],
    facePos: [14.8, 0.04, 125.4],
    shirt: "#c25a34", vest: null, skin: skins[0], role: "interviewee",
  });
  spawnCrewMember({
    pos: [15.8, 0.04, 128.0],
    facePos: [15.9, 0.04, 125.2],
    shirt: "#1a2024", vest: "#d49b24", skin: skins[2], role: "cameraman",
  });

  // Register dynamic colliders for all visible vehicles (skip hidden despawned cars!)
  const allVehicles = () => [...civCars, ...patrolSuvs];
  if (collision) {
    for (const c of civCars) {
      collision.addDynamicCircle(() => (c.root.visible ? c.root.position : null), 2.1, "civ_car");
    }
    for (const s of patrolSuvs) {
      collision.addDynamicCircle(() => s.root.position, 2.35, "security_suv");
    }
  }

  // Narrow forward bumper cone ONLY: forwardDist ∈ [0.5m, 4.5m] from front bumper AND |lateralDist| < 1.35m
  const isPedestrianBlockingBumper = (vehPos, moveYaw, targetPos, halfLen = 2.3) => {
    if (!targetPos) return false;
    const dx = targetPos.x - vehPos.x;
    const dz = targetPos.z - vehPos.z;
    const fx = Math.sin(moveYaw), fz = Math.cos(moveYaw);
    const rx = Math.cos(moveYaw), rz = -Math.sin(moveYaw);
    const fwd = dx * fx + dz * fz - halfLen;
    const lat = Math.abs(dx * rx + dz * rz);
    return fwd >= 0.5 && fwd <= 4.5 && lat < 1.35;
  };

  const isOtherVehicleAhead = (self, moveYaw, maxDist = 9.5) => {
    const fx = Math.sin(moveYaw), fz = Math.cos(moveYaw);
    const rx = Math.cos(moveYaw), rz = -Math.sin(moveYaw);
    for (const other of allVehicles()) {
      if (other === self || !other.root.visible || other.mode === "PARKED" || other.mode === "RESPAWN_WAIT") continue;
      const dx = other.root.position.x - self.root.position.x;
      const dz = other.root.position.z - self.root.position.z;
      const fwd = dx * fx + dz * fz;
      const lat = Math.abs(dx * rx + dz * rz);
      if (fwd > 0.5 && fwd < maxDist && lat < 2.6) return true;
    }
    return false;
  };

  const nearIntersection = (pos) => {
    for (const ix of INTERSECTIONS) {
      if (Math.hypot(pos.x - ix.x, pos.z - ix.z) < 10.5) return true;
    }
    return false;
  };

  const blockedAt = (x, z) => {
    for (const o of wallObstacles) {
      if (x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ) return true;
    }
    return false;
  };

  let sprayTimer = 0;

  const update = (dt, elapsed, sim, playerState) => {
    const lampsOn = sim.lampsOn;
    const lowVis = lampsOn || sim.currentRain > 0.25;
    const lk = 1 - Math.exp(-3.2 * dt);
    vehicleHeadlightMat.emissiveIntensity = THREE.MathUtils.lerp(vehicleHeadlightMat.emissiveIntensity, lowVis ? 3.2 : 0.14, lk);
    vehicleTaillightMat.emissiveIntensity = THREE.MathUtils.lerp(vehicleTaillightMat.emissiveIntensity, lowVis ? 2.4 : 0.25, lk);
    boothWinMat.emissiveIntensity = THREE.MathUtils.lerp(boothWinMat.emissiveIntensity, lampsOn ? 2.5 : 0.1, lk);
    stageLightMat.emissiveIntensity = THREE.MathUtils.lerp(stageLightMat.emissiveIntensity, lampsOn || partyState.active ? 3.2 : 0.16, lk);

    // -------------------------------------------------------------------------
    // Automatic Fan Base Party (every 2-3 in-game days, dry evening 18:30–22:30)
    // -------------------------------------------------------------------------
    const isDryEvening = sim.hour >= 18.5 && sim.hour <= 22.5 && !sim.weather.isRain && sim.weather.id !== "monsoon";
    if (!partyState.active && isDryEvening && sim.day - partyState.lastPartyDay >= partyState.cooldownDays) {
      partyState.active = true;
      partyState.lastPartyDay = sim.day;
      partyState.cooldownDays = Math.random() < 0.5 ? 2 : 3;
      ledWall.draw(elapsed, true);
      partyState.lastLedRedraw = elapsed;
    } else if (partyState.active && !isDryEvening) {
      partyState.active = false;
      ledWall.draw(elapsed, false);
    }

    if (partyState.active) {
      ledWallMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 4.5) * 0.2;
      if (elapsed - partyState.lastLedRedraw > 0.12) {
        partyState.lastLedRedraw = elapsed;
        ledWall.draw(elapsed, true);
      }
      for (let i = 0; i < partySpotBeams.length; i++) {
        const b = partySpotBeams[i];
        b.pivot.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.52;
        b.pivot.rotation.x = 0.42 + Math.cos(elapsed * 1.1 + b.phase) * 0.18;
        b.mat.opacity = 0.18 + Math.sin(elapsed * 2.8 + b.phase) * 0.05;
        partyBulbMats[i].emissiveIntensity = 3.6;
      }
      if (partyPointLight) {
        partyPointLight.intensity = 10.5 + Math.sin(elapsed * 5.2) * 3.0;
        const hues = ["#ffd454", "#ff4fd0", "#38d6ff"];
        partyPointLight.color.set(hues[Math.floor(elapsed * 0.9) % hues.length]);
      }
    } else {
      ledWallMat.emissiveIntensity = THREE.MathUtils.lerp(ledWallMat.emissiveIntensity, lampsOn ? 0.85 : 0.42, lk);
      for (let i = 0; i < partySpotBeams.length; i++) {
        partySpotBeams[i].mat.opacity = THREE.MathUtils.lerp(partySpotBeams[i].mat.opacity, 0, lk);
        partyBulbMats[i].emissiveIntensity = THREE.MathUtils.lerp(partyBulbMats[i].emissiveIntensity, lampsOn ? 0.8 : 0.18, lk);
      }
      if (partyPointLight) partyPointLight.intensity = THREE.MathUtils.lerp(partyPointLight.intensity, 0, lk);
    }

    gateGuard.armR.rotation.z = Math.sin(elapsed * 1.1) * 0.05;
    gateGuard.root.rotation.y = Math.PI * 0.42 + Math.sin(elapsed * 0.45) * 0.1;

    // Boom barrier checks if any active moving vehicle is near (-10, 88)
    let vehicleNearGate = false;
    for (const v of allVehicles()) {
      if (v.root.visible && v.mode !== "PARKED" && v.mode !== "RESPAWN_WAIT" && v.root.position.distanceTo(gateCenter) < 14.0) {
        vehicleNearGate = true;
        break;
      }
    }
    const targetBarrier = vehicleNearGate ? -1.36 : 0;
    barrierAngle = THREE.MathUtils.lerp(barrierAngle, targetBarrier, 1 - Math.exp(-4.4 * dt));
    barrierPivot.rotation.x = barrierAngle;
    const barrierOpen = barrierAngle < -0.95;

    // -------------------------------------------------------------------------
    // Update 6 Civilian Sedans & SUVs (endless highway despawn/respawn + exact 90° parking)
    // -------------------------------------------------------------------------
    for (const car of civCars) {
      if (car.mode === "RESPAWN_WAIT") {
        car.respawnTimer -= dt;
        if (car.respawnTimer <= 0) {
          // Respawn far down the endless inbound LEFT lane (x = -2.4) in the atmospheric fog!
          car.bay = pickEmptyBay(car);
          car.entrySteps = buildEntrySteps(car.bay);
          car.exitSteps = buildExitSteps(car.bay);
          car.bodyMat.color.set(COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)]);
          car.root.position.set(-2.4, 0.04, 375 + Math.random() * 45);
          car.root.rotation.y = Math.PI;
          car.root.visible = true;
          car.wpIdx = 0;
          car.speed = car.maxSpeed * 0.8;
          car.mode = "APPROACH";
        }
        continue;
      }

      if (car.mode === "PARKED") {
        car.speed = 0;
        car.root.position.set(car.bay.x, 0.04, car.bay.z);
        car.root.rotation.y = car.bay.heading;
        car.parkTimer -= dt;
        if (car.parkTimer <= 0) {
          car.mode = "EXIT_BAY";
          car.wpIdx = 0;
        }
        continue;
      }

      let stepDef = null;
      if (car.mode === "APPROACH") stepDef = car.entrySteps[car.wpIdx];
      else if (car.mode === "EXIT_BAY") stepDef = car.exitSteps[car.wpIdx];
      else stepDef = { x: 2.4, z: HIGHWAY_DESPAWN_Z, yaw: 0, reverse: false, waitBarrier: false };

      const dx = stepDef.x - car.root.position.x;
      const dz = stepDef.z - car.root.position.z;
      const dist = Math.hypot(dx, dz);
      const moveYaw = dist > 0.05 ? Math.atan2(dx, dz) : stepDef.yaw;

      let shouldStop = false;
      if (stepDef.waitBarrier && !barrierOpen && car.root.position.distanceTo(gateCenter) < 11.5) {
        shouldStop = true;
      }
      if (isOtherVehicleAhead(car, moveYaw, 9.5)) shouldStop = true;
      if (isPedestrianBlockingBumper(car.root.position, moveYaw, playerState, car.halfLen)) shouldStop = true;
      for (const f of fans) {
        if (isPedestrianBlockingBumper(car.root.position, moveYaw, f.root.position, car.halfLen)) {
          shouldStop = true;
          break;
        }
      }

      const desiredBodyYaw = stepDef.reverse ? stepDef.yaw : moveYaw;
      const yawErr = Math.abs(angleDiff(car.root.rotation.y, desiredBodyYaw));
      if (!stepDef.reverse && yawErr > 0.14 && dist > 0.35) {
        car.speed = THREE.MathUtils.lerp(car.speed, 0, 1 - Math.exp(-8 * dt));
        car.root.rotation.y = dampAngle(car.root.rotation.y, desiredBodyYaw, 6.2, dt);
        continue;
      }

      // Cruise smoothly faster on the open outer highway (z > 150)
      const onOpenHighway = car.root.position.z > 155;
      const baseMax = onOpenHighway ? 12.5 : car.maxSpeed;
      const maxSpd = stepDef.reverse ? 2.6 : nearIntersection(car.root.position) ? 3.6 : baseMax;
      const goalSpd = shouldStop ? 0 : Math.min(maxSpd, Math.max(1.2, dist * 1.4));
      car.speed = THREE.MathUtils.lerp(car.speed, goalSpd, 1 - Math.exp(-5.4 * dt));

      if (dist > 0.18 && car.speed > 0.04) {
        if (!stepDef.reverse) {
          car.root.rotation.y = dampAngle(car.root.rotation.y, desiredBodyYaw, 8.5, dt);
        }
        const step = Math.min(dist, car.speed * dt);
        const dirSign = stepDef.reverse ? -1 : 1;
        car.root.position.x += Math.sin(moveYaw) * step;
        car.root.position.z += Math.cos(moveYaw) * step;
        for (const w of car.wheels) w.rotation.x += dirSign * step * 2.7;
      } else if (dist <= 0.35) {
        if (car.mode === "APPROACH") {
          car.wpIdx++;
          if (car.wpIdx >= car.entrySteps.length) {
            car.mode = "PARKED";
            car.parkTimer = 22 + Math.random() * 18;
            car.root.position.set(car.bay.x, 0.04, car.bay.z);
            car.root.rotation.y = car.bay.heading;
          }
        } else if (car.mode === "EXIT_BAY") {
          if (car.wpIdx === 0 && car.bay) {
            // Bay is now empty and free for incoming highway traffic once reversed into aisle!
            car.bay.occupiedBy = null;
          }
          car.wpIdx++;
          if (car.wpIdx >= car.exitSteps.length) {
            // Clean despawn far down the highway into atmospheric fog
            car.root.visible = false;
            car.speed = 0;
            car.mode = "RESPAWN_WAIT";
            car.respawnTimer = 4 + Math.random() * 8;
          }
        } else {
          car.root.visible = false;
          car.speed = 0;
          car.mode = "RESPAWN_WAIT";
          car.respawnTimer = 3 + Math.random() * 7;
        }
      }
    }

    // -------------------------------------------------------------------------
    // Periodic Harmless Fan Argument Scheduler (Fan Plaza fans 0 & 2)
    // -------------------------------------------------------------------------
    if (!argState.active) {
      argState.timerUntilNext -= dt;
      if (argState.timerUntilNext <= 0) {
        argState.active = true;
        fans[0].arguing = true;
        fans[2].arguing = true;
        argState.scenePos.set(19 + Math.random() * 4, 0.04, 94 + Math.random() * 7);
        fans[0].target.set(argState.scenePos.x - 0.95, 0.04, argState.scenePos.z);
        fans[2].target.set(argState.scenePos.x + 0.95, 0.04, argState.scenePos.z);

        let best = patrolSuvs[0];
        let bestD = Infinity;
        for (const s of patrolSuvs) {
          const d = s.root.position.distanceTo(argState.scenePos);
          if (d < bestD) { bestD = d; best = s; }
        }
        best.responding = true;
        best.respondPhase = "TO_SCENE";
        best.respondTarget.set(2.4, 0.04, argState.scenePos.z);
        argState.assignedSuv = best;
      }
    }

    // -------------------------------------------------------------------------
    // Update 2 KTFC Security Wing Patrol SUVs (alternating RED & BLUE emergency beacons!)
    // -------------------------------------------------------------------------
    for (const suv of patrolSuvs) {
      suv.flashPhase += dt * (suv.responding ? 15.0 : 6.2);
      const flashRed = Math.sin(suv.flashPhase) > 0;
      const hiEm = lowVis ? 6.2 : 2.9;
      const loEm = 0.25;
      if (suv.redMatL && suv.blueMatR) {
        suv.redMatL.emissiveIntensity = flashRed ? hiEm : loEm;
        suv.blueMatR.emissiveIntensity = flashRed ? loEm : hiEm;
      }
      if (suv.redGlowMat) {
        suv.redGlowMat.opacity = flashRed ? (lowVis ? 0.56 : 0.14) : 0.02;
      }
      if (suv.blueGlowMat) {
        suv.blueGlowMat.opacity = !flashRed ? (lowVis ? 0.56 : 0.14) : 0.02;
      }
      if (suv.beaconLight) {
        suv.beaconLight.color.set(flashRed ? "#ff2424" : "#1f75ff");
        suv.beaconLight.intensity = lowVis ? 7.8 : 1.05;
      }

      let targetPos = null;
      if (suv.responding) {
        if (suv.respondPhase === "TO_SCENE") {
          targetPos = suv.respondTarget;
        } else if (suv.respondPhase === "CALMING") {
          suv.speed = THREE.MathUtils.lerp(suv.speed, 0, 1 - Math.exp(-6 * dt));
          suv.respondTimer -= dt;
          if (suv.respondTimer <= 0) {
            // Transition smoothly to calmly escorting the troublemaker via Main Gate apron to Security Office
            suv.respondPhase = "ESCORT_GATE";
            suv.respondTarget.copy(SECURITY_OFFICE_WAYPOINT);
            argState.escorting = true;
            alertSprite.visible = false;
            fans[argState.pair[0]].arguing = false;
            fans[argState.pair[0]].escorted = true;
            fans[argState.pair[0]].target.copy(SECURITY_OFFICE_DROP);
            fans[argState.pair[1]].arguing = false;
            fans[argState.pair[1]].target = pickPointInZone(fans[argState.pair[1]].homeZone);
          }
          continue;
        } else if (suv.respondPhase === "ESCORT_GATE" || suv.respondPhase === "ESCORT") {
          targetPos = suv.respondTarget;
        } else if (suv.respondPhase === "OFFICE_DROP") {
          suv.speed = THREE.MathUtils.lerp(suv.speed, 0, 1 - Math.exp(-6 * dt));
          suv.respondTimer -= dt;
          if (suv.respondTimer <= 0) {
            suv.responding = false;
            suv.respondPhase = "NONE";
            argState.active = false;
            argState.escorting = false;
            argState.timerUntilNext = 120 + Math.random() * 60;
            const escortedFan = fans[argState.pair[0]];
            escortedFan.escorted = false;
            escortedFan.target = pickPointInZone(escortedFan.homeZone);
          }
          continue;
        }
      } else if (suv.pauseTimer > 0) {
        suv.pauseTimer -= dt;
        suv.speed = THREE.MathUtils.lerp(suv.speed, 0, 1 - Math.exp(-6 * dt));
        continue;
      } else {
        targetPos = patrolStops[suv.stopIdx].pos;
      }

      if (!targetPos) continue;
      const dx = targetPos.x - suv.root.position.x;
      const dz = targetPos.z - suv.root.position.z;
      const dist = Math.hypot(dx, dz);
      const desiredYaw = dist > 0.05 ? Math.atan2(dx, dz) : suv.root.rotation.y;

      let braking = false;
      if (isOtherVehicleAhead(suv, desiredYaw, 10.2)) braking = true;
      if (isPedestrianBlockingBumper(suv.root.position, desiredYaw, playerState, suv.halfLen)) braking = true;
      for (const f of fans) {
        if (f.escorted && (suv.respondPhase === "ESCORT_GATE" || suv.respondPhase === "ESCORT")) continue;
        if (isPedestrianBlockingBumper(suv.root.position, desiredYaw, f.root.position, suv.halfLen)) {
          braking = true;
          break;
        }
      }

      const yawErr = Math.abs(angleDiff(suv.root.rotation.y, desiredYaw));
      if (yawErr > 0.35 && dist > 0.6) {
        suv.speed = THREE.MathUtils.lerp(suv.speed, 0, 1 - Math.exp(-7 * dt));
        suv.root.rotation.y = dampAngle(suv.root.rotation.y, desiredYaw, 5.6, dt);
        continue;
      }

      const topSpd =
        suv.respondPhase === "ESCORT_GATE" || suv.respondPhase === "ESCORT"
          ? 3.2
          : suv.responding
            ? 8.8
            : nearIntersection(suv.root.position)
              ? 3.8
              : 6.8;
      const goalSpd = braking ? 0 : Math.min(topSpd, Math.max(1.6, dist * 1.35));
      suv.speed = THREE.MathUtils.lerp(suv.speed, goalSpd, 1 - Math.exp(-4.8 * dt));

      if (dist > 0.35 && suv.speed > 0.04) {
        suv.root.rotation.y = dampAngle(suv.root.rotation.y, desiredYaw, 6.2, dt);
        const step = Math.min(dist, suv.speed * dt);
        suv.root.position.x += Math.sin(suv.root.rotation.y) * step;
        suv.root.position.z += Math.cos(suv.root.rotation.y) * step;
        for (const w of suv.wheels) w.rotation.x += step * 2.7;
      } else if (dist <= 1.2) {
        if (suv.responding && suv.respondPhase === "TO_SCENE") {
          suv.respondPhase = "CALMING";
          suv.respondTimer = 4.5;
        } else if (suv.responding && suv.respondPhase === "ESCORT_GATE") {
          suv.respondPhase = "ESCORT";
          suv.respondTarget.copy(SECURITY_OFFICE_DROP);
        } else if (suv.responding && suv.respondPhase === "ESCORT") {
          suv.respondPhase = "OFFICE_DROP";
          suv.respondTimer = 4.0;
        } else {
          const st = patrolStops[suv.stopIdx];
          if (st.pause > 0) suv.pauseTimer = st.pause;
          suv.stopIdx = (suv.stopIdx + 1) % patrolStops.length;
        }
      }
    }

    // Wet-road tire spray in rain
    sprayTimer += dt;
    if (sim.currentWetness > 0.35 && sprayTimer > 0.14) {
      sprayTimer = 0;
      for (const v of allVehicles()) {
        if (v.root.visible) emitTireSpray(v.root.position, v.root.rotation.y, v.speed);
      }
    }
    let anySpray = false;
    for (let i = 0; i < sprayCount; i++) {
      const p = sprays[i];
      if (p.life > 0) {
        anySpray = true;
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vy -= 4.8 * dt;
        const sc = p.life > 0 ? Math.min(1, p.life * 2.8) : 0.001;
        sprayDummy.position.set(p.x, Math.max(0.08, p.y), p.z);
        sprayDummy.scale.setScalar(sc);
        sprayDummy.updateMatrix();
        sprayInst.setMatrixAt(i, sprayDummy.matrix);
      }
    }
    if (anySpray) sprayInst.instanceMatrix.needsUpdate = true;

    // -------------------------------------------------------------------------
    // Update 12 Campus-Wide Fan NPCs (solid actor-to-actor & player collision!)
    // -------------------------------------------------------------------------
    for (let i = 0; i < fans.length; i++) {
      const f = fans[i];
      if (f.arguing) {
        const dx = f.target.x - f.root.position.x;
        const dz = f.target.z - f.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.atan2(dx, dz), 7, dt);
          const step = Math.min(dist, 2.3 * dt);
          let nx = f.root.position.x + Math.sin(f.root.rotation.y) * step;
          let nz = f.root.position.z + Math.cos(f.root.rotation.y) * step;
          if (collision) {
            const res = collision.resolveCircle(nx, nz, 0.42, f.root.position);
            nx = res.x; nz = res.z;
          }
          f.root.position.x = nx; f.root.position.z = nz;
          const swing = Math.sin(elapsed * 8 + f.phase) * 0.5;
          f.legL.rotation.x = swing; f.legR.rotation.x = -swing;
          f.armL.rotation.x = -swing * 0.7; f.armR.rotation.x = swing * 0.7;
        } else {
          const pIdx = argState.pair[0] === i ? argState.pair[1] : argState.pair[0];
          const partner = fans[pIdx];
          const ang = Math.atan2(partner.root.position.x - f.root.position.x, partner.root.position.z - f.root.position.z);
          f.root.rotation.y = dampAngle(f.root.rotation.y, ang, 8, dt);
          f.legL.rotation.x = 0; f.legR.rotation.x = 0;
          f.armL.rotation.x = -1.05 + Math.sin(elapsed * 11 + i) * 0.45;
          f.armR.rotation.x = -0.95 + Math.cos(elapsed * 13 + i) * 0.5;
          alertSprite.visible = true;
          alertSprite.position.set(
            (fans[argState.pair[0]].root.position.x + fans[argState.pair[1]].root.position.x) * 0.5,
            2.32 + Math.sin(elapsed * 5) * 0.08,
            (fans[argState.pair[0]].root.position.z + fans[argState.pair[1]].root.position.z) * 0.5,
          );
        }
        continue;
      }

      // Escorted troublemaker walks calmly toward KTFC Security Office & Complaints desk
      if (f.escorted) {
        const dx = SECURITY_OFFICE_DROP.x - f.root.position.x;
        const dz = SECURITY_OFFICE_DROP.z - f.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.8) {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.atan2(dx, dz), 6, dt);
          const step = Math.min(dist, 2.2 * dt);
          f.root.position.x += Math.sin(f.root.rotation.y) * step;
          f.root.position.z += Math.cos(f.root.rotation.y) * step;
          const swing = Math.sin(elapsed * 6.0 + f.phase) * 0.4;
          f.legL.rotation.x = swing; f.legR.rotation.x = -swing;
          f.armL.rotation.x = -swing * 0.4; f.armR.rotation.x = swing * 0.4;
        } else {
          f.root.rotation.y = dampAngle(f.root.rotation.y, 0, 5, dt);
          f.legL.rotation.x = 0; f.legR.rotation.x = 0;
          f.armL.rotation.x = 0; f.armR.rotation.x = 0;
        }
        continue;
      }

      // During active Fan Base Party, Fan Plaza fans (0, 1, 2) gather & cheer in front of stage
      if (partyState.active && i <= 2) {
        const cheerX = 30.5 + i * 3.5;
        const cheerZ = 88.5 + (i % 2) * 2.2;
        const dx = cheerX - f.root.position.x;
        const dz = cheerZ - f.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.45) {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.atan2(dx, dz), 6, dt);
          const step = Math.min(dist, 2.4 * dt);
          f.root.position.x += Math.sin(f.root.rotation.y) * step;
          f.root.position.z += Math.cos(f.root.rotation.y) * step;
          const swing = Math.sin(elapsed * 7 + f.phase) * 0.44;
          f.legL.rotation.x = swing; f.legR.rotation.x = -swing;
        } else {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.PI, 6, dt);
          f.root.position.y = 0.04 + Math.max(0, Math.sin(elapsed * 6.5 + i * 1.4)) * 0.14;
          f.legL.rotation.x = 0; f.legR.rotation.x = 0;
          f.armL.rotation.x = -2.45 + Math.sin(elapsed * 9 + i) * 0.25;
          f.armR.rotation.x = -2.45 + Math.cos(elapsed * 9 + i) * 0.25;
        }
        continue;
      }
      f.root.position.y = 0.04;

      if (f.waitTimer > 0) {
        f.waitTimer -= dt;
        f.legL.rotation.x *= 0.85; f.legR.rotation.x *= 0.85;
        f.armL.rotation.x *= 0.85; f.armR.rotation.x *= 0.85;
        continue;
      }

      const dx = f.target.x - f.root.position.x;
      const dz = f.target.z - f.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        f.root.rotation.y = dampAngle(f.root.rotation.y, Math.atan2(dx, dz), 6, dt);
        const step = Math.min(dist, f.speed * dt);
        let nx = f.root.position.x + Math.sin(f.root.rotation.y) * step;
        let nz = f.root.position.z + Math.cos(f.root.rotation.y) * step;

        // Smooth separation from player (r = 0.42m + 0.42m = 0.84m)
        if (playerState) {
          const pdx = nx - playerState.x;
          const pdz = nz - playerState.z;
          const pDist = Math.hypot(pdx, pdz);
          if (pDist < 0.88 && pDist > 0.001) {
            const push = 0.88 - pDist;
            nx += (pdx / pDist) * push;
            nz += (pdz / pDist) * push;
            f.target = pickPointInZone(f.homeZone);
          }
        }
        // Solid resolution against walls, vehicles, guards, media crew & all other fans
        if (collision) {
          const res = collision.resolveCircle(nx, nz, 0.42, f.root.position);
          nx = res.x; nz = res.z;
          if (res.hit) f.target = pickPointInZone(f.homeZone);
        }
        f.root.position.x = nx;
        f.root.position.z = nz;
        const swing = Math.sin(elapsed * 5.2 + f.phase) * 0.42;
        f.legL.rotation.x = swing; f.legR.rotation.x = -swing;
        f.armL.rotation.x = -swing * 0.65; f.armR.rotation.x = swing * 0.65;
      } else {
        f.target = pickPointInZone(f.homeZone);
        f.waitTimer = 1.6 + Math.random() * 3.4;
      }
    }

    // -------------------------------------------------------------------------
    // Update Multi-Person Media Crews (event-reactive cameras + REC LED + gestures)
    // -------------------------------------------------------------------------
    const activeEvents = [];
    if (argState.active) activeEvents.push({ x: argState.scenePos.x, z: argState.scenePos.z });
    if (partyState.active) activeEvents.push({ x: 34, z: 80 });
    for (const suv of patrolSuvs) {
      if (suv.responding || suv.speed > 0.5) activeEvents.push({ x: suv.root.position.x, z: suv.root.position.z });
    }
    for (const c of civCars) {
      if (c.root.visible && (c.mode === "APPROACH" || c.mode === "EXIT_BAY") && c.root.position.z < 150) {
        activeEvents.push({ x: c.root.position.x, z: c.root.position.z });
      }
    }

    const recPulse = Math.sin(elapsed * 6.0) > 0 ? 3.4 : 0.12;
    for (const m of mediaPeople) {
      if (m.role === "cameraman") {
        if (m.recMat) m.recMat.emissiveIntensity = recPulse;
        let targetYaw = m.baseYaw + Math.sin(elapsed * 0.45 + m.phase) * 0.08;
        let nearestD = 38;
        for (const ev of activeEvents) {
          const d = Math.hypot(ev.x - m.root.position.x, ev.z - m.root.position.z);
          if (d < nearestD) {
            nearestD = d;
            targetYaw = Math.atan2(ev.x - m.root.position.x, ev.z - m.root.position.z);
          }
        }
        m.curYaw = dampAngle(m.curYaw, targetYaw, 3.8, dt);
        m.root.rotation.y = m.curYaw;
      } else if (m.role === "reporter") {
        m.armR.rotation.x = -1.0 + Math.sin(elapsed * 2.2 + m.phase) * 0.12;
        m.armL.rotation.x = -0.35 + Math.cos(elapsed * 2.8 + m.phase) * 0.18;
      } else if (m.role === "interviewee") {
        m.armL.rotation.x = -0.45 + Math.sin(elapsed * 3.4 + m.phase) * 0.32;
        m.armR.rotation.x = -0.40 + Math.cos(elapsed * 2.9 + m.phase) * 0.28;
        m.root.rotation.y = m.baseYaw + Math.sin(elapsed * 0.7 + m.phase) * 0.06;
      }
    }
  };

  return {
    blockedAt,
    photoWallPos,
    isPartyActive: () => partyState.active,
    update,
  };
}
