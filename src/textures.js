import * as THREE from "three";

function createRng(seed = 2026) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function cfgTex(canvas, { isColor = true, repeat = [1, 1], anisotropy = 4, clamp = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTextures(anisotropy = 4, repeat = [48, 36]) {
  const S = 512;
  const rng = createRng(1107);
  const aC = makeCanvas(S, S), bC = makeCanvas(S, S), rC = makeCanvas(S, S);
  const a = aC.getContext("2d"), b = bC.getContext("2d"), r = rC.getContext("2d");

  a.fillStyle = "#3f6a34"; a.fillRect(0, 0, S, S);
  b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);
  r.fillStyle = "#dcdcdc"; r.fillRect(0, 0, S, S);

  for (let i = 0; i < 360; i++) {
    const x = rng() * S, y = rng() * S, rad = 10 + rng() * 38;
    const t = rng();
    a.fillStyle = t > 0.6 ? "rgba(96,138,58,0.16)" : t > 0.25 ? "rgba(42,78,34,0.17)" : "rgba(116,102,58,0.08)";
    a.beginPath(); a.arc(x, y, rad, 0, Math.PI * 2); a.fill();
    r.fillStyle = t > 0.5 ? "rgba(235,235,235,0.1)" : "rgba(175,175,175,0.1)";
    r.beginPath(); r.arc(x, y, rad, 0, Math.PI * 2); r.fill();
  }
  for (let i = 0; i < 14000; i++) {
    const x = rng() * S, y = rng() * S, hi = rng() > 0.48;
    a.fillStyle = hi ? "rgba(118,162,72,0.15)" : "rgba(22,48,20,0.18)";
    a.fillRect(x, y, 1.8, 3.2);
    b.fillStyle = hi ? "rgba(205,205,205,0.24)" : "rgba(55,55,55,0.24)";
    b.fillRect(x, y, 1.8, 3.2);
  }
  return {
    map: cfgTex(aC, { isColor: true, repeat, anisotropy }),
    bumpMap: cfgTex(bC, { isColor: false, repeat, anisotropy }),
    roughnessMap: cfgTex(rC, { isColor: false, repeat, anisotropy }),
  };
}

export function createLateriteTextures(anisotropy = 4, repeat = [12, 10], base = "#8f5538") {
  const S = 512;
  const rng = createRng(3105);
  const aC = makeCanvas(S, S), bC = makeCanvas(S, S), rC = makeCanvas(S, S);
  const a = aC.getContext("2d"), b = bC.getContext("2d"), r = rC.getContext("2d");

  a.fillStyle = base; a.fillRect(0, 0, S, S);
  b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);
  r.fillStyle = "#e0e0e0"; r.fillRect(0, 0, S, S);

  for (let i = 0; i < 420; i++) {
    const x = rng() * S, y = rng() * S, rad = 8 + rng() * 34;
    a.fillStyle = rng() > 0.5 ? "rgba(176,112,72,0.14)" : "rgba(68,36,22,0.16)";
    a.beginPath(); a.arc(x, y, rad, 0, Math.PI * 2); a.fill();
  }
  for (let i = 0; i < 16000; i++) {
    const x = rng() * S, y = rng() * S, sz = 1.2 + rng() * 2.8;
    const tone = rng();
    a.fillStyle = tone > 0.72 ? "rgba(182,130,92,0.3)" : tone > 0.35 ? "rgba(96,52,32,0.28)" : "rgba(48,28,18,0.25)";
    a.fillRect(x, y, sz, sz);
    b.fillStyle = tone > 0.5 ? "rgba(220,220,220,0.32)" : "rgba(45,45,45,0.32)";
    b.fillRect(x, y, sz, sz);
  }
  a.fillStyle = "rgba(58,32,20,0.08)";
  for (let y = 0; y < S; y += 64) a.fillRect(0, y, S, 18);

  return {
    map: cfgTex(aC, { isColor: true, repeat, anisotropy }),
    bumpMap: cfgTex(bC, { isColor: false, repeat, anisotropy }),
    roughnessMap: cfgTex(rC, { isColor: false, repeat, anisotropy }),
  };
}

