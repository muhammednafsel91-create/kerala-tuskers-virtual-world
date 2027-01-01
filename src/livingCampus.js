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
  createEmergencySignTexture,
  createPressRoomSignTexture,
  createObVanSignTexture,
} from "./textures.js";
import { createEmergencyManager } from "./emergencies.js";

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
  umbrellaColor = null,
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

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.145, 0.14, 12), pantsMat);
  pelvis.position.y = 0.90;
  root.add(pelvis);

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

  // Optional overhead umbrella for road/sidewalk walking NPCs (shown smoothly during rain)
  let umbrella = null;
  if (umbrellaColor) {
    umbrella = new THREE.Group();
    umbrella.position.set(0.18, 1.38, 0.08);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.88, 6),
      darkMat,
    );
    shaft.position.y = 0.44;
    umbrella.add(shaft);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 0.22, 10, 1, false),
      new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.45, metalness: 0.1 }),
    );
    canopy.position.y = 0.86;
    canopy.castShadow = true;
    umbrella.add(canopy);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.07, 6), goldMat);
    tip.position.y = 0.99;
    umbrella.add(tip);
    umbrella.scale.setScalar(0.001);
    umbrella.visible = false;
    root.add(umbrella);
  }

  return { root, armL, armR, legL, legR, recMat, role, umbrella };
}

/**
 * 1:1 Metric Vehicles proportional to 1.75m humans:
 * - Sedan: 1.82m W x 4.48m L
 * - Civilian SUV: 1.98m W x 4.72m L
 * - KTFC Security Patrol SUV: 2.05m W x 4.82m L (flashing Red/Blue beacons)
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

  const secGlassMat = isSecurity
    ? new THREE.MeshStandardMaterial({
        color: "#1c2c38", roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.42, depthWrite: false,
      })
    : glassMat;
  const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, cabH - 0.16, cabL - 0.18), secGlassMat);
  glassWrap.position.set(0, groundClear + bodyH + cabH / 2 - 0.02, cabZ);
  root.add(glassWrap);

  const ws = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, cabH - 0.15, 0.08), secGlassMat);
  ws.position.set(0, groundClear + bodyH + cabH / 2 - 0.02, cabZ + cabL / 2 - 0.01);
  root.add(ws);
  const rg = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, cabH - 0.15, 0.08), secGlassMat);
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
        map: redGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.18,
      });
      const glowDiscL = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), redGlowMat);
      glowDiscL.rotation.x = -Math.PI / 2;
      glowDiscL.position.set(-0.9, 0.048, 0.14);
      root.add(glowDiscL);
    }
    if (blueGlowTex) {
      blueGlowMat = new THREE.MeshBasicMaterial({
        map: blueGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.18,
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

  let frontDoorL = null;
  let frontDoorR = null;
  let rearDoorL = null;
  let rearDoorR = null;
  let rearSeatAnchor = null;
  if (isSecurity) {
    // Interior cabin seat anchor where arrested suspect sits visibly inside the SUV
    rearSeatAnchor = new THREE.Group();
    rearSeatAnchor.position.set(0, groundClear + 0.34, -0.58);
    root.add(rearSeatAnchor);

    // Subtle interior rear bench silhouette
    const benchSeat = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.56, 0.16, 0.56),
      new THREE.MeshStandardMaterial({ color: "#22262a", roughness: 0.85 }),
    );
    benchSeat.position.set(0, groundClear + 0.24, -0.62);
    root.add(benchSeat);

    // Hinged front & rear doors (pivot along forward edge so they swing outward cleanly)
    const makeDoor = (side, hingeZ, doorLen) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * (w / 2 + 0.012), groundClear + bodyH * 0.56, hingeZ);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.055, bodyH * 0.82, doorLen), bodyMat);
      panel.position.set(0, 0, -doorLen / 2);
      pivot.add(panel);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, doorLen - 0.08), goldMat);
      frame.position.set(0, bodyH * 0.34, -doorLen / 2);
      pivot.add(frame);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.18), goldMat);
      handle.position.set(side * 0.02, 0.08, -doorLen + 0.22);
      pivot.add(handle);
      root.add(pivot);
      return pivot;
    };
    frontDoorL = makeDoor(-1, 0.86, 0.96);
    frontDoorR = makeDoor(1, 0.86, 0.96);
    rearDoorL = makeDoor(-1, -0.18, 0.98);
    rearDoorR = makeDoor(1, -0.18, 0.98);
  }

  return {
    root,
    bodyMat,
    wheels,
    isSecurity,
    style,
    halfLen: len / 2,
    redMatL,
    blueMatR,
    redGlowMat,
    blueGlowMat,
    beaconLight,
    frontDoorL,
    frontDoorR,
    rearDoorL,
    rearDoorR,
    rearSeatAnchor,
    lightsOn: isSecurity,
    targetFrontDoorL: 0,
    targetFrontDoorR: 0,
    targetRearDoorL: 0,
    targetRearDoorR: 0,
    frontDoorLAngle: 0,
    frontDoorRAngle: 0,
    rearDoorLAngle: 0,
    rearDoorRAngle: 0,
  };
}

/**
 * Stylized composite Emergency Fire Truck (faces +Z forward).
 */
function createFireTruck({ headlightMat, taillightMat, isSoftwareGl }) {
  const root = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: "#b82020", roughness: 0.34, metalness: 0.38 });
  const silverMat = new THREE.MeshStandardMaterial({ color: "#c9cfd4", roughness: 0.32, metalness: 0.68 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1a1e21", roughness: 0.68 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#1c2d38", roughness: 0.1, metalness: 0.8 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.45 });

  // Chassis base
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.42, 7.6), darkMat);
  chassis.position.y = 0.68; chassis.castShadow = !isSoftwareGl; root.add(chassis);

  // Rear equipment body with silver roll-up shutters & white stripe
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.95, 5.1), redMat);
  body.position.set(0, 1.82, -1.25); body.castShadow = !isSoftwareGl; body.receiveShadow = true; root.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 5.14), whiteMat);
  stripe.position.set(0, 1.48, -1.25); root.add(stripe);
  for (const sx of [-1.23, 1.23]) {
    for (const sz of [-2.4, -0.4]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.28, 1.42), silverMat);
      shutter.position.set(sx, 1.72, sz); root.add(shutter);
    }
  }

  // Forward crew cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.05, 2.25), redMat);
  cab.position.set(0, 1.86, 2.55); cab.castShadow = !isSoftwareGl; root.add(cab);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.88, 0.08), glassMat);
  wind.position.set(0, 2.24, 3.68); root.add(wind);
  for (const sx of [-1.20, 1.20]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 1.25), glassMat);
    sw.position.set(sx, 2.24, 2.7); root.add(sw);
  }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 0.28), silverMat);
  bumper.position.set(0, 0.72, 3.84); root.add(bumper);

  // Roof ladder rack
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 5.4), silverMat);
  railL.position.set(-0.42, 2.95, -0.8);
  const railR = railL.clone(); railR.position.x = 0.42;
  root.add(railL, railR);
  for (let rz = -3.1; rz <= 1.5; rz += 0.65) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.07), silverMat);
    rung.position.set(0, 2.95, rz); root.add(rung);
  }

  // Headlights, taillights & roof red beacon bar
  for (const sx of [-0.85, 0.85]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), headlightMat);
    hl.position.set(sx, 1.18, 3.69); root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), taillightMat);
    tl.position.set(sx, 1.18, -3.82); root.add(tl);
  }
  const beaconMat = new THREE.MeshStandardMaterial({
    color: "#ff2626", emissive: new THREE.Color("#ff1f1f"), emissiveIntensity: 0.4, roughness: 0.2,
  });
  const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.32), beaconMat);
  beaconBar.position.set(0, 2.98, 2.95); root.add(beaconBar);

  // 6 heavy wheels
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 8);
  hubGeo.rotateZ(Math.PI / 2);
  for (const wz of [2.55, -0.85, -2.25]) {
    for (const sx of [-1.22, 1.22]) {
      const wg = new THREE.Group();
      wg.position.set(sx, 0.48, wz);
      wg.add(new THREE.Mesh(wheelGeo, darkMat));
      wg.add(new THREE.Mesh(hubGeo, silverMat));
      root.add(wg);
    }
  }
  return { root, beaconMat };
}

/**
 * Stylized composite Emergency Ambulance (faces +Z forward).
 */
function createAmbulance({ headlightMat, taillightMat, isSoftwareGl }) {
  const root = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#f2f3f0", roughness: 0.32, metalness: 0.12 });
  const redMat = new THREE.MeshStandardMaterial({ color: "#cc2222", roughness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#191c1e", roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#1c2d38", roughness: 0.1, metalness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: "#c2c7cc", roughness: 0.3, metalness: 0.75 });

  // Patient box
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.88, 3.65), whiteMat);
  box.position.set(0, 1.48, -0.95); box.castShadow = !isSoftwareGl; box.receiveShadow = true; root.add(box);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.22, 3.68), redMat);
  stripe.position.set(0, 1.18, -0.95); root.add(stripe);

  // Red Cross emblem on both sides & rear
  for (const sx of [-1.10, 1.10]) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 0.20), redMat);
    v.position.set(sx, 1.76, -0.95);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.20, 0.68), redMat);
    h.position.set(sx, 1.76, -0.95);
    root.add(v, h);
  }
  const rv = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.04), redMat);
  rv.position.set(0, 1.78, -2.79);
  const rh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.04), redMat);
  rh.position.set(0, 1.78, -2.79);
  root.add(rv, rh);

  // Forward van cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.48, 1.75), whiteMat);
  cab.position.set(0, 1.28, 1.65); cab.castShadow = !isSoftwareGl; root.add(cab);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.64, 0.08), glassMat);
  wind.position.set(0, 1.62, 2.53); root.add(wind);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.26, 0.2), darkMat);
  bumper.position.set(0, 0.58, 2.55); root.add(bumper);

  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.08), headlightMat);
    hl.position.set(sx, 0.96, 2.54); root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.08), taillightMat);
    tl.position.set(sx, 0.96, -2.79); root.add(tl);
  }

  const beaconMat = new THREE.MeshStandardMaterial({
    color: "#2a7bff", emissive: new THREE.Color("#1f75ff"), emissiveIntensity: 0.4, roughness: 0.2,
  });
  const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.28), beaconMat);
  beaconBar.position.set(0, 2.50, 0.48); root.add(beaconBar);

  const wheelGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.26, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.28, 8);
  hubGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-1.06, 1.55], [1.06, 1.55], [-1.06, -1.65], [1.06, -1.65]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.39, wz);
    wg.add(new THREE.Mesh(wheelGeo, darkMat));
    wg.add(new THREE.Mesh(hubGeo, rimMat));
    root.add(wg);
  }
  return { root, beaconMat };
}

/**
 * Stylized OB Broadcast TV Van with dish antenna & mast (for P18 Media Yard).
 */
function createObBroadcastVan({ obDecalTex, darkMetalMat, goldMat, headlightMat, taillightMat, isSoftwareGl }) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: "#e8eae6", roughness: 0.36, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#1c2d38", roughness: 0.1, metalness: 0.8 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: "#181a1c", roughness: 0.9 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(2.34, 2.35, 5.2), bodyMat);
  box.position.set(0, 1.66, -0.75); box.castShadow = !isSoftwareGl; box.receiveShadow = true; root.add(box);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.12, 5.26), darkMetalMat);
  roofTrim.position.set(0, 2.86, -0.75); root.add(roofTrim);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.72, 1.7), bodyMat);
  cab.position.set(0, 1.36, 2.65); cab.castShadow = !isSoftwareGl; root.add(cab);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.72, 0.08), glassMat);
  wind.position.set(0, 1.76, 3.51); root.add(wind);

  if (obDecalTex) {
    const dMat = new THREE.MeshStandardMaterial({ map: obDecalTex, roughness: 0.35 });
    const dL = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.95), dMat);
    dL.position.set(-1.19, 1.74, -0.75); dL.rotation.y = -Math.PI / 2; root.add(dL);
    const dR = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.95), dMat);
    dR.position.set(1.19, 1.74, -0.75); dR.rotation.y = Math.PI / 2; root.add(dR);
  }

  // Parabolic satellite dish on roof
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 3.22, -1.65);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.55, 10), darkMetalMat);
  ped.position.y = -0.18; dishPivot.add(ped);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.36),
    new THREE.MeshStandardMaterial({ color: "#f0f2ee", roughness: 0.4, side: THREE.DoubleSide }),
  );
  dish.rotation.x = Math.PI * 0.72;
  dish.position.y = 0.42;
  dishPivot.add(dish);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.65, 8), goldMat);
  feed.position.set(0, 0.68, 0.55); feed.rotation.x = 0.72; dishPivot.add(feed);
  root.add(dishPivot);

  // Telescoping broadcast mast with blinking aviation LED
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 3.8, 8), darkMetalMat);
  mast.position.set(0.75, 4.7, 0.85); root.add(mast);
  const mastLedMat = new THREE.MeshStandardMaterial({
    color: "#ff2a2a", emissive: new THREE.Color("#ff1a1a"), emissiveIntensity: 3.0, roughness: 0.2,
  });
  const mastLed = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), mastLedMat);
  mastLed.position.set(0.75, 6.65, 0.85); root.add(mastLed);

  for (const sx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headlightMat);
    hl.position.set(sx, 0.98, 3.52); root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), taillightMat);
    tl.position.set(sx, 1.02, -3.37); root.add(tl);
  }
  const wGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12);
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-1.18, 2.35], [1.18, 2.35], [-1.18, -1.85], [1.18, -1.85]]) {
    const wh = new THREE.Mesh(wGeo, rubberMat);
    wh.position.set(wx, 0.42, wz); root.add(wh);
  }
  return { root, dishPivot, mastLedMat };
}

