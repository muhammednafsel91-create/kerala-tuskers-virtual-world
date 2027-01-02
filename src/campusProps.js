import * as THREE from "three";
import { getBeveledPlanterGeo } from "./geometricStyle.js";

function createLaneArrowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 128, 256);
  ctx.fillStyle = "rgba(242, 240, 232, 0.9)";
  // Straight forward arrow pointing toward -Y (maps to forward direction on plane)
  ctx.beginPath();
  ctx.moveTo(64, 24);
  ctx.lineTo(114, 108);
  ctx.lineTo(82, 108);
  ctx.lineTo(82, 232);
  ctx.lineTo(46, 232);
  ctx.lineTo(46, 108);
  ctx.lineTo(14, 108);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpeedBumpTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  const stripeW = 32;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#e6b822" : "#18191a";
    ctx.fillRect(i * stripeW, 0, stripeW, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#121212";
  ctx.fillRect(0, 0, 256, 144);
  // Diagonal metallic gold band
  ctx.fillStyle = "#d4af37";
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 130, 256, 14);
  ctx.beginPath();
  ctx.moveTo(18, 130);
  ctx.lineTo(86, 14);
  ctx.lineTo(116, 14);
  ctx.lineTo(48, 130);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = "center";
  ctx.font = "900 44px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#f7e29a";
  ctx.fillText("KTFC", 162, 86);
  ctx.font = "700 18px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#d4af37";
  ctx.fillText("TUSKERS", 162, 114);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Adds crisp campus road polish & street furniture WITHOUT altering any of the 26 plot footprints:
 * - Painted white lane arrows, intersection STOP bars & Kerala yellow/black speed bumps
 * - Raised concrete curbs/sidewalks framing main avenues & active plots (junction-clipped!)
 * - Waving Matte Black & Gold KTFC flags on slender poles
 * - Modern teak/black benches & tidy black/gold dustbins
 * - Neat planter beds with lush foliage & flowering Kerala shrubs
 * - Roadside Sponsor LED Billboards clear of road lanes & entrances
 */
