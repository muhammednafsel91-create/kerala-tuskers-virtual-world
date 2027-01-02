import * as THREE from "three";
import { KTFC_CONFIG, WEATHER_STATES } from "./config.js";
import { createFacetedCloudField } from "./geometricStyle.js";

/**
 * Formats simulation hour (0..24) into "08:30 AM" / "06:15 PM".
 */
export function formatGameTime(hour24) {
  const wrapped = ((hour24 % 24) + 24) % 24;
  const h = Math.floor(wrapped);
  const m = Math.floor((wrapped - h) * 60);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
}

/**
 * Sky Dome GLSL shader driven continuously by 24h solar elevation + weather cloud cover + stars + lightning.
 */
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(960, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSkyTop: { value: new THREE.Color("#1f64b8") },
      uSkyMid: { value: new THREE.Color("#69ace6") },
      uSkyHorizon: { value: new THREE.Color("#d9edf8") },
      uGroundBounce: { value: new THREE.Color("#48653c") },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.5, 0.4).normalize() },
      uSunColor: { value: new THREE.Color("#fff3d6") },
      uSunIntensity: { value: 1.3 },
      uStarOpacity: { value: 0.0 },
      uCloudColor: { value: new THREE.Color("#ffffff") },
      uCloudOpacity: { value: 0.42 },
      uFlash: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyHorizon;
      uniform vec3 uGroundBounce;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunIntensity;
      uniform float uStarOpacity;
      uniform vec3 uCloudColor;
      uniform float uCloudOpacity;
      uniform float uFlash;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }
      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(-0.02, 0.34, h));
        sky = mix(sky, uSkyTop, smoothstep(0.24, 0.92, h));
        sky = mix(sky, uGroundBounce, smoothstep(0.02, -0.18, h));

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunAmt, 6.0) * 0.34 * uSunIntensity;
        float innerHalo = pow(sunAmt, 52.0) * 0.66 * uSunIntensity;
        float disk = smoothstep(0.9983, 0.9994, sunAmt) * 1.9 * uSunIntensity;
        sky += uSunColor * (halo + innerHalo + disk) * smoothstep(-0.08, 0.08, h);

        if (h > 0.02) {
          vec2 cuv = dir.xz / (h + 0.18) * 1.24;
          cuv.x += uTime * 0.011;
          cuv.y += uTime * 0.004;
          float n = fbm(cuv);
          float threshold = mix(0.56, 0.24, uCloudOpacity);
          float cm = smoothstep(threshold, threshold + 0.32, n);
          float hf = smoothstep(0.02, 0.2, h);
          float lit = 0.76 + 0.24 * pow(sunAmt, 2.5);
          sky = mix(sky, uCloudColor * lit, cm * hf * min(1.0, uCloudOpacity + 0.22));
        }
        if (uStarOpacity > 0.01 && h > 0.06) {
          vec2 sg = floor(dir.xz / (h + 0.35) * 120.0);
          float s = hash21(sg);
          float star = step(0.9945, s);
          float tw = 0.6 + 0.4 * sin(uTime * 2.2 + s * 60.0);
          sky += vec3(0.92, 0.95, 1.0) * star * tw * smoothstep(0.06, 0.32, h) * uStarOpacity;
        }
        sky += vec3(0.76, 0.84, 1.0) * uFlash;
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Lightweight single-draw-call BufferGeometry rain streak system orbiting around the camera.
 */
