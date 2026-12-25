import { useLayoutEffect, useRef, useState } from "react";
import Basketball from "./Basketball.jsx";

const skeletonAnimation = `${import.meta.env.BASE_URL}images/giphy.gif`;
const skeletonStill = `${import.meta.env.BASE_URL}images/skeleton-still.png`;
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function advance(axis, limit, distance) {
  if (limit === 0) return;

  // One cycle travels to the far edge and back to the starting edge.
  const cycle = 2 * limit;
  const phase = axis.direction === 1 ? axis.position : cycle - axis.position;
  const next = (phase + distance) % cycle;
  axis.position = Math.min(next, cycle - next);
  axis.direction = next < limit ? 1 : -1;
}

function setupSkeletonMotion(viewport, skeleton, setIsMoving) {
  const launchAngle = ((32 + 12 * Math.random()) * Math.PI) / 180;
  const horizontal = { position: 0, direction: 1, speed: 164 * Math.cos(launchAngle) };
  const vertical = { position: 0, direction: -1, speed: 164 * Math.sin(launchAngle) };
  let parked;
  let maxX;
  let maxY;
  let bounceFrame;
  let idleTimer;
  let previousTime;

  function measure() {
    const { width, height } = skeleton.getBoundingClientRect();
    maxX = Math.max(0, viewport.clientWidth - width);
    maxY = Math.max(0, viewport.clientHeight - height);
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

  measure();
  park();

  const observer = new ResizeObserver(() => {
    measure();
    if (parked) {
      park();
      return;
    }
    horizontal.position = Math.min(horizontal.position, maxX);
    vertical.position = Math.min(vertical.position, maxY);
    draw();
  });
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

export default function DancingSkeleton() {
  const viewportRef = useRef(null);
  const skeletonRef = useRef(null);
  const hoopRef = useRef(null);
  const [isMoving, setIsMoving] = useState(false);

  useLayoutEffect(() => {
    const motionPreference = window.matchMedia(reducedMotionQuery);
    let stopAnimation;

    function updateMotion() {
      stopAnimation?.();
      if (motionPreference.matches) {
        stopAnimation = undefined;
        setIsMoving(false);
      } else {
        stopAnimation = setupSkeletonMotion(viewportRef.current, skeletonRef.current, setIsMoving);
      }
    }

    updateMotion();
    motionPreference.addEventListener("change", updateMotion);
    return () => {
      motionPreference.removeEventListener("change", updateMotion);
      stopAnimation?.();
    };
  }, []);

  return (
    <div className="skeleton-viewport" ref={viewportRef}>
      <picture className="dancing-skeleton" ref={skeletonRef} aria-hidden="true">
        <source media={reducedMotionQuery} srcSet={skeletonStill} />
        <img src={isMoving ? skeletonAnimation : skeletonStill} width="360" height="480" alt="" />
      </picture>
      <div className="basketball-hoop" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}images/rim_rear.png`} width="640" height="960" alt="" />
      </div>
      <Basketball viewportRef={viewportRef} skeletonRef={skeletonRef} hoopRef={hoopRef} />
      <div className="basketball-hoop" ref={hoopRef} aria-hidden="true">
        <img className="basketball-net" src={`${import.meta.env.BASE_URL}images/net.png`} width="640" height="960" alt="" />
        <img src={`${import.meta.env.BASE_URL}images/rim_front.png`} width="640" height="960" alt="" />
      </div>
    </div>
  );
}
