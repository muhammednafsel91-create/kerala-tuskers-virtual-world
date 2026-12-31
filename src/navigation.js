import { KTFC_CONFIG, MASTER_PLAN_ZONES, CAMPUS_ROADS } from "./config.js";

const DISTRICT_META = {
  core: { label: "CORE", color: "#d4af37", fill: "rgba(212, 175, 55, 0.26)" },
  south: { label: "SOUTH ENTRY", color: "#3da37d", fill: "rgba(61, 163, 125, 0.26)" },
  west: { label: "WEST WING", color: "#4fa3d9", fill: "rgba(79, 163, 217, 0.25)" },
  east: { label: "EAST WING", color: "#d98a4a", fill: "rgba(217, 138, 74, 0.25)" },
  north: { label: "NORTH EDGE", color: "#62b5a8", fill: "rgba(98, 181, 168, 0.25)" },
};

function getDistrictKey(id) {
  const n = Number(id.slice(1));
  if (n <= 4) return "core";
  if (n <= 10) return "south";
  if (n <= 15) return "west";
  if (n <= 21) return "east";
  return "north";
}

function getShortName(zone) {
  const shortMap = {
    P01: "Stadium",
    P02: "Fan Plaza",
    P03: "Food Court",
    P04: "Utilities",
    P05: "KTFC Mall",
    P06: "Parking",
    P07: "Security HQ",
    P08: "Fire / Amb",
    P09: "Bus Hub",
    P10: "EV Hub",
    P11: "Training",
    P12: "Courts",
    P13: "Futsal",
    P14: "Mini Stad",
    P15: "Academy",
    P16: "Club HQ",
    P17: "Team Hotel",
    P18: "Press Room",
    P19: "Hostel",
    P20: "Recovery",
    P21: "Retail",
    P22: "Solar/STP",
    P23: "Nursery",
    P24: "Helipad",
    P25: "Public Park",
    P26: "Rain Pond",
  };
  return shortMap[zone.id] || zone.label;
}

/**
 * Verified safe Fast-Travel & GPS entrance coordinates for all 26 Master Plan v2 plots
 * (strictly on open roads, aprons, or clear plaza paving — zero collider overlaps).
 */
const SAFE_ENTRANCES = {
  P01: { x: 0, z: 52.5 },
  P02: { x: 0, z: 124.5 },
  P03: { x: -105, z: 133.5 },
  P04: { x: 95, z: 133.5 },
  P05: { x: -245, z: 148.0 },
  P06: { x: -122, z: 151.0 },
  P07: { x: -12.0, z: 185.0 },
  P08: { x: 12.0, z: 185.0 },
  P09: { x: 122, z: 148.0 },
  P10: { x: 242, z: 148.0 },
  P11: { x: -210, z: 48.0 },
  P12: { x: -178, z: 133.5 },
  P13: { x: -258, z: 133.5 },
  P14: { x: -235, z: -108.5 },
  P15: { x: -125, z: -109.0 },
  P16: { x: 155, z: 48.0 },
  P17: { x: 255, z: 48.0 },
  P18: { x: 160, z: 122.0 },
  P19: { x: 255, z: 133.5 },
  P20: { x: 155, z: -109.0 },
  P21: { x: 255, z: -109.0 },
  P22: { x: -40, z: -109.0 },
  P23: { x: 45, z: -109.0 },
  P24: { x: -225, z: -216.0 },
  P25: { x: 0, z: -216.0 },
  P26: { x: 230, z: -216.0 },
};

const ENRICHED_PLOTS = MASTER_PLAN_ZONES.map((z) => {
  const district = getDistrictKey(z.id);
  const meta = DISTRICT_META[district];
  return {
    ...z,
    district,
    districtLabel: meta.label,
    color: meta.color,
    fill: meta.fill,
    shortName: getShortName(z),
    entry: SAFE_ENTRANCES[z.id] || { x: z.cx, z: z.cz + z.d / 2 + 8 },
  };
});

/**
 * Lightweight Campus Navigation System:
 * - Corner circular Canvas 2D mini-map (~16fps) showing roads, P01–P26, player arrow & pulsing patrol SUVs
 * - Full-screen translucent interactive 26-plot map modal with color-coded districts
 * - "GO NOW" safe fast travel & "SET GPS" waypoint with live compass chevron & distance readout
 * - Auto-clears GPS waypoint when arriving within ~12m
 */
