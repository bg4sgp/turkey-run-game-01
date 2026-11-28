// Small 2D helpers shared by the turkey, the farmer and the hazards:
// distances, circle-versus-rectangle collision and line-of-sight tests.

export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

/** Smallest absolute difference between two angles, in [0, PI]. */
export function angleDifference(a, b) {
  let diff = (a - b) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

/** True when the point lies inside the rectangle (edges included). */
export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** True when a circle overlaps a rectangle. */
export function circleHitsRect(cx, cy, radius, rect) {
  const nearestX = clamp(cx, rect.x, rect.x + rect.w);
  const nearestY = clamp(cy, rect.y, rect.y + rect.h);
  return distance(cx, cy, nearestX, nearestY) < radius;
}

/**
 * Push a circle out of every rectangle it overlaps and keep it inside the
 * arena. Mutates and returns the position object {x, y}.
 */
export function resolveCircle(pos, radius, rects, arena) {
  for (const rect of rects) {
    const nearestX = clamp(pos.x, rect.x, rect.x + rect.w);
    const nearestY = clamp(pos.y, rect.y, rect.y + rect.h);
    const dx = pos.x - nearestX;
    const dy = pos.y - nearestY;
    const distSq = dx * dx + dy * dy;
    if (distSq >= radius * radius) continue;
    if (distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      pos.x = nearestX + (dx / dist) * radius;
      pos.y = nearestY + (dy / dist) * radius;
    } else {
      // Centre is inside the rectangle: leave by the shortest side.
      const left = pos.x - rect.x;
      const right = rect.x + rect.w - pos.x;
      const top = pos.y - rect.y;
      const bottom = rect.y + rect.h - pos.y;
      const smallest = Math.min(left, right, top, bottom);
      if (smallest === left) pos.x = rect.x - radius;
      else if (smallest === right) pos.x = rect.x + rect.w + radius;
      else if (smallest === top) pos.y = rect.y - radius;
      else pos.y = rect.y + rect.h + radius;
    }
  }
  pos.x = clamp(pos.x, radius, arena.width - radius);
  pos.y = clamp(pos.y, radius, arena.height - radius);
  return pos;
}

/** True when the segment crosses the rectangle (used for sight lines). */
export function segmentCrossesRect(ax, ay, bx, by, rect) {
  if (pointInRect(ax, ay, rect) || pointInRect(bx, by, rect)) return true;
  const edges = [
    [rect.x, rect.y, rect.x + rect.w, rect.y],
    [rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h],
    [rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h],
    [rect.x, rect.y + rect.h, rect.x, rect.y],
  ];
  for (const [cx, cy, dx, dy] of edges) {
    if (segmentsCross(ax, ay, bx, by, cx, cy, dx, dy)) return true;
  }
  return false;
}

function segmentsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const denom = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (Math.abs(denom) < 1e-9) return false;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / denom;
  const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / denom;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/** True when nothing solid stands between the two points. */
export function hasLineOfSight(ax, ay, bx, by, rects) {
  for (const rect of rects) {
    if (segmentCrossesRect(ax, ay, bx, by, rect)) return false;
  }
  return true;
}
