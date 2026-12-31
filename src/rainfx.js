import * as THREE from "three";
import { createDrainGrateTexture } from "./textures.js";

/**
 * Automatic rain physics & drainage visuals for Master Plan v2 (640m x 540m):
 * - Animated wet ground puddles with expanding ripples
 * - Flush slotted metal storm drain grates along North Perimeter Avenue & East Spine
 * - P26 Stone-Edged Rainwater Harvesting Pond at (+230, -250), size 110m x 48m
 * - Player shoe splashes when walking/sprinting on wet ground
 */
export function buildRainAndDrainage(parent, { concreteMat, isSoftwareGl = false, maxAniso = 4 } = {}) {
  const group = new THREE.Group();
  group.name = "KTFC_RainAndDrainage_V2";
  parent.add(group);

  // 1. Puddles with procedural expanding ripple ShaderMaterial
  const puddleUniforms = {
    uTime: { value: 0 },
    uWetness: { value: 0 },
    uRain: { value: 0 },
    uSkyColor: { value: new THREE.Color("#b4cde0") },
  };
  const puddleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: puddleUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWetness;
      uniform float uRain;
      uniform vec3 uSkyColor;
      varying vec2 vUv;

      float ripple(vec2 uv, vec2 center, float speed, float phase) {
        float d = length(uv - center);
        float t = fract(uTime * speed + phase);
        float radius = t * 0.42;
        float ring = smoothstep(0.025, 0.0, abs(d - radius));
        return ring * (1.0 - t);
      }

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float ang = atan(c.y, c.x);
        float warp = 1.0 + 0.14 * sin(ang * 3.0) + 0.08 * cos(ang * 5.0 + 1.2);
        float dist = length(c) / warp;
        float edge = smoothstep(0.95, 0.48, dist);
        float alpha = edge * smoothstep(0.08, 0.85, uWetness) * 0.62;
        if (alpha < 0.01) discard;

        float r1 = ripple(vUv, vec2(0.38, 0.44), 0.72, 0.1);
        float r2 = ripple(vUv, vec2(0.64, 0.58), 0.88, 0.48);
        float r3 = ripple(vUv, vec2(0.49, 0.30), 0.65, 0.77);
        float rSum = (r1 + r2 + r3) * smoothstep(0.05, 0.6, uRain);

        vec3 base = mix(vec3(0.09, 0.14, 0.18), uSkyColor * 0.88, 0.58);
        vec3 col = base + vec3(0.45, 0.58, 0.68) * rSum * 0.75;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const puddleSpecs = [
    [-2.5, 162, 6.2, 4.4, 0.2],
    [2.8, 198, 5.4, 3.8, -0.3],
    [-42, 140, 7.2, 4.8, 0.1],
    [36, 140, 6.8, 4.6, -0.2],
    [120, 140, 6.2, 4.2, 0.15],
    [-128, 140, 6.4, 4.4, -0.15],
    [-12, 92, 6.0, 4.2, 0.4],
    [18, 108, 5.8, 4.0, -0.3],
    [0, 52.5, 7.4, 4.6, 0.0],
    [-24, 24, 7.0, 4.8, 0.3],
    [18, 18, 6.4, 4.4, -0.2],
    [202.5, 62, 5.2, 6.2, 0.1],
    [185, -216, 7.4, 4.4, 0.05],
    [0, -106, 7.2, 4.6, -0.1],
  ];
  const puddleGeo = new THREE.PlaneGeometry(1, 1);
  for (const [px, pz, sx, sz, ry] of puddleSpecs) {
    const m = new THREE.Mesh(puddleGeo, puddleMat);
    m.rotation.order = "YXZ";
    m.rotation.x = -Math.PI / 2;
    m.rotation.y = ry;
    m.position.set(px, 0.058, pz);
    m.scale.set(sx, sz, 1);
    group.add(m);
  }

  // 2. Flush slotted storm drain grates connected along North Perimeter Avenue -> P26 Pond
  const grateLongTex = createDrainGrateTexture(maxAniso, [40, 1]);
  const grateShortTex = createDrainGrateTexture(maxAniso, [8, 1]);
  const grateLongMat = new THREE.MeshStandardMaterial({
    map: grateLongTex, roughness: 0.48, metalness: 0.72,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const grateShortMat = new THREE.MeshStandardMaterial({
    map: grateShortTex, roughness: 0.48, metalness: 0.72,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });

  const gutterFlowUniforms = {
    uTime: { value: 0 },
    uFlow: { value: 0 },
  };
  const gutterWaterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: gutterFlowUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uFlow;
      varying vec2 vUv;
      void main() {
        float stream = sin(vUv.x * 36.0 - uTime * (4.0 + uFlow * 6.0)) * 0.5 + 0.5;
        float streak = sin(vUv.y * 12.0 + vUv.x * 16.0 - uTime * 7.5) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.16, 0.30, 0.38), vec3(0.68, 0.84, 0.94), stream * streak * 0.72);
        float alpha = smoothstep(0.05, 0.5, uFlow) * 0.68;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  // Main North Perimeter drain grate along z = -222.6 feeding toward P26 (x ∈ [112..282])
  const addGrateEW = (x1, x2, z) => {
    const len = x2 - x1;
    const cx = (x1 + x2) / 2;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.56), grateLongMat);
    g.rotation.x = -Math.PI / 2;
    g.position.set(cx, 0.041, z);
    g.receiveShadow = true;
    group.add(g);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.3, 0.28), gutterWaterMat);
    w.rotation.x = -Math.PI / 2;
    w.position.set(cx, 0.045, z);
    group.add(w);
  };
  addGrateEW(112, 282, -222.6);
  addGrateEW(112, 194, 132.4);

  // Short NS storm channel feeding north from z = -222.6 straight into P26 south stone rim (z = -226)
  for (const ix of [198, 224, 260]) {
    const ch = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.56), grateShortMat);
    ch.rotation.order = "YXZ";
    ch.rotation.x = -Math.PI / 2;
    ch.rotation.y = Math.PI / 2;
    ch.position.set(ix, 0.041, -224.4);
    group.add(ch);
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.28), gutterWaterMat);
    cw.rotation.order = "YXZ";
    cw.rotation.x = -Math.PI / 2;
    cw.rotation.y = Math.PI / 2;
    cw.position.set(ix, 0.045, -224.4);
    group.add(cw);
  }

  // Long NS flush slotted drain along East Spine (x = 208.1) running north from Main Concourse to P26
  const eastDrain = new THREE.Mesh(new THREE.PlaneGeometry(350, 0.54), grateLongMat);
  eastDrain.rotation.order = "YXZ";
  eastDrain.rotation.x = -Math.PI / 2;
  eastDrain.rotation.y = Math.PI / 2;
  eastDrain.position.set(208.1, 0.041, -38);
  eastDrain.receiveShadow = true;
  group.add(eastDrain);
  const eastDrainW = new THREE.Mesh(new THREE.PlaneGeometry(349.6, 0.26), gutterWaterMat);
  eastDrainW.rotation.order = "YXZ";
  eastDrainW.rotation.x = -Math.PI / 2;
  eastDrainW.rotation.y = Math.PI / 2;
  eastDrainW.position.set(208.1, 0.045, -38);
  group.add(eastDrainW);

  // 3. P26 Stone-Edged Rainwater Harvesting Pond at (+230, -250), size 110m x 48m
  const pondX = 230;
  const pondZ = -250;
  const pondW = 110;
  const pondD = 48;

  const stoneMat = concreteMat;
  for (const [rx, rz, rw, rd] of [
    [pondX, pondZ - pondD / 2 + 1.0, pondW, 2.0],
    [pondX, pondZ + pondD / 2 - 1.0, pondW, 2.0],
    [pondX - pondW / 2 + 1.0, pondZ, 2.0, pondD - 4.0],
    [pondX + pondW / 2 - 1.0, pondZ, 2.0, pondD - 4.0],
  ]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.42, rd), stoneMat);
    rim.position.set(rx, 0.19, rz);
    rim.castShadow = !isSoftwareGl;
    rim.receiveShadow = true;
    group.add(rim);
  }

  // Subtle gold stone trim corner bollards matching campus aesthetic
  const capMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.34, metalness: 0.78 });
  const bollGeo = new THREE.CylinderGeometry(0.24, 0.28, 1.35, 8);
  for (const [bx, bz] of [
    [pondX - pondW / 2 + 1, pondZ - pondD / 2 + 1],
    [pondX + pondW / 2 - 1, pondZ - pondD / 2 + 1],
    [pondX - pondW / 2 + 1, pondZ + pondD / 2 - 1],
    [pondX + pondW / 2 - 1, pondZ + pondD / 2 - 1],
  ]) {
    const b = new THREE.Mesh(bollGeo, capMat);
    b.position.set(bx, 0.85, bz);
    group.add(b);
  }

  const pondUniforms = {
    uTime: { value: 0 },
    uRain: { value: 0 },
    uSkyColor: { value: new THREE.Color("#9bc0db") },
  };
  const pondWaterMat = new THREE.ShaderMaterial({
    uniforms: pondUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRain;
      uniform vec3 uSkyColor;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 48.0 + uTime * 1.4) * cos(vUv.y * 26.0 - uTime * 1.1);
        float w2 = sin((vUv.x * 1.8 + vUv.y) * 44.0 + uTime * (2.6 + uRain * 3.0));
        float ripples = (w1 * 0.5 + w2 * 0.5) * (0.04 + uRain * 0.14);
        float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        vec3 deep = vec3(0.05, 0.22, 0.26);
        vec3 shallow = vec3(0.13, 0.36, 0.34);
        vec3 base = mix(shallow, deep, smoothstep(0.0, 0.22, edge));
        vec3 col = mix(base, uSkyColor * 0.9, 0.36 + ripples);
        col += vec3(0.55, 0.72, 0.82) * max(0.0, ripples) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const pondSurface = new THREE.Mesh(new THREE.PlaneGeometry(pondW - 4.0, pondD - 4.0), pondWaterMat);
  pondSurface.rotation.x = -Math.PI / 2;
  pondSurface.position.set(pondX, 0.2, pondZ);
  group.add(pondSurface);

  const pondBed = new THREE.Mesh(
    new THREE.PlaneGeometry(pondW - 2.0, pondD - 2.0),
    new THREE.MeshStandardMaterial({ color: "#1a2822", roughness: 0.95 }),
  );
  pondBed.rotation.x = -Math.PI / 2;
  pondBed.position.set(pondX, 0.04, pondZ);
  group.add(pondBed);

  // 4. Player Shoe Splashes Pool
  const splashCount = 48;
  const splashGeo = new THREE.SphereGeometry(0.045, 5, 4);
  const splashMat = new THREE.MeshStandardMaterial({
    color: "#cde6f5", roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.82,
  });
  const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, splashCount);
  splashInst.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const splashData = Array.from({ length: splashCount }, () => ({
    life: 0, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0,
  }));
  splashData.forEach((_, i) => {
    dummy.position.set(0, -10, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    splashInst.setMatrixAt(i, dummy.matrix);
  });
  splashInst.instanceMatrix.needsUpdate = true;
  group.add(splashInst);

  let nextSplashIdx = 0;
  let splashAccum = 0;
  const spawnSplash = (px, pz, intensity) => {
    const burst = Math.min(4, 2 + Math.floor(intensity * 2));
    for (let i = 0; i < burst; i++) {
      const s = splashData[nextSplashIdx];
      nextSplashIdx = (nextSplashIdx + 1) % splashCount;
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.4;
      s.life = 0.28 + Math.random() * 0.22;
      s.x = px + Math.cos(ang) * 0.18;
      s.y = 0.08;
      s.z = pz + Math.sin(ang) * 0.18;
      s.vx = Math.cos(ang) * spd;
      s.vy = 1.6 + Math.random() * 1.4;
      s.vz = Math.sin(ang) * spd;
    }
  };

  const blockedAt = (x, z) =>
    Math.abs(x - pondX) <= pondW / 2 + 0.5 && Math.abs(z - pondZ) <= pondD / 2 + 0.5;

  const update = (dt, elapsed, sim, playerState) => {
    puddleUniforms.uTime.value = elapsed;
    puddleUniforms.uWetness.value = sim.currentWetness;
    puddleUniforms.uRain.value = sim.currentRain;
    if (sim.skyHorizonColor) {
      puddleUniforms.uSkyColor.value.copy(sim.skyHorizonColor);
      pondUniforms.uSkyColor.value.copy(sim.skyHorizonColor);
    }

    const flowLevel = Math.max(sim.currentRain, sim.currentWetness * 0.65);
    gutterFlowUniforms.uTime.value = elapsed;
    gutterFlowUniforms.uFlow.value = flowLevel;

    pondUniforms.uTime.value = elapsed;
    pondUniforms.uRain.value = sim.currentRain;
    pondSurface.position.y = 0.16 + sim.currentWetness * 0.18;

    if (playerState && playerState.moving && playerState.onGround && sim.currentWetness > 0.25) {
      splashAccum += dt * (playerState.sprinting ? 18 : 10);
      if (splashAccum >= 1) {
        splashAccum = 0;
        spawnSplash(playerState.x, playerState.z, sim.currentWetness);
      }
    }

    let anyActive = false;
    for (let i = 0; i < splashCount; i++) {
      const s = splashData[i];
      if (s.life > 0) {
        anyActive = true;
        s.life -= dt;
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        s.vy -= 9.8 * dt;
        const sc = s.life > 0 ? Math.min(1, s.life * 3.5) : 0.001;
        dummy.position.set(s.x, Math.max(0.05, s.y), s.z);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        splashInst.setMatrixAt(i, dummy.matrix);
      }
    }
    if (anyActive) splashInst.instanceMatrix.needsUpdate = true;
  };

  return {
    pondBounds: { x: pondX, z: pondZ, w: pondW, d: pondD },
    blockedAt,
    update,
  };
}
