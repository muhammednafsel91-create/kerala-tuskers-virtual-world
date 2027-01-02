import * as THREE from "three";

/**
 * Easy-to-edit sponsor billboard system:
 * - Queries zero-404 GET /api/banners to discover real banner images inside public/assets/banners/
 * - Cycles smoothly every ~5.5 seconds across loaded images + crisp Matte Black & Gold fallback slides
 * - Soft emissive LED backlighting boosts smoothly at night
 */
export const DEFAULT_FALLBACK_SLIDES = [
  {
    eyebrow: "OFFICIAL CLUB CAMPUS",
    title: "NAMUKKORU CLUB!",
    sub: "KERALA TUSKERS FC · MASTER PLAN v2",
    accent: "#d4af37",
  },
  {
    eyebrow: "FOUNDING PARTNER ERA",
    title: "KTFC · ₹100 Cr",
    sub: "MYSTERY SPONSOR · BUILDING OUR HOME",
    accent: "#f2d26b",
  },
  {
    eyebrow: "DIGITAL LED ADVERTISING",
    title: "YOUR BRAND HERE",
    sub: "DROP IMAGES IN public/assets/banners/",
    accent: "#d4af37",
  },
  {
    eyebrow: "COMMUNITY CAMPAIGN",
    title: "1 FOLLOW = 1 SEAT",
    sub: "ROAD TO 60,000 → 90,000+ MAIN STADIUM",
    accent: "#e8c45e",
  },
];

