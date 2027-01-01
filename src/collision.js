/**
 * Unified lightweight 2D collision registry (axis-aligned boxes + static/dynamic circles)
 * with smooth sliding push-out resolution for both the player character and NPCs.
 */
export function createCollisionWorld() {
  const boxes = [];
  const circles = [];
  const dynamicCircles = [];

  function addBox(minX, minZ, maxX, maxZ, label = "") {
    boxes.push({
      minX: Math.min(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxZ: Math.max(minZ, maxZ),
      label,
    });
  }

  function addBoxCentered(cx, cz, w, d, label = "") {
    addBox(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, label);
  }

  function addCircle(x, z, r, label = "") {
    circles.push({ x, z, r, label });
  }

  function addDynamicCircle(getter, r, label = "") {
    dynamicCircles.push({ getter, r, label });
  }

  function pushOutOfBox(px, pz, radius, b) {
    const closestX = Math.max(b.minX, Math.min(px, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(pz, b.maxZ));
    const dx = px - closestX;
    const dz = pz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq >= radius * radius) return [px, pz, false];

    if (distSq > 0.000001) {
      const dist = Math.sqrt(distSq);
      const push = radius - dist;
      return [px + (dx / dist) * push, pz + (dz / dist) * push, true];
    }

    // Center sits directly inside box — push out toward nearest edge
    const penL = px - b.minX;
    const penR = b.maxX - px;
    const penT = pz - b.minZ;
    const penB = b.maxZ - pz;
    const minPen = Math.min(penL, penR, penT, penB);
    if (minPen === penL) return [b.minX - radius, pz, true];
    if (minPen === penR) return [b.maxX + radius, pz, true];
    if (minPen === penT) return [px, b.minZ - radius, true];
    return [px, b.maxZ + radius, true];
  }

  function pushOutOfCircle(px, pz, radius, cx, cz, cr) {
    const dx = px - cx;
    const dz = pz - cz;
    const minDist = radius + cr;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) return [px, pz, false];
    if (distSq > 0.000001) {
      const dist = Math.sqrt(distSq);
      const push = minDist - dist;
      return [px + (dx / dist) * push, pz + (dz / dist) * push, true];
    }
    return [px + minDist, pz, true];
  }

  /**
   * Smoothly resolves overlaps against all static boxes, static circles, and moving vehicles.
   * Two iterations handle corner slides cleanly with zero sticking.
   */
  function resolveCircle(x, z, radius = 0.42, ignorePos = null) {
    let px = x;
    let pz = z;
    let hit = false;

    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < boxes.length; i++) {
        const res = pushOutOfBox(px, pz, radius, boxes[i]);
        if (res[2]) {
          px = res[0];
          pz = res[1];
          hit = true;
        }
      }
      for (let i = 0; i < circles.length; i++) {
        const c = circles[i];
        const res = pushOutOfCircle(px, pz, radius, c.x, c.z, c.r);
        if (res[2]) {
          px = res[0];
          pz = res[1];
          hit = true;
        }
      }
      for (let i = 0; i < dynamicCircles.length; i++) {
        const dc = dynamicCircles[i];
        const pos = dc.getter();
        if (!pos) continue;
        if (ignorePos && pos === ignorePos) continue;
        const res = pushOutOfCircle(px, pz, radius, pos.x, pos.z, dc.r);
        if (res[2]) {
          px = res[0];
          pz = res[1];
          hit = true;
        }
      }
    }
    return { x: px, z: pz, hit };
  }

  /**
   * Smooth wall-slide move: resolves full move and, on contact, projects the
   * remaining displacement along the contact tangent (with axis-slide fallback)
   * so players glide effortlessly along walls, fences, and poles.
   */
  function slideMove(oldX, oldZ, desiredX, desiredZ, radius = 0.42, ignorePos = null) {
    const full = resolveCircle(desiredX, desiredZ, radius, ignorePos);
    if (!full.hit) return full;

    const mvX = desiredX - oldX;
    const mvZ = desiredZ - oldZ;
    const mvLen = Math.hypot(mvX, mvZ);
    if (mvLen < 0.0001) return full;

    // 1. Try projecting motion onto the surface tangent derived from push-out normal
    const pushX = full.x - desiredX;
    const pushZ = full.z - desiredZ;
    const pushLen = Math.hypot(pushX, pushZ);
    let bestX = full.x;
    let bestZ = full.z;
    let bestProg = (bestX - oldX) * (mvX / mvLen) + (bestZ - oldZ) * (mvZ / mvLen);

    if (pushLen > 0.0001) {
      const nx = pushX / pushLen;
      const nz = pushZ / pushLen;
      const dot = mvX * nx + mvZ * nz;
      if (dot < 0) {
        const tx = mvX - nx * dot;
        const tz = mvZ - nz * dot;
        const tang = resolveCircle(oldX + tx, oldZ + tz, radius, ignorePos);
        const prog = (tang.x - oldX) * (mvX / mvLen) + (tang.z - oldZ) * (mvZ / mvLen);
        if (prog > bestProg + 0.0005) {
          bestX = tang.x;
          bestZ = tang.z;
          bestProg = prog;
        }
      }
    }

    // 2. Axis-aligned slide fallback for sharp rectangular corners
    const tryX = resolveCircle(desiredX, oldZ, radius, ignorePos);
    const progX = (tryX.x - oldX) * (mvX / mvLen) + (tryX.z - oldZ) * (mvZ / mvLen);
    if (progX > bestProg + 0.0005) {
      bestX = tryX.x;
      bestZ = tryX.z;
      bestProg = progX;
    }

    const tryZ = resolveCircle(oldX, desiredZ, radius, ignorePos);
    const progZ = (tryZ.x - oldX) * (mvX / mvLen) + (tryZ.z - oldZ) * (mvZ / mvLen);
    if (progZ > bestProg + 0.0005) {
      bestX = tryZ.x;
      bestZ = tryZ.z;
    }

    return { x: bestX, z: bestZ, hit: true };
  }

  function blockedAt(x, z, radius = 0.42) {
    return resolveCircle(x, z, radius).hit;
  }

  return {
    addBox,
    addBoxCentered,
    addCircle,
    addDynamicCircle,
    resolveCircle,
    slideMove,
    blockedAt,
    getCameraBoxes: () => boxes,
    counts: () => ({
      boxes: boxes.length,
      circles: circles.length,
      dynamicCircles: dynamicCircles.length,
    }),
  };
}