export function createRoadTextures(anisotropy = 4, repeat = [1, 12], withLines = true) {
  const S = 512;
  const rng = createRng(4419);
  const aC = makeCanvas(S, S), bC = makeCanvas(S, S), rC = makeCanvas(S, S);
  const a = aC.getContext("2d"), b = bC.getContext("2d"), r = rC.getContext("2d");

  a.fillStyle = "#34393c"; a.fillRect(0, 0, S, S);
  b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);
  r.fillStyle = "#cfcfcf"; r.fillRect(0, 0, S, S);

  for (let i = 0; i < 20000; i++) {
    const x = rng() * S, y = rng() * S, hi = rng() > 0.45;
    a.fillStyle = hi ? "rgba(110,115,116,0.18)" : "rgba(20,24,26,0.22)";
    a.fillRect(x, y, 2, 2);
    b.fillStyle = hi ? "rgba(195,195,195,0.26)" : "rgba(52,52,52,0.26)";
    b.fillRect(x, y, 2, 2);
    r.fillStyle = hi ? "rgba(235,235,235,0.18)" : "rgba(155,155,155,0.18)";
    r.fillRect(x, y, 2, 2);
  }
  if (withLines) {
    a.fillStyle = "rgba(240,240,232,0.88)";
    a.fillRect(18, 0, 12, S);
    a.fillRect(S - 30, 0, 12, S);
    a.fillStyle = "rgba(222,184,74,0.92)";
    a.fillRect(S / 2 - 6, 32, 12, 190);
    a.fillRect(S / 2 - 6, 290, 12, 190);
  }
  return {
    map: cfgTex(aC, { isColor: true, repeat, anisotropy }),
    bumpMap: cfgTex(bC, { isColor: false, repeat, anisotropy }),
    roughnessMap: cfgTex(rC, { isColor: false, repeat, anisotropy }),
  };
}

export function createConcreteTextures(anisotropy = 4, repeat = [6, 2], base = "#989a95") {
  const S = 512;
  const rng = createRng(6112);
  const aC = makeCanvas(S, S), bC = makeCanvas(S, S), rC = makeCanvas(S, S);
  const a = aC.getContext("2d"), b = bC.getContext("2d"), r = rC.getContext("2d");

  a.fillStyle = base; a.fillRect(0, 0, S, S);
  b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);
  r.fillStyle = "#d2d2d2"; r.fillRect(0, 0, S, S);

  for (let i = 0; i < 320; i++) {
    const x = rng() * S, y = rng() * S, rad = 10 + rng() * 32;
    a.fillStyle = rng() > 0.5 ? "rgba(255,255,248,0.04)" : "rgba(38,40,36,0.05)";
    a.beginPath(); a.arc(x, y, rad, 0, Math.PI * 2); a.fill();
  }
  for (let i = 0; i < 14000; i++) {
    const x = rng() * S, y = rng() * S, v = rng() > 0.5 ? 250 : 30;
    a.fillStyle = `rgba(${v},${v},${v},${0.04 + rng() * 0.06})`;
    a.fillRect(x, y, 2, 2);
    b.fillStyle = `rgba(${v},${v},${v},0.16)`;
    b.fillRect(x, y, 2, 2);
  }
  a.strokeStyle = "rgba(36,38,34,0.24)"; a.lineWidth = 2;
  b.strokeStyle = "#404040"; b.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    const p = (i / 4) * S;
    a.beginPath(); a.moveTo(p, 0); a.lineTo(p, S); a.stroke();
    b.beginPath(); b.moveTo(p, 0); b.lineTo(p, S); b.stroke();
  }
  a.beginPath(); a.moveTo(0, S / 2); a.lineTo(S, S / 2); a.stroke();
  b.beginPath(); b.moveTo(0, S / 2); b.lineTo(S, S / 2); b.stroke();

  return {
    map: cfgTex(aC, { isColor: true, repeat, anisotropy }),
    bumpMap: cfgTex(bC, { isColor: false, repeat, anisotropy }),
    roughnessMap: cfgTex(rC, { isColor: false, repeat, anisotropy }),
  };
}

