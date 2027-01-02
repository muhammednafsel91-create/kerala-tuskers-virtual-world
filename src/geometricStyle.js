import * as THREE from "three";

/**
 * Shared Stylized Geometric / Clean Mid-Poly Asset Factory for "NAMUKKORU CLUB! · Kerala Tuskers FC".
 * Enforces cohesive faceted/beveled proportions, varied PBR roughness/metalness, and zero bare box limbs.
 */

// Reusable beveled torso profile (athletic V-taper waist -> broad angled shoulders)
let _torsoGeo = null;
let _bevelShoeGeo = null;
let _bevelSoleGeo = null;
let _bevelPlanterCache = new Map();
let _haloTex = null;

export function getBeveledTorsoGeometry() {
  if (_torsoGeo) return _torsoGeo;
  const s = new THREE.Shape();
  s.moveTo(-0.138, -0.22);
  s.lineTo(0.138, -0.22);
  s.lineTo(0.188, 0.16);
  s.lineTo(0.145, 0.23);
  s.lineTo(-0.145, 0.23);
  s.lineTo(-0.188, 0.16);
  s.closePath();
  _torsoGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  _torsoGeo.center();
  _torsoGeo.computeVertexNormals();
  return _torsoGeo;
}

export function getBeveledShoeGeometry() {
  if (_bevelShoeGeo) return _bevelShoeGeo;
  const s = new THREE.Shape();
  s.moveTo(-0.048, -0.11);
  s.lineTo(0.048, -0.11);
  s.lineTo(0.056, 0.04);
  s.lineTo(0.036, 0.11);
  s.lineTo(-0.036, 0.11);
  s.lineTo(-0.056, 0.04);
  s.closePath();
  _bevelShoeGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  _bevelShoeGeo.rotateX(Math.PI / 2);
  _bevelShoeGeo.center();
  _bevelShoeGeo.computeVertexNormals();
  return _bevelShoeGeo;
}

export function getBeveledSoleGeometry() {
  if (_bevelSoleGeo) return _bevelSoleGeo;
  const s = new THREE.Shape();
  s.moveTo(-0.052, -0.116);
  s.lineTo(0.052, -0.116);
  s.lineTo(0.06, 0.042);
  s.lineTo(0.038, 0.116);
  s.lineTo(-0.038, 0.116);
  s.lineTo(-0.06, 0.042);
  s.closePath();
  _bevelSoleGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  _bevelSoleGeo.rotateX(Math.PI / 2);
  _bevelSoleGeo.center();
  _bevelSoleGeo.computeVertexNormals();
  return _bevelSoleGeo;
}

export function getVolumetricHaloTexture() {
  if (_haloTex) return _haloTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, "rgba(255, 240, 188, 0.92)");
    g.addColorStop(0.28, "rgba(255, 218, 128, 0.42)");
    g.addColorStop(0.65, "rgba(255, 196, 98, 0.10)");
    g.addColorStop(1.0, "rgba(255, 190, 90, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  _haloTex = new THREE.CanvasTexture(c);
  _haloTex.colorSpace = THREE.SRGBColorSpace;
  return _haloTex;
}

export function getChamferedRectShape(w, d, ch = 0.36) {
  const hw = w / 2;
  const hd = d / 2;
  const c = Math.min(ch, hw * 0.45, hd * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + c, -hd);
  s.lineTo(hw - c, -hd);
  s.lineTo(hw, -hd + c);
  s.lineTo(hw, hd - c);
  s.lineTo(hw - c, hd);
  s.lineTo(-hw + c, hd);
  s.lineTo(-hw, hd - c);
  s.lineTo(-hw, -hd + c);
  s.closePath();
  return s;
}

