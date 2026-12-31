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
// Renderer, Scene, Camera & Studio Environment Reflections
// -----------------------------------------------------------------------------
const mount = document.querySelector("#world");
const loadingEl = document.querySelector("#loading");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#cde2ef");

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.25, 1480);
const renderer = new THREE.WebGLRenderer({
  antialias: !isSoftwareGl,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = !isSoftwareGl;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
mount.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
if ("environmentIntensity" in scene) scene.environmentIntensity = 0.85;
pmrem.dispose();

// -----------------------------------------------------------------------------
// World: Day/Night + Weather + Rain, 640m x 540m Master-Plan v2 Campus & KTFC Player
// -----------------------------------------------------------------------------
const weatherAudio = createWeatherAudio();
const env = createLightingAndWeather(scene, { isSoftwareGl, isMobile, weatherAudio });
const campus = buildCampus(scene, renderer, { isMobile, isSoftwareGl });
const player = createPlayer(scene);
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
    const sens = e.pointerType === "touch" ? 0.0058 : 0.0044;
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
// Main Render & Physics Loop
// -----------------------------------------------------------------------------
const clock = new THREE.Clock();
let frameId = 0;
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
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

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

  if (isSoftwareGl) afterDraw(tick);
  else frameId = window.requestAnimationFrame(tick);
}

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
// Welcome -> Play, Orientation / Resize Handling, Fullscreen, Help & PWA
// -----------------------------------------------------------------------------
document.querySelector("#enter-world")?.addEventListener("click", async () => {
  isPlaying = true;
  document.body.classList.add("playing");
  camYaw = 0;
  camPitch = CAM_PRESETS[0].pitch;
  targetPitch = CAM_PRESETS[0].pitch;
  camZoom = CAM_PRESETS[0].zoom;
  targetZoom = CAM_PRESETS[0].zoom;

  if (!getFullscreenElement()) {
    await enterFullscreen();
  }
  handleResize();
});

function handleResize() {
  const w = window.visualViewport?.width || window.innerWidth;
  const h = window.visualViewport?.height || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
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
window.setTimeout(() => loadingEl?.classList.add("done"), 450);

window.addEventListener("pagehide", () => {
  window.cancelAnimationFrame(frameId);
  window.clearTimeout(frameId);
  weatherAudio.dispose();
  renderer.dispose();
});
