import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createLightingAndWeather, formatGameTime } from "./src/environment.js";
import { createWeatherAudio } from "./src/audio.js";
import { buildCampus } from "./src/campus.js";
import { createPlayer } from "./src/player.js";
import { createCampusNavigation } from "./src/navigation.js";

// Detect software WebGL (SwiftShader/llvmpipe) to scale rendering cost only — never scene content.
const isSoftwareGl = (() => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768;

// -----------------------------------------------------------------------------
// Auto-Save (localStorage) & Branded Loading Progress Helpers
// -----------------------------------------------------------------------------
const SAVE_KEY = "ktfc_city_save_v1";
const DEFAULT_SPAWN = { x: 0, z: 166, yaw: 0 };

function readSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

const savedState = readSave();
let graphicsPreset = savedState?.graphicsPreset === "low" ? "low" : "high";
let cameraSensitivity =
  typeof savedState?.cameraSensitivity === "number" && Number.isFinite(savedState.cameraSensitivity)
    ? THREE.MathUtils.clamp(savedState.cameraSensitivity, 0.5, 2.0)
    : 1.0;

const mount = document.querySelector("#world");
const loadingEl = document.querySelector("#loading");
const loadingMsgEl = document.querySelector("#loading-message");
const loadingFillEl = document.querySelector("#loading-progress-fill");
const enterCityBtn = document.querySelector("#enter-city-btn");
const webglFallbackEl = document.querySelector("#webgl-fallback");
const webglFallbackTitleEl = document.querySelector("#webgl-fallback-title");
const webglFallbackMsgEl = document.querySelector("#webgl-fallback-msg");

function setLoadProgress(pct, label) {
  if (loadingFillEl) loadingFillEl.style.width = `${pct}%`;
  if (loadingMsgEl) loadingMsgEl.textContent = `${label} · ${pct}%`;
}

function showWebglFallback(title, msg) {
  if (webglFallbackTitleEl) webglFallbackTitleEl.textContent = title;
  if (webglFallbackMsgEl) webglFallbackMsgEl.textContent = msg;
  if (webglFallbackEl) webglFallbackEl.hidden = false;
  loadingEl?.classList.add("done");
}

document.querySelector("#fallback-low-reload")?.addEventListener("click", () => {
  try {
    const prev = readSave() || {};
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ ...prev, graphicsPreset: "low" }));
  } catch {
    // Ignore storage quota errors
  }
  window.location.reload();
});
document.querySelector("#fallback-reload")?.addEventListener("click", () => {
  window.location.reload();
});

// -----------------------------------------------------------------------------
// Renderer, Scene, Camera & World Initialization (guarded by try/catch)
// -----------------------------------------------------------------------------
let scene, camera, renderer, weatherAudio, env, campus, player;
try {
  setLoadProgress(15, "PREPARING RENDERER");
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#cde2ef");

  camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.25, 1480);
  renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && graphicsPreset === "high",
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(
    isSoftwareGl || graphicsPreset === "low" ? 1 : Math.min(window.devicePixelRatio, 2),
  );
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !isSoftwareGl && graphicsPreset === "high";
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  if ("environmentIntensity" in scene) scene.environmentIntensity = 0.85;
  pmrem.dispose();

  setLoadProgress(42, "BUILDING LIGHTING & WEATHER");
  weatherAudio = createWeatherAudio();
  env = createLightingAndWeather(scene, { isSoftwareGl, isMobile, weatherAudio });
  env.setQuality(graphicsPreset);

  setLoadProgress(70, "LOADING 26-PLOT CAMPUS");
  campus = buildCampus(scene, renderer, { isMobile, isSoftwareGl });
  player = createPlayer(scene);
  setLoadProgress(88, "RESTORING SESSION");
} catch {
  showWebglFallback(
    "Graphics Unavailable",
    "WebGL could not start on this device. Try switching to Low Graphics or reloading the city.",
  );
  throw new Error("KTFC WebGL initialization aborted cleanly");
}
const campusNav = createCampusNavigation({
  onFastTravel(tx, tz) {
    const clampedX = THREE.MathUtils.clamp(tx, -314, 314);
    const clampedZ = THREE.MathUtils.clamp(tz, -284, 245);
    const safe = campus.resolvePlayerCollision(clampedX, clampedZ, 0.42);
    player.group.position.set(safe.x, 0.04, safe.z);
    jumpVelocity = 0;
    onGround = true;
    const locText = campus.getZoneNameAt(safe.x, safe.z);
    if (locationEl) {
      lastLocationText = locText;
      locationEl.textContent = locText;
    }
  },
});

