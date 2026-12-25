export const step = 1000 / 120;
export const throwWindow = 75;

export function throwVelocity(samples, event) {
  const oldest = samples.find(sample => event.timeStamp - sample.time < throwWindow);
  if (event.type !== "pointerup" || !oldest || event.timeStamp <= oldest.time) {
    return { x: 0, y: 0 };
  }

  const elapsed = event.timeStamp - oldest.time;
  const x = event.clientX - oldest.x;
  const y = event.clientY - oldest.y;
  const scale = Math.min((step * 2) / elapsed, 30 / (Math.hypot(x, y) || 1));
  return { x: x * scale, y: y * scale };
}

export function hoopGeometry({ left, top, width, height }) {
  // Coordinates are measured on the 640 × 960 hoop artwork.
  const scaleX = width / 640;
  const scaleY = height / 960;
  const rim = {
    left: left + 195 * scaleX,
    right: left + 355 * scaleX,
    y: top + 423 * scaleY,
    radius: 6 * scaleX,
  };
  const backboard = {
    x: left + 377 * scaleX,
    y: top + 318 * scaleY,
    width: 42 * scaleX,
    height: 240 * scaleY,
  };
  const netOutline = [[194, 441], [350, 441], [324, 599], [215, 599]].map(([x, y]) => ({
    x: left + x * scaleX,
    y: top + y * scaleY,
  }));
  return { rim, backboard, netOutline };
}

export function fitsThroughRim(from, to, radius, rim) {
  const fraction = (rim.y - from.y) / (to.y - from.y);
  const crossingX = from.x + (to.x - from.x) * fraction;
  return crossingX - radius >= rim.left + rim.radius && crossingX + radius <= rim.right - rim.radius;
}
