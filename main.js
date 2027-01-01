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

let displayedLoadPct = 0;
let targetLoadPct = 0;
let loadLabel = "INITIALIZING CAMPUS";
let loadAnimActive = false;
let loadFinishHoldAt = 0;
let loadComplete = false;

function renderLoadBar(pct, label) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  if (loadingFillEl) loadingFillEl.style.width = `${clamped}%`;
  if (loadingMsgEl) loadingMsgEl.textContent = `${label} · ${clamped}%`;
}

function setLoadProgress(pct, label) {
  if (pct > targetLoadPct) targetLoadPct = Math.min(99, pct);
  if (label) loadLabel = label;
  renderLoadBar(displayedLoadPct, loadLabel);
}

function startSmoothLoadSequence(onComplete) {
  if (loadAnimActive) return;
  loadAnimActive = true;
  let lastT = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, Math.max(0.008, (now - lastT) / 1000));
    lastT = now;

    if (!loadComplete) {
      // Smoothly ramp through milestones up to 99%, holding briefly at 99% after first rendered frame
      if (displayedLoadPct < targetLoadPct) {
        const speed = displayedLoadPct < 70 ? 68 : displayedLoadPct < 92 ? 42 : 22;
        displayedLoadPct = Math.min(targetLoadPct, displayedLoadPct + speed * dt);
        const phaseLabel =
          displayedLoadPct < 28 ? "PREPARING RENDERER"
          : displayedLoadPct < 58 ? "BUILDING LIGHTING & WEATHER"
          : displayedLoadPct < 84 ? "LOADING 26-PLOT CAMPUS"
          : displayedLoadPct < 98.5 ? "FINALIZING FIRST FRAME"
          : "STARTING CITY";
        renderLoadBar(displayedLoadPct, phaseLabel);
      } else if (targetLoadPct >= 99) {
        if (!loadFinishHoldAt) loadFinishHoldAt = now;
        renderLoadBar(99, "STARTING CITY");
        if (now - loadFinishHoldAt >= 260) {
          displayedLoadPct = 100;
          loadComplete = true;
          renderLoadBar(100, "READY TO EXPLORE");
          onComplete?.();
          return;
        }
      }
      requestAnimationFrame(step);
    }
  };
  requestAnimationFrame(step);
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
    jumpPhase = "ground";
    jumpPhaseTimer = 0;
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
  { label: "NEAR", zoom: 5.2, pitch: 0.14, lookY: 1.42 },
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
const stick = document.querySelector("#stick-area");
const knob = document.querySelector("#stick-knob");
const statusTimeEl = document.querySelector("#status-time");
const statusWeatherEl = document.querySelector("#status-weather");
const statusWeatherIconEl = document.querySelector("#status-weather-icon");
const statusRoofEl = document.querySelector("#status-roof");
const audioToggleBtn = document.querySelector("#audio-toggle");
const photoBtn = document.querySelector("#photo-button");
const toastBannerEl = document.querySelector("#toast-banner");
const skipFlyoverBtn = document.querySelector("#skip-flyover-btn");
const runToggleBtn = document.querySelector("#run-toggle-btn");
const autoWalkBtn = document.querySelector("#auto-walk-btn");
const emoteToggleBtn = document.querySelector("#emote-toggle-btn");
const emoteTrayEl = document.querySelector("#emote-tray");
const emoteCloseBtn = document.querySelector("#emote-close-btn");
const emoteChips = Array.from(document.querySelectorAll(".emote-chip"));

