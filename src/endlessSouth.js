import * as THREE from "three";

const CHUNK_LEN = 60;
const CHUNK_COUNT = 10; // 600m visible stretch recycled ahead/behind player along +Z
const START_Z = 250;    // Meets South Main Avenue exactly at campus border

function createEndlessArrowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(242, 240, 232, 0.88)";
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

function createEndlessBumpTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#e6b822" : "#18191a";
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * True Endless South City Avenue:
 * Smoothly recycles 10 modular 60m avenue chunks south of the Grand Entrance Arch (z >= 250)
 * so players can walk South indefinitely with zero dead ends, zero world edges, and zero GC leaks.
 */
export function createEndlessSouthAvenue(root, {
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
  palmTrunkGeo,
  palmCrownGeo,
  billboards,
  isSoftwareGl = false,
}) {
  const grp = new THREE.Group();
  grp.name = "EndlessSouthAvenue";
  root.add(grp);

  // Seamless grass apron sliding smoothly beneath player's Z position beyond z=250
  const groundMat = new THREE.MeshStandardMaterial({ color: "#68855b", roughness: 0.96 });
  const groundApron = new THREE.Mesh(new THREE.PlaneGeometry(920, 960), groundMat);
  groundApron.rotation.x = -Math.PI / 2;
  groundApron.position.set(0, -0.02, 700);
  groundApron.receiveShadow = true;
  grp.add(groundApron);

  // Shared chunk geometries/materials for ultra-low memory & zero recreation during recycling
  const roadGeo = new THREE.PlaneGeometry(16, CHUNK_LEN);
  roadGeo.rotateX(-Math.PI / 2);
  const swGeo = new THREE.BoxGeometry(2.6, 0.14, CHUNK_LEN);
  const curbGeo = new THREE.BoxGeometry(0.14, 0.18, CHUNK_LEN);
  const medianGeo = new THREE.BoxGeometry(0.85, 0.22, 18);
  const medianSoilGeo = new THREE.BoxGeometry(0.62, 0.08, 16.5);
  const shrubGeo = new THREE.IcosahedronGeometry(0.46, 1);
  const flowerGeo = new THREE.DodecahedronGeometry(0.15, 0);
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.2, 7);
  const bulbGeo = new THREE.BoxGeometry(0.82, 0.18, 0.42);
  const poolGeo = new THREE.PlaneGeometry(15.5, 15.5);
  poolGeo.rotateX(-Math.PI / 2);
  const arrowGeo = new THREE.PlaneGeometry(1.45, 3.3);
  arrowGeo.rotateX(-Math.PI / 2);
  const bumpGeo = new THREE.CylinderGeometry(0.44, 0.44, 14.8, 10, 1, false, 0, Math.PI);
  bumpGeo.rotateZ(Math.PI / 2);
  bumpGeo.scale(1, 0.24, 1.32);

  const arrowMat = new THREE.MeshBasicMaterial({
    map: createEndlessArrowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const bumpMat = new THREE.MeshStandardMaterial({ map: createEndlessBumpTexture(), roughness: 0.65 });
  const soilMat = new THREE.MeshStandardMaterial({ color: "#4a3829", roughness: 0.96 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: "#2d6a32", roughness: 0.85 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: "#e85d3c", roughness: 0.65 });
  const bldgMats = [
    new THREE.MeshStandardMaterial({ color: "#24282b", roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: "#d8d1be", roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: "#a56045", roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: "#32373c", roughness: 0.8 }),
  ];
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: "#384754", emissive: new THREE.Color("#ffd88f"), emissiveIntensity: 0.08, roughness: 0.25,
  });

  // Avoid mutating original road texture tiling: build clean chunk material matching campus asphalt
  const chunkRoadMat = hwyMat;

  function makeChunk(idx) {
    const cg = new THREE.Group();
    const baseZ = START_Z + idx * CHUNK_LEN;
    cg.position.set(0, 0, baseZ);

    // Asphalt road segment (local z: 0..60, centered at 30)
    const road = new THREE.Mesh(roadGeo, chunkRoadMat);
    road.position.set(0, 0.034, CHUNK_LEN / 2);
    road.receiveShadow = true;
    cg.add(road);

    // Raised concrete sidewalks & dark curbs on both sides
    for (const sx of [-9.3, 9.3]) {
      const sw = new THREE.Mesh(swGeo, concreteMat);
      sw.position.set(sx, 0.07, CHUNK_LEN / 2);
      sw.receiveShadow = true;
      cg.add(sw);
      const curb = new THREE.Mesh(curbGeo, darkMetalMat);
      curb.position.set(sx < 0 ? -8.02 : 8.02, 0.09, CHUNK_LEN / 2);
      cg.add(curb);
    }

    // Center median planter strip with flowering Kerala shrubs
    const med = new THREE.Mesh(medianGeo, concreteMat);
    med.position.set(0, 0.11, CHUNK_LEN / 2);
    cg.add(med);
    const soil = new THREE.Mesh(medianSoilGeo, soilMat);
    soil.position.set(0, 0.2, CHUNK_LEN / 2);
    cg.add(soil);
    for (let s = -6.5; s <= 6.5; s += 3.25) {
      const sh = new THREE.Mesh(shrubGeo, shrubMat);
      sh.position.set(0, 0.45, CHUNK_LEN / 2 + s);
      cg.add(sh);
      const fl = new THREE.Mesh(flowerGeo, flowerMat);
      fl.position.set(0.14 * (s > 0 ? 1 : -1), 0.72, CHUNK_LEN / 2 + s);
      cg.add(fl);
    }

    // Directional lane arrows
    const arrN = new THREE.Mesh(arrowGeo, arrowMat);
    arrN.position.set(-3.8, 0.046, 12);
    const arrS = new THREE.Mesh(arrowGeo, arrowMat);
    arrS.position.set(3.8, 0.046, 48);
    arrS.rotation.y = Math.PI;
    cg.add(arrN, arrS);

    // Subtle yellow-black speed bump on alternating chunks
    if (idx % 2 === 1) {
      const bump = new THREE.Mesh(bumpGeo, bumpMat);
      bump.position.set(0, 0.032, 8);
      cg.add(bump);
    }

    // Streetlights + ground night light pools
    for (const lz of [15, 45]) {
      for (const lx of [-9.4, 9.4]) {
        const p = new THREE.Mesh(poleGeo, darkMetalMat);
        p.position.set(lx, 3.6, lz);
        cg.add(p);
        const b = new THREE.Mesh(bulbGeo, lampBulbMat);
        b.position.set(lx, 7.25, lz);
        cg.add(b);
        const pool = new THREE.Mesh(poolGeo, lampPoolMat);
        pool.position.set(lx, 0.062, lz);
        cg.add(pool);
      }
    }

    // Coconut palms flanking both sidewalks (strictly clear of spawn & road lanes!)
    for (const [px, pz, ry] of [
      [-14.2, 12, 0.4], [14.2, 24, 2.2], [-14.8, 46, 4.1], [14.6, 52, 1.3],
    ]) {
      const pg = new THREE.Group();
      pg.position.set(px, 0, pz);
      pg.rotation.y = ry;
      const tr = new THREE.Mesh(palmTrunkGeo, palmTrunkMat);
      tr.castShadow = !isSoftwareGl;
      const cr = new THREE.Mesh(palmCrownGeo, palmCrownMat);
      cr.position.set(1.8, 12.2, 0);
      cr.castShadow = !isSoftwareGl;
      pg.add(tr, cr);
      cg.add(pg);
    }

    // Modern bench + dustbin on sidewalk every chunk
    const bx = idx % 2 === 0 ? -9.8 : 9.8;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 2.0), woodMat);
    bench.position.set(bx, 0.34, 30);
    cg.add(bench);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.72, 8), darkMetalMat);
    bin.position.set(bx, 0.46, 32.4);
    cg.add(bin);
    const binRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 8), goldMat);
    binRim.position.set(bx, 0.8, 32.4);
    cg.add(binRim);

    // Distant Kerala city building silhouettes flanking the avenue (safe setback ±38..56m!)
    for (const side of [-1, 1]) {
      const bW = 14 + ((idx * 7 + (side > 0 ? 5 : 2)) % 8);
      const bH = 9 + ((idx * 5 + (side > 0 ? 3 : 6)) % 14);
      const bD = 20 + ((idx * 11) % 12);
      const bMat = bldgMats[(idx + (side > 0 ? 1 : 0)) % bldgMats.length];
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bW, bH, bD), bMat);
      bldg.position.set(side * (36 + (bW / 2)), bH / 2, 30 + (side > 0 ? -6 : 6));
      cg.add(bldg);
      const band = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.15, 0.35, bD + 0.15), winGlowMat);
      band.position.set(bldg.position.x, bH * 0.62, bldg.position.z);
      cg.add(band);
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.15, 0.35, bD + 0.15), winGlowMat);
      band2.position.set(bldg.position.x, bH * 0.34, bldg.position.z);
      cg.add(band2);
    }

    // Sponsor LED Billboard on alternating chunks
    if (billboards && idx % 2 === 0 && idx > 0) {
      const side = (idx / 2) % 2 === 0 ? -1 : 1;
      const bb = billboards.createBillboardMesh({ scale: 0.94 });
      bb.position.set(side * 16.5, 0, 38);
      bb.rotation.y = side < 0 ? 0.36 : -0.36;
      cg.add(bb);
    }

    grp.add(cg);
    return cg;
  }

  const chunks = [];
  for (let i = 0; i < CHUNK_COUNT; i++) chunks.push(makeChunk(i));

  let minChunkZ = START_Z;

  function update(playerZ, lampsOn) {
    // Slide seamless grass floor apron under player beyond campus border
    if (playerZ > 220) {
      groundApron.position.z = Math.max(START_Z + 440, playerZ + 120);
    } else {
      groundApron.position.z = START_Z + 440;
    }

    winGlowMat.emissiveIntensity = lampsOn ? 0.92 : 0.06;

    // Recycle chunks ahead/behind so player always sees 600m South & back toward Main Gate seamlessly!
    const desiredStart = Math.max(
      START_Z,
      Math.floor((playerZ - 140) / CHUNK_LEN) * CHUNK_LEN + (START_Z % CHUNK_LEN),
    );
    if (desiredStart !== minChunkZ) {
      minChunkZ = desiredStart;
      for (let i = 0; i < CHUNK_COUNT; i++) {
        chunks[i].position.z = minChunkZ + i * CHUNK_LEN;
      }
    }
  }

  return { update, group: grp };
}