// -----------------------------------------------------------------------------
// Camera Presets & Third-Person Action-Game Controls
// -----------------------------------------------------------------------------
const CAM_PRESETS = [
  { label: "FOLLOW", zoom: 9.4, pitch: 0.24, lookY: 1.48 },
  { label: "CLOSE", zoom: 5.2, pitch: 0.14, lookY: 1.42 },
  { label: "AERIAL", zoom: 56.0, pitch: 0.82, lookY: 1.75 },
];

let camPresetIdx = 0;
let camYaw = 0;          // 0 = looking North (-Z) from South (+Z) toward Stadium Construction Zone
let camPitch = 0.24;     // positive radians = camera above target looking slightly down
let camZoom = 9.4;
let targetZoom = 9.4;
let targetPitch = 0.24;
let currentLookY = 1.48;
let manualCameraTouched = false;
let isPlaying = false;
let welcomeAngle = 0.62;

// Shortest-angle damped angular interpolation (never spins 360°)
function dampAngle(current, target, lambda, dt) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}

// Pre-allocated math helpers for zero GC in the render loop
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _camGoal = new THREE.Vector3();

// UI elements
const locationEl = document.querySelector("#location-name");
const cameraBtn = document.querySelector("#camera-button");
const jumpBtn = document.querySelector("#jump-button");
const sprintBtn = document.querySelector("#sprint-button");
const stick = document.querySelector("#stick-area");
const knob = document.querySelector("#stick-knob");
const statusTimeEl = document.querySelector("#status-time");
const statusWeatherEl = document.querySelector("#status-weather");
const statusWeatherIconEl = document.querySelector("#status-weather-icon");
const statusRoofEl = document.querySelector("#status-roof");
const audioToggleBtn = document.querySelector("#audio-toggle");
const photoBtn = document.querySelector("#photo-button");

// -----------------------------------------------------------------------------
// Full-Screen Drag-to-Rotate + Two-Finger Pinch-to-Zoom (works anywhere on open canvas)
// -----------------------------------------------------------------------------
const activePointers = new Map();
let lastPinchDist = null;
const canvas = renderer.domElement;

function getPinchDistance() {
  const vals = Array.from(activePointers.values());
  if (vals.length < 2) return null;
  return Math.hypot(vals[0].x - vals[1].x, vals[0].y - vals[1].y);
}

canvas.addEventListener("pointerdown", (e) => {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture?.(e.pointerId);
  if (activePointers.size === 2) {
    lastPinchDist = getPinchDistance();
  }
});

canvas.addEventListener("pointermove", (e) => {
  if (!activePointers.has(e.pointerId)) return;
  const prev = activePointers.get(e.pointerId);
  const dx = e.clientX - prev.x;
  const dy = e.clientY - prev.y;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 1) {
    const sens = (e.pointerType === "touch" ? 0.0058 : 0.0044) * cameraSensitivity;
    camYaw -= dx * sens;
    targetPitch = THREE.MathUtils.clamp(targetPitch + dy * sens * 0.72, 0.06, 1.18);
    camPitch = targetPitch;
    manualCameraTouched = true;
  } else if (activePointers.size >= 2) {
    const dist = getPinchDistance();
    if (dist !== null && lastPinchDist !== null) {
      const delta = lastPinchDist - dist;
      targetZoom = THREE.MathUtils.clamp(targetZoom + delta * 0.085, 4.8, 76);
      camZoom = targetZoom;
    }
    lastPinchDist = dist;
  }
});

function clearPointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = null;
}
canvas.addEventListener("pointerup", clearPointer);
canvas.addEventListener("pointercancel", clearPointer);
canvas.addEventListener("lostpointercapture", clearPointer);

canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    targetZoom = THREE.MathUtils.clamp(targetZoom + e.deltaY * 0.024, 4.8, 76);
  },
  { passive: false },
);