export function createCorrugatedTextures(anisotropy = 4, tint = "#889196", repeat = [3, 1]) {
  const S = 256;
  const rng = createRng(7091);
  const aC = makeCanvas(S, S), bC = makeCanvas(S, S);
  const a = aC.getContext("2d"), b = bC.getContext("2d");

  a.fillStyle = tint; a.fillRect(0, 0, S, S);
  b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);

  const ribW = 16;
  for (let x = 0; x < S; x += ribW) {
    const gradA = a.createLinearGradient(x, 0, x + ribW, 0);
    gradA.addColorStop(0, "rgba(255,255,255,0.22)");
    gradA.addColorStop(0.5, "rgba(0,0,0,0.04)");
    gradA.addColorStop(1, "rgba(0,0,0,0.26)");
    a.fillStyle = gradA; a.fillRect(x, 0, ribW, S);

    const gradB = b.createLinearGradient(x, 0, x + ribW, 0);
    gradB.addColorStop(0, "#e6e6e6");
    gradB.addColorStop(0.5, "#787878");
    gradB.addColorStop(1, "#1e1e1e");
    b.fillStyle = gradB; b.fillRect(x, 0, ribW, S);
  }
  const dirt = a.createLinearGradient(0, S * 0.72, 0, S);
  dirt.addColorStop(0, "rgba(116,74,44,0)");
  dirt.addColorStop(1, "rgba(116,74,44,0.36)");
  a.fillStyle = dirt; a.fillRect(0, S * 0.72, S, S * 0.28);
  for (let i = 0; i < 1600; i++) {
    a.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    a.fillRect(rng() * S, rng() * S, 2, 4);
  }
  return {
    map: cfgTex(aC, { isColor: true, repeat, anisotropy }),
    bumpMap: cfgTex(bC, { isColor: false, repeat, anisotropy }),
  };
}

export function createWoodTextures(anisotropy = 4, repeat = [2, 2]) {
  const S = 256;
  const rng = createRng(8204);
  const aC = makeCanvas(S, S), bC = makeCanvas(S, S);
  const a = aC.getContext("2d"), b = bC.getContext("2d");

  a.fillStyle = "#8a6744"; a.fillRect(0, 0, S, S);
  b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) {
    a.fillStyle = (y / 32) % 2 === 0 ? "rgba(255,235,205,0.08)" : "rgba(40,24,10,0.12)";
    a.fillRect(0, y, S, 30);
    a.fillStyle = "rgba(32,20,10,0.45)"; a.fillRect(0, y + 30, S, 2);
    b.fillStyle = "#2b2b2b"; b.fillRect(0, y + 30, S, 2);
  }
  for (let i = 0; i < 2400; i++) {
    a.fillStyle = rng() > 0.5 ? "rgba(220,180,120,0.12)" : "rgba(48,28,12,0.15)";
    a.fillRect(rng() * S, rng() * S, 18 + rng() * 24, 1.4);
  }
  return {
    map: cfgTex(aC, { isColor: true, repeat, anisotropy }),
    bumpMap: cfgTex(bC, { isColor: false, repeat, anisotropy }),
  };
}

