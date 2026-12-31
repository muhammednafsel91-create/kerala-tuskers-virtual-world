import * as THREE from "three";

import { createDrainGrateTexture } from "./textures.js";

/**
 * Automatic rain physics & drainage visuals for the 400m x 300m KTFC campus:
 * - Wet ground puddles with animated expanding ripples (fade in with rain, dry slowly after)
 * - Slim, flush ground-level slotted metal drain grates along the asphalt edge draining into a retention pond
 * - Landscaped Rainwater Retention Pond at (82, 86) clear of all zones/roads
 * - Player shoe splashes when walking/sprinting on wet ground
 */
export function buildRainAndDrainage(parent, { concreteMat, isSoftwareGl = false, maxAniso = 4 } = {}) {
  const group = new THREE.Group();
  group.name = "KTFC_RainAndDrainage";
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
    [-2.0, 62, 5.2, 3.8, 0.2],
    [2.4, 78, 4.6, 3.4, -0.4],
    [-1.8, 96, 5.8, 4.0, 0.5],
    [2.0, 114, 4.4, 3.2, -0.2],
    [-22, 47, 6.4, 4.2, 0.1],
    [18, 47, 5.8, 3.8, -0.3],
    [48, 47, 6.2, 4.0, 0.25],
    [-46, 47, 5.6, 3.6, -0.15],
    [0, 32, 6.8, 4.4, 0.0],
    [-18, 14, 7.2, 4.8, 0.3],
    [16, 10, 6.4, 4.6, -0.25],
    [32, 92, 6.2, 4.6, 0.4],
  ];
  const puddleGeo = new THREE.PlaneGeometry(1, 1);
  for (const [px, pz, sx, sz, ry] of puddleSpecs) {
    const m = new THREE.Mesh(puddleGeo, puddleMat);
    m.rotation.order = "YXZ";
    m.rotation.x = -Math.PI / 2;
    m.rotation.y = ry;
    m.position.set(px, 0.056, pz);
    m.scale.set(sx, sz, 1);
    group.add(m);
  }

  // 2. Slim, flush, ground-level concrete curbs + dark metal slotted drain grates (NO giant raised slabs!)
  const ewGrateTex = createDrainGrateTexture(maxAniso, [28, 1]);
  const nsGrateTex = createDrainGrateTexture(maxAniso, [8, 1]);
  const ewGrateMat = new THREE.MeshStandardMaterial({
    map: ewGrateTex,
    roughness: 0.48,
    metalness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const nsGrateMat = new THREE.MeshStandardMaterial({
    map: nsGrateTex,
    roughness: 0.48,
    metalness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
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
        float stream = sin(vUv.x * 28.0 - uTime * (4.0 + uFlow * 6.0)) * 0.5 + 0.5;
        float streak = sin(vUv.y * 12.0 + vUv.x * 16.0 - uTime * 7.5) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.16, 0.30, 0.38), vec3(0.68, 0.84, 0.94), stream * streak * 0.72);
        float alpha = smoothstep(0.05, 0.5, uFlow) * 0.68;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  // East-West flush slotted grate strictly along outer straight asphalt edge BETWEEN intersections (x ∈ [6.2..86.8])
  const ewLen = 80.6;
  const ewMidX = 46.5;
  const ewGrate = new THREE.Mesh(new THREE.PlaneGeometry(ewLen, 0.48), ewGrateMat);
  ewGrate.rotation.x = -Math.PI / 2;
  ewGrate.position.set(ewMidX, 0.039, 51.72);
  ewGrate.receiveShadow = true;
  group.add(ewGrate);
  const ewWater = new THREE.Mesh(new THREE.PlaneGeometry(ewLen - 0.4, 0.24), gutterWaterMat);
  ewWater.rotation.x = -Math.PI / 2;
  ewWater.position.set(ewMidX, 0.043, 51.72);
  group.add(ewWater);

  // Slim flush dark-curb lip along that same straight edge (never crosses any junction)
  const curbMat = new THREE.MeshStandardMaterial({ color: "#4d524f", roughness: 0.9 });
  const ewCurb = new THREE.Mesh(new THREE.BoxGeometry(ewLen, 0.045, 0.12), curbMat);
  ewCurb.position.set(ewMidX, 0.025, 52.0);
  ewCurb.receiveShadow = true;
  group.add(ewCurb);

  // Subtle North-South flush slotted drain channel feeding south edge (z = 54.0) directly into Retention Pond (z = 75.0)
  const nsLen = 21.0;
  const nsMidZ = 64.5;
  const nsGrate = new THREE.Mesh(new THREE.PlaneGeometry(nsLen, 0.48), nsGrateMat);
  nsGrate.rotation.order = "YXZ";
  nsGrate.rotation.x = -Math.PI / 2;
  nsGrate.rotation.y = -Math.PI / 2;
  nsGrate.position.set(82, 0.028, nsMidZ);
  nsGrate.receiveShadow = true;
  group.add(nsGrate);
  const nsWater = new THREE.Mesh(new THREE.PlaneGeometry(nsLen - 0.3, 0.24), gutterWaterMat);
  nsWater.rotation.order = "YXZ";
  nsWater.rotation.x = -Math.PI / 2;
  nsWater.rotation.y = -Math.PI / 2;
  nsWater.position.set(82, 0.032, nsMidZ);
  group.add(nsWater);

  // 3. Landscaped Rainwater Retention Pond at (82, 86), 34m x 22m (clear of Parking [x<=60] & Academy [x>=106])
  const pondX = 82;
  const pondZ = 86;
  const pondW = 32;
  const pondD = 22;

  const rimMat = concreteMat;
  for (const [rx, rz, rw, rd] of [
    [pondX, pondZ - pondD / 2, pondW + 1.6, 1.6],
    [pondX, pondZ + pondD / 2, pondW + 1.6, 1.6],
    [pondX - pondW / 2, pondZ, 1.6, pondD],
    [pondX + pondW / 2, pondZ, 1.6, pondD],
  ]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.34, rd), rimMat);
    rim.position.set(rx, 0.14, rz);
    rim.castShadow = !isSoftwareGl;
    rim.receiveShadow = true;
    group.add(rim);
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
        float w1 = sin(vUv.x * 26.0 + uTime * 1.4) * cos(vUv.y * 22.0 - uTime * 1.1);
        float w2 = sin((vUv.x + vUv.y) * 40.0 + uTime * (2.6 + uRain * 3.0));
        float ripples = (w1 * 0.5 + w2 * 0.5) * (0.04 + uRain * 0.14);
        float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        vec3 deep = vec3(0.06, 0.22, 0.24);
        vec3 shallow = vec3(0.14, 0.36, 0.32);
        vec3 base = mix(shallow, deep, smoothstep(0.0, 0.22, edge));
        vec3 col = mix(base, uSkyColor * 0.9, 0.36 + ripples);
        col += vec3(0.55, 0.72, 0.82) * max(0.0, ripples) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const pondSurface = new THREE.Mesh(new THREE.PlaneGeometry(pondW - 0.6, pondD - 0.6), pondWaterMat);
  pondSurface.rotation.x = -Math.PI / 2;
  pondSurface.position.set(pondX, 0.16, pondZ);
  group.add(pondSurface);

  // Small concrete basin bed beneath water so rim always looks grounded
  const pondBed = new THREE.Mesh(
    new THREE.PlaneGeometry(pondW, pondD),
    new THREE.MeshStandardMaterial({ color: "#1c2a24", roughness: 0.95 }),
  );
  pondBed.rotation.x = -Math.PI / 2;
  pondBed.position.set(pondX, 0.03, pondZ);
  group.add(pondBed);

  // 4. Player Shoe Splashes Pool (single InstancedMesh of tiny droplets)
  const splashCount = 48;
  const splashGeo = new THREE.SphereGeometry(0.045, 5, 4);
  const splashMat = new THREE.MeshStandardMaterial({
    color: "#cde6f5",
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
  });
  const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, splashCount);
  splashInst.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const splashData = Array.from({ length: splashCount }, () => ({
    life: 0,
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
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
    // Pond water level subtly rises during rain and recedes as campus dries
    pondSurface.position.y = 0.14 + sim.currentWetness * 0.14;

    // Shoe splashes when moving on wet ground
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
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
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
    pondBounds: { x: pondX, z: pondZ, w: pondW + 4, d: pondD + 4 },
    blockedAt,
    update,
  };
}