export function buildCampusProps(root, {
  concreteMat,
  darkMetalMat,
  goldMat,
  woodMat,
  billboards,
  collision,
  isSoftwareGl = false,
}) {
  const arrowTex = createLaneArrowTexture();
  const bumpTex = createSpeedBumpTexture();
  const flagTex = createFlagTexture();

  const arrowMat = new THREE.MeshBasicMaterial({
    map: arrowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const stopBarMat = new THREE.MeshBasicMaterial({
    color: "#f2f0e8", transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const bumpMat = new THREE.MeshStandardMaterial({ map: bumpTex, roughness: 0.65 });
  const soilMat = new THREE.MeshStandardMaterial({ color: "#4a3829", roughness: 0.96 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: "#2d6931", roughness: 0.86 });
  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: "#e85d3c", roughness: 0.65 }), // hibiscus coral
    new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.65 }), // marigold gold
    new THREE.MeshStandardMaterial({ color: "#d94f78", roughness: 0.65 }), // bougainvillea rose
  ];
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex, side: THREE.DoubleSide, roughness: 0.6,
  });

  // 1. Directional White Lane Arrows (kept strictly out of intersection boxes!)
  const arrowGeo = new THREE.PlaneGeometry(1.5, 3.4);
  arrowGeo.rotateX(-Math.PI / 2);
  const addArrow = (x, z, yaw = 0) => {
    const m = new THREE.Mesh(arrowGeo, arrowMat);
    m.position.set(x, 0.046, z);
    m.rotation.y = yaw;
    root.add(m);
  };
  // South Main Avenue (Northbound left lane x=+3.8 pointing -Z; Southbound left lane x=-3.8 pointing +Z)
  for (const z of [164, 198, 222]) {
    addArrow(-3.8, z, 0);        // heading North toward P02
    addArrow(3.8, z, Math.PI);   // heading South toward Main Gate
  }
  // Main Concourse Avenue (z=140)
  for (const x of [-42, -24, 24, 42, 108, 152, -108, -162]) {
    addArrow(x, 143.8, -Math.PI / 2); // Eastbound
    addArrow(x, 136.2, Math.PI / 2);  // Westbound
  }
  // Stadium Ring Road (z=52.5)
  for (const x of [-38, 38, -86, 86]) {
    addArrow(x, 55.5, -Math.PI / 2);
    addArrow(x, 49.5, Math.PI / 2);
  }

  // 2. Painted White STOP Bars before primary intersections
  const addStopBar = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), stopBarMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.047, z);
    root.add(m);
  };
  // Around (0, 140) Main Concourse x South Main Ave
  addStopBar(-3.8, 149.2, 6.2, 0.55);
  addStopBar(3.8, 130.8, 6.2, 0.55);
  addStopBar(-9.4, 143.8, 0.55, 6.2);
  addStopBar(9.4, 136.2, 0.55, 6.2);
  // Around Fan Plaza side junctions (±66, 140)
  addStopBar(-72.2, 143.8, 0.5, 5.8);
  addStopBar(-59.8, 136.2, 0.5, 5.8);
  addStopBar(59.8, 143.8, 0.5, 5.8);
  addStopBar(72.2, 136.2, 0.5, 5.8);
  // Approach to Grand Entrance Arch (south side z=240.5)
  addStopBar(-3.8, 240.5, 6.2, 0.55);

  // 2b. Crisp Geometric Crosswalks (Zebra Stripes) & Rounded Intersection Corner Aprons
  const zebraMat = new THREE.MeshBasicMaterial({
    color: "#f0eee6", transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const addZebra = (cx, cz, spanW, vertical = false) => {
    const count = 6;
    const step = spanW / count;
    const geo = new THREE.PlaneGeometry(vertical ? 2.8 : step * 0.52, vertical ? step * 0.52 : 2.8);
    geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < count; i++) {
      const off = -spanW / 2 + step * (i + 0.5);
      const m = new THREE.Mesh(geo, zebraMat);
      m.position.set(vertical ? cx : cx + off, 0.048, vertical ? cz + off : cz);
      root.add(m);
    }
  };
  // Main Concourse x South Main Ave (0, 140) — all 4 legs
  addZebra(0, 151.2, 13.6, false);
  addZebra(0, 128.8, 13.6, false);
  addZebra(-11.2, 140, 13.6, true);
  addZebra(11.2, 140, 13.6, true);
  // Fan Plaza side junctions (±66, 140)
  addZebra(-66, 130.0, 9.0, false);
  addZebra(66, 130.0, 9.0, false);
  // Grand Entrance Arch approach crossing (z = 242.5)
  addZebra(0, 242.5, 13.8, false);

  // Rounded geometric intersection corner curb flares around (0, 140)
  const apronGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.14, 8, 1, false, 0, Math.PI / 2);
  for (const [cx, cz, ry] of [
    [-8.6, 131.4, Math.PI],
    [8.6, 131.4, Math.PI / 2],
    [-8.6, 148.6, -Math.PI / 2],
    [8.6, 148.6, 0],
  ]) {
    const fl = new THREE.Mesh(apronGeo, concreteMat);
    fl.position.set(cx, 0.07, cz);
    fl.rotation.y = ry;
    fl.receiveShadow = true;
    root.add(fl);
  }

  // Instanced matte-black & gold hexagonal bollards framing the Entrance Arch approach (clear of lanes & spawn!)
  const archBollCoords = [];
  for (const z of [216, 222, 238, 244, 249]) {
    archBollCoords.push([-10.2, z], [10.2, z]);
  }
  const bBodyInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.14, 0.86, 6), darkMetalMat, archBollCoords.length);
  const bCapInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11, 0), goldMat, archBollCoords.length);
  const bd = new THREE.Object3D();
  archBollCoords.forEach(([bx, bz], i) => {
    bd.position.set(bx, 0.43, bz); bd.rotation.set(0, 0, 0); bd.scale.set(1, 1, 1); bd.updateMatrix();
    bBodyInst.setMatrixAt(i, bd.matrix);
    bd.position.set(bx, 0.90, bz); bd.updateMatrix();
    bCapInst.setMatrixAt(i, bd.matrix);
    collision?.addCircle(bx, bz, 0.18, "arch_bollard");
  });
  bBodyInst.instanceMatrix.needsUpdate = true;
  bCapInst.instanceMatrix.needsUpdate = true;
  root.add(bBodyInst, bCapInst);

  // 3. Subtle Kerala-style Yellow & Black Speed Bumps along main approaches
  const bumpGeo = new THREE.CylinderGeometry(0.45, 0.45, 14.8, 10, 1, false, 0, Math.PI);
  bumpGeo.rotateZ(Math.PI / 2);
  bumpGeo.scale(1, 0.24, 1.35);
  const addSpeedBump = (x, z, yaw = 0) => {
    const m = new THREE.Mesh(bumpGeo, bumpMat);
    m.position.set(x, 0.032, z);
    m.rotation.y = yaw;
    m.receiveShadow = true;
    root.add(m);
  };
  addSpeedBump(0, 158, 0);
  addSpeedBump(0, 212, 0);
  addSpeedBump(-36, 140, Math.PI / 2);
  addSpeedBump(36, 140, Math.PI / 2);
  addSpeedBump(-132, 140, Math.PI / 2);

  // 4. Raised Concrete Curbs & Sidewalks along South Main Avenue (z=149..250, clipped clear of P08 bay exit!)
  const addCurbBlock = (cx, cz, w, d) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), concreteMat);
    sw.position.set(cx, 0.07, cz);
    sw.receiveShadow = true;
    root.add(sw);
    // Crisp dark edge trim facing asphalt
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.16, 0.12), darkMetalMat);
    curb.position.set(cx, 0.08, cz + (d > 2 ? 0 : (cz < 140 ? d / 2 : -d / 2)));
    if (d <= 2) root.add(curb);
  };
  // West sidewalk along South Main Ave (continuous from Concourse south edge z=149 to z=250)
  addCurbBlock(-9.3, 199.5, 2.4, 101);
  // East sidewalk along South Main Ave (clipped cleanly around P08 Fire/Ambulance exit z=177..193!)
  addCurbBlock(9.3, 163.0, 2.4, 28);
  addCurbBlock(9.3, 221.5, 2.4, 57);
  // P02 Fan Plaza South Promenade concrete lip (outside South gate gap)
  addCurbBlock(-38, 131.2, 42, 1.8);
  addCurbBlock(38, 131.2, 42, 1.8);

  // 5. Gently Waving Matte Black & Gold KTFC Flags along P02 Fan Plaza & Entrance Approach
  const flags = [];
  const fPoleGeo = new THREE.CylinderGeometry(0.055, 0.085, 6.4, 8);
  const fGeo = new THREE.PlaneGeometry(1.9, 1.08, 6, 1);
  fGeo.translate(0.95, 0, 0);
  const addFlag = (x, z, yaw = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pole = new THREE.Mesh(fPoleGeo, darkMetalMat);
    pole.position.y = 3.2; pole.castShadow = !isSoftwareGl; g.add(pole);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), goldMat);
    finial.position.y = 6.48; g.add(finial);
    const cloth = new THREE.Mesh(fGeo, flagMat);
    cloth.position.set(0.04, 5.72, 0);
    cloth.rotation.y = yaw;
    g.add(cloth);
    root.add(g);
    collision?.addCircle(x, z, 0.24, "flag_pole");
    flags.push({ cloth, baseYaw: yaw, phase: Math.random() * Math.PI * 2 });
  };
  const flagCoords = [
    [-11.8, 222, 0.1], [11.8, 222, -0.1],
    [-11.8, 200, 0.05], [11.8, 200, -0.05],
    [-11.8, 244, 0.12], [11.8, 244, -0.12],
    [-44, 126, 0], [-22, 126, 0], [22, 126, 0], [44, 126, 0],
    [-44, 65, 0], [44, 65, 0],
  ];
  for (const [fx, fz, fy] of flagCoords) addFlag(fx, fz, fy);

  // 6. Stylized Geometric A-Frame Teak Benches + Hexagonal Black/Gold Dustbins
  const addBench = (x, z, yaw = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    for (const sz of [-0.17, 0, 0.17]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.13), woodMat);
      slat.position.set(0, 0.48, sz); slat.castShadow = !isSoftwareGl; g.add(slat);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.36, 0.07), woodMat);
    back.position.set(0, 0.78, -0.24); back.rotation.x = -0.16; g.add(back);
    for (const sx of [-0.82, 0.82]) {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), darkMetalMat);
      legF.position.set(sx, 0.24, 0.18); legF.rotation.x = 0.24; g.add(legF);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), darkMetalMat);
      legB.position.set(sx, 0.24, -0.18); legB.rotation.x = -0.24; g.add(legB);
    }
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.04, 0.05), goldMat);
    trim.position.set(0, 0.97, -0.27); g.add(trim);
    root.add(g);
    collision?.addBoxCentered(x, z, yaw === 0 || Math.abs(yaw) === Math.PI ? 2.2 : 0.7, yaw === 0 || Math.abs(yaw) === Math.PI ? 0.7 : 2.2, "bench");
  };
  const addDustbin = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.20, 0.78, 6), darkMetalMat);
    body.position.y = 0.39; body.castShadow = !isSoftwareGl; g.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.075, 6), goldMat);
    band.position.y = 0.64; g.add(band);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.15, 6), goldMat);
    lid.position.y = 0.85; g.add(lid);
    root.add(g);
    collision?.addCircle(x, z, 0.28, "dustbin");
  };
  // P02 Fan Plaza perimeter edges (central stage/crowd zone 100% open!)
  for (const [bx, bz, by] of [
    [-36, 124, 0], [-14, 124, 0], [14, 124, 0], [36, 124, 0],
    [-46, 98, Math.PI / 2], [44, 114, -Math.PI / 2],
    [-10.2, 239, Math.PI / 2], [10.2, 239, -Math.PI / 2],
  ]) addBench(bx, bz, by);
  for (const [dx, dz] of [
    [-33.5, 124], [11.5, 124], [38.5, 124], [-46, 95.5], [44, 116.5],
    [-10.2, 241.5], [10.2, 241.5], [-10.2, 168], [10.2, 168],
  ]) addDustbin(dx, dz);

  // 7. Faceted Chamfered Kerala Planter Beds with Low-Poly Foliage & Flowering Shrubs
  const shrubGeo = new THREE.IcosahedronGeometry(0.56, 0);
  const flowerGeo = new THREE.OctahedronGeometry(0.17, 0);
  const flatShrubMat = shrubMat.clone();
  flatShrubMat.flatShading = true;
  const addPlanterBed = (cx, cz, w, d) => {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    const box = new THREE.Mesh(getBeveledPlanterGeo(w, d, 0.44, 0.48), concreteMat);
    box.receiveShadow = true; box.castShadow = !isSoftwareGl; g.add(box);
    const rim = new THREE.Mesh(getBeveledPlanterGeo(w + 0.14, d + 0.14, 0.07, 0.5), goldMat);
    rim.position.y = 0.42; g.add(rim);
    const soil = new THREE.Mesh(getBeveledPlanterGeo(w - 0.38, d - 0.38, 0.06, 0.35), soilMat);
    soil.position.y = 0.43; g.add(soil);

    const n = Math.max(3, Math.floor((w * d) / 4.2));
    for (let i = 0; i < n; i++) {
      const px = ((i + 0.5) / n - 0.5) * (w - 1.1);
      const pz = (Math.sin(i * 2.7 + cx) * 0.32) * (d - 1.0);
      const sh = new THREE.Mesh(shrubGeo, flatShrubMat);
      sh.scale.set(0.9 + (i % 3) * 0.18, 0.72 + (i % 2) * 0.18, 0.85 + ((i + 1) % 3) * 0.14);
      sh.position.set(px, 0.76, pz);
      sh.rotation.set(i * 0.3, i * 1.1, 0);
      g.add(sh);
      const fl = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
      fl.position.set(px + 0.18 * (i % 2 ? 1 : -1), 1.12, pz + 0.12);
      g.add(fl);
    }
    root.add(g);
    collision?.addBoxCentered(cx, cz, w + 0.16, d + 0.16, "planter_bed");
  };
  addPlanterBed(-15.5, 226, 4.2, 6.8);
  addPlanterBed(15.5, 226, 4.2, 6.8);
  addPlanterBed(-15.5, 244, 4.2, 6.8);
  addPlanterBed(15.5, 244, 4.2, 6.8);
  addPlanterBed(-50, 124, 6.2, 2.8);
  addPlanterBed(50, 124, 6.2, 2.8);
  addPlanterBed(-50, 68, 6.2, 2.8);
  addPlanterBed(50, 68, 6.2, 2.8);

  // 8. Roadside Sponsor LED Billboards inside Campus (clear of road lanes & entrances!)
  if (billboards) {
    const spots = [
      { x: -16.5, z: 214, rot: 0.38, scale: 0.92 },
      { x: 16.5, z: 162, rot: -0.32, scale: 0.92 },
      { x: -24.0, z: 152, rot: 0.1, scale: 0.88 },
      { x: 52.0, z: 152, rot: -0.15, scale: 0.9 },
    ];
    for (const sp of spots) {
      const bb = billboards.createBillboardMesh({ scale: sp.scale });
      bb.position.set(sp.x, 0, sp.z);
      bb.rotation.y = sp.rot;
      root.add(bb);
      collision?.addBoxCentered(sp.x, sp.z, 2.1, 2.1, "led_billboard");
    }
  }

  return {
    update(elapsed, wind = 0.75) {
      const spd = 2.6 + wind * 1.4;
      for (const f of flags) {
        f.cloth.rotation.y = f.baseYaw + Math.sin(elapsed * spd + f.phase) * (0.16 + wind * 0.06);
      }
    },
  };
}
