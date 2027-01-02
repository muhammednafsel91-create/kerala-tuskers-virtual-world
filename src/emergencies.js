import * as THREE from "three";

function dampAngle(current, target, lambda, dt) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function angleDiff(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/**
 * Autonomous Road Accident & Emergency Response Manager for Main Concourse.
 * MANDATORY POLICE SUV RULE (100% of accidents, zero teleports):
 * - ALWAYS dispatches the P07 Station Police SUV alongside Fire Truck & Ambulance
 * - Police SUV parks on the approach side of the blocked lane with RED/BLUE lights flashing
 * - 2 Police Officers physically exit the SUV, walk beside the open lane, and wave arms/batons
 * - They remain until fire is extinguished, patients are loaded, and crashed cars are cleared
 * - Both officers physically walk back & board the Police SUV before it departs
 * - Police SUV physically drives back along the roads to P07, parks in its exact bay, and turns OFF lights
 */
export function createEmergencyManager({
  group,
  createNpcMesh,
  createVehicle,
  createFireTruck,
  createAmbulance,
  parkedFireTruck,
  parkedAmbulance,
  policeSuv,
  p07Bay,
  isPoliceBusy = () => false,
  onPoliceClaim = () => {},
  onPoliceRelease = () => {},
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

  // Responder NPCs (hidden inside vehicles until physically exiting on scene)
  const makeResponder = (cfg) => {
    const n = createNpcMesh(cfg);
    n.root.visible = false;
    emGroup.add(n.root);
    return n;
  };

  // Two Police Officers dispatched INSIDE the P07 Police SUV
  const batonMat = new THREE.MeshStandardMaterial({
    color: "#ffbb33",
    emissive: new THREE.Color("#ff9900"),
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });
  const policeOfficers = [0, 1].map((idx) => {
    const off = makeResponder({
      shirtColor: "#141719",
      pantsColor: "#111315",
      skinColor: idx === 0 ? "#a77452" : "#8f5d3e",
      role: "guard",
    });
    const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), batonMat);
    baton.position.set(0, -0.52, 0.16);
    baton.rotation.x = Math.PI / 2;
    off.armR.add(baton);
    collision?.addDynamicCircle(() => (off.root.visible ? off.root.position : null), 0.42, "acc_police_officer");
    return {
      ...off,
      post: new THREE.Vector3(),
      side: idx === 0 ? -1 : 1, // -1 = left front door, +1 = right front door
      boarded: true,
      atPost: false,
    };
  });

  const firefighters = [
    makeResponder({ shirtColor: "#b82222", pantsColor: "#1a1d20", vestColor: "#e6b835", skinColor: "#8f5d3e", role: "firefighter" }),
    makeResponder({ shirtColor: "#b82222", pantsColor: "#1a1d20", vestColor: "#e6b835", skinColor: "#b5825d", role: "firefighter" }),
  ];
  const paramedics = [
    makeResponder({ shirtColor: "#f2f4f2", pantsColor: "#1e3a5f", vestColor: "#2e8b57", skinColor: "#9c6b49", role: "medic" }),
    makeResponder({ shirtColor: "#f2f4f2", pantsColor: "#1e3a5f", vestColor: "#2e8b57", skinColor: "#c28f6a", role: "medic" }),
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

  // Compute local door world position for Police SUV front doors
  const getSuvDoorWorld = (side = -1, zOff = 0.45, distOut = 1.62) => {
    const yaw = policeSuv.root.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    return {
      x: policeSuv.root.position.x + fx * zOff + rx * (side * distOut),
      z: policeSuv.root.position.z + fz * zOff + rz * (side * distOut),
    };
  };

  // Accident state machine
  // IDLE | COLLIDE | DISPATCH | ON_SCENE | OFFICERS_BOARD | RETURN
  const state = {
    phase: "IDLE",
    timer: 58 + Math.random() * 16,
    toggleSide: false,
    sceneX: 30,
    blockedZ: 143.8,
    openZ: 136.2,
    severe: true,
    fireLevel: 1.0,
    patientsLoaded: false,
    policeArrived: false,
    fireArrived: false,
    ambArrived: false,
    firefightersDeployed: false,
    paramedicsDeployed: false,
    policeOfficersDeployed: false,
    policeDoorTimer: 0,
    policeBoardDoorTimer: 0,
    sceneCleared: false,
    sceneTimer: 0,
    fireIdx: 0,
    ambIdx: 0,
    policeIdx: 0,
    fireRetDone: false,
    ambRetDone: false,
    policeRetDone: false,
    smokePtr: 0,
    flamePtr: 0,
    waterPtr: 0,
    spawnSmokeAccum: 0,
    spawnFlameAccum: 0,
    spawnWaterAccum: 0,
    fireRoute: [],
    ambRoute: [],
    policeRoute: [],
    fireReturnRoute: [],
    ambReturnRoute: [],
    policeReturnRoute: [],
  };

  const bayPos = p07Bay || { x: -17.5, z: 185.0, yaw: Math.PI / 2 };

  function startAccident(playerPos, onWorldEvent, onCrash) {
    // Hard invariant: NEVER start an accident without the Police SUV free to dispatch from P07
    if (!policeSuv || isPoliceBusy()) {
      state.timer = 4.0;
      return false;
    }

    onPoliceClaim("ACCIDENT");
    state.toggleSide = !state.toggleSide;
    const sign = state.toggleSide ? 1 : -1;
    state.sceneX = sign * 30;
    state.blockedZ = state.toggleSide ? 143.8 : 136.2;
    state.openZ = state.toggleSide ? 136.2 : 143.8;
    state.severe = Math.random() < 0.65;
    state.fireLevel = 1.0;
    state.patientsLoaded = false;
    state.policeArrived = false;
    state.fireArrived = false;
    state.ambArrived = false;
    state.firefightersDeployed = false;
    state.paramedicsDeployed = false;
    state.policeOfficersDeployed = false;
    state.policeDoorTimer = 0;
    state.policeBoardDoorTimer = 0;
    state.sceneCleared = false;
    state.sceneTimer = 0;
    state.fireRetDone = false;
    state.ambRetDone = false;
    state.policeRetDone = false;
    state.phase = "COLLIDE";

    const dir = state.toggleSide ? -1 : 1;
    accCarA.root.position.set(state.sceneX - dir * 5.2, 0.04, state.blockedZ);
    accCarA.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    accCarA.root.visible = true;

    accCarB.root.position.set(state.sceneX + dir * 2.8, 0.04, state.blockedZ + (state.toggleSide ? 0.45 : -0.45));
    accCarB.root.rotation.y = (dir > 0 ? -Math.PI / 2 : Math.PI / 2) + 0.16;
    accCarB.root.visible = true;

    const sx = state.sceneX;
    const bz = state.blockedZ;
    const oz = state.openZ;

    // Non-overlapping on-road staging:
    // Police SUV (approach side) | Fire Truck | Crashed Cars | Ambulance (routed via open lane!)
    const policeParkX = sign * 11.0;
    const fireParkX = sign * 19.2;
    const ambParkX = sign * 40.2;

    state.policeRoute = [
      { x: -3.8, z: bayPos.z, reverse: false },
      { x: -3.8, z: bz, reverse: false },
      { x: policeParkX, z: bz, reverse: false },
    ];
    state.fireRoute = [
      { x: 3.8, z: 189.6, reverse: false },
      { x: 3.8, z: bz, reverse: false },
      { x: fireParkX, z: bz, reverse: false },
    ];
    state.ambRoute = [
      { x: 3.8, z: 180.4, reverse: false },
      { x: 3.8, z: oz, reverse: false },
      { x: ambParkX, z: oz, reverse: false },
      { x: ambParkX, z: bz, reverse: false },
    ];

    // Physical road return routes (Ambulance clears around wreck via openZ; Police SUV backs neatly into P07 Bay!)
    state.policeReturnRoute = [
      { x: 3.8, z: bz, reverse: false },
      { x: 3.8, z: bayPos.z, reverse: false },
      { x: -10.5, z: bayPos.z, reverse: false },
      { x: bayPos.x, z: bayPos.z, reverse: true, targetYaw: bayPos.yaw },
    ];
    state.fireReturnRoute = [
      { x: 3.8, z: bz, reverse: false },
      { x: 3.8, z: 189.6, reverse: false },
      { x: 34.5, z: 189.6, reverse: false },
    ];
    state.ambReturnRoute = [
      { x: ambParkX, z: oz, reverse: false },
      { x: 3.8, z: oz, reverse: false },
      { x: 3.8, z: 180.4, reverse: false },
      { x: 34.5, z: 180.4, reverse: false },
    ];

    state.fireIdx = 0;
    state.ambIdx = 0;
    state.policeIdx = 0;

    // Assign waving traffic-control posts beside the open lane
    const edgeZ = state.toggleSide ? oz + 2.35 : oz - 2.35;
    policeOfficers[0].post.set(sx - sign * 11.2, 0.04, edgeZ);
    policeOfficers[1].post.set(sx - sign * 5.8, 0.04, edgeZ);
    for (const off of policeOfficers) {
      off.root.visible = false;
      off.boarded = true;
      off.atPost = false;
    }

    const dToPlayer = playerPos ? Math.hypot(playerPos.x - sx, playerPos.z - bz) : 40;
    onCrash?.(dToPlayer);
    const msg = state.severe
      ? "Vehicle fire on Main Concourse — Police SUV, Fire & Ambulance dispatched"
      : "Road accident on Main Concourse — Police SUV, Fire & Ambulance dispatched";
    onWorldEvent?.(msg);
    console.log(`[KTFC Police] ACCIDENT dispatched Police SUV from P07 | severe=${state.severe} | scene=(${sx},${bz}) | park=(${policeParkX},${bz})`);
    return true;
  }

  function stepAlongRoute(obj, route, idx, speed, dt, wheels = null) {
    if (idx >= route.length) return { idx, done: true };
    const wp = route[idx];
    const dx = wp.x - obj.position.x;
    const dz = wp.z - obj.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.48) {
      if (wp.reverse && wp.targetYaw !== undefined) {
        obj.rotation.y = wp.targetYaw;
      }
      return { idx: idx + 1, done: idx + 1 >= route.length };
    }
    const moveYaw = Math.atan2(dx, dz);
    const bodyYaw = wp.reverse ? (wp.targetYaw ?? Math.atan2(-dx, -dz)) : moveYaw;
    const yawErr = Math.abs(angleDiff(obj.rotation.y, bodyYaw));
    if (!wp.reverse && yawErr > 0.32 && dist > 0.8) {
      obj.rotation.y = dampAngle(obj.rotation.y, bodyYaw, 6.2, dt);
      return { idx, done: false };
    }
    obj.rotation.y = dampAngle(obj.rotation.y, bodyYaw, 6.4, dt);
    const effSpd = wp.reverse ? Math.min(speed, 3.2) : speed;
    const step = Math.min(dist, effSpd * dt);
    obj.position.x += Math.sin(moveYaw) * step;
    obj.position.z += Math.cos(moveYaw) * step;
    if (wheels) {
      const dirSign = wp.reverse ? -1 : 1;
      for (const w of wheels) w.rotation.x += dirSign * step * 2.7;
    }
    return { idx, done: false };
  }

  function update(dt, elapsed, { playerPos, onWorldEvent, onCrash, onSiren, isLow = false }) {
    const hzOn = Math.sin(elapsed * 7.5) > 0;
    hazardMat.emissiveIntensity = hzOn ? 3.2 : 0.14;

    const emFlash = Math.sin(elapsed * 11.0) > 0;
    activeFireTruck.beaconMat.emissiveIntensity = activeFireTruck.root.visible ? (emFlash ? 5.2 : 0.3) : 0.2;
    activeAmbulance.beaconMat.emissiveIntensity = activeAmbulance.root.visible ? (!emFlash ? 5.2 : 0.3) : 0.2;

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
      state.sceneTimer += dt;
      const slide = Math.min(1, state.sceneTimer / 0.85);
      const sign = state.toggleSide ? -1 : 1;
      accCarA.root.position.x = THREE.MathUtils.lerp(state.sceneX - sign * 5.2, state.sceneX - sign * 2.15, slide);
      if (state.sceneTimer >= 1.1) {
        state.phase = "DISPATCH";
        state.sceneTimer = 0;

        // Hide parked P08 bay copies and launch live Fire Truck & Ambulance
        if (parkedFireTruck?.root) parkedFireTruck.root.visible = false;
        if (parkedAmbulance?.root) parkedAmbulance.root.visible = false;
        activeFireTruck.root.position.set(34.5, 0.04, 189.6);
        activeFireTruck.root.rotation.y = -Math.PI / 2;
        activeFireTruck.root.visible = true;
        activeAmbulance.root.position.set(34.5, 0.04, 180.4);
        activeAmbulance.root.rotation.y = -Math.PI / 2;
        activeAmbulance.root.visible = true;

        // Activate RED/BLUE lights on P07 Police SUV — officers STAY inside while driving!
        policeSuv.lightsOn = true;
        policeSuv.speed = 0;

        // Place shaken drivers beside cars (police officers NOT teleported onto road!)
        drivers[0].root.position.set(state.sceneX - 3.0, 0.04, state.blockedZ + (state.toggleSide ? 1.85 : -1.85));
        drivers[0].root.visible = true;
        drivers[1].root.position.set(state.sceneX + 3.0, 0.04, state.blockedZ + (state.toggleSide ? 1.85 : -1.85));
        drivers[1].root.visible = true;
      }
      return;
    }

    if (state.phase === "DISPATCH") {
      const fRes = state.fireArrived
        ? { idx: state.fireIdx, done: true }
        : stepAlongRoute(activeFireTruck.root, state.fireRoute, state.fireIdx, 10.2, dt);
      const aRes = state.ambArrived
        ? { idx: state.ambIdx, done: true }
        : stepAlongRoute(activeAmbulance.root, state.ambRoute, state.ambIdx, 10.8, dt);
      const pRes = state.policeArrived
        ? { idx: state.policeIdx, done: true }
        : stepAlongRoute(policeSuv.root, state.policeRoute, state.policeIdx, 11.2, dt, policeSuv.wheels);

      state.fireIdx = fRes.idx;
      state.ambIdx = aRes.idx;
      state.policeIdx = pRes.idx;
      state.fireArrived = fRes.done;
      state.ambArrived = aRes.done;
      state.policeArrived = pRes.done;
      policeSuv.speed = pRes.done ? 0 : 11.2;

      if (playerPos) {
        const dSiren = Math.min(
          Math.hypot(playerPos.x - activeFireTruck.root.position.x, playerPos.z - activeFireTruck.root.position.z),
          Math.hypot(playerPos.x - activeAmbulance.root.position.x, playerPos.z - activeAmbulance.root.position.z),
          Math.hypot(playerPos.x - policeSuv.root.position.x, playerPos.z - policeSuv.root.position.z),
        );
        onSiren?.(dSiren);
      }

      // Deploy police officers as soon as the Police SUV physically parks on scene
      if (state.policeArrived && !state.policeOfficersDeployed) {
        state.policeOfficersDeployed = true;
        state.policeDoorTimer = 1.05;
        policeSuv.targetFrontDoorL = 1.05;
        policeSuv.targetFrontDoorR = 1.05;
        for (const off of policeOfficers) {
          const door = getSuvDoorWorld(off.side, 0.45, 1.55);
          off.root.position.set(door.x, 0.04, door.z);
          off.root.rotation.y = Math.atan2(off.post.x - door.x, off.post.z - door.z);
          off.root.visible = true;
          off.boarded = false;
          off.atPost = false;
        }
        console.log("[KTFC Police] Police SUV arrived at accident scene — 2 officers exiting to direct traffic");
      }

      // Deploy firefighters as soon as Fire Truck arrives
      if (state.fireArrived && !state.firefightersDeployed) {
        state.firefightersDeployed = true;
        const sign = state.toggleSide ? 1 : -1;
        firefighters[0].root.position.set(state.sceneX - sign * 7.0, 0.04, state.blockedZ - 1.5);
        firefighters[1].root.position.set(state.sceneX - sign * 7.0, 0.04, state.blockedZ + 1.5);
        for (const ff of firefighters) {
          ff.root.rotation.y = Math.atan2(hoodX - ff.root.position.x, hoodZ - ff.root.position.z);
          ff.root.visible = true;
        }
      }

      // Deploy paramedics as soon as Ambulance arrives
      if (state.ambArrived && !state.paramedicsDeployed) {
        state.paramedicsDeployed = true;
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

      if (state.policeDoorTimer > 0) {
        state.policeDoorTimer -= dt;
        if (state.policeDoorTimer <= 0) {
          policeSuv.targetFrontDoorL = 0;
          policeSuv.targetFrontDoorR = 0;
        }
      }

      // Move already-exited police officers toward their waving posts beside the open lane
      updateTrafficOfficers(dt, elapsed);

      if (state.fireArrived && state.ambArrived && state.policeArrived) {
        state.phase = "ON_SCENE";
        state.sceneTimer = 0;
      }
      return;
    }

    if (state.phase === "ON_SCENE") {
      state.sceneTimer += dt;
      policeSuv.speed = 0;

      if (state.policeDoorTimer > 0) {
        state.policeDoorTimer -= dt;
        if (state.policeDoorTimer <= 0) {
          policeSuv.targetFrontDoorL = 0;
          policeSuv.targetFrontDoorR = 0;
        }
      }

      // Both police officers walk next to the open lane & visibly wave arms + baton
      updateTrafficOfficers(dt, elapsed);

      // Firefighters spray parabolic water-jet onto the hood until fire & smoke are out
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

      // Paramedics tend to drivers for ~6.5s then escort them into the Ambulance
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
            if (!person.root.visible) continue;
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

      // Wait until fire is out, patients are loaded, AND crashed cars can be cleared
      if (state.fireLevel <= 0.02 && state.patientsLoaded && state.sceneTimer > 9.0) {
        accCarA.root.visible = false;
        accCarB.root.visible = false;
        for (const ff of firefighters) ff.root.visible = false;
        for (const pm of paramedics) pm.root.visible = false;
        for (const dr of drivers) dr.root.visible = false;
        hideAllParticles();
        state.sceneCleared = true;
        // Officers DO NOT vanish — they must physically walk back and board the Police SUV!
        state.phase = "OFFICERS_BOARD";
        state.policeBoardDoorTimer = 0;
        onWorldEvent?.("Scene cleared — Police officers boarding SUV to return to P07");
        console.log("[KTFC Police] Accident cleared — officers walking back to board Police SUV");
      }
      return;
    }

    if (state.phase === "OFFICERS_BOARD") {
      policeSuv.speed = 0;
      let allBoarded = true;
      for (const off of policeOfficers) {
        if (off.boarded) continue;
        allBoarded = false;
        const door = getSuvDoorWorld(off.side, 0.45, 1.52);
        const dx = door.x - off.root.position.x;
        const dz = door.z - off.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          const yaw = Math.atan2(dx, dz);
          off.root.rotation.y = dampAngle(off.root.rotation.y, yaw, 7, dt);
          const step = Math.min(dist, 2.7 * dt);
          off.root.position.x += Math.sin(yaw) * step;
          off.root.position.z += Math.cos(yaw) * step;
          const sw = Math.sin(elapsed * 7.2 + off.side) * 0.42;
          off.legL.rotation.x = sw; off.legR.rotation.x = -sw;
          off.armL.rotation.x = -sw * 0.4; off.armR.rotation.x = sw * 0.4;
          off.armR.rotation.z = 0;
        } else {
          // Open matching front door as officer steps inside
          if (off.side < 0) policeSuv.targetFrontDoorL = 1.05;
          else policeSuv.targetFrontDoorR = 1.05;
          off.root.visible = false;
          off.boarded = true;
          state.policeBoardDoorTimer = 0.75;
        }
      }
      if (allBoarded) {
        if (state.policeBoardDoorTimer > 0) {
          state.policeBoardDoorTimer -= dt;
          if (state.policeBoardDoorTimer <= 0.25) {
            policeSuv.targetFrontDoorL = 0;
            policeSuv.targetFrontDoorR = 0;
          }
        } else {
          policeSuv.targetFrontDoorL = 0;
          policeSuv.targetFrontDoorR = 0;
          state.fireIdx = 0;
          state.ambIdx = 0;
          state.policeIdx = 0;
          state.fireRetDone = false;
          state.ambRetDone = false;
          state.policeRetDone = false;
          state.phase = "RETURN";
          console.log("[KTFC Police] All officers boarded — Police SUV driving back to P07 bay");
        }
      }
      return;
    }

    if (state.phase === "RETURN") {
      if (!state.fireRetDone) {
        const fRes = stepAlongRoute(activeFireTruck.root, state.fireReturnRoute, state.fireIdx, 9.5, dt);
        state.fireIdx = fRes.idx;
        if (fRes.done) {
          state.fireRetDone = true;
          activeFireTruck.root.visible = false;
          if (parkedFireTruck?.root) parkedFireTruck.root.visible = true;
        }
      }
      if (!state.ambRetDone) {
        const aRes = stepAlongRoute(activeAmbulance.root, state.ambReturnRoute, state.ambIdx, 9.8, dt);
        state.ambIdx = aRes.idx;
        if (aRes.done) {
          state.ambRetDone = true;
          activeAmbulance.root.visible = false;
          if (parkedAmbulance?.root) parkedAmbulance.root.visible = true;
        }
      }
      if (!state.policeRetDone) {
        const pRes = stepAlongRoute(policeSuv.root, state.policeReturnRoute, state.policeIdx, 9.2, dt, policeSuv.wheels);
        state.policeIdx = pRes.idx;
        policeSuv.speed = pRes.done ? 0 : 9.2;
        if (pRes.done) {
          state.policeRetDone = true;
          // Snap cleanly into exact P07 bay & turn OFF lights/sirens!
          policeSuv.root.position.set(bayPos.x, 0.04, bayPos.z);
          policeSuv.root.rotation.y = bayPos.yaw;
          policeSuv.lightsOn = false;
          policeSuv.speed = 0;
          policeSuv.targetFrontDoorL = 0;
          policeSuv.targetFrontDoorR = 0;
          policeSuv.targetRearDoorL = 0;
          policeSuv.targetRearDoorR = 0;
          console.log("[KTFC Police] Police SUV parked cleanly inside P07 bay | lights=OFF");
        }
      }

      if (state.fireRetDone && state.ambRetDone && state.policeRetDone) {
        onPoliceRelease("ACCIDENT");
        state.phase = "IDLE";
        state.timer = 140 + Math.random() * 55;
        onWorldEvent?.("All units returned to P07/P08 bays — lights off");
      }
    }
  }

  function updateTrafficOfficers(dt, elapsed) {
    for (const off of policeOfficers) {
      if (!off.root.visible || off.boarded) continue;
      const dx = off.post.x - off.root.position.x;
      const dz = off.post.z - off.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        const yaw = Math.atan2(dx, dz);
        off.root.rotation.y = dampAngle(off.root.rotation.y, yaw, 7, dt);
        const step = Math.min(dist, 2.8 * dt);
        off.root.position.x += Math.sin(yaw) * step;
        off.root.position.z += Math.cos(yaw) * step;
        const sw = Math.sin(elapsed * 7.5 + off.side) * 0.44;
        off.legL.rotation.x = sw; off.legR.rotation.x = -sw;
        off.armL.rotation.x = -sw * 0.45; off.armR.rotation.x = sw * 0.45;
        off.armR.rotation.z = 0;
      } else {
        off.atPost = true;
        // Face oncoming traffic along Main Concourse and visibly wave arms/baton!
        const faceYaw = state.toggleSide ? -Math.PI / 2 : Math.PI / 2;
        off.root.rotation.y = dampAngle(off.root.rotation.y, faceYaw, 6, dt);
        off.legL.rotation.x = 0; off.legR.rotation.x = 0;
        off.armR.rotation.x = -1.65;
        off.armR.rotation.z = -0.35 + Math.sin(elapsed * 7.4 + off.side * 1.1) * 0.62;
        off.armL.rotation.x = -0.82 + Math.cos(elapsed * 5.2 + off.side) * 0.36;
      }
    }
  }

  return {
    update,
    isActive: () => state.phase !== "IDLE",
    getState: () => ({
      phase: state.phase,
      policeArrived: state.policeArrived,
      policeOfficersDeployed: state.policeOfficersDeployed,
      policeRetDone: state.policeRetDone,
    }),
    getTrafficBlock: () =>
      state.phase === "COLLIDE" || state.phase === "DISPATCH" || state.phase === "ON_SCENE"
        ? { active: true, x: state.sceneX, blockedZ: state.blockedZ, openZ: state.openZ }
        : { active: false },
  };
}