/**
 * Living autonomous KTFC Master Plan v2 Campus (640m x 540m):
 * - P02 Fan Plaza & Open-Air LED Concert Stage (0, +95, 120×70m) + Stats Board + Photo Wall
 * - P06 Walled Car Parking Lot (-122, +190, 115×65m), 16 exact bays (2.7×5.4m), North Gate boom barrier
 * - P07 Security Office & Complaints HQ (-32, +185, 38×40m)
 * - P08 Fire & Ambulance Emergency Bay (+32, +185, 38×40m) with Fire Truck & Ambulance
 * - P18 Media Press Room & OB Van Yard (+160, +95, 65×60m) with OB Broadcast Van
 * - Endless South Highway left-lane India/Kerala traffic + 2 flashing KTFC Security Patrol SUVs
 * - 12 uniform 1.75m Fan NPCs + 3 event-reactive Media Crews (8 NPCs)
 */
export function buildLivingCampus(
  parent,
  { concreteMat, darkMetalMat, goldMat, isSoftwareGl = false, maxAniso = 4, collision = null },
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
  // 1. P06 Walled Car Parking Lot (-122, +190, 115×65m) — North Gate at (-122, 159)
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

  // Perimeter wall leaving wide North Gate opening x ∈ [-129..-115] at z = 159
  addWallSeg(-178, 159, -129, 159);
  addWallSeg(-115, 159, -66, 159);
  addWallSeg(-178, 221, -66, 221);
  addWallSeg(-178, 159, -178, 221);
  addWallSeg(-66, 159, -66, 221);

  const pillarGeo = new THREE.BoxGeometry(0.76, 1.72, 0.76);
  const pCapGeo = new THREE.BoxGeometry(0.92, 0.14, 0.92);
  for (const [px, pz] of [
    [-178, 159], [-66, 159], [-178, 221], [-66, 221], [-129, 159], [-115, 159],
  ]) {
    const p = new THREE.Mesh(pillarGeo, darkMetalMat);
    p.position.set(px, 0.86, pz); p.castShadow = !isSoftwareGl; group.add(p);
    const c = new THREE.Mesh(pCapGeo, goldMat);
    c.position.set(px, 1.76, pz); group.add(c);
  }

  // Exact 1:1 metric 16 perpendicular bays (2.7m × 5.4m) flanking wide 12m North Gate throat
  const STALL_W = 2.7;
  const STALL_L = 5.4;
  const STALL_XS = [-139.0, -135.8, -132.6, -129.4, -114.6, -111.4, -108.2, -105.0];
  const PARKING_BAYS = [];
  for (const bx of STALL_XS) {
    PARKING_BAYS.push({ x: bx, z: 178.4, heading: Math.PI, bank: "N", occupiedBy: null });
  }
  for (const bx of STALL_XS) {
    PARKING_BAYS.push({ x: bx, z: 201.6, heading: 0, bank: "S", occupiedBy: null });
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
      l.position.set(bay.x + sx, 0.044, bay.z);
      group.add(l);
    }
    const backZ = bay.bank === "N" ? bay.z - STALL_L / 2 : bay.z + STALL_L / 2;
    const bk = new THREE.Mesh(backLineGeo, lineMat);
    bk.rotation.x = -Math.PI / 2;
    bk.position.set(bay.x, 0.044, backZ);
    group.add(bk);

    const stopZ = bay.bank === "N" ? bay.z - STALL_L / 2 + 0.66 : bay.z + STALL_L / 2 - 0.66;
    const stop = new THREE.Mesh(stopGeo, concreteMat);
    stop.position.set(bay.x, 0.065, stopZ);
    group.add(stop);
  }
  for (let dx = -170; dx <= -74; dx += 4.8) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.13), centerDashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(dx, 0.044, 190);
    group.add(dash);
  }

  // P06 Security Guard Booth at (-131.6, 161.8) + Standing Guard
  const booth = new THREE.Group();
  booth.position.set(-131.6, 0, 161.8);
  const bBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.55, 2.8), darkMetalMat);
  bBody.position.y = 1.28; bBody.castShadow = true; booth.add(bBody);
  const bGlass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.05, 2.4), boothWinMat);
  bGlass.position.y = 1.72; booth.add(bGlass);
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 3.4), darkMetalMat);
  bRoof.position.y = 2.66; bRoof.castShadow = true; booth.add(bRoof);
  const bTrim = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.09, 3.46), goldMat);
  bTrim.position.y = 2.8; booth.add(bTrim);
  group.add(booth);
  wallObstacles.push({ minX: -133.2, maxX: -130.0, minZ: 160.2, maxZ: 163.4 });
  collision?.addBox(-133.0, 160.3, -130.2, 163.3, "parking_guard_booth");

  const gateGuard = createNpcMesh({
    shirtColor: "#141719", pantsColor: "#111315", skinColor: "#a87450", role: "guard",
  });
  gateGuard.root.position.set(-129.4, 0.04, 164.2);
  gateGuard.root.rotation.y = Math.PI * 0.82;
  group.add(gateGuard.root);
  collision?.addDynamicCircle(() => gateGuard.root.position, 0.42, "parking_guard");

  // Striped Animated Boom Barrier Arm pivoted at (-128.6, 1.05, 160.0), extending East across +X
  const barrierPivot = new THREE.Group();
  barrierPivot.position.set(-128.6, 1.05, 160.0);
  const barrierMount = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.45), goldMat);
  barrierMount.position.set(-128.75, 0.57, 160.0);
  group.add(barrierMount);
  collision?.addBoxCentered(-128.75, 160.0, 0.55, 0.55, "barrier_mount");

  const armLen = 13.0;
  const stripeCount = 10;
  const segLen = armLen / stripeCount;
  const redStripeMat = new THREE.MeshStandardMaterial({ color: "#cf3126", roughness: 0.42 });
  const whtStripeMat = new THREE.MeshStandardMaterial({ color: "#f3f1e9", roughness: 0.42 });
  for (let i = 0; i < stripeCount; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(segLen, 0.14, 0.11),
      i % 2 === 0 ? redStripeMat : whtStripeMat,
    );
    seg.position.set(segLen * (i + 0.5), 0, 0);
    seg.castShadow = !isSoftwareGl;
    barrierPivot.add(seg);
  }
  const cwBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.24), darkMetalMat);
  cwBox.position.set(-0.45, 0, 0);
  barrierPivot.add(cwBox);
  group.add(barrierPivot);

  let barrierAngle = 0;
  const gateCenter = new THREE.Vector3(-122, 0, 159.5);

  // ---------------------------------------------------------------------------
  // 2. P02 Fan Plaza & Open-Air LED Concert Stage (0, +95, 120×70m)
  // ---------------------------------------------------------------------------
  const stage = new THREE.Group();
  stage.position.set(0, 0, 76);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 1.05, 10.4), darkMetalMat);
  deck.position.y = 0.525; deck.castShadow = !isSoftwareGl; deck.receiveShadow = true; stage.add(deck);
  const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(20.26, 0.14, 10.66), goldMat);
  deckTrim.position.y = 1.02; stage.add(deckTrim);

  for (const sx of [-6.4, 6.4]) {
    for (let st = 0; st < 3; st++) {
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.26, 0.45 + (2 - st) * 0.35),
        st % 2 === 0 ? darkMetalMat : goldMat,
      );
      stepMesh.position.set(sx, 0.13 + st * 0.3, 5.35 + (2 - st) * 0.22);
      stepMesh.receiveShadow = true;
      stage.add(stepMesh);
    }
  }

  // Open steel side lighting truss towers + front overhead bridge (NO solid roof box)
  const trussMat = new THREE.MeshStandardMaterial({ color: "#2d3338", roughness: 0.34, metalness: 0.84 });
  for (const side of [-1, 1]) {
    const tx = side * 9.5;
    for (const tz of [-4.5, 4.5]) {
      for (const ox of [-0.22, 0.22]) {
        for (const oz of [-0.22, 0.22]) {
          const chord = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 8.2, 6), trussMat);
          chord.position.set(tx + ox, 5.1, tz + oz);
          chord.castShadow = !isSoftwareGl;
          stage.add(chord);
        }
      }
      for (let ry = 1.8; ry <= 8.8; ry += 1.25) {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.52), trussMat);
        ring.position.set(tx, ry, tz);
        stage.add(ring);
      }
    }
    for (let sp = 0; sp < 5; sp++) {
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.5, 0.74),
        new THREE.MeshStandardMaterial({ color: "#121517", roughness: 0.6, metalness: 0.25 }),
      );
      cab.position.set(side * 8.8, 5.6 - sp * 0.58, 3.6);
      cab.rotation.x = 0.06 + sp * 0.04;
      cab.castShadow = !isSoftwareGl;
      stage.add(cab);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.35, 0.05), goldMat);
      grille.position.set(side * 8.8, 5.6 - sp * 0.58, 3.98);
      stage.add(grille);
    }
  }
  for (const oy of [8.75, 9.25]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.14, 0.14), trussMat);
    beam.position.set(0, oy, 4.5);
    stage.add(beam);
  }
  for (let bx = -8.4; bx <= 8.4; bx += 2.1) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), trussMat);
    strut.position.set(bx, 9.0, 4.5);
    stage.add(strut);
  }

  for (const mx of [-5.8, -1.9, 1.9, 5.8]) {
    const mon = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.36, 0.58),
      new THREE.MeshStandardMaterial({ color: "#16191b", roughness: 0.72 }),
    );
    mon.position.set(mx, 1.24, 4.35);
    mon.rotation.x = -0.32;
    stage.add(mon);
  }

  const ledWall = createStageLedTexture(maxAniso);
  const ledWallMat = new THREE.MeshStandardMaterial({
    map: ledWall.texture,
    emissive: new THREE.Color("#f0d47a"),
    emissiveMap: ledWall.texture,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.12,
  });
  const ledBackFrame = new THREE.Mesh(new THREE.BoxGeometry(18.6, 6.8, 0.34), darkMetalMat);
  ledBackFrame.position.set(0, 4.45, -4.45);
  ledBackFrame.castShadow = !isSoftwareGl;
  stage.add(ledBackFrame);
  const ledFace = new THREE.Mesh(new THREE.PlaneGeometry(18.1, 6.35), ledWallMat);
  ledFace.position.set(0, 4.45, -4.26);
  stage.add(ledFace);

  const beamColors = ["#e840ac", "#ffd454", "#38d6ff"];
  const partySpotBeams = [];
  const partyBulbMats = [];
  for (let i = 0; i < 3; i++) {
    const bx = (i - 1) * 5.6;
    const bulbMat = new THREE.MeshStandardMaterial({
      color: beamColors[i], emissive: new THREE.Color(beamColors[i]), emissiveIntensity: 0.2, roughness: 0.15,
    });
    partyBulbMats.push(bulbMat);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.28), darkMetalMat);
    housing.position.set(bx, 8.6, 4.5); stage.add(housing);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), bulbMat);
    lens.position.set(bx, 8.48, 4.5); lens.rotation.x = Math.PI / 2; stage.add(lens);

    const beamPivot = new THREE.Group();
    beamPivot.position.set(bx, 8.5, 4.5);
    const coneGeo = new THREE.ConeGeometry(3.1, 13.5, 16, 1, true);
    coneGeo.translate(0, -6.75, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: beamColors[i], transparent: true, opacity: 0.0, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    beamPivot.add(new THREE.Mesh(coneGeo, coneMat));
    stage.add(beamPivot);
    partySpotBeams.push({ pivot: beamPivot, mat: coneMat, phase: i * 2.1 });
  }
  const partyPointLight = !isSoftwareGl ? new THREE.PointLight("#ffd454", 0, 38, 1.5) : null;
  if (partyPointLight) {
    partyPointLight.position.set(0, 6.8, 6.2);
    stage.add(partyPointLight);
  }
  for (const lx of [-7.6, -3.8, 0, 3.8, 7.6]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.22), stageLightMat);
    bar.position.set(lx, 8.55, 4.75);
    stage.add(bar);
  }

  group.add(stage);
  wallObstacles.push({ minX: -10.3, maxX: 10.3, minZ: 70.6, maxZ: 81.6 });
  collision?.addBox(-10.1, 70.8, 10.1, 81.2, "concert_stage");

  // Live data.json Stats Board at (30, 0, 112)
  const statsBoardTex = createStatsBoardTexture(maxAniso);
  const statsBoardGroup = new THREE.Group();
  statsBoardGroup.position.set(30, 0, 112);
  statsBoardGroup.rotation.y = -Math.PI * 0.22;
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
    map: statsBoardTex.texture, emissive: new THREE.Color("#d9c275"),
    emissiveMap: statsBoardTex.texture, emissiveIntensity: 0.48, roughness: 0.22,
  });
  for (const [sz, srot] of [[0.19, 0], [-0.19, Math.PI]]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.0), sbMat);
    face.position.set(0, 3.55, sz); face.rotation.y = srot; statsBoardGroup.add(face);
  }
  group.add(statsBoardGroup);
  collision?.addBoxCentered(30, 112, 5.2, 4.0, "stats_board");

  const defaultStats = {
    day: 4, audienceFund: "₹1,45,500", mysterySponsor: "₹100 Cr", squad: "25/25", updatedLabel: "KTFC LIVE CAMPUS FEED",
  };
  statsBoardTex.draw(defaultStats);
  if (typeof fetch === "function") {
    fetch("./data.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === "object") statsBoardTex.draw({ ...defaultStats, ...data });
      })
      .catch(() => {});
  }

  // Sponsor Photo Wall at (-28, 0, 112) with PNG capture support
  const photoWallPos = { x: -28, z: 112 };
  const photoWall = new THREE.Group();
  photoWall.position.set(photoWallPos.x, 0, photoWallPos.z);
  photoWall.rotation.y = Math.PI * 0.14;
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
  collision?.addBoxCentered(photoWallPos.x, photoWallPos.z, 9.6, 2.2, "sponsor_photo_wall");

  // Single Side-Edge Rain Shelter Canopy on EAST edge of P02 Fan Plaza (51.5, 0, 95)
  // Keeps central stone-tile plaza, LED Stage, Photo Wall, and Stats Board 100% open!
  const SHELTER_BOUNDS = { minX: 49.0, maxX: 54.0, minZ: 87.5, maxZ: 102.5 };
  const shelter = new THREE.Group();
  shelter.position.set(51.5, 0, 95.0);
  const sheetMat = new THREE.MeshStandardMaterial({ color: "#2b3035", roughness: 0.48, metalness: 0.72 });
  const windPanelMat = new THREE.MeshStandardMaterial({
    color: "#1b2428", roughness: 0.25, metalness: 0.35, transparent: true, opacity: 0.42,
  });
  const shelterLedMat = new THREE.MeshStandardMaterial({
    color: "#ffe9ae", emissive: new THREE.Color("#ffd470"), emissiveIntensity: 0.12, roughness: 0.2,
  });
  // Flush ground base pad
  const shBase = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 18.0), darkMetalMat);
  shBase.position.y = 0.04; shBase.receiveShadow = true; shelter.add(shBase);
  // 4 pairs of matte-black steel support posts (west side taller for sloped drainage to east)
  for (const pz of [-8.2, -2.7, 2.7, 8.2]) {
    const postW = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.65, 8), darkMetalMat);
    postW.position.set(-2.95, 1.825, pz); postW.castShadow = !isSoftwareGl; shelter.add(postW);
    const postE = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.18, 8), darkMetalMat);
    postE.position.set(2.95, 1.59, pz); postE.castShadow = !isSoftwareGl; shelter.add(postE);
    collision?.addCircle(51.5 - 2.95, 95.0 + pz, 0.24, "p02_shelter_post");
    collision?.addCircle(51.5 + 2.95, 95.0 + pz, 0.24, "p02_shelter_post");
  }
  // Sloped corrugated-sheet roof (ribbed silhouette) + gold fascia trim
  const shRoofPivot = new THREE.Group();
  shRoofPivot.position.set(0, 3.45, 0);
  shRoofPivot.rotation.z = -0.08;
  const shDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 18.8), sheetMat);
  shDeck.castShadow = !isSoftwareGl; shDeck.receiveShadow = true; shRoofPivot.add(shDeck);
  for (let rz = -8.8; rz <= 8.8; rz += 1.1) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(7.24, 0.09, 0.24), darkMetalMat);
    rib.position.set(0, 0.1, rz);
    shRoofPivot.add(rib);
  }
  const shTrimW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 18.96), goldMat);
  shTrimW.position.set(-3.62, -0.02, 0); shRoofPivot.add(shTrimW);
  const shTrimE = shTrimW.clone(); shTrimE.position.x = 3.62; shRoofPivot.add(shTrimE);
  const shLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 16.4), shelterLedMat);
  shLedStrip.position.set(0, -0.1, 0); shRoofPivot.add(shLedStrip);
  shelter.add(shRoofPivot);
  // Subtle tinted East back wind-screen
  const shBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 16.2), windPanelMat);
  shBack.position.set(3.05, 1.35, 0); shelter.add(shBack);
  // Slim matte-black steel seating bench inside shelter
  const shBench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 10.6), darkMetalMat);
  shBench.position.set(2.05, 0.48, 0); shBench.castShadow = !isSoftwareGl; shelter.add(shBench);
  const shBenchTrim = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.04, 10.68), goldMat);
  shBenchTrim.position.set(2.05, 0.54, 0); shelter.add(shBenchTrim);
  for (const bz of [-4.4, 0, 4.4]) {
    const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.44, 0.12), darkMetalMat);
    bLeg.position.set(2.05, 0.22, bz); shelter.add(bLeg);
  }
  collision?.addBoxCentered(51.5 + 2.05, 95.0, 0.95, 10.8, "p02_shelter_bench");
  group.add(shelter);

  // Exterior night security glow lights collection (driven by environment.js)
  const securityNightLights = [];
  const signEmissiveMats = [shelterLedMat];

  // ---------------------------------------------------------------------------
  // 3. P07 KTFC Security Office & Complaints HQ (-32, +185, 38×40m)
  // ---------------------------------------------------------------------------
  const secOffice = new THREE.Group();
  secOffice.position.set(-32, 0, 185);
  secOffice.rotation.y = -Math.PI / 2; // Local front (-Z) faces East (+X) toward South Main Avenue

  const secBody = new THREE.Mesh(new THREE.BoxGeometry(16, 4.4, 10), darkMetalMat);
  secBody.position.set(0, 2.2, 0); secBody.castShadow = !isSoftwareGl; secBody.receiveShadow = true; secOffice.add(secBody);
  const secGlass = new THREE.Mesh(new THREE.BoxGeometry(13.8, 2.5, 0.2), boothWinMat);
  secGlass.position.set(0, 2.1, -5.02); secOffice.add(secGlass);
  const secRoof = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.36, 11.4), darkMetalMat);
  secRoof.position.set(0, 4.58, -0.2); secRoof.castShadow = !isSoftwareGl; secOffice.add(secRoof);
  const secRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.12, 11.6), goldMat);
  secRoofTrim.position.set(0, 4.82, -0.2); secOffice.add(secRoofTrim);

  const secSignTex = createSecurityOfficeSignTexture(maxAniso);
  const secSignMat = new THREE.MeshStandardMaterial({
    map: secSignTex, emissive: new THREE.Color("#d9c275"), emissiveMap: secSignTex, emissiveIntensity: 0.4, roughness: 0.32,
  });
  const secSign = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 2.2), secSignMat);
  secSign.position.set(0, 6.0, -5.35); secSign.rotation.y = Math.PI; secOffice.add(secSign);
  const secSignBack = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 2.2), secSignMat);
  secSignBack.position.set(0, 6.0, -5.12); secOffice.add(secSignBack);

  const helpDesk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.12, 1.0), darkMetalMat);
  helpDesk.position.set(-4.8, 0.6, -6.1); helpDesk.castShadow = !isSoftwareGl; secOffice.add(helpDesk);
  const helpTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 1.16), goldMat);
  helpTop.position.set(-4.8, 1.18, -6.1); secOffice.add(helpTop);
  const helpSignTex = createHelpDeskTexture(maxAniso);
  const helpSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 0.9),
    new THREE.MeshStandardMaterial({ map: helpSignTex, emissive: new THREE.Color("#d4af37"), emissiveMap: helpSignTex, emissiveIntensity: 0.25, roughness: 0.35 }),
  );
  helpSign.position.set(-4.8, 0.62, -6.62); helpSign.rotation.y = Math.PI; secOffice.add(helpSign);

  // Warm illuminated station lobby interior backdrop behind double-sliding doors (centered local x=0)
  const lobbyBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.55),
    new THREE.MeshStandardMaterial({
      color: "#3b3428", emissive: new THREE.Color("#ffcf75"), emissiveIntensity: 0.55, roughness: 0.7,
    }),
  );
  lobbyBackdrop.position.set(0, 1.32, -5.06);
  lobbyBackdrop.rotation.y = Math.PI;
  secOffice.add(lobbyBackdrop);

  // Animated double-sliding glass Station Lobby Doors (centered at world x=-26.9, z=185.0)
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.3, metalness: 0.85 });
  const doorGlassMat = new THREE.MeshStandardMaterial({
    color: "#2a3e4d", roughness: 0.12, metalness: 0.5, transparent: true, opacity: 0.74,
  });
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.18, 0.24), doorFrameMat);
  doorHeader.position.set(0, 2.66, -5.14);
  secOffice.add(doorHeader);
  const p07DoorL = new THREE.Group();
  p07DoorL.position.set(-0.76, 1.3, -5.16);
  p07DoorL.add(new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.52, 0.08), doorGlassMat));
  const dlFrame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 0.1), doorFrameMat);
  dlFrame.position.y = 1.24; p07DoorL.add(dlFrame);
  secOffice.add(p07DoorL);
  const p07DoorR = new THREE.Group();
  p07DoorR.position.set(0.76, 1.3, -5.16);
  p07DoorR.add(new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.52, 0.08), doorGlassMat));
  const drFrame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 0.1), doorFrameMat);
  drFrame.position.y = 1.24; p07DoorR.add(drFrame);
  secOffice.add(p07DoorR);
  let p07DoorOpen = 0;
  let p07DoorTarget = 0;

  // Exterior Security Office canopy glow bar + warm night PointLight
  const p07GlowMat = new THREE.MeshStandardMaterial({
    color: "#fff1c6", emissive: new THREE.Color("#ffd470"), emissiveIntensity: 0.12, roughness: 0.2,
  });
  signEmissiveMats.push(p07GlowMat, secSignMat);
  const p07GlowBar = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.12, 0.22), p07GlowMat);
  p07GlowBar.position.set(0, 4.35, -5.65); secOffice.add(p07GlowBar);
  if (!isSoftwareGl) {
    const secLight = new THREE.PointLight("#ffd688", 0, 28, 1.4);
    secLight.position.set(0, 3.8, -7.2);
    secLight.userData.baseIntensity = 22;
    secOffice.add(secLight);
    securityNightLights.push(secLight);
  }

  group.add(secOffice);
  wallObstacles.push({ minX: -39.0, maxX: -25.0, minZ: 176.5, maxZ: 193.5 });
  collision?.addBox(-37.2, 176.8, -25.2, 193.2, "p07_security_office");

  // Marked P07 Police SUV Bay directly in front of Station Lobby Door (-17.5, 185.0, facing East +X)
  const P07_SUV_BAY = { x: -17.5, z: 185.0, yaw: Math.PI / 2 };
  const P07_DOOR_OUTSIDE = new THREE.Vector3(-25.8, 0.04, 185.0);
  const P07_LOBBY_INSIDE = new THREE.Vector3(-29.0, 0.04, 185.0);
  const p07BayMat = new THREE.MeshStandardMaterial({ color: "#262b30", roughness: 0.88 });
  const p07BayPad = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.6), p07BayMat);
  p07BayPad.rotation.x = -Math.PI / 2;
  p07BayPad.position.set(P07_SUV_BAY.x, 0.043, P07_SUV_BAY.z);
  p07BayPad.receiveShadow = true;
  group.add(p07BayPad);
  for (const sz of [-1.8, 1.8]) {
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 0.14), goldMat);
    bl.rotation.x = -Math.PI / 2;
    bl.position.set(P07_SUV_BAY.x, 0.048, P07_SUV_BAY.z + sz);
    group.add(bl);
  }
  const backStop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 2.4), goldMat);
  backStop.position.set(P07_SUV_BAY.x - 3.1, 0.07, P07_SUV_BAY.z);
  group.add(backStop);
  // Subtle "POLICE" bay stencil
  const pBayCanvas = document.createElement("canvas");
  pBayCanvas.width = 256; pBayCanvas.height = 96;
  const pCtx = pBayCanvas.getContext("2d");
  pCtx.fillStyle = "rgba(0,0,0,0)"; pCtx.fillRect(0, 0, 256, 96);
  pCtx.font = "900 48px Inter, system-ui, sans-serif";
  pCtx.textAlign = "center";
  pCtx.fillStyle = "#d4af37";
  pCtx.fillText("POLICE", 128, 66);
  const pBayTex = new THREE.CanvasTexture(pBayCanvas);
  pBayTex.colorSpace = THREE.SRGBColorSpace;
  const pBayLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.1),
    new THREE.MeshBasicMaterial({ map: pBayTex, transparent: true, depthWrite: false }),
  );
  pBayLabel.rotation.x = -Math.PI / 2;
  pBayLabel.rotation.z = Math.PI / 2;
  pBayLabel.position.set(P07_SUV_BAY.x + 2.4, 0.052, P07_SUV_BAY.z);
  group.add(pBayLabel);

  // ---------------------------------------------------------------------------
  // 4. P08 Fire & Ambulance Emergency Bay (+32, +185, 38×40m)
  // ---------------------------------------------------------------------------
  const redAccentMat = new THREE.MeshStandardMaterial({ color: "#b82222", roughness: 0.42, metalness: 0.38 });
  const emStation = new THREE.Group();
  emStation.position.set(36, 0, 185);

  // Back wall (East), North & South side walls, Roof canopy (2 open garage bays facing West!)
  const emBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.2, 20), darkMetalMat);
  emBack.position.set(6.8, 3.1, 0); emBack.castShadow = !isSoftwareGl; emBack.receiveShadow = true; emStation.add(emBack);
  const emNorth = new THREE.Mesh(new THREE.BoxGeometry(14, 6.2, 0.8), darkMetalMat);
  emNorth.position.set(0, 3.1, -9.6); emNorth.castShadow = !isSoftwareGl; emNorth.receiveShadow = true; emStation.add(emNorth);
  const emSouth = emNorth.clone(); emSouth.position.z = 9.6; emStation.add(emSouth);
  const emMidPillar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 6.0, 0.9), redAccentMat);
  emMidPillar.position.set(-6.5, 3.0, 0); emMidPillar.castShadow = !isSoftwareGl; emStation.add(emMidPillar);

  const emRoof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.65, 21.4), darkMetalMat);
  emRoof.position.set(-0.2, 6.45, 0); emRoof.castShadow = !isSoftwareGl; emStation.add(emRoof);
  const emFascia = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.34, 21.6), redAccentMat);
  emFascia.position.set(-0.2, 6.86, 0); emStation.add(emFascia);

  // Roof fascia sign: "FIRE & AMBULANCE EMERGENCY BAY" facing West toward South Main Avenue
  const emSignTex = createEmergencySignTexture(maxAniso);
  const emSignMat = new THREE.MeshStandardMaterial({
    map: emSignTex, emissive: new THREE.Color("#ff8888"), emissiveMap: emSignTex, emissiveIntensity: 0.38, roughness: 0.32,
  });
  const emSignW = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 2.55), emSignMat);
  emSignW.position.set(-7.65, 8.2, 0); emSignW.rotation.y = -Math.PI / 2; emStation.add(emSignW);
  const emSignE = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 2.55), emSignMat);
  emSignE.position.set(-7.42, 8.2, 0); emSignE.rotation.y = Math.PI / 2; emStation.add(emSignE);

  // Clear fast-exit chevron lane markings leading West straight onto x = 0
  for (let cx = -11; cx >= -21; cx -= 3.2) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 14.5), redAccentMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(cx, 0.044, 0);
    emStation.add(stripe);
    const gap = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 14.5), lineMat);
    gap.rotation.x = -Math.PI / 2;
    gap.position.set(cx + 0.8, 0.045, 0);
    emStation.add(gap);
  }
  // Exterior Fire & Ambulance Bay crisp night wash fixtures + subtle PointLight
  const p08GlowMat = new THREE.MeshStandardMaterial({
    color: "#fff4eb", emissive: new THREE.Color("#ffd0c8"), emissiveIntensity: 0.14, roughness: 0.2,
  });
  signEmissiveMats.push(p08GlowMat, emSignMat);
  for (const bz of [-4.8, 4.8]) {
    const fix = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 4.6), p08GlowMat);
    fix.position.set(-7.15, 6.02, bz);
    emStation.add(fix);
  }
  if (!isSoftwareGl) {
    const emLight = new THREE.PointLight("#ffe4dc", 0, 32, 1.4);
    emLight.position.set(-9.5, 5.4, 0);
    emLight.userData.baseIntensity = 26;
    emStation.add(emLight);
    securityNightLights.push(emLight);
  }

  group.add(emStation);
  wallObstacles.push({ minX: 41.8, maxX: 44.0, minZ: 174.8, maxZ: 195.2 });
  collision?.addBox(42.2, 174.8, 43.8, 195.2, "p08_back_wall");
  collision?.addBox(28.8, 174.8, 43.6, 176.2, "p08_north_wall");
  collision?.addBox(28.8, 193.8, 43.6, 195.2, "p08_south_wall");

  // Stylized Fire Truck (South Bay) & Ambulance (North Bay) facing West toward South Main Avenue
  const fireTruck = createFireTruck({ headlightMat: vehicleHeadlightMat, taillightMat: vehicleTaillightMat, isSoftwareGl });
  fireTruck.root.position.set(34.5, 0.04, 189.6);
  fireTruck.root.rotation.y = -Math.PI / 2;
  group.add(fireTruck.root);
  collision?.addBoxCentered(34.5, 189.6, 7.8, 2.7, "fire_truck");

  const ambulance = createAmbulance({ headlightMat: vehicleHeadlightMat, taillightMat: vehicleTaillightMat, isSoftwareGl });
  ambulance.root.position.set(34.5, 0.04, 180.4);
  ambulance.root.rotation.y = -Math.PI / 2;
  group.add(ambulance.root);
  collision?.addBoxCentered(34.5, 180.4, 5.8, 2.4, "ambulance");

  // ---------------------------------------------------------------------------
  // 5. P18 Media Press Room & OB Van Yard (+160, +95, 65×60m)
  // ---------------------------------------------------------------------------
  const pressRoom = new THREE.Group();
  pressRoom.position.set(146, 0, 90);
  const prBody = new THREE.Mesh(new THREE.BoxGeometry(22, 4.8, 14), darkMetalMat);
  prBody.position.y = 2.4; prBody.castShadow = !isSoftwareGl; prBody.receiveShadow = true; pressRoom.add(prBody);
  const prGlass = new THREE.Mesh(new THREE.BoxGeometry(18.5, 2.8, 0.2), boothWinMat);
  prGlass.position.set(0, 2.2, 7.02); pressRoom.add(prGlass);
  const prRoof = new THREE.Mesh(new THREE.BoxGeometry(23.4, 0.4, 15.6), darkMetalMat);
  prRoof.position.y = 5.0; prRoof.castShadow = !isSoftwareGl; pressRoom.add(prRoof);
  const prTrim = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.14, 15.8), goldMat);
  prTrim.position.y = 5.26; pressRoom.add(prTrim);

  const prSignTex = createPressRoomSignTexture(maxAniso);
  const prSignMat = new THREE.MeshStandardMaterial({
    map: prSignTex, emissive: new THREE.Color("#f0d47a"), emissiveMap: prSignTex, emissiveIntensity: 0.36, roughness: 0.32,
  });
  const prSignF = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 2.4), prSignMat);
  prSignF.position.set(0, 6.5, 7.3); pressRoom.add(prSignF);
  const prSignB = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 2.4), prSignMat);
  prSignB.position.set(0, 6.5, 7.08); prSignB.rotation.y = Math.PI; pressRoom.add(prSignB);
  group.add(pressRoom);
  wallObstacles.push({ minX: 134.6, maxX: 157.4, minZ: 82.6, maxZ: 97.4 });
  collision?.addBox(134.8, 82.8, 157.2, 97.2, "p18_press_room");

  // Marked OB Broadcast Van bay + parked OB Live TV Van at (176, 0, 98)
  const obBayFrame = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.04, 15.2), new THREE.MeshStandardMaterial({ color: "#2d3337", roughness: 0.88 }));
  obBayFrame.position.set(176, 0.042, 98); obBayFrame.receiveShadow = true; group.add(obBayFrame);
  for (const sx of [-5.1, 5.1]) {
    const bLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 15.2), centerDashMat);
    bLine.rotation.x = -Math.PI / 2; bLine.position.set(176 + sx, 0.068, 98); group.add(bLine);
  }
  const obVan = createObBroadcastVan({
    obDecalTex: createObVanSignTexture(maxAniso),
    darkMetalMat, goldMat, headlightMat: vehicleHeadlightMat, taillightMat: vehicleTaillightMat, isSoftwareGl,
  });
  obVan.root.position.set(176, 0.06, 98);
  obVan.root.rotation.y = 0; // Facing South toward Main Concourse
  group.add(obVan.root);
  collision?.addBoxCentered(176, 98, 2.8, 7.6, "p18_ob_van");

  // ---------------------------------------------------------------------------
  // 6. Main Campus Gate Security Booths & Guards (aligned with Gate Arch at z = 232)
  // ---------------------------------------------------------------------------
  for (const side of [-1, 1]) {
    const mb = new THREE.Group();
    mb.position.set(side * 12.6, 0, 232.0);
    const mBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.45, 2.5), darkMetalMat);
    mBody.position.y = 1.225; mBody.castShadow = !isSoftwareGl; mb.add(mBody);
    const mGlass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.96, 2.15), boothWinMat);
    mGlass.position.y = 1.68; mb.add(mGlass);
    const mRoof = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.2, 3.05), darkMetalMat);
    mRoof.position.y = 2.55; mb.add(mRoof);
    const mTrim = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.08, 3.12), goldMat);
    mTrim.position.y = 2.68; mb.add(mTrim);
    group.add(mb);
    collision?.addBoxCentered(side * 12.6, 232.0, 2.6, 2.8, "main_gate_booth");

    const mg = createNpcMesh({
      shirtColor: "#141719", pantsColor: "#111315",
      skinColor: side < 0 ? "#9c6a48" : "#b5825d", role: "guard",
    });
    mg.root.position.set(side * 8.4, 0.04, 229.6);
    mg.root.rotation.y = side < 0 ? 0.35 : -0.35;
    group.add(mg.root);
    collision?.addDynamicCircle(() => mg.root.position, 0.42, "main_gate_guard");
  }

  // ---------------------------------------------------------------------------
  // 7. 6 Civilian Sedans & SUVs — Endless South Highway Left-Lane Kerala Traffic
  // ---------------------------------------------------------------------------
  const HIGHWAY_DESPAWN_Z = 510;
  const COLOR_POOL = ["#d9dde0", "#1f3c63", "#70242a", "#eef0ec", "#274a38", "#59626a", "#8a6d3b", "#3c2a42"];

  const pickEmptyBay = (car) => {
    const free = PARKING_BAYS.filter((b) => !b.occupiedBy || b.occupiedBy === car);
    const chosen = free.length > 0 ? free[Math.floor(Math.random() * free.length)] : PARKING_BAYS[0];
    chosen.occupiedBy = car;
    return chosen;
  };

  // Exact India/Kerala LEFT-lane routing: South Main Ave -> Main Concourse -> P06 North Gate -> Central Aisle -> Bay
  const buildEntrySteps = (bay) => [
    { x: -3.8, z: 143.8, yaw: Math.PI, reverse: false, waitBarrier: false },
    { x: -119.0, z: 143.8, yaw: -Math.PI / 2, reverse: false, waitBarrier: false },
    { x: -119.0, z: 160.2, yaw: 0, reverse: false, waitBarrier: true },
    { x: -119.0, z: 192.4, yaw: 0, reverse: false, waitBarrier: false },
    { x: bay.x, z: 192.4, yaw: bay.x < -119.0 ? -Math.PI / 2 : Math.PI / 2, reverse: false, waitBarrier: false },
    { x: bay.x, z: bay.z, yaw: bay.heading, reverse: false, waitBarrier: false },
  ];

  const buildExitSteps = (bay) => [
    { x: bay.x, z: 187.6, yaw: bay.heading, reverse: true, waitBarrier: false },
    { x: -125.0, z: 187.6, yaw: bay.x < -125.0 ? Math.PI / 2 : -Math.PI / 2, reverse: false, waitBarrier: false },
    { x: -125.0, z: 160.2, yaw: Math.PI, reverse: false, waitBarrier: true },
    { x: -125.0, z: 136.2, yaw: Math.PI, reverse: false, waitBarrier: false },
    { x: 3.8, z: 136.2, yaw: Math.PI / 2, reverse: false, waitBarrier: false },
    { x: 3.8, z: HIGHWAY_DESPAWN_Z, yaw: 0, reverse: false, waitBarrier: false },
  ];

  const fleetDefs = [
    { color: "#c4ccd4", style: "sedan", initMode: "APPROACH", z: 265, bayIdx: 0 },
    { color: "#1f3c63", style: "sedan", initMode: "PARKED", bayIdx: 1 },
    { color: "#70242a", style: "suv", initMode: "PARKED", bayIdx: 10 },
    { color: "#e8eae6", style: "sedan", initMode: "EXIT_HIGHWAY", z: 220, bayIdx: null },
    { color: "#274a38", style: "suv", initMode: "APPROACH", z: 365, bayIdx: 4 },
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
      maxSpeed: def.style === "suv" ? 7.2 : 7.8,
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
      car.root.position.set(-3.8, 0.04, def.z);
      car.root.rotation.y = Math.PI;
    } else {
      car.root.position.set(3.8, 0.04, def.z);
      car.root.rotation.y = 0;
    }
    group.add(car.root);
    return car;
  });

  // ---------------------------------------------------------------------------
  // 8. 2 KTFC Security Wing Patrol SUVs (strict LEFT-lane v2 wide avenue loop)
  // ---------------------------------------------------------------------------
  const securityDecalTex = createSecurityDecalTexture();
  const INTERSECTIONS = [
    { x: 0, z: 140 }, { x: -66, z: 140 }, { x: 66, z: 140 }, { x: 202.5, z: 140 },
    { x: -108, z: 52.5 }, { x: -66, z: 52.5 }, { x: 104, z: 52.5 }, { x: 202.5, z: 52.5 },
    { x: -108, z: -106 }, { x: 104, z: -106 },
  ];

  const patrolStops = [
    { pos: new THREE.Vector3(-3.8, 0.04, 222), label: "MAIN GATE IN", pause: 3 },
    { pos: new THREE.Vector3(-3.8, 0.04, 143.8), label: "CONCOURSE TURN WEST", pause: 0 },
    { pos: new THREE.Vector3(-68.5, 0.04, 143.8), label: "P02 PLAZA WEST", pause: 0 },
    { pos: new THREE.Vector3(-68.5, 0.04, 55.3), label: "RING ROAD SW", pause: 0 },
    { pos: new THREE.Vector3(-111.8, 0.04, 55.3), label: "WEST SPINE ENTRY", pause: 0 },
    { pos: new THREE.Vector3(-111.8, 0.04, -109.2), label: "NORTH BLVD NW", pause: 0 },
    { pos: new THREE.Vector3(106.8, 0.04, -109.2), label: "STADIUM NORTH CHECK", pause: 4 },
    { pos: new THREE.Vector3(106.8, 0.04, 49.7), label: "EAST SPINE SOUTH", pause: 0 },
    { pos: new THREE.Vector3(205.3, 0.04, 49.7), label: "MEDIA YARD APPROACH", pause: 0 },
    { pos: new THREE.Vector3(205.3, 0.04, 143.8), label: "P18 MEDIA CHECK", pause: 5 },
    { pos: new THREE.Vector3(3.8, 0.04, 143.8), label: "CONCOURSE TO GATE", pause: 0 },
    { pos: new THREE.Vector3(3.8, 0.04, 174), label: "P07/P08 HQ CHECK", pause: 4 },
    { pos: new THREE.Vector3(3.8, 0.04, 222), label: "MAIN GATE OUT", pause: 3 },
    { pos: new THREE.Vector3(0.0, 0.04, 232), label: "GATE LOOP", pause: 0 },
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

  // Dedicated P07 Police Station SUV parked cleanly inside its marked bay with lights OFF when idle
  const stationPoliceSuv = {
    ...createVehicle({
      bodyColor: "#141719",
      style: "suv",
      isSecurity: true,
      securityDecalTex,
      redGlowTex,
      blueGlowTex,
      headlightMat: vehicleHeadlightMat,
      taillightMat: vehicleTaillightMat,
      isSoftwareGl,
    }),
    speed: 0,
    mode: "PARKED",
    flashPhase: 0,
    responding: false,
  };
  stationPoliceSuv.lightsOn = false;
  stationPoliceSuv.root.position.set(P07_SUV_BAY.x, 0.04, P07_SUV_BAY.z);
  stationPoliceSuv.root.rotation.y = P07_SUV_BAY.yaw;
  group.add(stationPoliceSuv.root);

  // Shared ownership lock so Arrest & Accident NEVER steal/conflict over the P07 Police SUV
  let policeOwner = null; // null | "ARREST" | "ACCIDENT"
  const isPoliceBusy = () => policeOwner !== null;
  const claimPolice = (owner) => {
    policeOwner = owner;
    stationPoliceSuv.responding = true;
    stationPoliceSuv.mode = "RESPONDING";
  };
  const releasePolice = (owner) => {
    if (policeOwner === owner) {
      policeOwner = null;
      stationPoliceSuv.responding = false;
      stationPoliceSuv.mode = "PARKED";
      stationPoliceSuv.lightsOn = false;
      stationPoliceSuv.speed = 0;
    }
  };

  // Wet-road tire spray pool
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
  // 9. 20 Uniformly Scaled 1.75m Fan NPCs (Extra crowd in P02 Fan Plaza!)
  // ---------------------------------------------------------------------------
  const fanZones = [
    { minX: -18, maxX: -6, minZ: 88, maxZ: 108, plaza: true },     // 0: P02 Fan Plaza West
    { minX: 6, maxX: 20, minZ: 88, maxZ: 108, plaza: true },       // 1: P02 Fan Plaza East
    { minX: -12, maxX: 12, minZ: 96, maxZ: 118, plaza: true },     // 2: P02 Fan Plaza Center
    { minX: -48, maxX: -20, minZ: 74, maxZ: 98, plaza: true },     // 3: P02 Photo Wall side
    { minX: 24, maxX: 44, minZ: 76, maxZ: 102, plaza: true },      // 4: P02 Stats Board side
    { minX: -22, maxX: -12, minZ: 168, maxZ: 196, road: true },    // 5: P07 Security HQ walkway
    { minX: 16, maxX: 26, minZ: 168, maxZ: 196, road: true },      // 6: P08 Emergency Bay walkway
    { minX: -22, maxX: -10, minZ: 130.6, maxZ: 131.8, road: true }, // 7: Concourse sidewalk W
    { minX: 10, maxX: 28, minZ: 130.6, maxZ: 131.8, road: true },   // 8: Concourse sidewalk E
    { minX: 138, maxX: 164, minZ: 104, maxZ: 118, road: true },    // 9: P18 Media Press Room Yard
    { minX: -28, maxX: -10, minZ: 43, maxZ: 45, road: true },      // 10: P01 Stadium View West
    { minX: 26, maxX: 48, minZ: 43, maxZ: 45, road: true },        // 11: P01 Stadium View East
    // Additional P02 Fan Plaza crowd (indices 12..19)
    { minX: -10, maxX: 10, minZ: 86, maxZ: 98, plaza: true },      // 12: Stage Front
    { minX: -24, maxX: -8, minZ: 94, maxZ: 112, plaza: true },     // 13: Mid West Plaza
    { minX: 12, maxX: 26, minZ: 90, maxZ: 108, plaza: true },      // 14: Mid East Plaza
    { minX: -36, maxX: -16, minZ: 88, maxZ: 104, plaza: true },    // 15: Near Photo Wall
    { minX: 16, maxX: 38, minZ: 82, maxZ: 100, plaza: true },      // 16: Near Shelter & Stats
    { minX: -8, maxX: 8, minZ: 102, maxZ: 122, plaza: true },      // 17: South Plaza Entry
    { minX: -22, maxX: 0, minZ: 86, maxZ: 102, plaza: true },      // 18: Stage West Flank
    { minX: 4, maxX: 24, minZ: 98, maxZ: 116, plaza: true },       // 19: South East Plaza
  ];

  const fanPalette = [
    ["#17191a", "#d4af37"], ["#2e6f7a", null], ["#ede6d3", null], ["#7a2c33", null],
    ["#2f5682", null], ["#3c6e3d", null], ["#d4af37", "#17191a"], ["#5d4975", null],
    ["#c25a34", null], ["#2d3338", null], ["#22483c", "#d4af37"], ["#8f5d38", null],
    ["#141618", "#d4af37"], ["#e5d8b8", null], ["#263b59", null], ["#181818", null],
    ["#b88d2c", "#141414"], ["#445d4a", null], ["#6b2b39", null], ["#212426", "#d4af37"],
  ];
  const umbrellaColors = ["#151719", "#d4af37", "#233952", "#692831", "#2c5450", "#1f2224"];
  const skins = ["#a77452", "#8f5d3e", "#c28f6a", "#9c6b49", "#b5825d"];

  const pickPointInZone = (b) =>
    new THREE.Vector3(
      b.minX + Math.random() * (b.maxX - b.minX),
      0.04,
      b.minZ + Math.random() * (b.maxZ - b.minZ),
    );

  const fans = fanPalette.map(([shirt, vest], idx) => {
    const zone = fanZones[idx % fanZones.length];
    const isRoadFan = Boolean(zone.road);
    const npc = createNpcMesh({
      shirtColor: shirt,
      vestColor: vest,
      skinColor: skins[idx % skins.length],
      umbrellaColor: isRoadFan ? umbrellaColors[idx % umbrellaColors.length] : null,
      role: "fan",
    });
    npc.root.position.copy(pickPointInZone(zone));
    group.add(npc.root);
    collision?.addDynamicCircle(() => npc.root.position, 0.42, "fan_npc");
    return {
      ...npc,
      homeZone: zone,
      isPlazaFan: Boolean(zone.plaza),
      isRoadFan,
      shelterTarget: pickPointInZone(SHELTER_BOUNDS),
      umbrellaScale: 0.001,
      target: pickPointInZone(zone),
      speed: 1.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      waitTimer: Math.random() * 2.5,
      arguing: false,
      escorted: false,
      inPoliceCar: false,
      insideStation: false,
    };
  });

  const alertTex = createAlertBadgeTexture();
  const alertSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: alertTex, transparent: true, depthWrite: false }),
  );
  alertSprite.scale.set(0.75, 0.75, 0.75);
  alertSprite.visible = false;
  group.add(alertSprite);

  // Strict P07 Police SUV Arrest State Machine:
  // IDLE | DISPATCH_TO_SCENE | OFFICERS_EXIT | APPROACH_FIGHT | ESCORT_TO_SUV | LOAD_SUSPECT |
  // BOARD_OFFICERS | DRIVE_TO_P07 | PARKED_UNLOAD_OFFICERS | UNLOAD_SUSPECT | ESCORT_INSIDE_STATION | STATION_COOLDOWN
  const argState = {
    active: false,
    phase: "IDLE",
    phaseTimer: 0,
    doorTimer: 0,
    timerUntilNext: 24 + Math.random() * 10,
    pair: [0, 2],
    scenePos: new THREE.Vector3(11.5, 0.04, 112),
    parkPos: new THREE.Vector3(11.5, 0.04, 136.2),
    rearDoorSide: -1,
    suspectInCar: false,
    route: [],
    routeIdx: 0,
    officersBoarded: [true, true],
    toggleSide: false,
  };

  // Helper computing exact world coords beside any door of the P07 Police SUV
  const getStationSuvDoorWorld = (side = -1, zOff = 0.45, distOut = 1.62) => {
    const yaw = stationPoliceSuv.root.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    return {
      x: stationPoliceSuv.root.position.x + fx * zOff + rx * (side * distOut),
      z: stationPoliceSuv.root.position.z + fz * zOff + rz * (side * distOut),
    };
  };

  // Two visible Security Officer NPCs riding INSIDE the P07 Police SUV
  const argOfficers = [
    createNpcMesh({ shirtColor: "#141719", pantsColor: "#111315", skinColor: "#a77452", role: "guard" }),
    createNpcMesh({ shirtColor: "#141719", pantsColor: "#111315", skinColor: "#8f5d3e", role: "guard" }),
  ];
  for (const off of argOfficers) {
    off.root.visible = false;
    group.add(off.root);
    collision?.addDynamicCircle(() => (off.root.visible ? off.root.position : null), 0.42, "sec_officer");
  }

  // Autonomous Main Concourse Road Accidents — MANDATORY P07 Police SUV + Fire Truck + Ambulance
  const emergencies = createEmergencyManager({
    group,
    createNpcMesh,
    createVehicle,
    createFireTruck,
    createAmbulance,
    parkedFireTruck: fireTruck,
    parkedAmbulance: ambulance,
    policeSuv: stationPoliceSuv,
    p07Bay: P07_SUV_BAY,
    isPoliceBusy,
    onPoliceClaim: claimPolice,
    onPoliceRelease: releasePolice,
    headlightMat: vehicleHeadlightMat,
    taillightMat: vehicleTaillightMat,
    isSoftwareGl,
    collision,
  });

  const partyState = {
    active: false,
    lastPartyDay: -10,
    cooldownDays: 2,
    lastLedRedraw: -1,
  };

  // ---------------------------------------------------------------------------
  // 10. 3 Multi-Person Media Crews (8 Press/Interviewee NPCs — 1.75m, solid)
  // ---------------------------------------------------------------------------
  const mediaPeople = [];
  const spawnCrewMember = ({ pos, facePos, shirt, vest, skin, role }) => {
    const m = createNpcMesh({ shirtColor: shirt, vestColor: vest, skinColor: skin, role });
    m.root.position.set(pos[0], 0.04, pos[2]);
    if (facePos) m.root.rotation.y = Math.atan2(facePos[0] - pos[0], facePos[2] - pos[2]);
    group.add(m.root);
    collision?.addDynamicCircle(() => m.root.position, 0.42, `media_${role}`);
    mediaPeople.push({ ...m, baseYaw: m.root.rotation.y, curYaw: m.root.rotation.y, phase: Math.random() * Math.PI * 2 });
  };

  // Crew 1 — P01 Main Stadium South Gate Signboard (2-person)
  spawnCrewMember({ pos: [24.2, 0.04, 43.2], facePos: [26.8, 0.04, 43.4], shirt: "#141719", vest: "#d49b24", skin: skins[0], role: "reporter" });
  spawnCrewMember({ pos: [26.8, 0.04, 43.4], facePos: [24.2, 0.04, 43.2], shirt: "#1a2024", vest: "#d49b24", skin: skins[1], role: "cameraman" });

  // Crew 2 — P18 Media Press Room Entrance (3-person)
  spawnCrewMember({ pos: [158.4, 0.04, 102.2], facePos: [161.2, 0.04, 103.5], shirt: "#141719", vest: "#d49b24", skin: skins[2], role: "reporter" });
  spawnCrewMember({ pos: [161.2, 0.04, 103.5], facePos: [158.4, 0.04, 102.2], shirt: "#2f5682", vest: null, skin: skins[3], role: "interviewee" });
  spawnCrewMember({ pos: [159.4, 0.04, 105.8], facePos: [159.8, 0.04, 102.8], shirt: "#1a2024", vest: "#d49b24", skin: skins[4], role: "cameraman" });

  // Crew 3 — P02 Fan Plaza (3-person)
  spawnCrewMember({ pos: [-17.8, 0.04, 106.2], facePos: [-15.2, 0.04, 106.6], shirt: "#141719", vest: "#d49b24", skin: skins[3], role: "reporter" });
  spawnCrewMember({ pos: [-15.2, 0.04, 106.6], facePos: [-17.8, 0.04, 106.2], shirt: "#c25a34", vest: null, skin: skins[0], role: "interviewee" });
  spawnCrewMember({ pos: [-16.6, 0.04, 109.2], facePos: [-16.5, 0.04, 106.4], shirt: "#1a2024", vest: "#d49b24", skin: skins[2], role: "cameraman" });

  const allVehicles = () => [...civCars, ...patrolSuvs, stationPoliceSuv];
  if (collision) {
    for (const c of civCars) {
      collision.addDynamicCircle(() => (c.root.visible ? c.root.position : null), 2.1, "civ_car");
    }
    for (const s of patrolSuvs) {
      collision.addDynamicCircle(() => s.root.position, 2.35, "security_suv");
    }
    collision.addDynamicCircle(() => stationPoliceSuv.root.position, 2.35, "p07_police_suv");
  }

  // Narrow forward bumper braking cone: fwd ∈ [0.5m, 4.5m] AND |lat| < 1.35m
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
      if (Math.hypot(pos.x - ix.x, pos.z - ix.z) < 11.0) return true;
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

    // Subtle P08 emergency bay beacons & P18 OB dish mast blink
    const emPulse = Math.sin(elapsed * 4.5) > 0;
    fireTruck.beaconMat.emissiveIntensity = lampsOn ? (emPulse ? 3.2 : 0.35) : (emPulse ? 1.1 : 0.2);
    ambulance.beaconMat.emissiveIntensity = lampsOn ? (!emPulse ? 3.2 : 0.35) : (!emPulse ? 1.1 : 0.2);
    obVan.mastLedMat.emissiveIntensity = Math.sin(elapsed * 3.6) > 0 ? 3.6 : 0.2;
    obVan.dishPivot.rotation.y = Math.sin(elapsed * 0.18) * 0.18;

    const tBlock = emergencies.getTrafficBlock();

    // Automatic Fan Base Party (every 2–3 in-game days, dry evening 18:30–22:30)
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
    gateGuard.root.rotation.y = Math.PI * 0.82 + Math.sin(elapsed * 0.45) * 0.1;

    // Boom barrier checks if any active moving vehicle is near P06 North Gate (-122, 159.5)
    let vehicleNearGate = false;
    for (const v of allVehicles()) {
      if (v.root.visible && v.mode !== "PARKED" && v.mode !== "RESPAWN_WAIT" && v.root.position.distanceTo(gateCenter) < 15.0) {
        vehicleNearGate = true;
        break;
      }
    }
    const targetBarrier = vehicleNearGate ? 1.36 : 0;
    barrierAngle = THREE.MathUtils.lerp(barrierAngle, targetBarrier, 1 - Math.exp(-4.4 * dt));
    barrierPivot.rotation.z = barrierAngle;
    const barrierOpen = barrierAngle > 0.95;

    // Update 6 Civilian Sedans & SUVs
    for (const car of civCars) {
      if (car.mode === "RESPAWN_WAIT") {
        car.respawnTimer -= dt;
        if (car.respawnTimer <= 0) {
          car.bay = pickEmptyBay(car);
          car.entrySteps = buildEntrySteps(car.bay);
          car.exitSteps = buildExitSteps(car.bay);
          car.bodyMat.color.set(COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)]);
          car.root.position.set(-3.8, 0.04, 495 + Math.random() * 45);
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
      else stepDef = { x: 3.8, z: HIGHWAY_DESPAWN_Z, yaw: 0, reverse: false, waitBarrier: false };

      const effZ =
        tBlock.active &&
        Math.abs(stepDef.z - tBlock.blockedZ) < 2.4 &&
        Math.abs(car.root.position.z - tBlock.blockedZ) < 6.0 &&
        Math.abs(car.root.position.x - tBlock.x) < 18.0
          ? tBlock.openZ
          : stepDef.z;
      const dx = stepDef.x - car.root.position.x;
      const dz = effZ - car.root.position.z;
      const dist = Math.hypot(dx, dz);
      const moveYaw = dist > 0.05 ? Math.atan2(dx, dz) : stepDef.yaw;

      let shouldStop = false;
      if (stepDef.waitBarrier && !barrierOpen && car.root.position.distanceTo(gateCenter) < 12.0) {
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

      const onOpenHighway = car.root.position.z > 245;
      const baseMax = onOpenHighway ? 14.0 : car.maxSpeed;
      const maxSpd = stepDef.reverse ? 2.6 : nearIntersection(car.root.position) ? 3.8 : baseMax;
      const goalSpd = shouldStop ? 0 : Math.min(maxSpd, Math.max(1.2, dist * 1.4));
      car.speed = THREE.MathUtils.lerp(car.speed, goalSpd, 1 - Math.exp(-5.4 * dt));

      if (dist > 0.18 && car.speed > 0.04) {
        if (!stepDef.reverse) car.root.rotation.y = dampAngle(car.root.rotation.y, desiredBodyYaw, 8.5, dt);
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
          if (car.wpIdx === 0 && car.bay) car.bay.occupiedBy = null;
          car.wpIdx++;
          if (car.wpIdx >= car.exitSteps.length) {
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

    // Animate P07 Station Lobby sliding glass doors smoothly
    p07DoorOpen = THREE.MathUtils.lerp(p07DoorOpen, p07DoorTarget, 1 - Math.exp(-5.0 * dt));
    p07DoorL.position.x = -0.76 - p07DoorOpen * 1.15;
    p07DoorR.position.x = 0.76 + p07DoorOpen * 1.15;

    // Helper animating doors & red/blue lightbars cleanly on any security SUV
    const updateSuvLightsAndDoors = (suv, dtStep) => {
      if (suv.frontDoorL) {
        suv.frontDoorLAngle = THREE.MathUtils.lerp(suv.frontDoorLAngle, suv.targetFrontDoorL || 0, 1 - Math.exp(-8.5 * dtStep));
        suv.frontDoorL.rotation.y = suv.frontDoorLAngle;
      }
      if (suv.frontDoorR) {
        suv.frontDoorRAngle = THREE.MathUtils.lerp(suv.frontDoorRAngle, suv.targetFrontDoorR || 0, 1 - Math.exp(-8.5 * dtStep));
        suv.frontDoorR.rotation.y = -suv.frontDoorRAngle;
      }
      if (suv.rearDoorL) {
        suv.rearDoorLAngle = THREE.MathUtils.lerp(suv.rearDoorLAngle, suv.targetRearDoorL || 0, 1 - Math.exp(-8.5 * dtStep));
        suv.rearDoorL.rotation.y = suv.rearDoorLAngle;
      }
      if (suv.rearDoorR) {
        suv.rearDoorRAngle = THREE.MathUtils.lerp(suv.rearDoorRAngle, suv.targetRearDoorR || 0, 1 - Math.exp(-8.5 * dtStep));
        suv.rearDoorR.rotation.y = -suv.rearDoorRAngle;
      }
      if (suv.lightsOn) {
        suv.flashPhase += dtStep * (suv.responding ? 15.0 : 6.2);
        const flashRed = Math.sin(suv.flashPhase) > 0;
        const hiEm = lowVis ? 6.2 : 3.2;
        const loEm = 0.22;
        if (suv.redMatL && suv.blueMatR) {
          suv.redMatL.emissiveIntensity = flashRed ? hiEm : loEm;
          suv.blueMatR.emissiveIntensity = flashRed ? loEm : hiEm;
        }
        if (suv.redGlowMat) suv.redGlowMat.opacity = flashRed ? (lowVis ? 0.56 : 0.16) : 0.02;
        if (suv.blueGlowMat) suv.blueGlowMat.opacity = !flashRed ? (lowVis ? 0.56 : 0.16) : 0.02;
        if (suv.beaconLight) {
          suv.beaconLight.color.set(flashRed ? "#ff2424" : "#1f75ff");
          suv.beaconLight.intensity = lowVis ? 7.8 : 1.35;
        }
      } else {
        if (suv.redMatL && suv.blueMatR) {
          suv.redMatL.emissiveIntensity = 0.05;
          suv.blueMatR.emissiveIntensity = 0.05;
        }
        if (suv.redGlowMat) suv.redGlowMat.opacity = 0;
        if (suv.blueGlowMat) suv.blueGlowMat.opacity = 0;
        if (suv.beaconLight) suv.beaconLight.intensity = 0;
      }
    };

    // Update ambient campus patrol SUVs (strictly background patrol — P07 stationPoliceSuv handles arrests & accidents!)
    for (const suv of patrolSuvs) {
      updateSuvLightsAndDoors(suv, dt);
      if (suv.pauseTimer > 0) {
        suv.pauseTimer -= dt;
        suv.speed = THREE.MathUtils.lerp(suv.speed, 0, 1 - Math.exp(-6 * dt));
        continue;
      }
      const targetPos = patrolStops[suv.stopIdx].pos;
      const effSuvZ =
        tBlock.active &&
        Math.abs(targetPos.z - tBlock.blockedZ) < 3.0 &&
        Math.abs(suv.root.position.z - tBlock.blockedZ) < 6.0 &&
        Math.abs(suv.root.position.x - tBlock.x) < 18.0
          ? tBlock.openZ
          : targetPos.z;
      const dx = targetPos.x - suv.root.position.x;
      const dz = effSuvZ - suv.root.position.z;
      const dist = Math.hypot(dx, dz);
      const desiredYaw = dist > 0.05 ? Math.atan2(dx, dz) : suv.root.rotation.y;

      let braking = false;
      if (isOtherVehicleAhead(suv, desiredYaw, 10.2)) braking = true;
      if (isPedestrianBlockingBumper(suv.root.position, desiredYaw, playerState, suv.halfLen)) braking = true;
      for (const f of fans) {
        if (f.inPoliceCar || f.insideStation) continue;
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
      const topSpd = nearIntersection(suv.root.position) ? 4.0 : 7.4;
      const goalSpd = braking ? 0 : Math.min(topSpd, Math.max(1.6, dist * 1.35));
      suv.speed = THREE.MathUtils.lerp(suv.speed, goalSpd, 1 - Math.exp(-4.8 * dt));
      if (dist > 0.35 && suv.speed > 0.04) {
        suv.root.rotation.y = dampAngle(suv.root.rotation.y, desiredYaw, 6.2, dt);
        const step = Math.min(dist, suv.speed * dt);
        suv.root.position.x += Math.sin(suv.root.rotation.y) * step;
        suv.root.position.z += Math.cos(suv.root.rotation.y) * step;
        for (const w of suv.wheels) w.rotation.x += step * 2.7;
      } else if (dist <= 1.2) {
        const st = patrolStops[suv.stopIdx];
        if (st.pause > 0) suv.pauseTimer = st.pause;
        suv.stopIdx = (suv.stopIdx + 1) % patrolStops.length;
      }
    }

    // Update dedicated P07 Police SUV lights & doors every frame (even when parked or driven by emergencies.js!)
    updateSuvLightsAndDoors(stationPoliceSuv, dt);

    // Helper stepping stationPoliceSuv along a road route (supports reverse parking into P07 bay!)
    const stepStationSuvRoute = (speed) => {
      if (argState.routeIdx >= argState.route.length) return true;
      const wp = argState.route[argState.routeIdx];
      const dx = wp.x - stationPoliceSuv.root.position.x;
      const dz = wp.z - stationPoliceSuv.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.48) {
        if (wp.reverse && wp.targetYaw !== undefined) stationPoliceSuv.root.rotation.y = wp.targetYaw;
        argState.routeIdx++;
        return argState.routeIdx >= argState.route.length;
      }
      const moveYaw = Math.atan2(dx, dz);
      const bodyYaw = wp.reverse ? (wp.targetYaw ?? Math.atan2(-dx, -dz)) : moveYaw;
      const yawErr = Math.abs(angleDiff(stationPoliceSuv.root.rotation.y, bodyYaw));
      if (!wp.reverse && yawErr > 0.32 && dist > 0.8) {
        stationPoliceSuv.speed = THREE.MathUtils.lerp(stationPoliceSuv.speed, 0, 1 - Math.exp(-7 * dt));
        stationPoliceSuv.root.rotation.y = dampAngle(stationPoliceSuv.root.rotation.y, bodyYaw, 6.2, dt);
        return false;
      }
      stationPoliceSuv.root.rotation.y = dampAngle(stationPoliceSuv.root.rotation.y, bodyYaw, 6.4, dt);
      const effSpd = wp.reverse ? Math.min(speed, 3.2) : speed;
      stationPoliceSuv.speed = effSpd;
      const step = Math.min(dist, effSpd * dt);
      stationPoliceSuv.root.position.x += Math.sin(moveYaw) * step;
      stationPoliceSuv.root.position.z += Math.cos(moveYaw) * step;
      const dirSign = wp.reverse ? -1 : 1;
      for (const w of stationPoliceSuv.wheels) w.rotation.x += dirSign * step * 2.7;
      return false;
    };

    // Strict P07 Police SUV Fan Plaza Arrest Pipeline
    if (!argState.active) {
      argState.timerUntilNext -= dt;
      if (argState.timerUntilNext <= 0) {
        if (isPoliceBusy() || emergencies.isActive()) {
          // Defer cleanly — never conflict with an active accident
          argState.timerUntilNext = 5.0;
        } else {
          claimPolice("ARREST");
          argState.active = true;
          argState.phase = "DISPATCH_TO_SCENE";
          argState.phaseTimer = 0;
          argState.suspectInCar = false;
          argState.toggleSide = !argState.toggleSide;
          const sx = argState.toggleSide ? 11.5 : -11.5;
          argState.scenePos.set(sx, 0.04, 114.0);
          argState.parkPos.set(sx, 0.04, 136.2);
          // In Three.js (+Y up), local +X (+1) is LEFT of heading (+Z) and faces Plaza (-Z) when heading East (+X)
          argState.rearDoorSide = sx >= 0 ? 1 : -1;

          fans[argState.pair[0]].arguing = true;
          fans[argState.pair[0]].inPoliceCar = false;
          fans[argState.pair[0]].insideStation = false;
          fans[argState.pair[0]].escorted = false;
          fans[argState.pair[0]].target.set(sx - 0.9, 0.04, 114.0);
          fans[argState.pair[1]].arguing = true;
          fans[argState.pair[1]].target.set(sx + 0.9, 0.04, 114.0);

          // Route from P07 Bay -> South Main Ave -> Main Concourse Curb
          argState.route = [
            { x: -3.8, z: P07_SUV_BAY.z, reverse: false },
            { x: -3.8, z: 136.2, reverse: false },
            { x: sx, z: 136.2, reverse: false },
          ];
          argState.routeIdx = 0;
          stationPoliceSuv.lightsOn = true;
          stationPoliceSuv.speed = 0;
          playerState?.onWorldEvent?.("Security alert near Fan Plaza — Police SUV dispatched from P07");
          console.log(`[KTFC Police] ARREST dispatched Police SUV from P07 | scene=(${sx},114) | park=(${sx},136.2) | suspectInCar=false`);
        }
      }
    } else if (policeOwner === "ARREST") {
      const suspect = fans[argState.pair[0]];
      const otherFan = fans[argState.pair[1]];

      if (argState.phase === "DISPATCH_TO_SCENE") {
        if (playerState) {
          const dSuv = Math.hypot(playerState.x - stationPoliceSuv.root.position.x, playerState.z - stationPoliceSuv.root.position.z);
          playerState.onSiren?.(dSuv);
        }
        const arrived = stepStationSuvRoute(10.2);
        if (arrived) {
          stationPoliceSuv.speed = 0;
          argState.phase = "OFFICERS_EXIT";
          argState.phaseTimer = 0.95;
          stationPoliceSuv.targetFrontDoorL = 1.05;
          stationPoliceSuv.targetFrontDoorR = 1.05;
          for (let oi = 0; oi < 2; oi++) {
            const side = oi === 0 ? -1 : 1;
            const door = getStationSuvDoorWorld(side, 0.45, 1.56);
            argOfficers[oi].root.position.set(door.x, 0.04, door.z);
            argOfficers[oi].root.rotation.y = Math.atan2(argState.scenePos.x - door.x, argState.scenePos.z - door.z);
            argOfficers[oi].root.visible = true;
          }
          argState.officersBoarded = [false, false];
          console.log("[KTFC Police] ARREST SUV arrived — 2 officers exiting front doors");
        }
      } else if (argState.phase === "OFFICERS_EXIT") {
        stationPoliceSuv.speed = 0;
        argState.phaseTimer -= dt;
        if (argState.phaseTimer <= 0.3) {
          stationPoliceSuv.targetFrontDoorL = 0;
          stationPoliceSuv.targetFrontDoorR = 0;
        }
        if (argState.phaseTimer <= 0) {
          argState.phase = "APPROACH_FIGHT";
          argState.phaseTimer = 4.6;
        }
      } else if (argState.phase === "APPROACH_FIGHT") {
        let allClose = true;
        for (let oi = 0; oi < 2; oi++) {
          const off = argOfficers[oi];
          const gx = argState.scenePos.x + (oi === 0 ? -0.52 : 0.52);
          const gz = argState.scenePos.z + 1.25;
          const odx = gx - off.root.position.x;
          const odz = gz - off.root.position.z;
          const od = Math.hypot(odx, odz);
          if (od > 0.35) {
            allClose = false;
            const yaw = Math.atan2(odx, odz);
            off.root.rotation.y = dampAngle(off.root.rotation.y, yaw, 7, dt);
            const step = Math.min(od, 4.4 * dt);
            off.root.position.x += Math.sin(yaw) * step;
            off.root.position.z += Math.cos(yaw) * step;
            const sw = Math.sin(elapsed * 9.5 + oi) * 0.46;
            off.legL.rotation.x = sw; off.legR.rotation.x = -sw;
            off.armL.rotation.x = -sw * 0.55; off.armR.rotation.x = sw * 0.55;
          } else {
            off.root.rotation.y = dampAngle(off.root.rotation.y, Math.PI, 8, dt);
            off.legL.rotation.x = 0; off.legR.rotation.x = 0;
            off.armL.rotation.x = -1.05 + Math.sin(elapsed * 4.5 + oi) * 0.16;
            off.armR.rotation.x = -1.05 + Math.cos(elapsed * 4.5 + oi) * 0.16;
          }
        }
        if (allClose) {
          argState.phaseTimer -= dt;
          if (argState.phaseTimer <= 0) {
            alertSprite.visible = false;
            otherFan.arguing = false;
            otherFan.target = pickPointInZone(otherFan.homeZone);
            suspect.arguing = false;
            suspect.escorted = true;
            argState.phase = "ESCORT_TO_SUV";
            console.log("[KTFC Police] Suspect detained — escorting directly to Police SUV rear door");
          }
        }
      } else if (argState.phase === "ESCORT_TO_SUV") {
        // Both officers escort suspect directly to the Police SUV's rear door facing the plaza
        const rearDoor = getStationSuvDoorWorld(argState.rearDoorSide, -0.58, 1.65);
        const sdx = rearDoor.x - suspect.root.position.x;
        const sdz = rearDoor.z - suspect.root.position.z;
        const sDist = Math.hypot(sdx, sdz);
        if (sDist > 0.35) {
          const syaw = Math.atan2(sdx, sdz);
          suspect.root.rotation.y = dampAngle(suspect.root.rotation.y, syaw, 7, dt);
          const step = Math.min(sDist, 2.35 * dt);
          suspect.root.position.x += Math.sin(syaw) * step;
          suspect.root.position.z += Math.cos(syaw) * step;
          const sw = Math.sin(elapsed * 6.4) * 0.4;
          suspect.legL.rotation.x = sw; suspect.legR.rotation.x = -sw;
          suspect.armL.rotation.x = 0.28; suspect.armR.rotation.x = 0.28; // Held calmly behind back
        } else {
          // Arrived at rear door — swing rear door open so suspect visibly steps inside!
          if (argState.rearDoorSide < 0) stationPoliceSuv.targetRearDoorL = 1.15;
          else stationPoliceSuv.targetRearDoorR = 1.15;
          argState.phase = "LOAD_SUSPECT";
          argState.phaseTimer = 1.15;
          console.log("[KTFC Police] Rear door opened — loading suspect INSIDE Police SUV cabin");
        }
        // Officers flank suspect all the way to the SUV door
        for (let oi = 0; oi < 2; oi++) {
          const off = argOfficers[oi];
          const gx = suspect.root.position.x + (oi === 0 ? -0.92 : 0.92);
          const gz = suspect.root.position.z + 0.15;
          const odx = gx - off.root.position.x;
          const odz = gz - off.root.position.z;
          const od = Math.hypot(odx, odz);
          if (od > 0.24) {
            const oyaw = Math.atan2(odx, odz);
            off.root.rotation.y = dampAngle(off.root.rotation.y, oyaw, 7, dt);
            const step = Math.min(od, 2.8 * dt);
            off.root.position.x += Math.sin(oyaw) * step;
            off.root.position.z += Math.cos(oyaw) * step;
            const sw = Math.sin(elapsed * 6.8 + oi) * 0.4;
            off.legL.rotation.x = sw; off.legR.rotation.x = -sw;
            off.armL.rotation.x = -sw * 0.4; off.armR.rotation.x = sw * 0.4;
          } else {
            off.legL.rotation.x = 0; off.legR.rotation.x = 0;
          }
        }
      } else if (argState.phase === "LOAD_SUSPECT") {
        argState.phaseTimer -= dt;
        // Wait for door to open, step suspect into the cabin, then re-parent onto SUV rearSeatAnchor!
        if (argState.phaseTimer <= 0.7 && !argState.suspectInCar) {
          argState.suspectInCar = true;
          suspect.inPoliceCar = true;
          suspect.escorted = false;
          stationPoliceSuv.rearSeatAnchor.add(suspect.root);
          suspect.root.position.set(0, -0.22, 0);
          suspect.root.rotation.set(0, 0, 0);
          suspect.legL.rotation.x = -1.42;
          suspect.legR.rotation.x = -1.42;
          suspect.armL.rotation.x = -0.68;
          suspect.armR.rotation.x = -0.68;
          suspect.root.visible = true; // Visibly seated INSIDE cabin through tinted glass!
          console.log("[KTFC Police] suspectInCar=true — suspect seated INSIDE Police SUV rear cabin");
        }
        if (argState.phaseTimer <= 0.25) {
          stationPoliceSuv.targetRearDoorL = 0;
          stationPoliceSuv.targetRearDoorR = 0;
        }
        if (argState.phaseTimer <= 0) {
          argState.phase = "BOARD_OFFICERS";
          argState.doorTimer = 0;
        }
      } else if (argState.phase === "BOARD_OFFICERS") {
        let allIn = true;
        for (let oi = 0; oi < 2; oi++) {
          if (argState.officersBoarded[oi]) continue;
          allIn = false;
          const side = oi === 0 ? -1 : 1;
          const door = getStationSuvDoorWorld(side, 0.45, 1.54);
          const off = argOfficers[oi];
          const dx = door.x - off.root.position.x;
          const dz = door.z - off.root.position.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.34) {
            const yaw = Math.atan2(dx, dz);
            off.root.rotation.y = dampAngle(off.root.rotation.y, yaw, 7, dt);
            const step = Math.min(d, 2.7 * dt);
            off.root.position.x += Math.sin(yaw) * step;
            off.root.position.z += Math.cos(yaw) * step;
            const sw = Math.sin(elapsed * 7.2 + oi) * 0.42;
            off.legL.rotation.x = sw; off.legR.rotation.x = -sw;
            off.armL.rotation.x = -sw * 0.4; off.armR.rotation.x = sw * 0.4;
          } else {
            if (side < 0) stationPoliceSuv.targetFrontDoorL = 1.05;
            else stationPoliceSuv.targetFrontDoorR = 1.05;
            off.root.visible = false;
            argState.officersBoarded[oi] = true;
            argState.doorTimer = 0.72;
          }
        }
        if (allIn) {
          argState.doorTimer -= dt;
          if (argState.doorTimer <= 0.28) {
            stationPoliceSuv.targetFrontDoorL = 0;
            stationPoliceSuv.targetFrontDoorR = 0;
          }
          if (argState.doorTimer <= 0) {
            // ONLY NOW (suspect inside cabin + officers boarded + doors shut) does the SUV drive to P07!
            argState.route = [
              { x: 3.8, z: 136.2, reverse: false },
              { x: 3.8, z: P07_SUV_BAY.z, reverse: false },
              { x: -10.5, z: P07_SUV_BAY.z, reverse: false },
              { x: P07_SUV_BAY.x, z: P07_SUV_BAY.z, reverse: true, targetYaw: P07_SUV_BAY.yaw },
            ];
            argState.routeIdx = 0;
            argState.phase = "DRIVE_TO_P07";
            playerState?.onWorldEvent?.("Suspect inside Police SUV — transporting to P07 Police Station");
            console.log("[KTFC Police] Driving suspect inside Police SUV back to P07 | suspectInCar=true");
          }
        }
      } else if (argState.phase === "DRIVE_TO_P07") {
        if (playerState) {
          const dSuv = Math.hypot(playerState.x - stationPoliceSuv.root.position.x, playerState.z - stationPoliceSuv.root.position.z);
          playerState.onSiren?.(dSuv);
        }
        const parked = stepStationSuvRoute(8.8);
        if (parked) {
          // Parked cleanly inside exact P07 bay — turn OFF lights!
          stationPoliceSuv.root.position.set(P07_SUV_BAY.x, 0.04, P07_SUV_BAY.z);
          stationPoliceSuv.root.rotation.y = P07_SUV_BAY.yaw;
          stationPoliceSuv.speed = 0;
          stationPoliceSuv.lightsOn = false;
          stationPoliceSuv.targetFrontDoorL = 1.05;
          stationPoliceSuv.targetFrontDoorR = 1.05;
          for (let oi = 0; oi < 2; oi++) {
            const side = oi === 0 ? -1 : 1;
            const door = getStationSuvDoorWorld(side, 0.45, 1.56);
            argOfficers[oi].root.position.set(door.x, 0.04, door.z);
            argOfficers[oi].root.rotation.y = -Math.PI / 2;
            argOfficers[oi].root.visible = true;
          }
          argState.phase = "PARKED_UNLOAD_OFFICERS";
          argState.phaseTimer = 1.1;
          console.log("[KTFC Police] Parked at P07 bay | lights=OFF | officers exiting to unload suspect");
        }
      } else if (argState.phase === "PARKED_UNLOAD_OFFICERS") {
        argState.phaseTimer -= dt;
        if (argState.phaseTimer <= 0.35) {
          stationPoliceSuv.targetFrontDoorL = 0;
          stationPoliceSuv.targetFrontDoorR = 0;
        }
        // Officers walk along SUV side to rear-left door (-1)
        const rearDoor = getStationSuvDoorWorld(-1, -0.58, 1.65);
        for (let oi = 0; oi < 2; oi++) {
          const off = argOfficers[oi];
          const gx = rearDoor.x + (oi === 0 ? -0.5 : 0.65);
          const gz = rearDoor.z + (oi === 0 ? -0.35 : -0.8);
          const dx = gx - off.root.position.x;
          const dz = gz - off.root.position.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.25) {
            const yaw = Math.atan2(dx, dz);
            off.root.rotation.y = dampAngle(off.root.rotation.y, yaw, 7, dt);
            const step = Math.min(d, 2.5 * dt);
            off.root.position.x += Math.sin(yaw) * step;
            off.root.position.z += Math.cos(yaw) * step;
          }
        }
        if (argState.phaseTimer <= 0) {
          stationPoliceSuv.targetRearDoorL = 1.15;
          argState.phase = "UNLOAD_SUSPECT";
          argState.phaseTimer = 1.05;
        }
      } else if (argState.phase === "UNLOAD_SUSPECT") {
        argState.phaseTimer -= dt;
        if (argState.phaseTimer <= 0.65 && argState.suspectInCar) {
          // Physically detach suspect from SUV cabin back to street level outside rear door!
          const rearDoor = getStationSuvDoorWorld(-1, -0.58, 1.68);
          group.add(suspect.root);
          suspect.root.position.set(rearDoor.x, 0.04, rearDoor.z);
          suspect.root.rotation.set(0, -Math.PI / 2, 0);
          suspect.legL.rotation.x = 0;
          suspect.legR.rotation.x = 0;
          suspect.armL.rotation.x = 0.25;
          suspect.armR.rotation.x = 0.25;
          suspect.inPoliceCar = false;
          suspect.escorted = true;
          argState.suspectInCar = false;
          // Open P07 Station Lobby sliding glass door!
          p07DoorTarget = 1.0;
          console.log("[KTFC Police] suspectInCar=false — suspect unloaded at P07, opening Station Lobby door");
        }
        if (argState.phaseTimer <= 0.2) {
          stationPoliceSuv.targetRearDoorL = 0;
        }
        if (argState.phaseTimer <= 0) {
          argState.phase = "ESCORT_INSIDE_STATION";
        }
      } else if (argState.phase === "ESCORT_INSIDE_STATION") {
        p07DoorTarget = 1.0;
        // Guide suspect & both officers through the open sliding doorway straight into P07 lobby
        const goal = suspect.root.position.x > P07_DOOR_OUTSIDE.x + 0.35 ? P07_DOOR_OUTSIDE : P07_LOBBY_INSIDE;
        const dx = goal.x - suspect.root.position.x;
        const dz = goal.z - suspect.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.3) {
          const yaw = Math.atan2(dx, dz);
          suspect.root.rotation.y = dampAngle(suspect.root.rotation.y, yaw, 7, dt);
          const step = Math.min(dist, 2.2 * dt);
          suspect.root.position.x += Math.sin(yaw) * step;
          suspect.root.position.z += Math.cos(yaw) * step;
          const sw = Math.sin(elapsed * 6.0) * 0.4;
          suspect.legL.rotation.x = sw; suspect.legR.rotation.x = -sw;
        } else {
          // Fully inside P07 station lobby — close sliding doors cleanly behind them!
          suspect.root.visible = false;
          suspect.insideStation = true;
          suspect.escorted = false;
          for (const off of argOfficers) off.root.visible = false;
          p07DoorTarget = 0.0;
          argState.phase = "STATION_COOLDOWN";
          argState.phaseTimer = 8.0;
          playerState?.onWorldEvent?.("Suspect escorted inside P07 Police Station — SUV parked, lights off");
          console.log("[KTFC Police] ARREST COMPLETE — suspect & officers inside P07 lobby | SUV parked, lights=OFF");
        }
        for (let oi = 0; oi < 2; oi++) {
          const off = argOfficers[oi];
          const gx = suspect.root.position.x + 0.35;
          const gz = suspect.root.position.z + (oi === 0 ? -0.95 : 0.95);
          const odx = gx - off.root.position.x;
          const odz = gz - off.root.position.z;
          const od = Math.hypot(odx, odz);
          if (od > 0.24) {
            const oyaw = Math.atan2(odx, odz);
            off.root.rotation.y = dampAngle(off.root.rotation.y, oyaw, 7, dt);
            const step = Math.min(od, 2.5 * dt);
            off.root.position.x += Math.sin(oyaw) * step;
            off.root.position.z += Math.cos(oyaw) * step;
            const sw = Math.sin(elapsed * 6.4 + oi) * 0.38;
            off.legL.rotation.x = sw; off.legR.rotation.x = -sw;
          }
        }
      } else if (argState.phase === "STATION_COOLDOWN") {
        p07DoorTarget = 0.0;
        argState.phaseTimer -= dt;
        if (argState.phaseTimer <= 0) {
          // Release suspect back onto P07 front walkway to resume normal campus life cleanly
          suspect.root.position.set(P07_DOOR_OUTSIDE.x + 1.4, 0.04, P07_DOOR_OUTSIDE.z + 2.8);
          suspect.root.visible = true;
          suspect.insideStation = false;
          suspect.inPoliceCar = false;
          suspect.escorted = false;
          suspect.target = pickPointInZone(suspect.homeZone);
          argState.active = false;
          argState.phase = "IDLE";
          argState.timerUntilNext = 120 + Math.random() * 45;
          releasePolice("ARREST");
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

    // Update 20 Campus-Wide Fan NPCs (rain shelter, umbrellas, party crowd, emote reactions)
    const isRainingNow = sim.currentRain > 0.14 || sim.weather.isRain;
    const playerEmote = playerState?.emote || null;
    for (let i = 0; i < fans.length; i++) {
      const f = fans[i];

      // Smoothly deploy/fold umbrellas on road/sidewalk-walking NPCs during rain
      if (f.umbrella) {
        const wantUmb = isRainingNow ? 1.0 : 0.001;
        f.umbrellaScale = THREE.MathUtils.lerp(f.umbrellaScale, wantUmb, 1 - Math.exp(-5.0 * dt));
        f.umbrella.scale.setScalar(f.umbrellaScale);
        f.umbrella.visible = f.umbrellaScale > 0.04;
      }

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
          f.armL.rotation.z = 0; f.armR.rotation.z = 0;
        } else {
          const pIdx = argState.pair[0] === i ? argState.pair[1] : argState.pair[0];
          const partner = fans[pIdx];
          const ang = Math.atan2(partner.root.position.x - f.root.position.x, partner.root.position.z - f.root.position.z);
          f.root.rotation.y = dampAngle(f.root.rotation.y, ang, 8, dt);
          f.root.position.y = 0.04 + Math.max(0, Math.sin(elapsed * 9.5 + i * 1.9)) * 0.05;
          f.legL.rotation.x = 0; f.legR.rotation.x = 0;
          f.armL.rotation.x = -1.35 + Math.sin(elapsed * 12.5 + i) * 0.55;
          f.armR.rotation.x = -1.25 + Math.cos(elapsed * 14.5 + i) * 0.58;
          f.armL.rotation.z = 0.22; f.armR.rotation.z = -0.22;
          alertSprite.visible = true;
          alertSprite.position.set(
            (fans[argState.pair[0]].root.position.x + fans[argState.pair[1]].root.position.x) * 0.5,
            2.38 + Math.sin(elapsed * 5.5) * 0.1,
            (fans[argState.pair[0]].root.position.z + fans[argState.pair[1]].root.position.z) * 0.5,
          );
        }
        continue;
      }

      if (f.inPoliceCar || f.insideStation || f.escorted) {
        continue;
      }

      // Nearby NPC Emote Reaction (within 10m of TUSKERS 10 performing Wave / Clap / Celebrate)
      if (playerEmote && playerState) {
        const pdx = playerState.x - f.root.position.x;
        const pdz = playerState.z - f.root.position.z;
        if (Math.hypot(pdx, pdz) <= 10.0) {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.atan2(pdx, pdz), 8, dt);
          f.legL.rotation.x *= 0.82;
          f.legR.rotation.x *= 0.82;
          const ak = 1 - Math.exp(-12 * dt);
          if (playerEmote === "wave") {
            f.armR.rotation.x = THREE.MathUtils.lerp(f.armR.rotation.x, -2.4, ak);
            f.armR.rotation.z = THREE.MathUtils.lerp(f.armR.rotation.z, -0.35 + Math.sin(elapsed * 10 + f.phase) * 0.4, ak);
            f.armL.rotation.x = THREE.MathUtils.lerp(f.armL.rotation.x, -0.1, ak);
            f.armL.rotation.z = THREE.MathUtils.lerp(f.armL.rotation.z, 0.08, ak);
            f.root.position.y = 0.04;
          } else if (playerEmote === "clap") {
            const cw = Math.abs(Math.sin(elapsed * 13 + f.phase));
            f.armL.rotation.x = THREE.MathUtils.lerp(f.armL.rotation.x, -1.25, ak);
            f.armR.rotation.x = THREE.MathUtils.lerp(f.armR.rotation.x, -1.25, ak);
            f.armL.rotation.z = THREE.MathUtils.lerp(f.armL.rotation.z, -0.46 + cw * 0.34, ak);
            f.armR.rotation.z = THREE.MathUtils.lerp(f.armR.rotation.z, 0.46 - cw * 0.34, ak);
            f.root.position.y = 0.04;
          } else if (playerEmote === "celebrate") {
            f.armL.rotation.x = THREE.MathUtils.lerp(f.armL.rotation.x, -2.65 + Math.sin(elapsed * 9 + f.phase) * 0.2, ak);
            f.armR.rotation.x = THREE.MathUtils.lerp(f.armR.rotation.x, -2.65 + Math.cos(elapsed * 9 + f.phase) * 0.2, ak);
            f.armL.rotation.z = THREE.MathUtils.lerp(f.armL.rotation.z, 0.32, ak);
            f.armR.rotation.z = THREE.MathUtils.lerp(f.armR.rotation.z, -0.32, ak);
            f.root.position.y = 0.04 + Math.max(0, Math.sin(elapsed * 7.5 + f.phase)) * 0.14;
          }
          continue;
        }
      }

      // During rain, P02 Fan Plaza NPCs take cover under the East-edge sheet canopy shelter
      if (isRainingNow && f.isPlazaFan) {
        const dx = f.shelterTarget.x - f.root.position.x;
        const dz = f.shelterTarget.z - f.root.position.z;
        const dist = Math.hypot(dx, dz);
        f.root.position.y = 0.04;
        if (dist > 0.45) {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.atan2(dx, dz), 6, dt);
          const step = Math.min(dist, 2.25 * dt);
          let nx = f.root.position.x + Math.sin(f.root.rotation.y) * step;
          let nz = f.root.position.z + Math.cos(f.root.rotation.y) * step;
          if (collision) {
            const res = collision.resolveCircle(nx, nz, 0.42, f.root.position);
            nx = res.x; nz = res.z;
          }
          f.root.position.x = nx;
          f.root.position.z = nz;
          const swing = Math.sin(elapsed * 6.8 + f.phase) * 0.45;
          f.legL.rotation.x = swing; f.legR.rotation.x = -swing;
          f.armL.rotation.x = -swing * 0.65; f.armR.rotation.x = swing * 0.65;
          f.armL.rotation.z = 0; f.armR.rotation.z = 0;
        } else {
          f.root.rotation.y = dampAngle(f.root.rotation.y, -Math.PI / 2, 4, dt);
          f.legL.rotation.x *= 0.85; f.legR.rotation.x *= 0.85;
          f.armL.rotation.x *= 0.85; f.armR.rotation.x *= 0.85;
          f.armL.rotation.z *= 0.85; f.armR.rotation.z *= 0.85;
        }
        continue;
      }

      // Dry Fan Party gathering near LED Stage (expanded crowd!)
      if (partyState.active && f.isPlazaFan && (i <= 2 || i >= 12)) {
        const partyIdx = i <= 2 ? i : i - 9;
        const row = Math.floor(partyIdx / 4);
        const col = partyIdx % 4;
        const cheerX = -7.5 + col * 5.0 + (row % 2) * 1.4;
        const cheerZ = 85.2 + row * 3.0;
        const dx = cheerX - f.root.position.x;
        const dz = cheerZ - f.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.5) {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.atan2(dx, dz), 6, dt);
          const step = Math.min(dist, 2.4 * dt);
          f.root.position.x += Math.sin(f.root.rotation.y) * step;
          f.root.position.z += Math.cos(f.root.rotation.y) * step;
          const swing = Math.sin(elapsed * 7 + f.phase) * 0.44;
          f.legL.rotation.x = swing; f.legR.rotation.x = -swing;
          f.armL.rotation.z = 0; f.armR.rotation.z = 0;
        } else {
          f.root.rotation.y = dampAngle(f.root.rotation.y, Math.PI, 6, dt);
          f.root.position.y = 0.04 + Math.max(0, Math.sin(elapsed * 6.5 + i * 1.4)) * 0.14;
          f.legL.rotation.x = 0; f.legR.rotation.x = 0;
          f.armL.rotation.x = -2.45 + Math.sin(elapsed * 9 + i) * 0.25;
          f.armR.rotation.x = -2.45 + Math.cos(elapsed * 9 + i) * 0.25;
          f.armL.rotation.z = 0.2; f.armR.rotation.z = -0.2;
        }
        continue;
      }
      f.root.position.y = 0.04;

      if (f.waitTimer > 0) {
        f.waitTimer -= dt;
        f.legL.rotation.x *= 0.85; f.legR.rotation.x *= 0.85;
        f.armL.rotation.x *= 0.85; f.armR.rotation.x *= 0.85;
        f.armL.rotation.z *= 0.85; f.armR.rotation.z *= 0.85;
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
        f.armL.rotation.z = 0; f.armR.rotation.z = 0;
      } else {
        f.target = pickPointInZone(f.homeZone);
        f.waitTimer = 1.6 + Math.random() * 3.4;
      }
    }

    // Update Multi-Person Media Crews (event-reactive cameras within 45m)
    const activeEvents = [];
    if (argState.active) activeEvents.push({ x: argState.scenePos.x, z: argState.scenePos.z });
    if (partyState.active) activeEvents.push({ x: 0, z: 76 });
    for (const suv of patrolSuvs) {
      if (suv.responding || suv.speed > 0.5) activeEvents.push({ x: suv.root.position.x, z: suv.root.position.z });
    }
    for (const c of civCars) {
      if (c.root.visible && (c.mode === "APPROACH" || c.mode === "EXIT_BAY") && c.root.position.z < 245) {
        activeEvents.push({ x: c.root.position.x, z: c.root.position.z });
      }
    }

    const recPulse = Math.sin(elapsed * 6.0) > 0 ? 3.4 : 0.12;
    for (const m of mediaPeople) {
      if (m.role === "cameraman") {
        if (m.recMat) m.recMat.emissiveIntensity = recPulse;
        let targetYaw = m.baseYaw + Math.sin(elapsed * 0.45 + m.phase) * 0.08;
        let nearestD = 45;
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

    // Update Main Concourse Road Accidents & Emergency Response (Fire, Ambulance, Police Traffic Officer)
    emergencies.update(dt, elapsed, {
      playerPos: playerState,
      onWorldEvent: playerState?.onWorldEvent,
      onCrash: playerState?.onCrash,
      onSiren: playerState?.onSiren,
      isLow: Boolean(sim.isLow),
    });
  };

  const getPatrolMarkers = () => [
    ...patrolSuvs.map((s) => ({
      x: s.root.position.x,
      z: s.root.position.z,
      responding: false,
    })),
    {
      x: stationPoliceSuv.root.position.x,
      z: stationPoliceSuv.root.position.z,
      responding: stationPoliceSuv.lightsOn,
    },
  ];

  const getPoliceDebugState = () => ({
    owner: policeOwner,
    arrestPhase: argState.phase,
    suspectInCar: argState.suspectInCar,
    lightsOn: stationPoliceSuv.lightsOn,
    suvPos: {
      x: Number(stationPoliceSuv.root.position.x.toFixed(2)),
      z: Number(stationPoliceSuv.root.position.z.toFixed(2)),
    },
    accident: emergencies.getState(),
  });

  return {
    blockedAt,
    photoWallPos,
    shelterBounds: SHELTER_BOUNDS,
    securityNightLights,
    signEmissiveMats,
    isPartyActive: () => partyState.active,
    getPatrolMarkers,
    getPoliceDebugState,
    update,
  };
}
