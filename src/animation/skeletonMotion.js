function advance(axis, limit, distance) {
  if (limit === 0) return;

  // One cycle travels to the far edge and back to the starting edge.
  const cycle = 2 * limit;
  const phase = axis.direction === 1 ? axis.position : cycle - axis.position;
  const next = (phase + distance) % cycle;
  axis.position = Math.min(next, cycle - next);
  axis.direction = next < limit ? 1 : -1;
}

export function setupSkeletonMotion(viewport, skeleton, setIsMoving) {
  const launchAngle = ((32 + 12 * Math.random()) * Math.PI) / 180;
  const horizontal = { position: 0, direction: 1, speed: 164 * Math.cos(launchAngle) };
  const vertical = { position: 0, direction: -1, speed: 164 * Math.sin(launchAngle) };
  let parked = true;
  let maxX;
  let maxY;
  let bounceFrame;
  let idleTimer;
  let previousTime;

  function resize() {
    const { width, height } = skeleton.getBoundingClientRect();
    maxX = Math.max(0, viewport.clientWidth - width);
    maxY = Math.max(0, viewport.clientHeight - height);
    if (parked) return park();

    horizontal.position = Math.min(horizontal.position, maxX);
    vertical.position = Math.min(vertical.position, maxY);
    draw();
  }

  function draw() {
    skeleton.style.transform = `translate3d(${horizontal.position}px, ${vertical.position}px, 0)`;
  }

  function park() {
    parked = true;
    horizontal.position = 0;
    vertical.position = maxY;
    draw();
  }

  function tick(time) {
    const elapsed = Math.min((time - (previousTime ?? time)) / 1000, 0.05);
    previousTime = time;

    advance(horizontal, maxX, horizontal.speed * elapsed);
    advance(vertical, maxY, vertical.speed * elapsed);
    draw();
    bounceFrame = requestAnimationFrame(tick);
  }

  function pauseUntilIdle(event) {
    clearTimeout(idleTimer);
    if (bounceFrame !== undefined) {
      cancelAnimationFrame(bounceFrame);
      bounceFrame = undefined;
      setIsMoving(false);
    }

    if (document.hidden) return;

    if (event?.type === "pointermove" && !parked) park();

    idleTimer = setTimeout(() => {
      parked = false;
      previousTime = undefined;
      bounceFrame = requestAnimationFrame(tick);
      setIsMoving(true);
    }, 5_000);
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  observer.observe(skeleton);

  const activity = new AbortController();
  const { signal } = activity;
  for (const event of ["pointermove", "pointerdown", "keydown", "scroll", "wheel", "popstate"]) {
    window.addEventListener(event, pauseUntilIdle, { capture: true, passive: true, signal });
  }
  document.addEventListener("visibilitychange", pauseUntilIdle, { signal });
  pauseUntilIdle();

  return () => {
    activity.abort();
    clearTimeout(idleTimer);
    cancelAnimationFrame(bounceFrame);
    observer.disconnect();
    skeleton.style.removeProperty("transform");
  };
}