export function createPalmBarkTextures(anisotropy = 4) {
  const S = 256;
  const rng = createRng(6212);
  const aC = makeCanvas(S, S), bC = makeCanvas(S, S);
  const a = aC.getContext("2d"), b = bC.getContext("2d");
  a.fillStyle = "#725e49"; a.fillRect(0, 0, S, S);
  b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 14) {
    a.fillStyle = y % 28 === 0 ? "rgba(42,32,22,0.44)" : "rgba(138,116,90,0.28)";
    a.fillRect(0, y, S, 5);
    b.fillStyle = "#363636"; b.fillRect(0, y, S, 4);
    b.fillStyle = "#bdbdbd"; b.fillRect(0, y + 4, S, 3);
  }
  for (let i = 0; i < 2800; i++) {
    a.fillStyle = rng() > 0.5 ? "rgba(160,138,110,0.15)" : "rgba(44,34,24,0.2)";
    a.fillRect(rng() * S, rng() * S, 1.5, 6);
  }
  return {
    map: cfgTex(aC, { isColor: true, repeat: [1, 5], anisotropy }),
    bumpMap: cfgTex(bC, { isColor: false, repeat: [1, 5], anisotropy }),
  };
}

export function createTrainingPitchTexture(anisotropy = 4) {
  const W = 1024, H = 512;
  const rng = createRng(5192);
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#2f642c"; ctx.fillRect(0, 0, W, H);
  const stripes = 16, sw = W / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#3c7a34" : "#2d6028";
    ctx.fillRect(i * sw, 0, sw + 1, H);
  }
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(110,175,78,0.14)" : "rgba(18,48,18,0.16)";
    ctx.fillRect(rng() * W, rng() * H, 1.6, 2.6);
  }
  const padX = 48, padY = 38, fw = W - padX * 2, fh = H - padY * 2;
  ctx.strokeStyle = "rgba(244,246,240,0.92)"; ctx.lineWidth = 4.5;
  ctx.strokeRect(padX, padY, fw, fh);
  ctx.beginPath(); ctx.moveTo(W / 2, padY); ctx.lineTo(W / 2, padY + fh); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 56, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(padX, H / 2 - 110, 128, 220);
  ctx.strokeRect(padX + fw - 128, H / 2 - 110, 128, 220);
  ctx.strokeRect(padX, H / 2 - 54, 48, 108);
  ctx.strokeRect(padX + fw - 48, H / 2 - 54, 48, 108);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createParkingLotTexture(anisotropy = 4) {
  const W = 512, H = 512;
  const rng = createRng(9930);
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#313639"; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 18000; i++) {
    ctx.fillStyle = rng() > 0.45 ? "rgba(102,108,112,0.16)" : "rgba(16,19,21,0.22)";
    ctx.fillRect(rng() * W, rng() * H, 2, 2);
  }
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(62,68,72,0.08)" : "rgba(22,25,28,0.09)";
    ctx.beginPath();
    ctx.arc(rng() * W, rng() * H, 12 + rng() * 34, 0, Math.PI * 2);
    ctx.fill();
  }
  return cfgTex(c, { isColor: true, repeat: [3, 4], anisotropy });
}

export function createFanPlazaTexture(anisotropy = 4) {
  const W = 1024, H = 1024;
  const rng = createRng(6217);
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");

  // Clean matte sandstone/slate plaza stone paving (zero parking lines or bus text!)
  ctx.fillStyle = "#6c6960";
  ctx.fillRect(0, 0, W, H);

  const cols = 12, rows = 16;
  const tw = W / cols, th = H / rows;
  const tones = ["#777368", "#6d695f", "#736f65", "#68645b", "#7c776b"];
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tw * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
      ctx.fillRect(col * tw + offset + 2, r * th + 2, tw - 4, th - 4);
    }
  }
  // Fine matte stone grain
  for (let i = 0; i < 22000; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(240,235,220,0.06)" : "rgba(24,22,20,0.08)";
    ctx.fillRect(rng() * W, rng() * H, 2, 2);
  }
  // Subtle recessed mortar seams
  ctx.strokeStyle = "rgba(42,40,36,0.42)";
  ctx.lineWidth = 3;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath(); ctx.moveTo(0, r * th); ctx.lineTo(W, r * th); ctx.stroke();
  }
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tw * 0.5);
    for (let col = 0; col <= cols + 1; col++) {
      const x = col * tw + offset;
      ctx.beginPath(); ctx.moveTo(x, r * th); ctx.lineTo(x, (r + 1) * th); ctx.stroke();
    }
  }
  // Subtle darker promenade runner linking Gate -> Stage -> Pavilion
  ctx.fillStyle = "rgba(38,44,42,0.22)";
  ctx.fillRect(W * 0.14, 48, W * 0.72, H - 96);
  // Crisp metallic-gold plaza border trim
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = "rgba(212,175,55,0.45)";
  ctx.lineWidth = 5;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createAmberGlowTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,190,48,0.85)");
  g.addColorStop(0.45, "rgba(255,165,24,0.34)");
  g.addColorStop(1, "rgba(255,140,10,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy: 2 });
}