function createRainSystem(scene, isMobile) {
  const count = isMobile ? 520 : 1100;
  const positions = new Float32Array(count * 6); // 2 vertices per streak
  const offsets = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  const rangeXZ = 72;
  const rangeY = 44;
  for (let i = 0; i < count; i++) {
    offsets[i * 3] = (Math.random() - 0.5) * rangeXZ;
    offsets[i * 3 + 1] = Math.random() * rangeY;
    offsets[i * 3 + 2] = (Math.random() - 0.5) * rangeXZ;
    speeds[i] = 28 + Math.random() * 14;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: "#cadff2",
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);

  return {
    lines,
    mat,
    update(dt, cameraPos, intensity, windStrength, densityScale = 1.0) {
      if (intensity < 0.04) {
        lines.visible = false;
        return;
      }
      lines.visible = true;
      mat.opacity = Math.min(0.62, intensity * 0.58);
      const posAttr = geo.attributes.position;
      const arr = posAttr.array;
      const windX = windStrength * 2.4;
      const activeCount = Math.max(40, Math.floor(count * Math.min(1, intensity) * densityScale));

      for (let i = 0; i < activeCount; i++) {
        let ox = offsets[i * 3];
        let oy = offsets[i * 3 + 1];
        let oz = offsets[i * 3 + 2];

        oy -= speeds[i] * dt;
        ox += windX * dt;
        if (oy < 0) oy += rangeY;
        if (ox > rangeXZ / 2) ox -= rangeXZ;
        offsets[i * 3] = ox;
        offsets[i * 3 + 1] = oy;

        const wx = cameraPos.x + ox;
        const wy = oy;
        const wz = cameraPos.z + oz;
        const len = 1.6 + intensity * 1.4;
        const idx = i * 6;
        arr[idx] = wx;
        arr[idx + 1] = wy;
        arr[idx + 2] = wz;
        arr[idx + 3] = wx - windX * 0.06;
        arr[idx + 4] = wy + len;
        arr[idx + 5] = wz;
      }
      geo.setDrawRange(0, activeCount * 2);
      posAttr.needsUpdate = true;
    },
  };
}

