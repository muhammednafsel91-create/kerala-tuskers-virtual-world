import * as THREE from "three";

function dampAngle(current, target, lambda, dt) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/**
 * Autonomous Road Accident & Emergency Response Manager for Main Concourse.
 * Handles:
 * - Occasional gentle two-car collisions with hazard blinkers, smoke, and hood flames
 * - Live dispatch of Fire Truck & Ambulance from P08 Bay (hiding parked copies)
 * - Firefighters spraying visible water-jet particles until fire & smoke are extinguished
 * - Paramedics tending to injured drivers and loading them into the Ambulance
 * - Police/Security Officer waving a glowing baton to divert oncoming traffic into the clear lane
 */
export function createEmergencyManager({
  group,
  createNpcMesh,
  createVehicle,
  createFireTruck,
  createAmbulance,
  parkedFireTruck,
  parkedAmbulance,
  headlightMat,
  taillightMat,
  isSoftwareGl = false,
  collision = null,
}) {
  const emGroup = new THREE.Group();
  emGroup.name = "EmergencyIncidentSystem";
  group.add(emGroup);

  const hazardMat = new THREE.MeshStandardMaterial({
    color: "#ff9d00",
    emissive: new THREE.Color("#ff8c00"),
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });

  // Two dedicated incident cars (keeps normal parking fleet from getting permanently stuck)
  const accCarA = createVehicle({
    bodyColor: "#2e4b6e",
    style: "sedan",
    headlightMat,
    taillightMat,
    isSoftwareGl,
  });
  const accCarB = createVehicle({
    bodyColor: "#8a2c2c",
    style: "suv",
    headlightMat,
    taillightMat,
    isSoftwareGl,
  });
  const addHazards = (veh) => {
    const w = veh.style === "suv" ? 1.98 : 1.82;
    const len = veh.style === "suv" ? 4.72 : 4.48;
    for (const sx of [-w * 0.42, w * 0.42]) {
      for (const sz of [len / 2 + 0.04, -len / 2 - 0.04]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.1), hazardMat);
        b.position.set(sx, 0.72, sz);
        veh.root.add(b);
      }
    }
    veh.root.visible = false;
    emGroup.add(veh.root);
  };
  addHazards(accCarA);
  addHazards(accCarB);

  // Active dispatched emergency units (mirrors P08 bay models while out on call)
  const activeFireTruck = createFireTruck({ headlightMat, taillightMat, isSoftwareGl });
  activeFireTruck.root.visible = false;
  emGroup.add(activeFireTruck.root);

  const activeAmbulance = createAmbulance({ headlightMat, taillightMat, isSoftwareGl });
  activeAmbulance.root.visible = false;
  emGroup.add(activeAmbulance.root);

  // Responder NPCs (hidden inside vehicles until on scene)
  const makeResponder = (cfg) => {
    const n = createNpcMesh(cfg);
    n.root.visible = false;
    emGroup.add(n.root);
    return n;
  };
  const trafficOfficer = makeResponder({
    shirtColor: "#141719", pantsColor: "#111315", skinColor: "#a77452", role: "guard",
  });
  // Glowing amber/gold traffic baton in officer's right hand
  const batonMat = new THREE.MeshStandardMaterial({
    color: "#ffbb33",
    emissive: new THREE.Color("#ff9900"),
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });
  const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), batonMat);
  baton.position.set(0, -0.52, 0.16);
  baton.rotation.x = Math.PI / 2;
  trafficOfficer.armR.add(baton);

  const firefighters = [
    makeResponder({ shirtColor: "#b82222", pantsColor: "#1a1d20", vestColor: "#e6b835", skinColor: "#8f5d3e", role: "fan" }),
    makeResponder({ shirtColor: "#b82222", pantsColor: "#1a1d20", vestColor: "#e6b835", skinColor: "#b5825d", role: "fan" }),
  ];
  const paramedics = [
    makeResponder({ shirtColor: "#f2f4f2", pantsColor: "#1e3a5f", vestColor: "#2e8b57", skinColor: "#9c6b49", role: "fan" }),
    makeResponder({ shirtColor: "#f2f4f2", pantsColor: "#1e3a5f", vestColor: "#2e8b57", skinColor: "#c28f6a", role: "fan" }),
  ];
  const drivers = [
    makeResponder({ shirtColor: "#39526b", pantsColor: "#1b1d1f", skinColor: "#a77452", role: "fan" }),
    makeResponder({ shirtColor: "#6e4736", pantsColor: "#1b1d1f", skinColor: "#c28f6a", role: "fan" }),
  ];

  // Lightweight instanced particle pools: Smoke, Flames, and Water-Jet
  const SMOKE_N = 24;
  const smokeInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.32, 6, 5),
    new THREE.MeshBasicMaterial({ color: "#4d5258", transparent: true, opacity: 0.56, depthWrite: false }),
    SMOKE_N,
  );
  smokeInst.frustumCulled = false;
  emGroup.add(smokeInst);
  const smokes = Array.from({ length: SMOKE_N }, () => ({
    life: 0, maxLife: 1.5, x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0,
  }));

  const FLAME_N = 14;
  const flameInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.24, 0.72, 6),
    new THREE.MeshBasicMaterial({ color: "#ff7a18", transparent: true, opacity: 0.88, depthWrite: false }),
    FLAME_N,
  );
  flameInst.frustumCulled = false;
  emGroup.add(flameInst);
  const flames = Array.from({ length: FLAME_N }, () => ({
    life: 0, maxLife: 0.55, x: 0, y: -20, z: 0, vy: 0,
  }));

  const WATER_N = 32;
  const waterInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.08, 5, 4),
    new THREE.MeshBasicMaterial({ color: "#9ee2ff", transparent: true, opacity: 0.82, depthWrite: false }),
    WATER_N,
  );
  waterInst.frustumCulled = false;
  emGroup.add(waterInst);
  const waters = Array.from({ length: WATER_N }, () => ({
    life: 0, maxLife: 0.75, x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0,
  }));

  const _dummy = new THREE.Object3D();
  const hideAllParticles = () => {
    _dummy.position.set(0, -20, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    for (let i = 0; i < SMOKE_N; i++) smokeInst.setMatrixAt(i, _dummy.matrix);
    for (let i = 0; i < FLAME_N; i++) flameInst.setMatrixAt(i, _dummy.matrix);
    for (let i = 0; i < WATER_N; i++) waterInst.setMatrixAt(i, _dummy.matrix);
    smokeInst.instanceMatrix.needsUpdate = true;
    flameInst.instanceMatrix.needsUpdate = true;
    waterInst.instanceMatrix.needsUpdate = true;
  };
  hideAllParticles();

  // Dynamic collision registration while crashed cars are on road
  if (collision) {
    collision.addDynamicCircle(() => (accCarA.root.visible ? accCarA.root.position : null), 2.1, "acc_car_a");
    collision.addDynamicCircle(() => (accCarB.root.visible ? accCarB.root.position : null), 2.1, "acc_car_b");
  }

  // Accident state machine
  const state = {
    phase: "IDLE", // IDLE | COLLIDE | DISPATCH | ON_SCENE | RETURN
    timer: 62 + Math.random() * 18, // First accident ~1 min in so observable; rare thereafter
    toggleSide: false,
    sceneX: 28,
    blockedZ: 143.8,
    openZ: 136.2,
    severe: true,
    fireLevel: 1.0,
    patientsLoaded: false,
    sceneTimer: 0,
    fireIdx: 0,
    ambIdx: 0,
    smokePtr: 0,
    flamePtr: 0,
    waterPtr: 0,
    spawnSmokeAccum: 0,
    spawnFlameAccum: 0,
    spawnWaterAccum: 0,
    fireRoute: [],
    ambRoute: [],
    returnRoute: [],
  };

  function startAccident(playerPos, onWorldEvent, onCrash) {
    state.toggleSide = !state.toggleSide;
    state.sceneX = state.toggleSide ? 30 : -30;
    state.blockedZ = state.toggleSide ? 143.8 : 136.2;
    state.openZ = state.toggleSide ? 136.2 : 143.8;
    state.severe = Math.random() < 0.6;
    state.fireLevel = 1.0;
    state.patientsLoaded = false;
    state.sceneTimer = 0;
    state.phase = "COLLIDE";

    const dir = state.toggleSide ? -1 : 1; // direction incoming from
    accCarA.root.position.set(state.sceneX - dir * 5.2, 0.04, state.blockedZ);
    accCarA.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    accCarA.root.visible = true;

    accCarB.root.position.set(state.sceneX + dir * 2.8, 0.04, state.blockedZ + (state.toggleSide ? 0.45 : -0.45));
    accCarB.root.rotation.y = (dir > 0 ? -Math.PI / 2 : Math.PI / 2) + 0.16;
    accCarB.root.visible = true;

    const dToPlayer = playerPos ? Math.hypot(playerPos.x - state.sceneX, playerPos.z - state.blockedZ) : 40;
    onCrash?.(dToPlayer);
    onWorldEvent?.(
      state.severe
        ? "Vehicle fire on Main Concourse — Fire, Ambulance & Security dispatched"
        : "Road accident on Main Concourse — Emergency units dispatched",
    );

    // Build P08 Bay -> South Main Ave -> Main Concourse dispatch paths
    const sx = state.sceneX;
    const bz = state.blockedZ;
    const sign = state.toggleSide ? 1 : -1;
    state.fireRoute = [
      new THREE.Vector3(3.8, 0.04, 189.6),
      new THREE.Vector3(3.8, 0.04, bz),
      new THREE.Vector3(sx - sign * 11.5, 0.04, bz),
    ];
    state.ambRoute = [
      new THREE.Vector3(3.8, 0.04, 180.4),
      new THREE.Vector3(3.8, 0.04, bz),
      new THREE.Vector3(sx + sign * 10.2, 0.04, bz),
    ];
    state.returnRoute = [
      new THREE.Vector3(3.8, 0.04, bz),
      new THREE.Vector3(3.8, 0.04, 185.0),
      new THREE.Vector3(34.5, 0.04, 185.0),
    ];
    state.fireIdx = 0;
    state.ambIdx = 0;
  }

  function stepAlongRoute(obj, route, idx, speed, dt) {
    if (idx >= route.length) return { idx, done: true };
    const wp = route[idx];
    const dx = wp.x - obj.position.x;
    const dz = wp.z - obj.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.65) {
      return { idx: idx + 1, done: idx + 1 >= route.length };
    }
    const yaw = Math.atan2(dx, dz);
    obj.rotation.y = dampAngle(obj.rotation.y, yaw, 5.5, dt);
    const step = Math.min(dist, speed * dt);
    obj.position.x += Math.sin(yaw) * step;
    obj.position.z += Math.cos(yaw) * step;
    return { idx, done: false };
  }

  function update(dt, elapsed, { playerPos, onWorldEvent, onCrash, onSiren, isLow = false }) {
    // Hazard blinker flash
    const hzOn = Math.sin(elapsed * 7.5) > 0;
    hazardMat.emissiveIntensity = hzOn ? 3.2 : 0.14;

    // Emergency roof beacon flashing
    const emFlash = Math.sin(elapsed * 11.0) > 0;
    activeFireTruck.beaconMat.emissiveIntensity = emFlash ? 5.2 : 0.3;
    activeAmbulance.beaconMat.emissiveIntensity = !emFlash ? 5.2 : 0.3;

    if (state.phase === "IDLE") {
      state.timer -= dt;
      if (state.timer <= 0) {
        startAccident(playerPos, onWorldEvent, onCrash);
      }
      return;
    }

    const hoodX = (accCarA.root.position.x + accCarB.root.position.x) * 0.5;
    const hoodZ = (accCarA.root.position.z + accCarB.root.position.z) * 0.5;

    // Smoke & flames while fireLevel > 0.04
    if (state.fireLevel > 0.04) {
      state.spawnSmokeAccum += dt;
      if (state.spawnSmokeAccum > (isLow ? 0.22 : 0.12)) {
        state.spawnSmokeAccum = 0;
        const p = smokes[state.smokePtr];
        state.smokePtr = (state.smokePtr + 1) % SMOKE_N;
        p.life = 1.65; p.maxLife = 1.65;
        p.x = hoodX + (Math.random() - 0.5) * 1.1;
        p.y = 1.25;
        p.z = hoodZ + (Math.random() - 0.5) * 1.1;
        p.vx = (Math.random() - 0.5) * 0.55;
        p.vy = 1.45 + Math.random() * 0.9;
        p.vz = (Math.random() - 0.5) * 0.55;
      }
      if (state.severe) {
        state.spawnFlameAccum += dt;
        if (state.spawnFlameAccum > 0.08) {
          state.spawnFlameAccum = 0;
          const p = flames[state.flamePtr];
          state.flamePtr = (state.flamePtr + 1) % FLAME_N;
          p.life = 0.42; p.maxLife = 0.42;
          p.x = hoodX + (Math.random() - 0.5) * 0.95;
          p.y = 1.05;
          p.z = hoodZ + (Math.random() - 0.5) * 0.85;
          p.vy = 1.6 + Math.random() * 1.1;
        }
      }
    }

    // Update smoke/flame/water particle pools
    let anyS = false;
    for (let i = 0; i < SMOKE_N; i++) {
      const p = smokes[i];
      if (p.life > 0) {
        anyS = true; p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const t = Math.max(0, p.life / p.maxLife);
        const sc = (0.7 + (1 - t) * 2.1) * Math.min(1, t * 2) * state.fireLevel;
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.scale.setScalar(Math.max(0.001, sc));
        _dummy.updateMatrix();
        smokeInst.setMatrixAt(i, _dummy.matrix);
      }
    }
    if (anyS) smokeInst.instanceMatrix.needsUpdate = true;

    let anyF = false;
    for (let i = 0; i < FLAME_N; i++) {
      const p = flames[i];
      if (p.life > 0) {
        anyF = true; p.life -= dt; p.y += p.vy * dt;
        const t = Math.max(0, p.life / p.maxLife);
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.scale.setScalar(Math.max(0.001, t * 1.25 * state.fireLevel));
        _dummy.updateMatrix();
        flameInst.setMatrixAt(i, _dummy.matrix);
      }
    }
    if (anyF) flameInst.instanceMatrix.needsUpdate = true;

    let anyW = false;
    for (let i = 0; i < WATER_N; i++) {
      const p = waters[i];
      if (p.life > 0) {
        anyW = true; p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vy -= 9.5 * dt;
        _dummy.position.set(p.x, Math.max(0.1, p.y), p.z);
        _dummy.scale.setScalar(p.life > 0 ? 1.0 : 0.001);
        _dummy.updateMatrix();
        waterInst.setMatrixAt(i, _dummy.matrix);
      }
    }
    if (anyW) waterInst.instanceMatrix.needsUpdate = true;

    if (state.phase === "COLLIDE") {
      // Gentle forward slide to impact & spawn drivers beside doors
      state.sceneTimer += dt;
      const slide = Math.min(1, state.sceneTimer / 0.85);
      const sign = state.toggleSide ? -1 : 1;
      accCarA.root.position.x = THREE.MathUtils.lerp(state.sceneX - sign * 5.2, state.sceneX - sign * 2.15, slide);
      if (state.sceneTimer >= 1.1) {
        state.phase = "DISPATCH";
        state.sceneTimer = 0;
        // Hide parked P08 vehicles and launch live emergency vehicles
        if (parkedFireTruck?.root) parkedFireTruck.root.visible = false;
        if (parkedAmbulance?.root) parkedAmbulance.root.visible = false;
        activeFireTruck.root.position.set(34.5, 0.04, 189.6);
        activeFireTruck.root.rotation.y = -Math.PI / 2;
        activeFireTruck.root.visible = true;
        activeAmbulance.root.position.set(34.5, 0.04, 180.4);
        activeAmbulance.root.rotation.y = -Math.PI / 2;
        activeAmbulance.root.visible = true;

        // Place shaken drivers beside cars & traffic officer beside open opposite lane
        drivers[0].root.position.set(state.sceneX - 3.0, 0.04, state.blockedZ + (state.toggleSide ? 1.85 : -1.85));
        drivers[0].root.visible = true;
        drivers[1].root.position.set(state.sceneX + 3.0, 0.04, state.blockedZ + (state.toggleSide ? 1.85 : -1.85));
        drivers[1].root.visible = true;

        trafficOfficer.root.position.set(state.sceneX - sign * 7.8, 0.04, state.openZ);
        trafficOfficer.root.rotation.y = state.toggleSide ? -Math.PI / 2 : Math.PI / 2;
        trafficOfficer.root.visible = true;
      }
      return;
    }

    // Subtle waving traffic control officer beside open lane during DISPATCH & ON_SCENE
    if (trafficOfficer.root.visible) {
      trafficOfficer.armR.rotation.x = -1.65;
      trafficOfficer.armR.rotation.z = -0.35 + Math.sin(elapsed * 7.2) * 0.58;
      trafficOfficer.armL.rotation.x = -0.8 + Math.cos(elapsed * 5.0) * 0.35;
    }

    if (state.phase === "DISPATCH") {
      const fRes = stepAlongRoute(activeFireTruck.root, state.fireRoute, state.fireIdx, 10.2, dt);
      const aRes = stepAlongRoute(activeAmbulance.root, state.ambRoute, state.ambIdx, 10.8, dt);
      state.fireIdx = fRes.idx;
      state.ambIdx = aRes.idx;

      if (playerPos) {
        const dSiren = Math.min(
          Math.hypot(playerPos.x - activeFireTruck.root.position.x, playerPos.z - activeFireTruck.root.position.z),
          Math.hypot(playerPos.x - activeAmbulance.root.position.x, playerPos.z - activeAmbulance.root.position.z),
        );
        onSiren?.(dSiren);
      }

      if (fRes.done && aRes.done) {
        state.phase = "ON_SCENE";
        state.sceneTimer = 0;
        const sign = state.toggleSide ? 1 : -1;
        // Deploy 2 firefighters & 2 paramedics
        firefighters[0].root.position.set(state.sceneX - sign * 7.0, 0.04, state.blockedZ - 1.5);
        firefighters[1].root.position.set(state.sceneX - sign * 7.0, 0.04, state.blockedZ + 1.5);
        for (const ff of firefighters) {
          ff.root.rotation.y = Math.atan2(hoodX - ff.root.position.x, hoodZ - ff.root.position.z);
          ff.root.visible = true;
        }
        paramedics[0].root.position.set(drivers[0].root.position.x + 0.9, 0.04, drivers[0].root.position.z);
        paramedics[1].root.position.set(drivers[1].root.position.x - 0.9, 0.04, drivers[1].root.position.z);
        for (let i = 0; i < 2; i++) {
          paramedics[i].root.rotation.y = Math.atan2(
            drivers[i].root.position.x - paramedics[i].root.position.x,
            drivers[i].root.position.z - paramedics[i].root.position.z,
          );
          paramedics[i].root.visible = true;
        }
      }
      return;
    }

    if (state.phase === "ON_SCENE") {
      state.sceneTimer += dt;

      // Firefighters spray visible parabolic water-jet onto the hood until fire & smoke are out
      if (state.fireLevel > 0.02) {
        state.fireLevel = Math.max(0, state.fireLevel - dt * 0.14);
        state.spawnWaterAccum += dt;
        if (state.spawnWaterAccum > (isLow ? 0.09 : 0.04)) {
          state.spawnWaterAccum = 0;
          for (const ff of firefighters) {
            ff.armR.rotation.x = -1.25;
            ff.armL.rotation.x = -1.1;
            const p = waters[state.waterPtr];
            state.waterPtr = (state.waterPtr + 1) % WATER_N;
            p.life = 0.65; p.maxLife = 0.65;
            p.x = ff.root.position.x;
            p.y = 1.28;
            p.z = ff.root.position.z;
            const dx = hoodX - p.x;
            const dz = hoodZ - p.z;
            const flight = 0.62;
            p.vx = dx / flight + (Math.random() - 0.5) * 0.55;
            p.vz = dz / flight + (Math.random() - 0.5) * 0.55;
            p.vy = 2.95 + Math.random() * 0.6;
          }
        }
      }

      // Paramedics tend to drivers for ~6.5s then escort them into the ambulance
      if (state.sceneTimer < 6.5) {
        for (let i = 0; i < 2; i++) {
          paramedics[i].armL.rotation.x = -0.9 + Math.sin(elapsed * 5 + i) * 0.25;
          paramedics[i].armR.rotation.x = -0.9 + Math.cos(elapsed * 5 + i) * 0.25;
          drivers[i].armL.rotation.x = -0.5;
        }
      } else {
        for (let i = 0; i < 2; i++) {
          const ax = activeAmbulance.root.position.x;
          const az = activeAmbulance.root.position.z;
          for (const person of [drivers[i], paramedics[i]]) {
            const dx = ax - person.root.position.x;
            const dz = az - person.root.position.z;
            const d = Math.hypot(dx, dz);
            if (d > 1.2) {
              const yaw = Math.atan2(dx, dz);
              person.root.rotation.y = dampAngle(person.root.rotation.y, yaw, 6, dt);
              const step = Math.min(d, 2.2 * dt);
              person.root.position.x += Math.sin(yaw) * step;
              person.root.position.z += Math.cos(yaw) * step;
              const sw = Math.sin(elapsed * 7 + i) * 0.42;
              person.legL.rotation.x = sw; person.legR.rotation.x = -sw;
            } else {
              person.root.visible = false;
            }
          }
        }
        state.patientsLoaded = !drivers[0].root.visible && !drivers[1].root.visible;
      }

      if (state.fireLevel <= 0.02 && state.patientsLoaded && state.sceneTimer > 9.0) {
        // Clear wreckage & responders; send Fire Truck & Ambulance back to P08 Bay
        accCarA.root.visible = false;
        accCarB.root.visible = false;
        trafficOfficer.root.visible = false;
        for (const ff of firefighters) ff.root.visible = false;
        for (const pm of paramedics) pm.root.visible = false;
        for (const dr of drivers) dr.root.visible = false;
        hideAllParticles();
        state.fireIdx = 0;
        state.ambIdx = 0;
        state.phase = "RETURN";
        onWorldEvent?.("Scene cleared — Traffic flowing normally");
      }
      return;
    }

    if (state.phase === "RETURN") {
      const fRes = stepAlongRoute(activeFireTruck.root, state.returnRoute, state.fireIdx, 9.5, dt);
      const aRes = stepAlongRoute(activeAmbulance.root, state.returnRoute, state.ambIdx, 9.8, dt);
      state.fireIdx = fRes.idx;
      state.ambIdx = aRes.idx;
      if (fRes.done && aRes.done) {
        activeFireTruck.root.visible = false;
        activeAmbulance.root.visible = false;
        if (parkedFireTruck?.root) parkedFireTruck.root.visible = true;
        if (parkedAmbulance?.root) parkedAmbulance.root.visible = true;
        state.phase = "IDLE";
        state.timer = 150 + Math.random() * 60; // Rare subsequent accidents (~2.5–3.5 min)
      }
    }
  }

  return {
    update,
    getTrafficBlock: () =>
      state.phase === "COLLIDE" || state.phase === "DISPATCH" || state.phase === "ON_SCENE"
        ? { active: true, x: state.sceneX, blockedZ: state.blockedZ, openZ: state.openZ }
        : { active: false },
  };
}