// -----------------------------------------------------------------------------
// Virtual Joystick, Keyboard, Jump, Sprint, CAM Cycle & Simulation Speed Toggle
// -----------------------------------------------------------------------------
const keys = new Set();
let sprintHeld = false;
let jumpVelocity = 0;
let onGround = true;
let touchForward = 0;
let touchSide = 0;
let stickId = null;

function updateStick(e) {
  if (!stick || !knob) return;
  const r = stick.getBoundingClientRect();
  const max = r.width * 0.28;
  let x = e.clientX - (r.left + r.width / 2);
  let y = e.clientY - (r.top + r.height / 2);
  const len = Math.hypot(x, y);
  if (len > max) {
    x = (x / len) * max;
    y = (y / len) * max;
  }
  touchSide = x / max;
  touchForward = -y / max;
  knob.style.transform = `translate(${x}px,${y}px)`;
}

stick?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  stickId = e.pointerId;
  stick.setPointerCapture?.(e.pointerId);
  updateStick(e);
});
stick?.addEventListener("pointermove", (e) => {
  if (e.pointerId === stickId) updateStick(e);
});
function resetStick(e) {
  if (e && e.pointerId !== undefined && e.pointerId !== stickId) return;
  stickId = null;
  touchForward = 0;
  touchSide = 0;
  if (knob) knob.style.transform = "translate(0,0)";
}
stick?.addEventListener("pointerup", resetStick);
stick?.addEventListener("pointercancel", resetStick);
stick?.addEventListener("lostpointercapture", resetStick);

function jump() {
  if (onGround) {
    jumpVelocity = 7.4;
    onGround = false;
    jumpBtn?.classList.add("pressed");
  }
}

jumpBtn?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  jumpBtn.setPointerCapture?.(e.pointerId);
  jump();
});
const releaseJump = () => jumpBtn?.classList.remove("pressed");
jumpBtn?.addEventListener("pointerup", releaseJump);
jumpBtn?.addEventListener("pointercancel", releaseJump);

sprintBtn?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  sprintBtn.setPointerCapture?.(e.pointerId);
  sprintHeld = true;
  sprintBtn.classList.add("pressed");
});
const stopSprint = () => {
  sprintHeld = false;
  sprintBtn?.classList.remove("pressed");
};
sprintBtn?.addEventListener("pointerup", stopSprint);
sprintBtn?.addEventListener("pointercancel", stopSprint);
sprintBtn?.addEventListener("lostpointercapture", stopSprint);

cameraBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  camPresetIdx = (camPresetIdx + 1) % CAM_PRESETS.length;
  const preset = CAM_PRESETS[camPresetIdx];
  targetZoom = preset.zoom;
  targetPitch = preset.pitch;
  cameraBtn.textContent = preset.label;
});

audioToggleBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const muted = weatherAudio.toggleMute();
  audioToggleBtn.classList.toggle("muted", muted);
  audioToggleBtn.setAttribute("aria-pressed", String(!muted));
  audioToggleBtn.setAttribute(
    "aria-label",
    muted ? "Unmute rain and thunder ambience" : "Mute rain and thunder ambience",
  );
  saveProgressNow();
});

let photoToastTimer = 0;
photoBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  try {
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "ktfc-fan-plaza-photo.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
    photoBtn.textContent = "SAVED!";
    photoBtn.classList.add("saved");
    window.clearTimeout(photoToastTimer);
    photoToastTimer = window.setTimeout(() => {
      photoBtn.textContent = "TAKE PHOTO";
      photoBtn.classList.remove("saved");
    }, 1600);
  } catch {
    // Ignore restricted capture environments
  }
});

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === " ") {
    e.preventDefault();
    jump();
  } else if (k === "c") {
    cameraBtn?.click();
  }
  if (e.key.startsWith("Arrow")) e.preventDefault();
  keys.add(k);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

// -----------------------------------------------------------------------------
// Restore Saved State (fallback safely to default South Main Gate spawn)
// -----------------------------------------------------------------------------
function syncAudioBtnUI(muted) {
  if (!audioToggleBtn) return;
  audioToggleBtn.classList.toggle("muted", muted);
  audioToggleBtn.setAttribute("aria-pressed", String(!muted));
  audioToggleBtn.setAttribute(
    "aria-label",
    muted ? "Unmute rain and thunder ambience" : "Mute rain and thunder ambience",
  );
}