export function getBeveledPlanterGeo(w, d, h = 0.44, ch = 0.42) {
  const key = `${w.toFixed(1)}_${d.toFixed(1)}_${h.toFixed(2)}`;
  if (_bevelPlanterCache.has(key)) return _bevelPlanterCache.get(key);
  const geo = new THREE.ExtrudeGeometry(getChamferedRectShape(w, d, ch), {
    depth: h,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.05,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  _bevelPlanterCache.set(key, geo);
  return geo;
}

/**
 * Unified 1.75m Stylized Geometric / Clean Mid-Poly Human Builder.
 * Supports: "player" | "guard" | "medic" | "firefighter" | "footballer" | "coach" | "fan" | "reporter" | "cameraman" | "interviewee"
 * `frontSign`: -1 for Player (faces -Z), +1 for NPCs (faces +Z).
 */
export function createStylizedHuman({
  shirtColor = "#2c6b8e",
  pantsColor = "#1a1d20",
  hairColor = "#181513",
  skinColor = "#a87450",
  shoeColor = "#ecebe4",
  soleColor = "#d4af37",
  vestColor = null,
  umbrellaColor = null,
  jerseyTextures = null,
  role = "fan",
  frontSign = 1,
  seed = 0,
  isSoftwareGl = false,
} = {}) {
  const root = new THREE.Group();
  const isGuard = role === "guard";
  const isMedic = role === "medic";
  const isFire = role === "firefighter";
  const isFootballer = role === "footballer";
  const isCoach = role === "coach";
  const isPlayer = role === "player";

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.58, metalness: 0.02, flatShading: false });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72, metalness: 0.06, flatShading: true });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.78, metalness: 0.04, flatShading: true });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.84, metalness: 0.04, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#14181b", roughness: 0.36, metalness: 0.62, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.24, metalness: 0.84, flatShading: true });
  const reflMat = new THREE.MeshStandardMaterial({
    color: "#f2f5f7", emissive: new THREE.Color("#dbe9f2"), emissiveIntensity: 0.28, roughness: 0.22, metalness: 0.55,
  });
  const shoeMat = new THREE.MeshPhysicalMaterial({ color: shoeColor, roughness: 0.36, clearcoat: 0.35, flatShading: true });
  const soleMat = new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.45, metalness: isPlayer ? 0.55 : 0.12 });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: "#22394a", roughness: 0.08, metalness: 0.85, clearcoat: 0.9, transparent: true, opacity: 0.76,
  });

  // Subtle deterministic build variation across crowd NPCs while keeping Player at exact 1.75m
  if (!isPlayer) {
    const hScale = 0.965 + ((Math.abs(seed * 7.31) % 1) * 0.08);
    const wScale = 0.96 + ((Math.abs(seed * 3.17) % 1) * 0.09);
    root.scale.set(wScale, hScale, wScale);
  }

  // Primary silhouette: beveled athletic V-taper torso
  const torsoGrp = new THREE.Group();
  torsoGrp.position.y = 1.18;
  const torsoMesh = new THREE.Mesh(getBeveledTorsoGeometry(), shirtMat);
  torsoMesh.castShadow = !isSoftwareGl;
  torsoMesh.receiveShadow = true;
  torsoGrp.add(torsoMesh);

  // If official jersey front/back canvas textures provided (Player), mount cleanly flush on chest/back
  if (jerseyTextures) {
    const frontMat = new THREE.MeshStandardMaterial({ map: jerseyTextures.front, roughness: 0.7, metalness: 0.06 });
    const backMat = new THREE.MeshStandardMaterial({ map: jerseyTextures.back, roughness: 0.7, metalness: 0.06 });
    const jPlaneGeo = new THREE.PlaneGeometry(0.32, 0.41);
    const fFace = new THREE.Mesh(jPlaneGeo, frontMat);
    fFace.position.set(0, 0.01, frontSign * 0.106);
    fFace.rotation.y = frontSign < 0 ? Math.PI : 0;
    const bFace = new THREE.Mesh(jPlaneGeo, backMat);
    bFace.position.set(0, 0.01, -frontSign * 0.106);
    bFace.rotation.y = frontSign < 0 ? 0 : Math.PI;
    torsoGrp.add(fFace, bFace);
  }

  // Angled faceted shoulder bridge / deltoid caps (eliminates square box shoulder corners!)
  const shoulderGeo = new THREE.CylinderGeometry(0.068, 0.088, 0.44, 7);
  shoulderGeo.rotateZ(Math.PI / 2);
  const shoulderBridge = new THREE.Mesh(shoulderGeo, shirtMat);
  shoulderBridge.position.set(0, 0.195, 0);
  shoulderBridge.castShadow = !isSoftwareGl;
  torsoGrp.add(shoulderBridge);

  // Crisp gold collar ring for Player / Coach
  if (isPlayer || isCoach) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 6, 10), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.24;
    torsoGrp.add(collar);
  }

  // Role-specific chest gear & reflective stripes
  if (vestColor) {
    const vestMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.188, 0.165, 0.36, 7),
      new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.56, metalness: 0.12, flatShading: true }),
    );
    vestMesh.scale.set(1.08, 1.0, 0.64);
    vestMesh.position.y = 0.0;
    torsoGrp.add(vestMesh);
  }

  if (isGuard) {
    // Angled shoulder epaulets
    for (const sx of [-0.185, 0.185]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.10), goldMat);
      ep.position.set(sx, 0.255, 0);
      ep.rotation.z = sx < 0 ? 0.16 : -0.16;
      torsoGrp.add(ep);
    }
    // Reflective chest badge + metallic belt with buckle & side pouches
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), goldMat);
    badge.scale.set(0.88, 1.15, 0.4);
    badge.position.set(0.095, 0.09, frontSign * 0.112);
    torsoGrp.add(badge);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.174, 0.17, 0.055, 8), darkMat);
    belt.scale.set(1.06, 1, 0.68);
    belt.position.y = -0.22;
    torsoGrp.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.05, 0.028), goldMat);
    buckle.position.set(0, -0.22, frontSign * 0.122);
    torsoGrp.add(buckle);
    for (const sx of [-0.16, 0.16]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.07), darkMat);
      pouch.position.set(sx, -0.22, 0.02);
      torsoGrp.add(pouch);
    }
  }

  if (isMedic || isFire) {
    // Reflective safety stripes across torso
    const stripeMat = isFire
      ? new THREE.MeshStandardMaterial({ color: "#f5c842", emissive: new THREE.Color("#f0a820"), emissiveIntensity: 0.35, roughness: 0.28 })
      : reflMat;
    for (const sy of [-0.08, 0.07]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.178, 0.042, 7), stripeMat);
      band.scale.set(1.08, 1, 0.68);
      band.position.y = sy;
      torsoGrp.add(band);
    }
    // Beveled gear backpack (SCBA tank for firefighter, Med Kit for medic)
    const packMat = isFire
      ? new THREE.MeshStandardMaterial({ color: "#e6b835", roughness: 0.38, metalness: 0.55, flatShading: true })
      : new THREE.MeshStandardMaterial({ color: "#f2f4f2", roughness: 0.42, flatShading: true });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.14), packMat);
    pack.position.set(0, 0.02, -frontSign * 0.165);
    pack.castShadow = !isSoftwareGl;
    torsoGrp.add(pack);
    if (isMedic) {
      const crossMat = new THREE.MeshStandardMaterial({ color: "#d12626", roughness: 0.4 });
      const cv = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.02), crossMat);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.02), crossMat);
      cv.position.set(0, 0.02, -frontSign * 0.24);
      ch.position.set(0, 0.02, -frontSign * 0.24);
      torsoGrp.add(cv, ch);
    }
  }

  root.add(torsoGrp);

  // Tapered pelvis / waist block
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.142, 0.15, 7), pantsMat);
  pelvis.scale.set(1.08, 1.0, 0.72);
  pelvis.position.y = 0.90;
  root.add(pelvis);

  // Clean tapered neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.066, 0.12, 7), skinMat);
  neck.position.y = 1.465;
  root.add(neck);

  // Sculpted Geometric Head (defined jaw + faceted oval cranium + hair/helmet silhouette)
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  root.add(head);

  const cranium = new THREE.Mesh(new THREE.IcosahedronGeometry(0.112, 1), skinMat);
  cranium.scale.set(0.89, 1.06, 0.96);
  cranium.position.y = 0.014;
  cranium.castShadow = !isSoftwareGl;
  head.add(cranium);

  // Defined tapered geometric jawline
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.054, 0.082, 6), skinMat);
  jaw.scale.set(1.05, 1.0, 0.95);
  jaw.position.set(0, -0.064, frontSign * 0.016);
  head.add(jaw);

  // Faceted ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), skinMat);
    ear.scale.set(0.55, 1.15, 0.85);
    ear.position.set(sx * 0.10, 0.002, -frontSign * 0.005);
    head.add(ear);
  }

  // Sculpted eyes, brows, nose & mouth (Player blinks realistically)
  const eyelids = [];
  const scleraMat = new THREE.MeshStandardMaterial({ color: "#f7f6f2", roughness: 0.22 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: "#141110", roughness: 0.12 });
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.01, 0.014), hairMat);
    brow.position.set(sx * 0.036, 0.042, frontSign * 0.098);
    brow.rotation.z = sx * -0.08 * frontSign;
    head.add(brow);

    if (isPlayer) {
      const sclera = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 1), scleraMat);
      sclera.position.set(sx * 0.036, 0.018, frontSign * 0.095);
      sclera.scale.set(1.05, 0.84, 0.48);
      head.add(sclera);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), pupilMat);
      pupil.position.set(sx * 0.036, 0.018, frontSign * 0.104);
      head.add(pupil);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.03, 0.012), skinMat);
      lid.position.set(sx * 0.036, 0.034, frontSign * 0.104);
      lid.scale.y = 0.01;
      head.add(lid);
      eyelids.push(lid);
    } else {
      const eyeDot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.01), pupilMat);
      eyeDot.position.set(sx * 0.035, 0.018, frontSign * 0.098);
      head.add(eyeDot);
    }
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.036, 4), skinMat);
  nose.rotation.x = frontSign * (Math.PI * 0.46);
  nose.position.set(0, -0.004, frontSign * 0.112);
  head.add(nose);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.009, 0.01),
    new THREE.MeshStandardMaterial({ color: "#7a4434", roughness: 0.6 }),
  );
  mouth.position.set(0, -0.045, frontSign * 0.094);
  head.add(mouth);

  // Role-specific headgear / stylized faceted hair variations
  if (isGuard) {
    // Peaked octagonal Police cap + crisp visor brim + gold crest
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.106, 0.078, 8), darkMat);
    crown.position.y = 0.094;
    head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.109, 0.109, 0.024, 8), goldMat);
    band.position.y = 0.064;
    head.add(band);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.116, 0.016, 6, 1, false, 0, Math.PI), darkMat);
    brim.rotation.y = frontSign < 0 ? -Math.PI : 0;
    brim.position.set(0, 0.056, frontSign * 0.032);
    head.add(brim);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), goldMat);
    crest.position.set(0, 0.102, frontSign * 0.118);
    head.add(crest);
  } else if (isFire) {
    // Flared ridge Fire Helmet + reflective visor
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.132, 0.11, 7), new THREE.MeshStandardMaterial({ color: "#c92020", roughness: 0.28, metalness: 0.3, flatShading: true }));
    dome.position.y = 0.088;
    head.add(dome);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.042, 0.21), goldMat);
    ridge.position.set(0, 0.145, 0);
    head.add(ridge);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.036), visorMat);
    visor.position.set(0, 0.032, frontSign * 0.108);
    head.add(visor);
  } else if (isMedic) {
    // Clean white Medical Helmet + translucent visor + red cross emblem
    const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.126, 0), new THREE.MeshStandardMaterial({ color: "#f2f5f2", roughness: 0.32, metalness: 0.18, flatShading: true }));
    dome.scale.set(0.95, 0.72, 1.02);
    dome.position.y = 0.078;
    head.add(dome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.052, 0.03), visorMat);
    visor.position.set(0, 0.044, frontSign * 0.108);
    head.add(visor);
  } else if (isPlayer || (Math.abs(Math.floor(seed * 10)) % 3 === 0 && !isCoach)) {
    // Stylized faceted swept quiff hair
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.118, 1), hairMat);
    cap.scale.set(0.96, 0.78, 1.02);
    cap.position.set(0, 0.068, -frontSign * 0.012);
    head.add(cap);
    const quiff = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.135, 5), hairMat);
    quiff.rotation.x = frontSign * 0.78;
    quiff.rotation.z = -0.18;
    quiff.scale.set(1.22, 0.86, 0.72);
    quiff.position.set(-0.008, 0.124, frontSign * 0.058);
    head.add(quiff);
  } else if (isCoach || Math.abs(Math.floor(seed * 10)) % 3 === 1) {
    // Sporty faceted cap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.116, 0.076, 8), isCoach ? goldMat : darkMat);
    cap.position.y = 0.088;
    head.add(cap);
    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.016, 0.095), isCoach ? darkMat : goldMat);
    peak.position.set(0, 0.056, frontSign * 0.115);
    head.add(peak);
  } else {
    // Clean geometric cropped crown hair
    const hair = new THREE.Mesh(new THREE.DodecahedronGeometry(0.118, 0), hairMat);
    hair.scale.set(0.94, 0.82, 0.98);
    hair.position.set(0, 0.066, -frontSign * 0.01);
    head.add(hair);
  }

  // Tapered articulated arms (sleeve + gold cuff for player + tapered forearm + faceted hand)
  const makeArm = (sx) => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.232, 1.375, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.21, 7), shirtMat);
    upper.position.y = -0.105;
    upper.castShadow = !isSoftwareGl;
    arm.add(upper);
    if (isPlayer) {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 5, 8), goldMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.205;
      arm.add(cuff);
    }
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.22, 6), skinMat);
    lower.position.y = -0.32;
    arm.add(lower);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.068, 0.042), skinMat);
    hand.position.y = -0.455;
    arm.add(hand);
    root.add(arm);
    return arm;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Tapered articulated legs + rounded beveled shoes with contrasting soles (flush at y=0.0!)
  const makeLeg = (sx) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.094, 0.85, 0);
    if (isFootballer) {
      // Athletic shorts + skin knee + shin socks
      const short = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.28, 7), pantsMat);
      short.position.y = -0.14;
      short.castShadow = !isSoftwareGl;
      leg.add(short);
      const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.22, 6), skinMat);
      knee.position.y = -0.38;
      leg.add(knee);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.30, 6), shirtMat);
      sock.position.y = -0.62;
      leg.add(sock);
    } else {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.056, 0.41, 7), pantsMat);
      thigh.position.y = -0.20;
      thigh.castShadow = !isSoftwareGl;
      leg.add(thigh);
      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.39, 7), pantsMat);
      calf.position.y = -0.58;
      calf.castShadow = !isSoftwareGl;
      leg.add(calf);
    }
    const shoe = new THREE.Mesh(getBeveledShoeGeometry(), shoeMat);
    shoe.position.set(0, -0.798, frontSign * 0.048);
    if (frontSign < 0) shoe.rotation.y = Math.PI;
    shoe.castShadow = !isSoftwareGl;
    leg.add(shoe);
    const sole = new THREE.Mesh(getBeveledSoleGeometry(), soleMat);
    sole.position.set(0, -0.838, frontSign * 0.048);
    if (frontSign < 0) sole.rotation.y = Math.PI;
    leg.add(sole);
    root.add(leg);
    return leg;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Role gear: cameraman rig / reporter mic
  let recMat = null;
  if (role === "cameraman") {
    const camRig = new THREE.Group();
    camRig.position.set(0.16, 1.49, 0.12);
    camRig.add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.36), darkMat));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.058, 0.16, 8), darkMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.25);
    camRig.add(lens);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.055, 6), darkMat);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, 0, 0.34);
    camRig.add(hood);
    recMat = new THREE.MeshStandardMaterial({ color: "#ff2a2a", emissive: new THREE.Color("#ff1f1f"), emissiveIntensity: 3.0, roughness: 0.2 });
    const recLed = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), recMat);
    recLed.position.set(-0.06, 0.058, 0.19);
    camRig.add(recLed);
    root.add(camRig);
    armR.rotation.x = -1.02;
    armL.rotation.x = -0.78;
    armL.rotation.z = 0.24;
  } else if (role === "reporter") {
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.22, 6), darkMat);
    mic.rotation.x = Math.PI / 2;
    mic.position.set(0, -0.455, 0.10);
    armR.add(mic);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.058, 0.058), goldMat);
    flag.position.set(0, -0.455, 0.16);
    armR.add(flag);
    const micHead = new THREE.Mesh(new THREE.IcosahedronGeometry(0.032, 0), darkMat);
    micHead.position.set(0, -0.455, 0.23);
    armR.add(micHead);
    armR.rotation.x = -1.0;
    armL.rotation.x = -0.35;
  }

  let umbrella = null;
  if (umbrellaColor) {
    umbrella = new THREE.Group();
    umbrella.position.set(0.18, 1.38, 0.08);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.88, 6), darkMat);
    shaft.position.y = 0.44;
    umbrella.add(shaft);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.42, metalness: 0.12, flatShading: true }),
    );
    canopy.position.y = 0.86;
    canopy.castShadow = !isSoftwareGl;
    umbrella.add(canopy);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.07, 6), goldMat);
    tip.position.y = 0.99;
    umbrella.add(tip);
    umbrella.scale.setScalar(0.001);
    umbrella.visible = false;
    root.add(umbrella);
  }

  return { root, torso: torsoGrp, armL, armR, legL, legR, head, eyelids, recMat, role, umbrella };
}