// Non-blocking top-center Toast Notifications (deduped & auto-fading after ~2.8s)
let toastHideTimer = 0;
let toastNoneTimer = 0;
let lastToastText = "";
let lastToastAt = 0;
function showToast(msg, durationMs = 2800) {
  if (!toastBannerEl || !msg) return;
  const now = performance.now();
  if (msg === lastToastText && now - lastToastAt < 6500) return;
  lastToastText = msg;
  lastToastAt = now;
  window.clearTimeout(toastHideTimer);
  window.clearTimeout(toastNoneTimer);
  toastBannerEl.textContent = msg;
  toastBannerEl.hidden = false;
  requestAnimationFrame(() => toastBannerEl.classList.add("show"));
  toastHideTimer = window.setTimeout(() => {
    toastBannerEl.classList.remove("show");
    toastNoneTimer = window.setTimeout(() => {
      toastBannerEl.hidden = true;
    }, 300);
  }, durationMs);
}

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
let runToggled = false;
let autoWalk = false;
let activeEmote = null;
let jumpVelocity = 0;
let jumpPhase = "ground"; // "ground" | "crouch" | "air" | "land"
let jumpPhaseTimer = 0;
const CROUCH_DUR = 0.08;
const LAND_DUR = 0.12;
let onGround = true;
let touchForward = 0;
let touchSide = 0;
let stickId = null;

function setRunToggle(next) {
  runToggled = Boolean(next);
  runToggleBtn?.classList.toggle("active", runToggled);
  runToggleBtn?.setAttribute("aria-pressed", String(runToggled));
}
function setAutoWalk(next) {
  autoWalk = Boolean(next);
  autoWalkBtn?.classList.toggle("active", autoWalk);
  autoWalkBtn?.setAttribute("aria-pressed", String(autoWalk));
  if (autoWalk) setActiveEmote(null);
}
function setActiveEmote(next) {
  activeEmote = next || null;
  for (const chip of emoteChips) {
    chip.classList.toggle("active", chip.dataset.emote === activeEmote);
  }
}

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
  if (autoWalk) setAutoWalk(false);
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
  if (onGround && jumpPhase === "ground") {
    jumpPhase = "crouch";
    jumpPhaseTimer = 0;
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

runToggleBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  setRunToggle(!runToggled);
});
autoWalkBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  setAutoWalk(!autoWalk);
});
emoteToggleBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!emoteTrayEl) return;
  const open = emoteTrayEl.hidden;
  emoteTrayEl.hidden = !open;
  emoteToggleBtn.classList.toggle("active", open);
  emoteToggleBtn.setAttribute("aria-expanded", String(open));
});
function closeEmoteTray() {
  if (emoteTrayEl) emoteTrayEl.hidden = true;
  emoteToggleBtn?.classList.remove("active");
  emoteToggleBtn?.setAttribute("aria-expanded", "false");
}
emoteCloseBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  closeEmoteTray();
});
for (const chip of emoteChips) {
  chip.addEventListener("click", (e) => {
    e.stopPropagation();
    const em = chip.dataset.emote || null;
    if (activeEmote === em) setActiveEmote(null);
    else {
      if (autoWalk) setAutoWalk(false);
      setActiveEmote(em);
    }
    closeEmoteTray();
  });
}

cameraBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  camPresetIdx = (camPresetIdx + 1) % CAM_PRESETS.length;
  const preset = CAM_PRESETS[camPresetIdx];
  targetZoom = preset.zoom;
  targetPitch = preset.pitch;
  cameraBtn.setAttribute("title", `Camera: ${preset.label}`);
  cameraBtn.setAttribute("aria-label", `Switch camera view (${preset.label})`);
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
let prevToastRain = null;
let prevToastLamps = null;
let prevToastParty = false;

// 5-second one-time-per-session intro flyover state
let flyoverActive = false;
let flyoverElapsed = 0;
const FLYOVER_DURATION = 5.0;
const _flyStartPos = new THREE.Vector3(105, 76, 225);
const _flyMidPos = new THREE.Vector3(24, 34, 145);
const _flyEndPos = new THREE.Vector3();
const _flyLookStart = new THREE.Vector3(0, 6, 40);
const _flyLookEnd = new THREE.Vector3();