export function createCampusNavigation({ onFastTravel }) {
  const miniBtn = document.querySelector("#minimap-btn");
  const miniCanvas = document.querySelector("#minimap-canvas");
  const miniCtx = miniCanvas?.getContext("2d") || null;

  const mapModal = document.querySelector("#map-modal");
  const mapCloseBtn = document.querySelector("#close-map");
  const mapCanvas = document.querySelector("#fullmap-canvas");
  const mapCtx = mapCanvas?.getContext("2d") || null;

  const selectedCard = document.querySelector("#map-selected-card");
  const selCodeEl = document.querySelector("#map-sel-code");
  const selTitleEl = document.querySelector("#map-sel-title");
  const selMetaEl = document.querySelector("#map-sel-meta");
  const goNowBtn = document.querySelector("#map-go-now");
  const setGpsBtn = document.querySelector("#map-set-gps");

  const gpsPill = document.querySelector("#gps-pill");
  const gpsArrow = document.querySelector("#gps-arrow");
  const gpsText = document.querySelector("#gps-text");
  const gpsClearBtn = document.querySelector("#gps-clear");

  let activeWaypoint = null;
  let selectedPlot = ENRICHED_PLOTS[0];
  let mapOpen = false;
  let miniAccum = 0;
  let fullMapAccum = 0;
  let lastGpsText = "";

  // Cached hitboxes for full-screen map taps (in CSS pixels)
  let plotHitboxes = [];
  let latestPlayer = { x: 0, z: 166, yaw: 0, camYaw: 0 };
  let latestPatrols = [];

  const updateSelectedCard = () => {
    if (!selectedCard || !selectedPlot) return;
    const dist = Math.round(
      Math.hypot(selectedPlot.entry.x - latestPlayer.x, selectedPlot.entry.z - latestPlayer.z),
    );
    if (selCodeEl) {
      selCodeEl.textContent = selectedPlot.id;
      selCodeEl.style.borderColor = selectedPlot.color;
      selCodeEl.style.color = selectedPlot.color;
    }
    if (selTitleEl) selTitleEl.textContent = selectedPlot.label;
    if (selMetaEl) selMetaEl.textContent = `${selectedPlot.districtLabel} · ${dist} m away`;
    selectedCard.hidden = false;
  };

  const openMap = () => {
    if (!mapModal) return;
    mapOpen = true;
    mapModal.classList.remove("hidden");
    updateSelectedCard();
    drawFullMap();
  };

  const closeMap = () => {
    if (!mapModal) return;
    mapOpen = false;
    mapModal.classList.add("hidden");
  };

  miniBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    openMap();
  });
  mapCloseBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    closeMap();
  });
  mapModal?.addEventListener("click", (e) => {
    if (e.target === mapModal) closeMap();
  });

  goNowBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!selectedPlot) return;
    onFastTravel?.(selectedPlot.entry.x, selectedPlot.entry.z, selectedPlot);
    closeMap();
  });

  setGpsBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!selectedPlot) return;
    activeWaypoint = selectedPlot;
    lastGpsText = "";
    if (gpsPill) gpsPill.hidden = false;
    closeMap();
  });

  gpsClearBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    activeWaypoint = null;
    if (gpsPill) gpsPill.hidden = true;
  });

  // Tap/click on full-screen map canvas to select any of the 26 plots
  mapCanvas?.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    const rect = mapCanvas.getBoundingClientRect();
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;
    // Prefer direct box hit first, then nearest plot center within generous mobile radius
    let hit = plotHitboxes.find((b) => tx >= b.x && tx <= b.x + b.w && ty >= b.y && ty <= b.y + b.h);
    if (!hit) {
      let bestD = 30;
      for (const b of plotHitboxes) {
        const d = Math.hypot(tx - (b.x + b.w / 2), ty - (b.y + b.h / 2));
        if (d < bestD) { bestD = d; hit = b; }
      }
    }
    if (hit) {
      selectedPlot = hit.plot;
      updateSelectedCard();
      drawFullMap();
    }
  });

  function drawMiniMap(elapsed) {
    if (!miniCtx || !miniCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = miniCanvas.clientWidth || 98;
    const targetPx = Math.round(size * dpr);
    if (miniCanvas.width !== targetPx || miniCanvas.height !== targetPx) {
      miniCanvas.width = targetPx;
      miniCanvas.height = targetPx;
    }

    const ctx = miniCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 2;
    const radarRange = 205; // meters from player to edge of circle
    const scale = r / radarRange;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Matte-black radar backdrop
    ctx.fillStyle = "rgba(8, 16, 14, 0.94)";
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric range rings
    ctx.strokeStyle = "rgba(212, 175, 55, 0.14)";
    ctx.lineWidth = 0.8;
    for (const frac of [0.38, 0.72]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    const toSX = (wx) => cx + (wx - latestPlayer.x) * scale;
    const toSY = (wz) => cy + (wz - latestPlayer.z) * scale;

    // Campus roads (including Endless South Highway extension)
    ctx.fillStyle = "rgba(92, 106, 102, 0.58)";
    for (const rd of CAMPUS_ROADS) {
      const rx = toSX(rd.cx - rd.w / 2);
      const ry = toSY(rd.cz - rd.d / 2);
      ctx.fillRect(rx, ry, rd.w * scale, rd.d * scale);
    }
    ctx.fillRect(toSX(-8), toSY(250), 16 * scale, 220 * scale);

    // Subtle P01–P26 plot blocks
    for (const p of ENRICHED_PLOTS) {
      const px = toSX(p.cx - p.w / 2);
      const py = toSY(p.cz - p.d / 2);
      const pw = p.w * scale;
      const ph = p.d * scale;
      const isTarget = activeWaypoint?.id === p.id;
      ctx.fillStyle = isTarget ? "rgba(240, 206, 98, 0.42)" : "rgba(212, 175, 55, 0.14)";
      ctx.strokeStyle = isTarget ? "#ffe07a" : "rgba(212, 175, 55, 0.42)";
      ctx.lineWidth = isTarget ? 1.4 : 0.7;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
    }

    // Active GPS route line & dot
    if (activeWaypoint) {
      const tx = toSX(activeWaypoint.entry.x);
      const ty = toSY(activeWaypoint.entry.z);
      ctx.save();
      ctx.strokeStyle = "rgba(245, 210, 104, 0.85)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      const dx = tx - cx;
      const dy = ty - cy;
      const distPx = Math.hypot(dx, dy);
      if (distPx < r - 3) {
        ctx.fillStyle = "#ffe07a";
        ctx.beginPath();
        ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Clamp gold chevron indicator to rim when target is off-radar
        const ang = Math.atan2(dy, dx);
        const ex = cx + Math.cos(ang) * (r - 5);
        const ey = cy + Math.sin(ang) * (r - 5);
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(ang);
        ctx.fillStyle = "#ffe07a";
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(-3, -3);
        ctx.lineTo(-1.5, 0);
        ctx.lineTo(-3, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Live moving KTFC SECURITY patrol SUV dots (subtle red/blue pulse!)
    for (let i = 0; i < latestPatrols.length; i++) {
      const s = latestPatrols[i];
      const sx = toSX(s.x);
      const sy = toSY(s.z);
      if (Math.hypot(sx - cx, sy - cy) > r + 4) continue;
      const pulseRed = Math.sin(elapsed * 6.5 + i * Math.PI) > 0;
      ctx.fillStyle = pulseRed ? "rgba(255, 62, 62, 0.35)" : "rgba(48, 134, 255, 0.35)";
      ctx.beginPath();
      ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pulseRed ? "#ff4040" : "#3a8bff";
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player live facing gold arrow at center (forward = -sin(yaw), -cos(yaw))
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-latestPlayer.camYaw);
    ctx.fillStyle = "#ffe078";
    ctx.strokeStyle = "#0e1714";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.6, 4.8);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4.6, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Subtle North indicator
    ctx.fillStyle = "#f0d47e";
    ctx.font = "900 8px system-ui, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("N", cx, 4);
  }

  function drawFullMap() {
    if (!mapCtx || !mapCanvas || !mapOpen) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = mapCanvas.clientWidth || 320;
    const H = mapCanvas.clientHeight || 270;
    if (mapCanvas.width !== Math.round(W * dpr) || mapCanvas.height !== Math.round(H * dpr)) {
      mapCanvas.width = Math.round(W * dpr);
      mapCanvas.height = Math.round(H * dpr);
    }

    const ctx = mapCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = "rgba(9, 17, 15, 0.96)";
    ctx.fillRect(0, 0, W, H);

    const pad = 16;
    const worldW = KTFC_CONFIG.CAMPUS_WIDTH; // 640
    const worldD = KTFC_CONFIG.CAMPUS_DEPTH; // 540
    const scale = Math.min((W - pad * 2) / worldW, (H - pad * 2) / worldD);
    const ox = W / 2;
    const oy = H / 2 - KTFC_CONFIG.CAMPUS_CENTER_Z * scale;
    const toX = (wx) => ox + wx * scale;
    const toY = (wz) => oy + wz * scale;

    // Campus perimeter outline
    ctx.strokeStyle = "rgba(212, 175, 55, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(
      toX(KTFC_CONFIG.CAMPUS_MIN_X),
      toY(KTFC_CONFIG.CAMPUS_MIN_Z),
      worldW * scale,
      worldD * scale,
    );

    // Road network
    ctx.fillStyle = "rgba(74, 86, 82, 0.85)";
    for (const rd of CAMPUS_ROADS) {
      ctx.fillRect(
        toX(rd.cx - rd.w / 2),
        toY(rd.cz - rd.d / 2),
        rd.w * scale,
        rd.d * scale,
      );
    }

    // All 26 named plots (color-coded by district)
    plotHitboxes = [];
    const showShort = scale >= 0.62;
    for (const p of ENRICHED_PLOTS) {
      const px = toX(p.cx - p.w / 2);
      const py = toY(p.cz - p.d / 2);
      const pw = p.w * scale;
      const ph = p.d * scale;
      const isSelected = selectedPlot?.id === p.id;
      const isWaypoint = activeWaypoint?.id === p.id;

      ctx.fillStyle = isSelected ? "rgba(244, 212, 110, 0.34)" : p.fill;
      ctx.strokeStyle = isSelected || isWaypoint ? "#ffe58c" : p.color;
      ctx.lineWidth = isSelected || isWaypoint ? 2.2 : 1.0;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);

      ctx.fillStyle = isSelected ? "#fff8d6" : "#f1efe5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const codeFont = Math.max(8, Math.min(11, Math.floor(Math.min(pw, ph) * 0.34)));
      ctx.font = `800 ${codeFont}px system-ui, Arial, sans-serif`;
      const cx = px + pw / 2;
      const cy = py + ph / 2;
      if (showShort && pw > 44 && ph > 24) {
        ctx.fillText(p.id, cx, cy - 6);
        ctx.fillStyle = "rgba(240, 236, 222, 0.88)";
        ctx.font = "700 8px system-ui, Arial, sans-serif";
        ctx.fillText(p.shortName, cx, cy + 6);
      } else {
        ctx.fillText(p.id, cx, cy);
      }

      plotHitboxes.push({ x: px, y: py, w: pw, h: ph, plot: p });
    }

    // Active GPS dashed line
    if (activeWaypoint) {
      ctx.save();
      ctx.strokeStyle = "#ffe078";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(latestPlayer.x), toY(latestPlayer.z));
      ctx.lineTo(toX(activeWaypoint.entry.x), toY(activeWaypoint.entry.z));
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#ffe078";
      ctx.beginPath();
      ctx.arc(toX(activeWaypoint.entry.x), toY(activeWaypoint.entry.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Live KTFC Security patrol SUV dots
    for (let i = 0; i < latestPatrols.length; i++) {
      const s = latestPatrols[i];
      const sx = toX(s.x);
      const sy = toY(s.z);
      ctx.fillStyle = i % 2 === 0 ? "#ff4747" : "#3a8bff";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player marker
    const px = toX(latestPlayer.x);
    const py = toY(latestPlayer.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-latestPlayer.camYaw);
    ctx.fillStyle = "#ffe078";
    ctx.strokeStyle = "#0e1714";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5.5, 5.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5.5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Subtle Gate label
    ctx.fillStyle = "rgba(212, 175, 55, 0.9)";
    ctx.font = "800 8px system-ui, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SOUTH MAIN GATE", toX(0), toY(242) + 8);
  }

  const update = (dt, elapsed, playerPos, camYaw, patrolPositions = []) => {
    latestPlayer.x = playerPos.x;
    latestPlayer.z = playerPos.z;
    latestPlayer.camYaw = camYaw;
    latestPatrols = patrolPositions;

    // Update GPS compass chevron & distance readout (~every frame smoothly, DOM text throttled)
    if (activeWaypoint && gpsPill && gpsArrow && gpsText) {
      const dx = activeWaypoint.entry.x - playerPos.x;
      const dz = activeWaypoint.entry.z - playerPos.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 12.0) {
        activeWaypoint = null;
        gpsPill.hidden = true;
      } else {
        gpsPill.hidden = false;
        // Project world delta onto camera horizontal basis so UP = straight ahead on screen
        const fwd = dx * -Math.sin(camYaw) + dz * -Math.cos(camYaw);
        const rgt = dx * Math.cos(camYaw) + dz * -Math.sin(camYaw);
        const deg = (Math.atan2(rgt, fwd) * 180) / Math.PI;
        gpsArrow.style.transform = `rotate(${deg.toFixed(1)}deg)`;

        const txt = `${activeWaypoint.shortName} · ${Math.round(dist)} m`;
        if (txt !== lastGpsText) {
          lastGpsText = txt;
          gpsText.textContent = txt;
        }
      }
    }

    // Throttle corner mini-map redraw to ~16fps for light mobile GPU/CPU usage
    miniAccum += dt;
    if (miniAccum >= 0.06) {
      miniAccum = 0;
      drawMiniMap(elapsed);
    }

    if (mapOpen) {
      fullMapAccum += dt;
      if (fullMapAccum >= 0.12) {
        fullMapAccum = 0;
        drawFullMap();
      }
    }
  };

  window.addEventListener("resize", () => {
    if (mapOpen) drawFullMap();
  });

  return {
    openMap,
    closeMap,
    getActiveWaypoint: () => activeWaypoint,
    update,
  };
}