if (savedState) {
  if (Number.isFinite(savedState.x) && Number.isFinite(savedState.z)) {
    const cx = THREE.MathUtils.clamp(savedState.x, -314, 314);
    const cz = THREE.MathUtils.clamp(savedState.z, -284, 245);
    const safe = campus.resolvePlayerCollision(cx, cz, 0.42);
    player.group.position.set(safe.x, 0.04, safe.z);
  }
  if (Number.isFinite(savedState.camYaw)) {
    camYaw = savedState.camYaw;
    player.group.rotation.y = camYaw;
  }
  if (Number.isFinite(savedState.day) && savedState.day >= 1) {
    env.sim.day = Math.floor(savedState.day);
  }
  if (Number.isFinite(savedState.hour) && savedState.hour >= 0 && savedState.hour < 24) {
    env.sim.hour = savedState.hour;
  }
  if (typeof savedState.muted === "boolean") {
    weatherAudio.setMuted(savedState.muted);
    syncAudioBtnUI(savedState.muted);
  }
}

function saveProgressNow() {
  try {
    const payload = {
      x: Number(player.group.position.x.toFixed(2)),
      z: Number(player.group.position.z.toFixed(2)),
      camYaw: Number(camYaw.toFixed(4)),
      day: env.sim.day,
      hour: Number(env.sim.hour.toFixed(4)),
      graphicsPreset,
      cameraSensitivity: Number(cameraSensitivity.toFixed(2)),
      muted: weatherAudio.isMuted,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore restricted/private-mode storage errors
  }
}

// -----------------------------------------------------------------------------
// Main Render & Physics Loop (with Auto-Pause & 5s Auto-Save)
// -----------------------------------------------------------------------------
const clock = new THREE.Clock();
let frameId = 0;
let isPaused = false;
let contextLost = false;
let saveAccum = 0;
let lastHudUpdate = -1;
let lastLocationText = "";
let lastTimeText = "";
let lastWeatherText = "";
let lastWeatherId = "";
let lastRoofText = "";

function afterDraw(cb) {
  const gl = renderer.getContext();
  if (!gl || typeof gl.fenceSync !== "function") {
    frameId = window.setTimeout(cb, 80);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (status === gl.UNSIGNALED) {
      frameId = window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      frameId = window.setTimeout(cb, 80);
    }
  };
  frameId = window.setTimeout(poll, 5);
}

function tick() {
  if (isPaused || contextLost) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  saveAccum += dt;
  if (saveAccum >= 5.0) {
    saveAccum = 0;
    saveProgressNow();
  }

  env.update(dt, elapsed, renderer, camera.position, campus);

  // Camera-relative movement input
  const fwdInput =
    (keys.has("w") || keys.has("arrowup") ? 1 : 0) -
    (keys.has("s") || keys.has("arrowdown") ? 1 : 0) +
    touchForward;
  const sideInput =
    (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
    (keys.has("a") || keys.has("arrowleft") ? 1 : 0) +
    touchSide;
  const moving = Math.hypot(fwdInput, sideInput) > 0.08;
  const sprinting = keys.has("shift") || sprintHeld;

  if (moving) {
    // Camera horizontal basis: forward = (-sin(yaw), 0, -cos(yaw)), right = (cos(yaw), 0, -sin(yaw))
    _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
    _move.set(0, 0, 0).addScaledVector(_forward, fwdInput).addScaledVector(_right, sideInput);
    if (_move.lengthSq() > 0.0001) _move.normalize();

    const speed = sprinting ? 17.5 : 10.8;
    const nx = THREE.MathUtils.clamp(player.group.position.x + _move.x * speed * dt, -314, 314);
    const nz = THREE.MathUtils.clamp(player.group.position.z + _move.z * speed * dt, -284, 245);

    const resolved = campus.resolvePlayerCollision(nx, nz, 0.42);
    player.group.position.x = THREE.MathUtils.clamp(resolved.x, -314, 314);
    player.group.position.z = THREE.MathUtils.clamp(resolved.z, -284, 245);
  }

  // Smooth third-person action-game rotation: character faces camera forward smoothly when turning or moving
  if (isPlaying || manualCameraTouched || moving) {
    player.group.rotation.y = dampAngle(player.group.rotation.y, camYaw, 10.5, dt);
  }

  // Jump gravity
  if (!onGround || jumpVelocity !== 0) {
    player.group.position.y += jumpVelocity * dt;
    jumpVelocity -= 19.5 * dt;
    if (player.group.position.y <= 0.04) {
      player.group.position.y = 0.04;
      jumpVelocity = 0;
      onGround = true;
      jumpBtn?.classList.remove("pressed");
    }
  }

  campus.update(dt, elapsed, env.sim, {
    x: player.group.position.x,
    z: player.group.position.z,
    moving,
    sprinting,
    onGround,
  });
  player.update(dt, elapsed, moving, sprinting, 0.04);

  // Camera placement
  if (!isPlaying) {
    welcomeAngle += dt * 0.065;
    camera.position.set(
      Math.cos(welcomeAngle) * 175,
      58 + Math.sin(elapsed * 0.25) * 4.0,
      25 + Math.sin(welcomeAngle) * 155,
    );
    camera.lookAt(0, 8, 25);
  } else {
    const preset = CAM_PRESETS[camPresetIdx];
    const smoothK = 1 - Math.exp(-7.5 * dt);
    camZoom = THREE.MathUtils.lerp(camZoom, targetZoom, smoothK);
    camPitch = THREE.MathUtils.lerp(camPitch, targetPitch, smoothK);
    currentLookY = THREE.MathUtils.lerp(currentLookY, preset.lookY, smoothK);

    _lookTarget.set(player.group.position.x, player.group.position.y + currentLookY, player.group.position.z);

    const hDist = Math.cos(camPitch) * camZoom;
    _camGoal.set(
      _lookTarget.x + Math.sin(camYaw) * hDist,
      _lookTarget.y + Math.sin(camPitch) * camZoom,
      _lookTarget.z + Math.cos(camYaw) * hDist,
    );
    // Strict ground-clearance clamp so camera never clips underground
    _camGoal.y = Math.max(1.15, _camGoal.y);

    camera.position.lerp(_camGoal, 1 - Math.exp(-10.5 * dt));
    camera.position.y = Math.max(1.15, camera.position.y);
    camera.lookAt(_lookTarget);
  }

  // Throttle DOM updates for HUD status pill & dynamic location badge (~5 Hz)
  if (elapsed - lastHudUpdate > 0.2 || lastHudUpdate < 0) {
    lastHudUpdate = elapsed;

    const locText = campus.getZoneNameAt(player.group.position.x, player.group.position.z);
    if (locationEl && locText !== lastLocationText) {
      lastLocationText = locText;
      locationEl.textContent = locText;
    }

    const timeText = `Day ${env.sim.day} · ${formatGameTime(env.sim.hour)}`;
    if (statusTimeEl && timeText !== lastTimeText) {
      lastTimeText = timeText;
      statusTimeEl.textContent = timeText;
    }

    const weatherText = env.sim.weather.name;
    const weatherId = env.sim.weather.id;
    if (statusWeatherEl && weatherText !== lastWeatherText) {
      lastWeatherText = weatherText;
      statusWeatherEl.textContent = weatherText;
    }
    if (statusWeatherIconEl && weatherId !== lastWeatherId) {
      lastWeatherId = weatherId;
      statusWeatherIconEl.setAttribute("data-weather", weatherId);
    }

    const rawRoof = campus.roofState?.status || "OPEN";
    const roofText = `Roof: ${rawRoof.charAt(0)}${rawRoof.slice(1).toLowerCase()}`;
    if (statusRoofEl && roofText !== lastRoofText) {
      lastRoofText = roofText;
      statusRoofEl.textContent = roofText;
    }

    if (photoBtn && campus.photoWallPos) {
      const distWall = Math.hypot(
        player.group.position.x - campus.photoWallPos.x,
        player.group.position.z - campus.photoWallPos.z,
      );
      photoBtn.hidden = !(isPlaying && distWall <= 12.5);
    }
  }

  campusNav.update(
    dt,
    elapsed,
    player.group.position,
    camYaw,
    campus.getPatrolMarkers ? campus.getPatrolMarkers() : [],
  );

  renderer.render(scene, camera);

  if (!isPaused && !contextLost) {
    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);
  }
}

function pauseSimulation() {
  if (isPaused) return;
  isPaused = true;
  window.cancelAnimationFrame(frameId);
  window.clearTimeout(frameId);
  weatherAudio.suspend();
  saveProgressNow();
}

function resumeSimulation() {
  if (!isPaused || contextLost) return;
  isPaused = false;
  clock.getDelta(); // Discard elapsed paused gap so nothing jumps or teleports
  weatherAudio.resume();
  tick();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseSimulation();
  else resumeSimulation();
});

canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  contextLost = true;
  pauseSimulation();
  showWebglFallback(
    "3D Display Interrupted",
    "WebGL context was lost on this device. Switch to Low Graphics for smoother performance or reload the city.",
  );
});

canvas.addEventListener("webglcontextrestored", () => {
  contextLost = false;
  if (webglFallbackEl) webglFallbackEl.hidden = true;
  resumeSimulation();
});

// -----------------------------------------------------------------------------
// Fullscreen Helpers (with webkit fallback + orientation lock attempt)
// -----------------------------------------------------------------------------
function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

async function enterFullscreen() {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  try {
    await req.call(el);
    try {
      await screen.orientation?.lock?.("landscape");
    } catch {
      // Optional on supported Android browsers
    }
  } catch {
    // Unavailable in iframe / desktop restriction
  }
  window.setTimeout(handleResize, 240);
}

async function exitFullscreen() {
  const ex = document.exitFullscreen || document.webkitExitFullscreen;
  if (!ex) return;
  try {
    await ex.call(document);
  } catch {
    // Ignore
  }
  window.setTimeout(handleResize, 200);
}

function syncFullscreenIcon() {
  if (!fullscreenBtn) return;
  if (getFullscreenElement()) {
    fullscreenBtn.textContent = "⤢";
    fullscreenBtn.setAttribute("aria-label", "Exit fullscreen");
  } else {
    try {
      screen.orientation?.unlock?.();
    } catch {
      // Ignore
    }
    fullscreenBtn.textContent = "⛶";
    fullscreenBtn.setAttribute("aria-label", "Fullscreen");
  }
  handleResize();
}