export function createBarricadeStripeTexture(anisotropy = 4) {
  const c = makeCanvas(256, 64);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f4f4ee"; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = "#d93526";
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 8, 64); ctx.lineTo(x - 24, 64);
    ctx.closePath(); ctx.fill();
  }
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createSignboardTexture(title, subtitle = "FUTURE EXPANSION ZONE", badge = "KTFC", anisotropy = 4) {
  const c = makeCanvas(1024, 384);
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 1024, 384);
  grad.addColorStop(0, "#0e1d18");
  grad.addColorStop(1, "#182d25");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1024, 384);
  ctx.strokeStyle = "#d8b45c"; ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 996, 356);

  ctx.fillStyle = "#d8b45c"; ctx.fillRect(42, 42, 184, 56);
  ctx.fillStyle = "#101c17"; ctx.font = "900 32px system-ui, Arial, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(badge, 134, 72);

  ctx.fillStyle = "#d8b45c"; ctx.font = "800 28px system-ui, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("KERALA TUSKERS FC  ·  MASTER PLAN", 252, 72);

  ctx.fillStyle = "#f7f3e8"; ctx.font = "900 58px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 512, 200);

  ctx.fillStyle = "#d8c488"; ctx.font = "700 28px system-ui, Arial, sans-serif";
  ctx.fillText(subtitle, 512, 286);

  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

/**
 * Official matte-black & gold Kerala Tuskers FC #10 jersey texture (wraps front & back).
 * UV orientation matches standard cylinder/capsule torso wrapping: front center at U=0.75 / back at U=0.25.
 */
export function createJerseyTextures() {
  const W = 512, H = 512;
  const frontC = makeCanvas(W, H);
  const backC = makeCanvas(W, H);
  const f = frontC.getContext("2d");
  const b = backC.getContext("2d");

  // Matte-black athletic fabric base
  const fillFabric = (ctx) => {
    ctx.fillStyle = "#141617";
    ctx.fillRect(0, 0, W, H);
    // Subtle woven micro-pattern
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 2);
    // Gold vertical side pinstripes
    ctx.fillStyle = "#d4af37";
    ctx.fillRect(28, 0, 12, H);
    ctx.fillRect(W - 40, 0, 12, H);
    // Gold shoulder & waist trim
    ctx.fillRect(0, 18, W, 16);
    ctx.fillRect(0, H - 22, W, 14);
  };

  fillFabric(f);
  fillFabric(b);

  // Front crest & KTFC chest mark
  f.fillStyle = "#d4af37";
  f.beginPath();
  f.moveTo(318, 120); f.lineTo(352, 120); f.lineTo(352, 158);
  f.lineTo(335, 174); f.lineTo(318, 158); f.closePath();
  f.fill();
  f.fillStyle = "#141617";
  f.font = "900 18px system-ui, Arial, sans-serif";
  f.textAlign = "center"; f.textBaseline = "middle";
  f.fillText("KT", 335, 144);

  // Center sponsor emblem band
  f.fillStyle = "#d4af37";
  f.font = "900 44px system-ui, Arial, sans-serif";
  f.fillText("TUSKERS", W / 2, 248);
  f.fillStyle = "rgba(244,240,224,0.85)";
  f.font = "700 22px system-ui, Arial, sans-serif";
  f.fillText("KERALA FC", W / 2, 290);

  // Back #10 player number & club header
  b.fillStyle = "#d4af37";
  b.textAlign = "center"; b.textBaseline = "middle";
  b.font = "800 34px system-ui, Arial, sans-serif";
  b.fillText("TUSKERS", W / 2, 120);
  b.font = "900 198px system-ui, Arial, sans-serif";
  b.fillText("10", W / 2, 296);

  return {
    front: cfgTex(frontC, { isColor: true, clamp: true }),
    back: cfgTex(backC, { isColor: true, clamp: true }),
  };
}