function createFallbackBannerTexture(slide, maxAniso = 4) {
  const w = 1024;
  const h = 448;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Matte black carbon gradient background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#101010");
  bg.addColorStop(0.55, "#191712");
  bg.addColorStop(1, "#0b0b0b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle gold diagonal light sweep
  const sweep = ctx.createLinearGradient(0, h, w * 0.72, 0);
  sweep.addColorStop(0, "rgba(212,175,55,0.0)");
  sweep.addColorStop(0.45, "rgba(212,175,55,0.14)");
  sweep.addColorStop(1, "rgba(212,175,55,0.0)");
  ctx.fillStyle = sweep;
  ctx.fillRect(0, 0, w, h);

  // Metallic gold double border
  ctx.strokeStyle = slide.accent || "#d4af37";
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = "rgba(212,175,55,0.38)";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, w - 64, h - 64);

  // Subtle corner ticks
  ctx.fillStyle = "#d4af37";
  ctx.fillRect(46, 46, 62, 6);
  ctx.fillRect(w - 108, h - 52, 62, 6);

  // Eyebrow badge
  ctx.textAlign = "center";
  ctx.font = "800 26px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#d4af37";
  ctx.fillText(slide.eyebrow, w / 2, 118);

  // Hero headline
  ctx.font = "900 84px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#fff3c8";
  ctx.shadowColor = "rgba(212,175,55,0.38)";
  ctx.shadowBlur = 18;
  ctx.fillText(slide.title, w / 2, 244);
  ctx.shadowBlur = 0;

  // Gold divider rule
  const ruleGrad = ctx.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
  ruleGrad.addColorStop(0, "rgba(212,175,55,0)");
  ruleGrad.addColorStop(0.5, "#d4af37");
  ruleGrad.addColorStop(1, "rgba(212,175,55,0)");
  ctx.fillStyle = ruleGrad;
  ctx.fillRect(w * 0.25, 282, w * 0.5, 4);

  // Subtext
  ctx.font = "700 28px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#e6ddbf";
  ctx.fillText(slide.sub, w / 2, 344);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared billboard controller returning a composite mesh builder + slide cycler.
 */
export function createBillboardSystem({ darkMetalMat, goldMat, maxAniso = 4, isSoftwareGl = false }) {
  const fallbackTextures = DEFAULT_FALLBACK_SLIDES.map((s) => createFallbackBannerTexture(s, maxAniso));
  const slideTextures = [...fallbackTextures];

  // Shared LED display material (single draw-call efficiency & synchronized night glow)
  const screenMat = new THREE.MeshStandardMaterial({
    map: slideTextures[0],
    emissive: new THREE.Color("#f0d890"),
    emissiveMap: slideTextures[0],
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.08,
  });

  // Load any real banner images dropped in public/assets/banners/ via zero-404 /api/banners
  if (typeof fetch === "function") {
    fetch("./api/banners", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const urls = Array.isArray(data?.banners) ? data.banners : [];
        if (!urls.length) return;
        const loader = new THREE.TextureLoader();
        const loaded = [];
        let settled = 0;
        for (const url of urls) {
          loader.load(
            url,
            (tex) => {
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.anisotropy = maxAniso;
              loaded.push(tex);
              settled++;
              if (settled === urls.length && loaded.length > 0) {
                // Lead with user's real banners followed by fallback club slides
                slideTextures.length = 0;
                slideTextures.push(...loaded, ...fallbackTextures.slice(0, 2));
                applySlide(0);
              }
            },
            undefined,
            () => {
              settled++;
              if (settled === urls.length && loaded.length > 0) {
                slideTextures.length = 0;
                slideTextures.push(...loaded, ...fallbackTextures.slice(0, 2));
                applySlide(0);
              }
            },
          );
        }
      })
      .catch(() => {
        // Silently keep crisp black & gold fallback slides
      });
  }

  let slideIdx = 0;
  let slideTimer = 0;
  const SLIDE_INTERVAL = 5.5;

  function applySlide(idx) {
    const tex = slideTextures[idx % slideTextures.length];
    if (!tex) return;
    screenMat.map = tex;
    screenMat.emissiveMap = tex;
    screenMat.needsUpdate = true;
  }

  // Reusable geometries for lightweight composite Matte Black & Gold stylized geometric monopole LED billboards
  const plinthGeo = new THREE.CylinderGeometry(1.0, 1.24, 0.52, 8);
  const collarGeo = new THREE.TorusGeometry(0.98, 0.09, 5, 8);
  const poleGeo = new THREE.CylinderGeometry(0.26, 0.40, 5.2, 8);
  const braceGeo = new THREE.BoxGeometry(0.18, 1.85, 0.22);
  const neckGeo = new THREE.BoxGeometry(1.85, 0.34, 0.72);
  const cabinetGeo = new THREE.BoxGeometry(8.9, 4.1, 0.48);
  const trimTopGeo = new THREE.BoxGeometry(9.32, 0.22, 0.62);
  const trimSideGeo = new THREE.BoxGeometry(0.22, 4.42, 0.62);
  const faceGeo = new THREE.PlaneGeometry(8.4, 3.65);

  function createBillboardMesh({ scale = 1.0 } = {}) {
    const g = new THREE.Group();

    const plinth = new THREE.Mesh(plinthGeo, darkMetalMat);
    plinth.position.y = 0.26;
    plinth.receiveShadow = true;
    g.add(plinth);

    const collar = new THREE.Mesh(collarGeo, goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = Math.PI / 8;
    collar.position.y = 0.52;
    g.add(collar);

    const pole = new THREE.Mesh(poleGeo, darkMetalMat);
    pole.position.y = 3.1;
    pole.castShadow = !isSoftwareGl;
    g.add(pole);

    // Angled steel truss neck braces supporting billboard frame
    for (const sx of [-1, 1]) {
      const brace = new THREE.Mesh(braceGeo, goldMat);
      brace.position.set(sx * 0.96, 4.88, 0);
      brace.rotation.z = sx * -0.62;
      g.add(brace);
    }

    const neck = new THREE.Mesh(neckGeo, darkMetalMat);
    neck.position.y = 5.42;
    g.add(neck);

    const cabinet = new THREE.Mesh(cabinetGeo, darkMetalMat);
    cabinet.position.y = 7.6;
    cabinet.castShadow = !isSoftwareGl;
    g.add(cabinet);

    const topTrim = new THREE.Mesh(trimTopGeo, goldMat);
    topTrim.position.y = 9.72;
    const botTrim = new THREE.Mesh(trimTopGeo, goldMat);
    botTrim.position.y = 5.48;
    const leftTrim = new THREE.Mesh(trimSideGeo, goldMat);
    leftTrim.position.set(-4.56, 7.6, 0);
    const rightTrim = new THREE.Mesh(trimSideGeo, goldMat);
    rightTrim.position.set(4.56, 7.6, 0);
    g.add(topTrim, botTrim, leftTrim, rightTrim);

    // Double-sided backlit LED screens
    const front = new THREE.Mesh(faceGeo, screenMat);
    front.position.set(0, 7.6, 0.26);
    const back = new THREE.Mesh(faceGeo, screenMat);
    back.position.set(0, 7.6, -0.26);
    back.rotation.y = Math.PI;
    g.add(front, back);

    if (scale !== 1.0) g.scale.setScalar(scale);
    return g;
  }

  function update(dt, lampsOn) {
    slideTimer += dt;
    if (slideTimer >= SLIDE_INTERVAL) {
      slideTimer = 0;
      slideIdx = (slideIdx + 1) % slideTextures.length;
      applySlide(slideIdx);
    }
    const targetEm = lampsOn ? 1.12 : 0.44;
    screenMat.emissiveIntensity = THREE.MathUtils.lerp(
      screenMat.emissiveIntensity,
      targetEm,
      1 - Math.exp(-3.0 * dt),
    );
  }

  function dispose() {
    for (const t of slideTextures) t.dispose?.();
    plinthGeo.dispose();
    poleGeo.dispose();
    neckGeo.dispose();
    cabinetGeo.dispose();
    trimTopGeo.dispose();
    trimSideGeo.dispose();
    faceGeo.dispose();
    screenMat.dispose();
  }

  return { createBillboardMesh, screenMat, update, dispose };
}