// -----------------------------------------------------------------------------
// Enter City, Settings Controls, Clean Camera, Rotate Hint & PWA
// -----------------------------------------------------------------------------
const rotateHintEl = document.querySelector("#rotate-hint");
let rotateDismissed = false;

function updateRotateHint() {
  if (!rotateHintEl) return;
  const isPortraitNarrow = window.innerHeight > window.innerWidth && window.innerWidth <= 900;
  rotateHintEl.hidden = !(isPlaying && isPortraitNarrow && !rotateDismissed);
}

document.querySelector("#dismiss-rotate")?.addEventListener("click", () => {
  rotateDismissed = true;
  if (rotateHintEl) rotateHintEl.hidden = true;
});

async function startCitySession() {
  isPlaying = true;
  document.body.classList.add("playing");
  camPitch = CAM_PRESETS[0].pitch;
  targetPitch = CAM_PRESETS[0].pitch;
  camZoom = CAM_PRESETS[0].zoom;
  targetZoom = CAM_PRESETS[0].zoom;
  try {
    weatherAudio.unlock();
  } catch {
    // Ignore audio restrictions
  }
  loadingEl?.classList.add("done");
  try {
    if (!getFullscreenElement()) {
      await enterFullscreen();
    }
  } catch {
    // Fullscreen optional on unsupported browsers
  }
  handleResize();
  updateRotateHint();
}

enterCityBtn?.addEventListener("click", startCitySession);
document.querySelector("#enter-world")?.addEventListener("click", startCitySession);

// Clean Camera / Hide HUD toggle
document.querySelector("#hide-hud-btn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  document.body.classList.add("hud-hidden");
});
document.querySelector("#show-hud-btn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  document.body.classList.remove("hud-hidden");
});

// Low / High Graphics segmented toggle inside Settings
const gfxHighBtn = document.querySelector("#gfx-high");
const gfxLowBtn = document.querySelector("#gfx-low");