export function createContactShadowTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  grad.addColorStop(0, "rgba(0,0,0,0.62)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.28)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  return cfgTex(c, { isColor: true, clamp: true });
}

export function createDrainGrateTexture(anisotropy = 4, repeat = [16, 1]) {
  const W = 256, H = 128;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  // Dark weathered concrete curb border top & bottom
  ctx.fillStyle = "#5b5f5c";
  ctx.fillRect(0, 0, W, H);
  // Dark cast-iron metal grate frame
  ctx.fillStyle = "#222629";
  ctx.fillRect(0, 18, W, H - 36);
  // Thin slotted recessed drainage channels
  ctx.fillStyle = "#0b0e10";
  for (let x = 10; x < W - 8; x += 24) {
    ctx.fillRect(x, 28, 12, H - 56);
  }
  // Center reinforcement rib
  ctx.fillStyle = "#2e3336";
  ctx.fillRect(0, H / 2 - 4, W, 8);
  // Subtle metallic highlight edges
  ctx.fillStyle = "rgba(180,192,198,0.18)";
  ctx.fillRect(0, 18, W, 3);
  ctx.fillRect(0, H - 21, W, 3);
  return cfgTex(c, { isColor: true, repeat, anisotropy });
}

export function createSecurityDecalTexture() {
  const W = 512, H = 128;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#121517";
  ctx.fillRect(0, 0, W, H);
  // Metallic-gold tactical side stripe
  ctx.fillStyle = "#d4af37";
  ctx.fillRect(0, 22, W, 10);
  ctx.fillRect(0, H - 28, W, 8);
  // Bold club security title
  ctx.fillStyle = "#f0d47c";
  ctx.font = "900 44px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KTFC SECURITY", W / 2, H / 2 + 2);
  return cfgTex(c, { isColor: true, clamp: true });
}

export function createAlertBadgeTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, S, S);
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 48, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(218, 160, 28, 0.94)";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#1a1f1c";
  ctx.stroke();
  ctx.fillStyle = "#131715";
  ctx.font = "900 72px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", S / 2, S / 2 + 4);
  return cfgTex(c, { isColor: true, clamp: true });
}

export function createSponsorWallTexture(anisotropy = 4) {
  const W = 1024, H = 512;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  // Matte-black press backdrop with subtle diagonal gold sheen pattern
  ctx.fillStyle = "#111615";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(212,175,55,0.16)";
  ctx.lineWidth = 2;
  for (let x = -H; x < W + H; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke();
  }
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  const labels = ["KERALA TUSKERS FC", "OFFICIAL PARTNER", "KTFC MEDIA", "VIRTUAL CAMPUS"];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 3; col++) {
      const cx = 180 + col * 332;
      const cy = 112 + r * 144;
      const text = labels[(r * 3 + col) % labels.length];
      ctx.fillStyle = (r + col) % 2 === 0 ? "#e7c96d" : "#ebe6d8";
      ctx.font = "900 24px system-ui, Arial, sans-serif";
      ctx.fillText(text, cx, cy);
      ctx.fillStyle = "rgba(212,175,55,0.5)";
      ctx.fillRect(cx - 58, cy + 20, 116, 2.5);
    }
  }
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createRedGlowTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,44,44,0.9)");
  g.addColorStop(0.45, "rgba(255,26,26,0.34)");
  g.addColorStop(1, "rgba(255,0,0,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy: 2 });
}

