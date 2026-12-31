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

  function blockedAt(x, z, radius = 0.42) {
    return resolveCircle(x, z, radius).hit;
  }

  return {
    addBox,
    addBoxCentered,
    addCircle,
    addDynamicCircle,
    resolveCircle,
    blockedAt,
    counts: () => ({
      boxes: boxes.length,
      circles: circles.length,
      dynamicCircles: dynamicCircles.length,
    }),
  };
}