function applyGraphicsPreset(preset) {
  graphicsPreset = preset === "low" ? "low" : "high";
  const isLow = graphicsPreset === "low";
  renderer.setPixelRatio(isSoftwareGl || isLow ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl && !isLow;
  renderer.shadowMap.needsUpdate = true;
  env.setQuality(graphicsPreset);
  gfxHighBtn?.classList.toggle("active", !isLow);
  gfxLowBtn?.classList.toggle("active", isLow);
  saveProgressNow();
}

gfxHighBtn?.addEventListener("click", () => applyGraphicsPreset("high"));
gfxLowBtn?.addEventListener("click", () => applyGraphicsPreset("low"));
gfxHighBtn?.classList.toggle("active", graphicsPreset === "high");
gfxLowBtn?.classList.toggle("active", graphicsPreset === "low");

// Camera Speed slider inside Settings (0.5x – 2.0x)
const camSpeedSlider = document.querySelector("#cam-speed-slider");
const camSpeedVal = document.querySelector("#cam-speed-val");
if (camSpeedSlider) camSpeedSlider.value = cameraSensitivity.toFixed(1);
if (camSpeedVal) camSpeedVal.textContent = `${cameraSensitivity.toFixed(1)}x`;
camSpeedSlider?.addEventListener("input", () => {
  cameraSensitivity = THREE.MathUtils.clamp(Number(camSpeedSlider.value) || 1.0, 0.5, 2.0);
  if (camSpeedVal) camSpeedVal.textContent = `${cameraSensitivity.toFixed(1)}x`;
  saveProgressNow();
});

// Reset to Main Gate respawn button inside Settings
document.querySelector("#reset-spawn-btn")?.addEventListener("click", () => {
  const safe = campus.resolvePlayerCollision(DEFAULT_SPAWN.x, DEFAULT_SPAWN.z, 0.42);
  player.group.position.set(safe.x, 0.04, safe.z);
  camYaw = DEFAULT_SPAWN.yaw;
  player.group.rotation.y = camYaw;
  jumpVelocity = 0;
  onGround = true;
  if (locationEl) {
    lastLocationText = campus.getZoneNameAt(safe.x, safe.z);
    locationEl.textContent = lastLocationText;
  }
  helpModal?.classList.add("hidden");
  saveProgressNow();
});

function handleResize() {
  const w = window.visualViewport?.width || window.innerWidth;
  const h = window.visualViewport?.height || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    isSoftwareGl || graphicsPreset === "low" ? 1 : Math.min(window.devicePixelRatio, 2),
  );
  renderer.setSize(w, h);
  updateRotateHint();
}
window.addEventListener("resize", handleResize);
window.addEventListener("orientationchange", () => window.setTimeout(handleResize, 180));
window.visualViewport?.addEventListener("resize", handleResize);

const helpModal = document.querySelector("#help-modal");
document.querySelector("#help-button")?.addEventListener("click", () => helpModal?.classList.remove("hidden"));
document.querySelector("#close-help")?.addEventListener("click", () => helpModal?.classList.add("hidden"));
helpModal?.addEventListener("click", (e) => {
  if (e.target === helpModal) helpModal.classList.add("hidden");
});

const fullscreenBtn = document.querySelector("#fullscreen-button");
fullscreenBtn?.addEventListener("click", async () => {
  if (!getFullscreenElement()) await enterFullscreen();
  else await exitFullscreen();
});
document.addEventListener("fullscreenchange", syncFullscreenIcon);
document.addEventListener("webkitfullscreenchange", syncFullscreenIcon);

let installPrompt = null;
const installBtn = document.querySelector("#install-button");
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  if (installBtn) installBtn.hidden = false;
});
installBtn?.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installBtn.hidden = true;
});
window.addEventListener("appinstalled", () => {
  if (installBtn) installBtn.hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

if (!isSoftwareGl) renderer.compile(scene, camera);
tick();
setLoadProgress(100, "READY TO EXPLORE");
if (enterCityBtn) enterCityBtn.hidden = false;

window.addEventListener("pagehide", () => {
  pauseSimulation();
  saveProgressNow();
  weatherAudio.dispose();
  renderer.dispose();
});