/**
 * Stylized Multi-Tier Geometric Fountain with reflective water, gold crown fins,
 * expanding low-poly water rings, and instanced droplet arcs.
 */
export function createGeometricFountain(parent, { x, z, concreteMat, darkMetalMat, goldMat, isSoftwareGl = false }) {
  const grp = new THREE.Group();
  grp.name = "KTFC_GeometricFountain";
  grp.position.set(x, 0, z);
  parent.add(grp);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: "#38a9c4",
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  });
  const glowRingMat = new THREE.MeshStandardMaterial({
    color: "#f8dc7c",
    emissive: new THREE.Color("#d4af37"),
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });

  // Stepped octagonal outer plinth & basin walls
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.78, 0.26, 8), darkMetalMat);
  plinth.position.y = 0.13; plinth.receiveShadow = true; grp.add(plinth);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.38, 0.56, 8), concreteMat);
  rim.position.y = 0.48; rim.castShadow = !isSoftwareGl; rim.receiveShadow = true; grp.add(rim);
  const goldCoping = new THREE.Mesh(new THREE.TorusGeometry(4.12, 0.11, 6, 8), goldMat);
  goldCoping.rotation.x = Math.PI / 2;
  goldCoping.rotation.z = Math.PI / 8;
  goldCoping.position.y = 0.78;
  grp.add(goldCoping);

  const waterBase = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 0.08, 8), waterMat);
  waterBase.position.y = 0.70;
  grp.add(waterBase);

  // Subtle glowing underwater gold rim ring
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.055, 6, 8), glowRingMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.rotation.z = Math.PI / 8;
  glowRing.position.y = 0.72;
  grp.add(glowRing);

  // Mid octagonal pedestal & upper bowl
  const midPed = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.38, 1.35, 8), darkMetalMat);
  midPed.position.y = 1.25; midPed.castShadow = !isSoftwareGl; grp.add(midPed);
  const midBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.2, 0.44, 8), concreteMat);
  midBowl.position.y = 2.02; midBowl.castShadow = !isSoftwareGl; grp.add(midBowl);
  const midWater = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.92, 0.08, 8), waterMat);
  midWater.position.y = 2.24; grp.add(midWater);
  const midGold = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.07, 6, 8), goldMat);
  midGold.rotation.x = Math.PI / 2; midGold.rotation.z = Math.PI / 8; midGold.position.y = 2.25; grp.add(midGold);

  // Top spire crown & 4 angled gold spout fins
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 1.15, 6), goldMat);
  spire.position.y = 2.82; spire.castShadow = !isSoftwareGl; grp.add(spire);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), goldMat);
  finial.position.y = 3.65; grp.add(finial);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.42), goldMat);
    const ang = (i / 4) * Math.PI * 2;
    fin.position.set(Math.cos(ang) * 0.52, 2.75, Math.sin(ang) * 0.52);
    fin.rotation.y = -ang;
    grp.add(fin);
  }

  // Animated expanding low-poly water ripple rings
  const rings = [];
  const ringMatBase = new THREE.MeshBasicMaterial({
    color: "#c8f2ff", transparent: true, opacity: 0.52, depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const mat = ringMatBase.clone();
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.036, 4, 8), mat);
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.76;
    grp.add(r);
    rings.push({ mesh: r, mat, phase: i / 3 });
  }

  // Instanced low-poly falling water arcs from upper bowl to base pool
  const DROP_N = 24;
  const dropInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshBasicMaterial({ color: "#dcf6ff", transparent: true, opacity: 0.82 }),
    DROP_N,
  );
  dropInst.frustumCulled = false;
  grp.add(dropInst);
  const _d = new THREE.Object3D();

  return {
    glowRingMat,
    update(elapsed, lampsOn = false) {
      finial.rotation.y = elapsed * 0.8;
      glowRingMat.emissiveIntensity = lampsOn ? 2.2 : 0.28;
      for (const rg of rings) {
        const t = (elapsed * 0.55 + rg.phase) % 1;
        const sc = 1.05 + t * 2.55;
        rg.mesh.scale.set(sc, sc, 1);
        rg.mat.opacity = (1 - t) * 0.56;
      }
      for (let i = 0; i < DROP_N; i++) {
        const jet = i % 4;
        const ang = (jet / 4) * Math.PI * 2 + Math.PI / 4;
        const u = ((elapsed * 1.15 + i * 0.19) % 1);
        const rad = 0.42 + u * 2.35;
        const y = 3.25 + Math.sin(u * Math.PI) * 0.85 - u * u * 2.5;
        _d.position.set(Math.cos(ang) * rad, Math.max(0.74, y), Math.sin(ang) * rad);
        _d.scale.setScalar(0.7 + (1 - u) * 0.55);
        _d.rotation.set(u * 4, ang, 0);
        _d.updateMatrix();
        dropInst.setMatrixAt(i, _d.matrix);
      }
      dropInst.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * Faceted Low-Poly Drifting Cloud Clusters (`IcosahedronGeometry` flat-shaded puffs).
 */
export function createFacetedCloudField(scene, { isSoftwareGl = false } = {}) {
  const grp = new THREE.Group();
  grp.name = "KTFC_FacetedClouds";
  scene.add(grp);

  const cloudMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.94,
    metalness: 0.0,
    flatShading: true,
    transparent: true,
    opacity: 0.9,
  });

  const puffGeo = new THREE.IcosahedronGeometry(1, 0);
  const clouds = [];
  const count = isSoftwareGl ? 14 : 22;
  for (let i = 0; i < count; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const sx = 9 + ((i * 7 + p * 5) % 8);
      const sy = 4.2 + (p === 1 ? 3.5 : 1.0);
      const sz = 7.5 + ((i * 3 + p * 4) % 6);
      m.scale.set(sx, sy, sz);
      m.position.set((p - (puffs - 1) / 2) * 10.5, p === 1 ? 2.6 : 0, (p % 2 ? 2.8 : -2.2));
      m.rotation.set(p * 0.3, i * 0.6, 0);
      cg.add(m);
    }
    const baseX = -460 + (i / count) * 920 + ((i * 37) % 60 - 30);
    const baseY = 92 + ((i * 19) % 48);
    const baseZ = -420 + ((i * 113) % 860);
    cg.position.set(baseX, baseY, baseZ);
    const sc = 0.85 + ((i * 13) % 10) * 0.06;
    cg.scale.setScalar(sc);
    grp.add(cg);
    clouds.push({ grp: cg, speed: 1.8 + (i % 5) * 0.65 });
  }

  return {
    update(dt, cloudColor, cloudOpacity = 0.5, wind = 0.75) {
      cloudMat.color.copy(cloudColor);
      cloudMat.opacity = THREE.MathUtils.clamp(0.45 + cloudOpacity * 0.5, 0.42, 0.94);
      const spdMult = 0.65 + wind * 0.55;
      for (const c of clouds) {
        c.grp.position.x += c.speed * spdMult * dt;
        if (c.grp.position.x > 520) c.grp.position.x = -520;
      }
    },
  };
}