export function createBlueGlowTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(38,132,255,0.9)");
  g.addColorStop(0.45, "rgba(20,104,255,0.34)");
  g.addColorStop(1, "rgba(0,72,255,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy: 2 });
}

export function createStageLedTexture(anisotropy = 4) {
  const W = 1024, H = 384;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  const tex = cfgTex(c, { isColor: true, clamp: true, anisotropy });

  const draw = (time = 0, partyActive = false) => {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (partyActive) {
      const shift = (Math.sin(time * 1.4) + 1) * 0.5;
      grad.addColorStop(0, shift > 0.5 ? "#1b102c" : "#0b1e28");
      grad.addColorStop(0.5, "#151a14");
      grad.addColorStop(1, shift > 0.5 ? "#2e1f08" : "#251133");
    } else {
      grad.addColorStop(0, "#091512");
      grad.addColorStop(0.5, "#10211c");
      grad.addColorStop(1, "#0b1714");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle LED scanline grid
    ctx.fillStyle = "rgba(255,255,255,0.03)";
    for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 2);

    // Animated equalizer bars along bottom edge during Fan Base Party
    if (partyActive) {
      const bars = 32;
      const bw = W / bars;
      for (let i = 0; i < bars; i++) {
        const amp = 0.25 + 0.75 * Math.abs(Math.sin(time * 5.2 + i * 0.55) * Math.cos(time * 2.1 + i * 0.27));
        const bh = 28 + amp * 92;
        ctx.fillStyle = i % 3 === 0 ? "rgba(212,175,55,0.52)" : i % 3 === 1 ? "rgba(232,64,172,0.44)" : "rgba(56,214,255,0.42)";
        ctx.fillRect(i * bw + 4, H - 18 - bh, bw - 8, bh);
      }
    }

    // Crisp outer LED border trim
    ctx.strokeStyle = partyActive ? "#ffe078" : "#d4af37";
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // Accent bars
    ctx.fillStyle = partyActive ? "rgba(255,220,104,0.85)" : "rgba(212,175,55,0.65)";
    ctx.fillRect(140, 88, W - 280, 4);
    ctx.fillRect(140, H - 92, W - 280, 4);

    // Giant glowing club headline
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = partyActive ? "#ffcf4a" : "#d4af37";
    ctx.shadowBlur = partyActive ? 28 : 16;
    ctx.fillStyle = "#f9e7a2";
    ctx.font = "900 76px system-ui, Arial, sans-serif";
    ctx.fillText("KERALA TUSKERS FC", W / 2, H / 2 - 14);
    ctx.shadowBlur = 0;

    ctx.fillStyle = partyActive ? "#ff9be2" : "#d4af37";
    ctx.font = "800 28px system-ui, Arial, sans-serif";
    ctx.fillText(partyActive ? "FAN BASE PARTY  ·  LIVE NIGHT" : "FAN PLAZA  ·  OPEN AIR STAGE", W / 2, H / 2 + 56);

    tex.needsUpdate = true;
  };

  draw(0, false);
  return { texture: tex, draw };
}

