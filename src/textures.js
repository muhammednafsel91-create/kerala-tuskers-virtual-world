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
  const W = 1024, H = 640;
  const rng = createRng(9930);
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#353a3d"; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 22000; i++) {
    ctx.fillStyle = rng() > 0.45 ? "rgba(105,112,114,0.18)" : "rgba(18,22,24,0.22)";
    ctx.fillRect(rng() * W, rng() * H, 2, 2);
  }
  ctx.strokeStyle = "rgba(240,242,235,0.86)"; ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Left parking bank (cars)
  for (let i = 0; i <= 5; i++) {
    const x = 44 + i * 74;
    ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 220); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 320); ctx.lineTo(x, 480); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(44, 60); ctx.lineTo(414, 60);
  ctx.moveTo(44, 480); ctx.lineTo(414, 480);
  ctx.stroke();

  // Right parking bank + Coach / Team Bus Bay Zone
  for (let i = 0; i <= 5; i++) {
    const x = 594 + i * 74;
    ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 220); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(594, 60); ctx.lineTo(964, 60); ctx.stroke();

  // Yellow striped Bus Bay Zone on South-East quadrant
  ctx.strokeStyle = "#e0bd56"; ctx.lineWidth = 6;
  ctx.strokeRect(610, 320, 348, 175);
  for (let i = 1; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(610 + i * 116, 320); ctx.lineTo(610 + i * 116, 495); ctx.stroke();
  }
  ctx.fillStyle = "rgba(224,189,86,0.9)";
  ctx.font = "900 28px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TEAM & COACH BUS BAYS", 784, 542);

  // Center pedestrian fan plaza promenade border
  ctx.fillStyle = "rgba(218,182,76,0.85)";
  ctx.fillRect(468, 20, 12, H - 40);
  ctx.fillRect(544, 20, 12, H - 40);
  ctx.fillStyle = "rgba(235,238,232,0.72)";
  ctx.font = "800 26px system-ui, Arial, sans-serif";
  ctx.fillText("P  ·  PARKING & FAN PLAZA", 229, 542);

  return cfgTex(c, { isColor: true, clamp: true, anisotropy });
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