export function createLightingAndWeather(
  scene,
  { isSoftwareGl = false, isMobile = false, weatherAudio = null } = {},
) {
  const skyDome = createSkyDome();
  scene.add(skyDome);
  const facetedClouds = createFacetedCloudField(scene, { isSoftwareGl });

  const hemi = new THREE.HemisphereLight(0xcfe7ff, 0x465d35, 1.1);
  hemi.position.set(0, 120, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d2, 2.9);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
  keyLight.shadow.camera.near = 20;
  keyLight.shadow.camera.far = 720;
  keyLight.shadow.camera.left = -320;
  keyLight.shadow.camera.right = 320;
  keyLight.shadow.camera.top = 290;
  keyLight.shadow.camera.bottom = -290;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.04;
  keyLight.shadow.radius = 2.6;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xaac8f0, 0.35);
  rimLight.position.set(90, 50, -100);
  scene.add(rimLight);

  scene.fog = new THREE.FogExp2(0xc8e0ef, 0.00145);
  const rain = createRainSystem(scene, isMobile);

  // Pick weighted random next weather state
  const pickNextWeather = (currentId) => {
    const candidates = WEATHER_STATES.filter((w) => w.id !== currentId);
    const total = candidates.reduce((acc, w) => acc + w.weight, 0);
    let r = Math.random() * total;
    for (const c of candidates) {
      r -= c.weight;
      if (r <= 0) return c;
    }
    return WEATHER_STATES[0];
  };

  const randomDuration = () => {
    const [minS, maxS] = KTFC_CONFIG.WEATHER_CHANGE_RANGE_SEC;
    return minS + Math.random() * (maxS - minS);
  };

  let qualityPreset = "high";

  // Simulation state (starts Day 1 · 08:30 AM, Clear Sunny)
  const sim = {
    day: KTFC_CONFIG.START_DAY,
    hour: KTFC_CONFIG.START_HOUR,
    speedMultiplier: 1,
    weather: WEATHER_STATES[0],
    weatherTimer: randomDuration(),
    drySeconds: 20,
    lampsOn: false,
    currentCloudOpacity: 0.42,
    currentCloudDarkness: 1.0,
    currentWind: 0.75,
    gustWind: 0.75,
    currentRain: 0.0,
    currentWetness: 0.0,
    currentFogMult: 1.0,
    currentSunMult: 1.0,
    skyHorizonColor: new THREE.Color("#d9edf8"),
    lightningFlash: 0.0,
    nextLightningTimer: 10 + Math.random() * 14,
    isLow: false,
  };

  // Reusable color anchors (no GC in loop)
  const _dayTop = new THREE.Color("#1f64b8");
  const _dayMid = new THREE.Color("#69ace6");
  const _dayHor = new THREE.Color("#d9edf8");
  const _goldTop = new THREE.Color("#33447a");
  const _goldMid = new THREE.Color("#cf7458");
  const _goldHor = new THREE.Color("#ffc67d");
  const _nightTop = new THREE.Color("#040917");
  const _nightMid = new THREE.Color("#0d1c36");
  const _nightHor = new THREE.Color("#1e3556");
  const _overcast = new THREE.Color("#56606b");
  const _sunWarm = new THREE.Color("#ffae5c");
  const _sunDay = new THREE.Color("#fff4d8");
  const _moon = new THREE.Color("#b8d0fa");
  const _cloudLight = new THREE.Color("#ffffff");
  const _cloudDark = new THREE.Color("#3e4752");
  const _hemiDay = new THREE.Color("#d2e9ff");
  const _hemiNight = new THREE.Color("#2e4d7d");
  const _hemiGroundDay = new THREE.Color("#486238");
  const _hemiGroundNight = new THREE.Color("#142218");

  const _top = new THREE.Color();
  const _mid = new THREE.Color();
  const _hor = new THREE.Color();
  const _sunCol = new THREE.Color();
  const _cloudCol = new THREE.Color();
  const _sunDir = new THREE.Vector3();

  const update = (dt, elapsed, renderer, cameraPos, campusRefs) => {
    const scaledDt = dt * sim.speedMultiplier;

    // Advance 24h cycle (720 real sec = 24h at 1x)
    const hoursPerSec = 24 / KTFC_CONFIG.DAY_DURATION_REAL_SECONDS;
    sim.hour += scaledDt * hoursPerSec;
    if (sim.hour >= 24) {
      sim.hour -= 24;
      sim.day += 1;
    }

    // Weighted random weather transitions
    sim.weatherTimer -= scaledDt;
    if (sim.weatherTimer <= 0) {
      sim.weather = pickNextWeather(sim.weather.id);
      sim.weatherTimer = randomDuration();
    }

    // Track continuous dry time for auto retractable roof reopening
    if (sim.weather.isRain) {
      sim.drySeconds = 0;
    } else {
      sim.drySeconds += scaledDt;
    }

    // Smoothly blend weather parameters; wetness increases faster during rain and dries gradually after
    const wk = 1 - Math.exp(-0.55 * Math.max(dt, 0.01));
    sim.currentCloudOpacity = THREE.MathUtils.lerp(sim.currentCloudOpacity, sim.weather.cloudOpacity, wk);
    sim.currentCloudDarkness = THREE.MathUtils.lerp(sim.currentCloudDarkness, sim.weather.cloudDarkness, wk);
    sim.currentWind = THREE.MathUtils.lerp(sim.currentWind, sim.weather.windStrength, wk);
    sim.currentRain = THREE.MathUtils.lerp(sim.currentRain, sim.weather.rainIntensity, wk);
    sim.currentFogMult = THREE.MathUtils.lerp(sim.currentFogMult, sim.weather.fogMult, wk);
    sim.currentSunMult = THREE.MathUtils.lerp(sim.currentSunMult, sim.weather.sunMult, wk);

    // Organic gusting wind layered over baseline weather wind strength
    const gustWave =
      1.0 +
      Math.sin(elapsed * 0.43) * 0.28 +
      Math.sin(elapsed * 1.13 + 0.9) * 0.16 +
      Math.sin(elapsed * 2.17 + 1.8) * 0.08;
    sim.gustWind = Math.max(0.35, sim.currentWind * gustWave);

    // Realistic wetness accumulation & gradual drying once rain stops
    const wetRate = sim.weather.wetness > sim.currentWetness ? 0.18 : 0.042;
    const wetK = 1 - Math.exp(-wetRate * Math.max(dt, 0.01));
    sim.currentWetness = THREE.MathUtils.lerp(sim.currentWetness, sim.weather.wetness, wetK);

    // Occasional lightning flash with 1.5–3.0s delayed thunder during Heavy Monsoon Rain
    if (sim.weather.lightning) {
      sim.nextLightningTimer -= dt;
      if (sim.nextLightningTimer <= 0) {
        sim.lightningFlash = 0.92;
        const delaySec = 1.5 + Math.random() * 1.5;
        weatherAudio?.scheduleThunder(delaySec, 0.9);
        sim.nextLightningTimer = 9 + Math.random() * 15;
      }
    }
    sim.lightningFlash = Math.max(0, sim.lightningFlash - dt * 2.6);

    // Solar arc from 06:00 (sunrise East) -> 12:00 (zenith) -> 18:00 (sunset West)
    const sunAngle = ((sim.hour - 6) / 12) * Math.PI;
    const sunSin = Math.sin(sunAngle); // >0 day, <0 night
    const sunCos = Math.cos(sunAngle);

    if (sunSin >= -0.05) {
      _sunDir.set(sunCos * 0.88, Math.max(0.06, sunSin * 0.9), 0.36).normalize();
    } else {
      _sunDir.set(-sunCos * 0.82, Math.max(0.18, -sunSin * 0.72), -0.45).normalize();
    }

    const dayFactor = THREE.MathUtils.smoothstep(sunSin, -0.08, 0.35);
    const goldenFactor = Math.exp(-Math.pow((sunSin - 0.12) / 0.24, 2)); // strong around sunrise & sunset

    // Sky gradient colors blended seamlessly by time & storm darkness
    _top.copy(_nightTop).lerp(_dayTop, dayFactor).lerp(_goldTop, goldenFactor * 0.55);
    _mid.copy(_nightMid).lerp(_dayMid, dayFactor).lerp(_goldMid, goldenFactor * 0.72);
    _hor.copy(_nightHor).lerp(_dayHor, dayFactor).lerp(_goldHor, goldenFactor * 0.85);

    const stormTint = 1 - sim.currentCloudDarkness;
    _top.lerp(_overcast, stormTint * 0.55 * dayFactor);
    _mid.lerp(_overcast, stormTint * 0.62 * dayFactor);
    _hor.lerp(_overcast, stormTint * 0.5 * dayFactor);

    sim.skyHorizonColor.copy(_hor);

    _sunCol.copy(_moon).lerp(_sunDay, dayFactor).lerp(_sunWarm, goldenFactor * 0.8);
    _cloudCol.copy(_cloudDark).lerp(_cloudLight, sim.currentCloudDarkness * (0.3 + 0.7 * dayFactor));
    if (goldenFactor > 0.2) _cloudCol.lerp(_sunWarm, goldenFactor * 0.35);

    const u = skyDome.material.uniforms;
    u.uTime.value = elapsed;
    u.uSkyTop.value.copy(_top);
    u.uSkyMid.value.copy(_mid);
    u.uSkyHorizon.value.copy(_hor);
    u.uSunDir.value.copy(_sunDir);
    u.uSunColor.value.copy(_sunCol);
    u.uSunIntensity.value = (dayFactor > 0.1 ? 1.35 : 0.45) * sim.currentSunMult;
    u.uStarOpacity.value = (1 - dayFactor) * (1 - sim.currentCloudOpacity * 0.85);
    u.uCloudColor.value.copy(_cloudCol);
    u.uCloudOpacity.value = sim.currentCloudOpacity;
    u.uFlash.value = sim.lightningFlash * 0.68;

    // Lights & exposure
    keyLight.position.copy(_sunDir).multiplyScalar(290);
    keyLight.color.copy(_sunCol);
    keyLight.intensity =
      (THREE.MathUtils.lerp(0.85, 2.95, dayFactor) * sim.currentSunMult) + sim.lightningFlash * 3.2;

    hemi.color.copy(_hemiNight).lerp(_hemiDay, dayFactor);
    hemi.groundColor.copy(_hemiGroundNight).lerp(_hemiGroundDay, dayFactor);
    const mobileLift = isMobile ? 0.1 : 0.0;
    hemi.intensity = THREE.MathUtils.lerp(0.74, 1.24, dayFactor) + mobileLift + sim.lightningFlash * 1.5;

    const isLow = qualityPreset === "low";
    sim.isLow = isLow;
    rimLight.intensity = THREE.MathUtils.lerp(0.62, 0.42, dayFactor) * (isLow ? 0.6 : 1.0);

    scene.fog.color.copy(_hor);
    scene.fog.density =
      THREE.MathUtils.lerp(0.00178, 0.00118, dayFactor) *
      sim.currentFogMult *
      (isLow ? 1.32 : 1.0);
    // Auto Bright & Clear Mobile Display: crisp sunlit day & legible moody night (never pitch black!)
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.28, 1.22, dayFactor) + (isMobile ? 0.05 : 0.0);

    if (scene.environment && "environmentIntensity" in scene) {
      scene.environmentIntensity = THREE.MathUtils.lerp(0.46, 0.92, dayFactor);
    }

    // Auto lights schedule: ON at dusk (18:15), night (<06:00), OR when storm clouds darken the sky
    const stormDark = sim.currentCloudDarkness < 0.62;
    sim.lampsOn =
      sim.hour >= KTFC_CONFIG.LAMP_ON_HOUR ||
      sim.hour < KTFC_CONFIG.LAMP_OFF_HOUR ||
      stormDark;
    const targetLampGlow = sim.lampsOn ? 3.8 : 0.12;
    const targetFloodPower = sim.lampsOn ? 1.0 : 0.0;

    if (campusRefs) {
      const lk = 1 - Math.exp(-3.2 * dt);
      if (campusRefs.lampBulbMat) {
        campusRefs.lampBulbMat.emissiveIntensity = THREE.MathUtils.lerp(
          campusRefs.lampBulbMat.emissiveIntensity,
          targetLampGlow,
          lk,
        );
      }
      if (campusRefs.lampPoolMat) {
        campusRefs.lampPoolMat.opacity = THREE.MathUtils.lerp(
          campusRefs.lampPoolMat.opacity,
          sim.lampsOn ? (isLow ? 0.34 : 0.46) : 0.0,
          lk,
        );
      }
      if (campusRefs.signEmissiveMats) {
        for (const sm of campusRefs.signEmissiveMats) {
          sm.emissiveIntensity = THREE.MathUtils.lerp(
            sm.emissiveIntensity,
            sim.lampsOn ? 0.95 : 0.08,
            lk,
          );
        }
      }
      if (campusRefs.securityNightLights) {
        for (const sl of campusRefs.securityNightLights) {
          const goal = sim.lampsOn && !isLow ? (sl.userData.baseIntensity ?? 22) : 0;
          sl.intensity = THREE.MathUtils.lerp(sl.intensity, goal, lk);
        }
      }
      if (campusRefs.siteFloodMats) {
        for (const m of campusRefs.siteFloodMats) {
          m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, sim.lampsOn ? 3.2 : 0.14, lk);
        }
      }
      if (campusRefs.siteFloodLight) {
        campusRefs.siteFloodLight.intensity = THREE.MathUtils.lerp(
          campusRefs.siteFloodLight.intensity,
          targetFloodPower * (isLow ? 420 : 900),
          lk,
        );
      }
      if (campusRefs.pressRoomWinMat) {
        campusRefs.pressRoomWinMat.emissiveIntensity = THREE.MathUtils.lerp(
          campusRefs.pressRoomWinMat.emissiveIntensity,
          sim.lampsOn ? 2.4 : 0.08,
          lk,
        );
      }
      if (campusRefs.craneBeaconMat) {
        const pulse = Math.sin(elapsed * 4.2) > 0 ? 1.0 : 0.25;
        campusRefs.craneBeaconMat.emissiveIntensity = (sim.lampsOn ? 3.6 : 0.9) * pulse;
      }
      // Realistic wet-surface reflections that dry gradually after rain stops
      if (campusRefs.wettableMats) {
        for (const m of campusRefs.wettableMats) {
          m.roughness = THREE.MathUtils.lerp(m.userData.dryRoughness ?? 0.88, 0.2, sim.currentWetness);
        }
      }
      // Extra glossy wet asphalt sheen reflecting streetlights & headlights during/after rain
      if (campusRefs.wettableRoadMats) {
        for (const rm of campusRefs.wettableRoadMats) {
          rm.roughness = THREE.MathUtils.lerp(rm.userData.dryRoughness ?? 0.86, 0.14, sim.currentWetness);
          rm.envMapIntensity = THREE.MathUtils.lerp(0.95, 1.9, sim.currentWetness);
        }
      }
    }

    // Update drifting faceted geometric clouds, slanted rain streaks & ambient audio
    facetedClouds.update(dt, _cloudCol, sim.currentCloudOpacity, sim.gustWind);
    rain.update(dt, cameraPos, sim.currentRain, sim.gustWind, isLow ? 0.35 : 1.0);
    const distToPlaza = Math.hypot(cameraPos.x - 0, cameraPos.z - 95);
    weatherAudio?.update(sim.currentRain, sim.gustWind, {
      hour: sim.hour,
      distToPlaza,
      partyActive: Boolean(campusRefs?.isPartyActive?.()),
    });
  };

  const setQuality = (preset) => {
    qualityPreset = preset === "low" ? "low" : "high";
    keyLight.castShadow = !isSoftwareGl && qualityPreset === "high";
  };

  return {
    sim,
    setQuality,
    getQuality: () => qualityPreset,
    update,
  };
}
