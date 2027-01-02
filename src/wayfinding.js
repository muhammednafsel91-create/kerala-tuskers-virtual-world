import * as THREE from "three";

/**
 * Generates a high-contrast matte-black & metallic-gold directional finger-blade texture.
 */
function createBladeTexture(label, arrowSide = "right", anisotropy = 4) {
  const W = 512;
  const H = 96;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#101715";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, W - 8, H - 8);

  // Subtle gold chevron strip on pointing side
  ctx.fillStyle = "#d4af37";
  if (arrowSide === "right") {
    ctx.beginPath();
    ctx.moveTo(W - 64, 14);
    ctx.lineTo(W - 14, H / 2);
    ctx.lineTo(W - 64, H - 14);
    ctx.lineTo(W - 76, H - 14);
    ctx.lineTo(W - 26, H / 2);
    ctx.lineTo(W - 76, 14);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(64, 14);
    ctx.lineTo(14, H / 2);
    ctx.lineTo(64, H - 14);
    ctx.lineTo(76, H - 14);
    ctx.lineTo(26, H / 2);
    ctx.lineTo(76, 14);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#f7efcf";
  ctx.font = "800 32px system-ui, -apple-system, Arial, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = arrowSide === "right" ? "left" : "right";
  ctx.fillText(label, arrowSide === "right" ? 28 : W - 28, H / 2 + 2, W - 110);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Physical 3D matte-black & gold directional wayfinding signposts placed at
 * 7 key Master Plan v2 intersections strictly outside road lanes and plot borders.
 */
export function buildWayfindingSignposts(
  parent,
  { darkMetalMat, goldMat, isSoftwareGl = false, maxAniso = 4, collision = null },
) {
  const group = new THREE.Group();
  group.name = "KTFC_WayfindingSignposts";
  parent.add(group);

  // dir: angle around Y where blade extends along +X (0 = East +X, PI = West -X, PI/2 = North -Z, -PI/2 = South +Z)
  const posts = [
    {
      x: 10.6, z: 150.2,
      blades: [
        { text: "FAN PLAZA & STADIUM", dir: Math.PI / 2 },
        { text: "PARKING · KTFC MALL", dir: Math.PI },
        { text: "PRESS ROOM · TRANSIT", dir: 0 },
        { text: "SECURITY · FIRE BAY", dir: -Math.PI / 2 },
      ],
    },
    {
      x: -72.8, z: 129.8,
      blades: [
        { text: "STADIUM · TRAINING", dir: Math.PI / 2 },
        { text: "FAN PLAZA · PRESS", dir: 0 },
        { text: "MALL · FOOD COURT", dir: Math.PI },
        { text: "PARKING LOT (P06)", dir: -Math.PI / 2 },
      ],
    },
    {
      x: 72.8, z: 129.8,
      blades: [
        { text: "STADIUM · CLUB HQ", dir: Math.PI / 2 },
        { text: "FAN PLAZA · STAGE", dir: Math.PI },
        { text: "PRESS ROOM (P18)", dir: 0 },
        { text: "FIRE & AMBULANCE", dir: -Math.PI / 2 },
      ],
    },
    {
      x: -118.0, z: 44.8,
      blades: [
        { text: "ACADEMY · HELIPAD", dir: Math.PI / 2 },
        { text: "MAIN STADIUM (P01)", dir: 0 },
        { text: "TRAINING GROUNDS", dir: Math.PI },
        { text: "FOOD COURT · MALL", dir: -Math.PI / 2 },
      ],
    },
    {
      x: 112.0, z: 44.8,
      blades: [
        { text: "RETAIL · POND (P26)", dir: Math.PI / 2 },
        { text: "MAIN STADIUM (P01)", dir: Math.PI },
        { text: "CLUB HQ · HOTEL", dir: 0 },
        { text: "PRESS ROOM (P18)", dir: -Math.PI / 2 },
      ],
    },
    {
      x: 194.2, z: 129.8,
      blades: [
        { text: "HOTEL · POND (P26)", dir: Math.PI / 2 },
        { text: "PRESS ROOM · PLAZA", dir: Math.PI },
        { text: "HOSTEL · EV HUB", dir: 0 },
        { text: "BUS HUB · EXIT", dir: -Math.PI / 2 },
      ],
    },
    {
      x: -98.0, z: -96.8,
      blades: [
        { text: "PARK · HELIPAD", dir: Math.PI / 2 },
        { text: "POND · UTILITIES", dir: 0 },
        { text: "ACADEMY · MINI STAD.", dir: Math.PI },
        { text: "STADIUM · PLAZA", dir: -Math.PI / 2 },
      ],
    },
  ];

  const plinthGeo = new THREE.CylinderGeometry(0.29, 0.38, 0.28, 8);
  const poleGeo = new THREE.CylinderGeometry(0.085, 0.11, 4.18, 8);
  const finialGeo = new THREE.OctahedronGeometry(0.165, 0);
  const collarGeo = new THREE.TorusGeometry(0.11, 0.024, 5, 8);

  // Beveled pointed chevron directional blade silhouette (clean geometric craft!)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-1.08, -0.19);
  bladeShape.lineTo(0.86, -0.19);
  bladeShape.lineTo(1.12, 0);
  bladeShape.lineTo(0.86, 0.19);
  bladeShape.lineTo(-1.08, 0.19);
  bladeShape.closePath();
  const bladeCoreGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  bladeCoreGeo.translate(0, 0, -0.034);
  const bladeFaceGeo = new THREE.PlaneGeometry(1.94, 0.33);

  const bladeCache = new Map();
  const getMat = (text, side) => {
    const key = `${side}:${text}`;
    if (!bladeCache.has(key)) {
      const tex = createBladeTexture(text, side, maxAniso);
      bladeCache.set(key, new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color("#d8c27a"),
        emissiveMap: tex,
        emissiveIntensity: 0.22,
        roughness: 0.36,
        metalness: 0.18,
      }));
    }
    return bladeCache.get(key);
  };

  for (const p of posts) {
    const post = new THREE.Group();
    post.position.set(p.x, 0, p.z);

    const plinth = new THREE.Mesh(plinthGeo, darkMetalMat);
    plinth.position.y = 0.14;
    plinth.receiveShadow = true;
    post.add(plinth);

    const pole = new THREE.Mesh(poleGeo, darkMetalMat);
    pole.position.y = 2.22;
    pole.castShadow = !isSoftwareGl;
    post.add(pole);

    const baseCollar = new THREE.Mesh(collarGeo, goldMat);
    baseCollar.rotation.x = Math.PI / 2;
    baseCollar.position.y = 0.30;
    post.add(baseCollar);

    const topCollar = new THREE.Mesh(collarGeo, goldMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.y = 4.04;
    post.add(topCollar);

    const finial = new THREE.Mesh(finialGeo, goldMat);
    finial.position.y = 4.38;
    finial.rotation.y = Math.PI / 4;
    post.add(finial);

    p.blades.forEach((b, idx) => {
      const y = 3.68 - idx * 0.44;
      const pivot = new THREE.Group();
      pivot.position.y = y;
      pivot.rotation.y = b.dir;

      const core = new THREE.Mesh(bladeCoreGeo, darkMetalMat);
      core.position.x = 1.12;
      core.castShadow = !isSoftwareGl;
      pivot.add(core);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.042, 0.095), goldMat);
      trim.position.set(1.02, 0.20, 0);
      pivot.add(trim);

      // Front face (+Z) points right (+X); back face (-Z) flipped 180° points left on canvas
      const faceF = new THREE.Mesh(bladeFaceGeo, getMat(b.text, "right"));
      faceF.position.set(1.02, 0, 0.048);
      pivot.add(faceF);

      const faceB = new THREE.Mesh(bladeFaceGeo, getMat(b.text, "left"));
      faceB.position.set(1.02, 0, -0.048);
      faceB.rotation.y = Math.PI;
      pivot.add(faceB);

      post.add(pivot);
    });

    group.add(post);
    collision?.addCircle(p.x, p.z, 0.30, "wayfinding_post");
  }

  return group;
}