export function createStatsBoardTexture(anisotropy = 4) {
  const W = 768, H = 512;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  const tex = cfgTex(c, { isColor: true, clamp: true, anisotropy });

  const draw = (stats = {}) => {
    const day = stats.day ?? 4;
    const fund = stats.audienceFund ?? "₹1,45,500";
    const sponsor = stats.mysterySponsor ?? "₹100 Cr";
    const squad = stats.squad ?? "25/25";
    const label = stats.updatedLabel ?? "KTFC LIVE CAMPUS FEED";

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0b1412");
    bg.addColorStop(1, "#121e1a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle LED dot matrix lines
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1.5);

    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // Header band
    ctx.fillStyle = "#d4af37";
    ctx.fillRect(28, 28, W - 56, 62);
    ctx.fillStyle = "#0e1815";
    ctx.font = "900 28px system-ui, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, W / 2, 60);

    // 2x2 KPI tiles
    const tiles = [
      { k: "CAMPUS DAY", v: `Day ${day}`, x: 36, y: 118 },
      { k: "AUDIENCE FUND", v: fund, x: 396, y: 118 },
      { k: "MYSTERY SPONSOR", v: sponsor, x: 36, y: 300 },
      { k: "SQUAD STATUS", v: squad, x: 396, y: 300 },
    ];
    for (const t of tiles) {
      ctx.fillStyle = "rgba(255,255,255,0.045)";
      ctx.fillRect(t.x, t.y, 336, 156);
      ctx.strokeStyle = "rgba(212,175,55,0.45)";
      ctx.lineWidth = 3;
      ctx.strokeRect(t.x, t.y, 336, 156);

      ctx.fillStyle = "#c9b370";
      ctx.font = "800 22px system-ui, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(t.k, t.x + 168, t.y + 46);

      ctx.fillStyle = "#fff3c4";
      ctx.font = "900 44px system-ui, Arial, sans-serif";
      ctx.fillText(String(t.v), t.x + 168, t.y + 106);
    }

    tex.needsUpdate = true;
  };

  draw();
  return { texture: tex, draw };
}

export function createSecurityOfficeSignTexture(anisotropy = 4) {
  const W = 1024, H = 224;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#101416";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  // Subtle red/blue tactical accent strip corners
  ctx.fillStyle = "#e22626";
  ctx.fillRect(22, 22, 110, 12);
  ctx.fillStyle = "#1d74ff";
  ctx.fillRect(W - 132, 22, 110, 12);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f2d67a";
  ctx.font = "900 46px system-ui, Arial, sans-serif";
  ctx.fillText("KTFC SECURITY OFFICE & COMPLAINTS", W / 2, 106);
  ctx.fillStyle = "#dce6ea";
  ctx.font = "700 24px system-ui, Arial, sans-serif";
  ctx.fillText("24×7 CAMPUS ASSISTANCE  ·  LOST & FOUND  ·  HELP DESK", W / 2, 166);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createHelpDeskTexture(anisotropy = 4) {
  const W = 512, H = 128;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#151a1d";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#d4af37";
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f6df90";
  ctx.font = "900 34px system-ui, Arial, sans-serif";
  ctx.fillText("COMPLAINTS / HELP DESK", W / 2, H / 2 + 2);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createEmergencySignTexture(anisotropy = 4) {
  const W = 1024, H = 224;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#161213";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#c92424";
  ctx.fillRect(0, 0, W, 18);
  ctx.fillRect(0, H - 18, W, 18);
  ctx.strokeStyle = "#f5ece8";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 26, W - 36, H - 52);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffeded";
  ctx.font = "900 44px system-ui, Arial, sans-serif";
  ctx.fillText("FIRE & AMBULANCE EMERGENCY BAY", W / 2, 102);
  ctx.fillStyle = "#ff9d9d";
  ctx.font = "800 24px system-ui, Arial, sans-serif";
  ctx.fillText("24×7 RAPID RESPONSE  ·  KEEP EXIT LANE CLEAR", W / 2, 162);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createPressRoomSignTexture(anisotropy = 4) {
  const W = 1024, H = 224;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0f1716";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f4dc88";
  ctx.font = "900 48px system-ui, Arial, sans-serif";
  ctx.fillText("KTFC MEDIA PRESS ROOM", W / 2, 100);
  ctx.fillStyle = "#d9e3e0";
  ctx.font = "700 25px system-ui, Arial, sans-serif";
  ctx.fillText("LIVE BROADCAST & OB VAN YARD  ·  P18", W / 2, 162);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}

export function createObVanSignTexture(anisotropy = 4) {
  const W = 512, H = 128;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f0f2f0";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#141c1a";
  ctx.fillRect(0, 0, W, 22);
  ctx.fillStyle = "#d4af37";
  ctx.fillRect(0, H - 22, W, 22);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#141c1a";
  ctx.font = "900 36px system-ui, Arial, sans-serif";
  ctx.fillText("KTFC OB LIVE TV", W / 2, H / 2);
  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
}