function finishFlyover() {
  flyoverActive = false;
  if (skipFlyoverBtn) skipFlyoverBtn.hidden = true;
}
skipFlyoverBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  finishFlyover();
});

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

  // Camera-relative movement input (+ AUTO walk toggle)
  const rawFwd =
    (keys.has("w") || keys.has("arrowup") ? 1 : 0) -
    (keys.has("s") || keys.has("arrowdown") ? 1 : 0) +
    touchForward;
  const sideInput =
    (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
    (keys.has("a") || keys.has("arrowleft") ? 1 : 0) +
    touchSide;
  if (Math.hypot(rawFwd, sideInput) > 0.14 && autoWalk) {
    setAutoWalk(false);
  }
  const fwdInput = autoWalk ? 1 : rawFwd;
  const moving = Math.hypot(fwdInput, sideInput) > 0.08;
  const sprinting = keys.has("shift") || runToggled;
  if (moving && activeEmote) setActiveEmote(null);

  if (moving && !flyoverActive) {
    // Camera horizontal basis: forward = (-sin(yaw), 0, -cos(yaw)), right = (cos(yaw), 0, -sin(yaw))
    _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
    _move.set(0, 0, 0).addScaledVector(_forward, fwdInput).addScaledVector(_right, sideInput);
    if (_move.lengthSq() > 0.0001) _move.normalize();

    const speed = sprinting ? 21.0 : 10.8;
    const ox = player.group.position.x;
    const oz = player.group.position.z;
    const nx = THREE.MathUtils.clamp(ox + _move.x * speed * dt, -314, 314);
    const nz = THREE.MathUtils.clamp(oz + _move.z * speed * dt, -284, 245);

    // Smooth wall-slide collision resolution
    const resolved = campus.slidePlayerMove
      ? campus.slidePlayerMove(ox, oz, nx, nz, 0.42)
      : campus.resolvePlayerCollision(nx, nz, 0.42);
    player.group.position.x = THREE.MathUtils.clamp(resolved.x, -314, 314);
    player.group.position.z = THREE.MathUtils.clamp(resolved.z, -284, 245);
  }

  // Smooth third-person action-game rotation: character faces camera forward smoothly when turning or moving
  if ((isPlaying && !flyoverActive) || manualCameraTouched || moving) {
    player.group.rotation.y = dampAngle(player.group.rotation.y, camYaw, 10.5, dt);
  }

  // 4-phase realistic jump physics: crouch dip -> parabolic arc with apex hang-time -> soft landing + dust puff
  let crouchFactor = 0;
  if (jumpPhase === "crouch") {
    jumpPhaseTimer += dt;
    crouchFactor = Math.sin(Math.min(1, jumpPhaseTimer / CROUCH_DUR) * Math.PI * 0.5);
    if (jumpPhaseTimer >= CROUCH_DUR) {
      jumpPhase = "air";
      jumpPhaseTimer = 0;
      jumpVelocity = 7.8;
      onGround = false;
    }
  } else if (jumpPhase === "air" || !onGround) {
    player.group.position.y += jumpVelocity * dt;
    const grav = Math.abs(jumpVelocity) < 2.2 ? 12.2 : 21.8; // Subtle hang-time near apex
    jumpVelocity -= grav * dt;
    if (player.group.position.y <= 0.04) {
      player.group.position.y = 0.04;
      player.spawnDustPuff(player.group.position.x, 0.04, player.group.position.z, moving ? 1.15 : 0.9);
      jumpVelocity = 0;
      onGround = true;
      jumpPhase = "land";
      jumpPhaseTimer = 0;
      jumpBtn?.classList.remove("pressed");
    }
  } else if (jumpPhase === "land") {
    jumpPhaseTimer += dt;
    crouchFactor = Math.max(0, 1 - jumpPhaseTimer / LAND_DUR);
    if (jumpPhaseTimer >= LAND_DUR) {
      jumpPhase = "ground";
      jumpPhaseTimer = 0;
      crouchFactor = 0;
    }
  }

  campus.update(dt, elapsed, env.sim, {
    x: player.group.position.x,
    z: player.group.position.z,
    moving,
    sprinting,
    onGround,
    emote: moving ? null : activeEmote,
    onWorldEvent: showToast,
    onCrash: (d) => weatherAudio.playCrash(d),
    onSiren: (d) => weatherAudio.playSirenPulse(d),
  });
  player.update(dt, elapsed, moving, sprinting, 0.04, moving ? null : activeEmote, {
    phase: jumpPhase,
    crouchFactor,
    vy: jumpVelocity,
  });

  // Camera placement (Welcome orbit -> 5s Intro Flyover -> Normal Follow/Close/Aerial)
  if (!isPlaying) {
    welcomeAngle += dt * 0.065;
    camera.position.set(
      Math.cos(welcomeAngle) * 175,
      58 + Math.sin(elapsed * 0.25) * 4.0,
      25 + Math.sin(welcomeAngle) * 155,
    );
    camera.lookAt(0, 8, 25);
  } else if (flyoverActive) {
    flyoverElapsed += dt;
    const rawT = Math.min(1, flyoverElapsed / FLYOVER_DURATION);
    const t = rawT * rawT * (3 - 2 * rawT); // smoothstep ease-in-out
    const inv = 1 - t;
    const p = CAM_PRESETS[0];
    _flyLookEnd.set(player.group.position.x, player.group.position.y + p.lookY, player.group.position.z);
    const hDistEnd = Math.cos(p.pitch) * p.zoom;
    _flyEndPos.set(
      _flyLookEnd.x + Math.sin(camYaw) * hDistEnd,
      Math.max(1.15, _flyLookEnd.y + Math.sin(p.pitch) * p.zoom),
      _flyLookEnd.z + Math.cos(camYaw) * hDistEnd,
    );
    // Smooth quadratic Bezier aerial sweep down to TUSKERS 10
    camera.position.set(
      inv * inv * _flyStartPos.x + 2 * inv * t * _flyMidPos.x + t * t * _flyEndPos.x,
      inv * inv * _flyStartPos.y + 2 * inv * t * _flyMidPos.y + t * t * _flyEndPos.y,
      inv * inv * _flyStartPos.z + 2 * inv * t * _flyMidPos.z + t * t * _flyEndPos.z,
    );
    _lookTarget.lerpVectors(_flyLookStart, _flyLookEnd, t);
    camera.lookAt(_lookTarget);
    if (rawT >= 1) finishFlyover();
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

    // Automatic world event toast alerts (only once playing so loading stays clean)
    const nowRaining = Boolean(env.sim.weather.isRain);
    const nowLampsOn = Boolean(env.sim.lampsOn);
    const nowParty = Boolean(campus.isPartyActive?.());
    if (isPlaying) {
      if (prevToastRain !== null && nowRaining !== prevToastRain) {
        showToast(nowRaining ? "Rain starting — Roof closing" : "Weather clearing — Roof opening");
      } else if (prevToastParty !== nowParty && nowParty) {
        showToast("Fan Party started at Fan Plaza!");
      } else if (prevToastLamps !== null && nowLampsOn !== prevToastLamps && nowLampsOn && !nowRaining) {
        showToast("Evening streetlights ON");
      }
    }
    prevToastRain = nowRaining;
    prevToastLamps = nowLampsOn;
    prevToastParty = nowParty;

    // Keep Founding Fan Card stats live if visible
    if (fcStatDayEl) fcStatDayEl.textContent = `DAY ${env.sim.day}`;
    if (fcStatWeatherEl) fcStatWeatherEl.textContent = env.sim.weather.name;
    if (fcStatZoneEl) fcStatZoneEl.textContent = lastLocationText || "MAIN GATE";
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

  // Trigger quick 5-second intro flyover once per session with Skip button
  let seenFlyover = false;
  try {
    seenFlyover = window.sessionStorage.getItem("ktfc_flyover_seen") === "1";
    window.sessionStorage.setItem("ktfc_flyover_seen", "1");
  } catch {
    seenFlyover = false;
  }
  if (!seenFlyover) {
    flyoverActive = true;
    flyoverElapsed = 0;
    if (skipFlyoverBtn) skipFlyoverBtn.hidden = false;
  }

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
  jumpPhase = "ground";
  jumpPhaseTimer = 0;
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

// Modal Tabs (Controls vs Founding Fan Card) + localStorage persistence
const FAN_CARD_KEY = "ktfc_fan_card_v1";
const tabControlsBtn = document.querySelector("#tab-controls");
const tabFanCardBtn = document.querySelector("#tab-fancard");
const panelControlsEl = document.querySelector("#panel-controls");
const panelFanCardEl = document.querySelector("#panel-fancard");
const fcNameInput = document.querySelector("#fancard-name-input");
const fcNumInput = document.querySelector("#fancard-num-input");
const fcDisplayName = document.querySelector("#fc-display-name");
const fcDisplayNum = document.querySelector("#fc-display-num");
const fcStatDayEl = document.querySelector("#fc-stat-day");
const fcStatWeatherEl = document.querySelector("#fc-stat-weather");
const fcStatZoneEl = document.querySelector("#fc-stat-zone");

function loadFanCard() {
  try {
    const raw = window.localStorage.getItem(FAN_CARD_KEY);
    if (!raw) return { name: "TUSKERS FAN", number: "10" };
    const parsed = JSON.parse(raw);
    return {
      name: String(parsed?.name || "TUSKERS FAN").slice(0, 20),
      number: String(parsed?.number || "10").slice(0, 2),
    };
  } catch {
    return { name: "TUSKERS FAN", number: "10" };
  }
}
function saveFanCard(name, number) {
  try {
    window.localStorage.setItem(FAN_CARD_KEY, JSON.stringify({ name, number }));
  } catch {
    // Ignore restricted storage
  }
}
function renderFanCard() {
  const nm = (fcNameInput?.value.trim() || "TUSKERS FAN").toUpperCase();
  const numRaw = Number(fcNumInput?.value);
  const num = Number.isFinite(numRaw) && numRaw >= 1 && numRaw <= 99 ? String(Math.floor(numRaw)) : "10";
  if (fcDisplayName) fcDisplayName.textContent = nm;
  if (fcDisplayNum) fcDisplayNum.textContent = `#${num}`;
  saveFanCard(nm, num);
}
const initCard = loadFanCard();
if (fcNameInput) fcNameInput.value = initCard.name === "TUSKERS FAN" ? "" : initCard.name;
if (fcNumInput) fcNumInput.value = initCard.number;
if (fcDisplayName) fcDisplayName.textContent = initCard.name;
if (fcDisplayNum) fcDisplayNum.textContent = `#${initCard.number}`;
fcNameInput?.addEventListener("input", renderFanCard);
fcNumInput?.addEventListener("input", renderFanCard);

function setHelpTab(tab) {
  const isCard = tab === "fancard";
  tabControlsBtn?.classList.toggle("active", !isCard);
  tabFanCardBtn?.classList.toggle("active", isCard);
  tabControlsBtn?.setAttribute("aria-selected", String(!isCard));
  tabFanCardBtn?.setAttribute("aria-selected", String(isCard));
  if (panelControlsEl) panelControlsEl.hidden = isCard;
  if (panelFanCardEl) panelFanCardEl.hidden = !isCard;
}
tabControlsBtn?.addEventListener("click", () => setHelpTab("controls"));
tabFanCardBtn?.addEventListener("click", () => setHelpTab("fancard"));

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
targetLoadPct = 99;
startSmoothLoadSequence(() => {
  if (enterCityBtn) enterCityBtn.hidden = false;
});

window.addEventListener("pagehide", () => {
  pauseSimulation();
  saveProgressNow();
  weatherAudio.dispose();
  renderer.dispose();
});
