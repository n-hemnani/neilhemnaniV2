import Matter from "matter-js";
import { useEffect, useRef, useState } from "react";

const { Bodies, Body, Composite, Constraint, Engine, Events, Query, Runner, Sleeping, Vertices } = Matter;
const playingQuery = "(min-width: 48rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const step = 1000 / 120;
const throwWindow = 75;

function playBasketball(viewport, skeleton, hoop, button, onBasket) {
  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1.75;
  const runner = Runner.create({ delta: step });
  let radius = button.offsetWidth / 2;
  const ball = Bodies.circle(0, 0, radius, { restitution: 0.86, friction: 0.12, frictionAir: 0.008 });
  const skeletonBody = Bodies.rectangle(0, 0, 1, 1, { isStatic: true });
  const net = hoop.querySelector(".basketball-net");
  Composite.add(engine.world, [ball, skeletonBody]);

  let walls = [];
  let hoopBodies = [];
  let netSensor;
  let netTouched = false;
  let netMotion;
  let rim;
  let previousPosition;
  let enteredRim = false;
  let lastSkeletonTransform;
  let drag;

  function syncSkeleton() {
    const transform = skeleton.style.transform;
    if (transform === lastSkeletonTransform) return;
    lastSkeletonTransform = transform;
    const { left, top, width, height } = skeleton.getBoundingClientRect();
    Body.setPosition(skeletonBody, { x: left + width * 0.5, y: top + height * 0.5 });
  }

  function drawBall() {
    const { x, y } = ball.position;
    button.style.transform = `translate3d(${x - radius}px, ${y - radius}px, 0) rotate(${ball.angle}rad)`;
  }

  function placeHoop() {
    const { left, top, width, height } = hoop.getBoundingClientRect();
    // These coordinates are measured on the 640 × 960 hoop PNG.
    const scaleX = width / 640;
    const scaleY = height / 960;
    const rimRadius = 6 * scaleX;
    const leftEnd = left + 195 * scaleX;
    const rightEnd = left + 355 * scaleX;
    const rimY = top + 423 * scaleY;
    Composite.remove(engine.world, hoopBodies);
    hoopBodies = [
      Bodies.circle(leftEnd, rimY, rimRadius, { isStatic: true }),
      Bodies.circle(rightEnd, rimY, rimRadius, { isStatic: true }),
      Bodies.rectangle(left + 377 * scaleX, top + 318 * scaleY, 42 * scaleX, 240 * scaleY, { isStatic: true }),
    ];
    Composite.add(engine.world, hoopBodies);
    rim = { left: leftEnd + rimRadius, right: rightEnd - rimRadius, y: rimY };
    const netOutline = [[194, 441], [350, 441], [324, 599], [215, 599]].map(([x, y]) => ({
      x: left + x * scaleX,
      y: top + y * scaleY,
    }));
    const center = Vertices.centre(netOutline);
    netSensor = Bodies.fromVertices(center.x, center.y, [netOutline], { isStatic: true, isSensor: true });
    enteredRim = false;
    netTouched = false;
  }

  function brushNet() {
    if (!Query.collides(ball, [netSensor]).length) {
      netTouched = false;
      return;
    }
    if (netTouched) return;

    const velocity = Body.getVelocity(ball);
    if (Math.hypot(velocity.x, velocity.y) < 0.5) return;
    netTouched = true;

    const throughRim = enteredRim && velocity.y > 0;
    const outward = ball.position.x < netSensor.position.x ? -1 : 1;
    const angle = throughRim ? Math.sign(velocity.x) * 5 : -outward * 15;
    if (throughRim) {
      Body.setVelocity(ball, { x: velocity.x * 0.8, y: velocity.y * 0.8 });
    } else if (velocity.x * outward < 0) {
      Body.setVelocity(ball, { x: -velocity.x * 0.32, y: velocity.y * 0.92 });
    }

    netMotion?.cancel();
    netMotion = net.animate([
      { transform: "none" },
      { transform: `skewX(${angle}deg) scale(1.06, ${throughRim ? 1.14 : 0.97})`, offset: 0.22 },
      { transform: `skewX(${-angle / 3}deg)`, offset: 0.6 },
      { transform: "none" },
    ], { duration: 460, easing: "ease-out" });
  }

  function checkBasket() {
    const { x, y } = ball.position;
    if (drag || y < rim.y) {
      enteredRim = false;
      netTouched = false;
      return;
    }

    if (previousPosition.y < rim.y) {
      const fraction = (rim.y - previousPosition.y) / (y - previousPosition.y);
      const crossingX = previousPosition.x + (x - previousPosition.x) * fraction;
      enteredRim = crossingX - radius >= rim.left && crossingX + radius <= rim.right;
    }

    brushNet();

    if (enteredRim && y - radius >= rim.y) {
      enteredRim = false;
      onBasket();
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    const padding = 64;
    Composite.remove(engine.world, walls);
    walls = [
      Bodies.rectangle(width / 2, height + padding / 2, width + padding * 2, padding, { isStatic: true }),
      Bodies.rectangle(width / 2, -padding / 2, width + padding * 2, padding, { isStatic: true }),
      Bodies.rectangle(-padding / 2, height / 2, padding, height, { isStatic: true }),
      Bodies.rectangle(width + padding / 2, height / 2, padding, height, { isStatic: true }),
    ];
    Composite.add(engine.world, walls);
    const nextRadius = button.offsetWidth / 2;
    if (nextRadius !== radius) {
      Body.scale(ball, nextRadius / radius, nextRadius / radius);
      radius = nextRadius;
    }
    Body.setPosition(ball, {
      x: Math.max(radius, Math.min(width - radius, ball.position.x)),
      y: Math.max(radius, Math.min(height - radius, ball.position.y)),
    });
    // shortcut: one box covers most of the artwork, use a compound body for a closer outline.
    const skeletonSize = skeleton.getBoundingClientRect();
    const { min, max } = skeletonBody.bounds;
    Body.scale(skeletonBody, (skeletonSize.width * 0.84) / (max.x - min.x),
      (skeletonSize.height * 0.96) / (max.y - min.y));
    lastSkeletonTransform = undefined;
    syncSkeleton();
    placeHoop();
    drawBall();
  }

  function grab(event) {
    if (drag || event.button !== 0 || event.pointerType !== "mouse") return;
    const point = { x: event.clientX, y: event.clientY };
    const grip = Constraint.create({
      pointA: point,
      bodyB: ball,
      pointB: { x: point.x - ball.position.x, y: point.y - ball.position.y },
      length: 0,
      stiffness: 0.35,
      damping: 0.15,
    });
    drag = { grip, pointerId: event.pointerId, samples: [{ ...point, time: event.timeStamp }] };
    button.setPointerCapture(event.pointerId);
    button.dataset.grabbed = "true";
    Sleeping.set(ball, false);
    Composite.add(engine.world, grip);
  }

  function move(event) {
    if (event.pointerId !== drag?.pointerId) return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    Object.assign(drag.grip.pointA, { x, y });
    drag.samples = drag.samples.filter(sample => time - sample.time < throwWindow);
    drag.samples.push({ x, y, time });
  }

  function release(event) {
    if (event.pointerId !== drag?.pointerId) return;
    const oldest = drag.samples.find(sample => event.timeStamp - sample.time < throwWindow);
    const elapsed = oldest && event.timeStamp - oldest.time;
    let velocity = { x: 0, y: 0 };
    if (event.type === "pointerup" && elapsed > 0) {
      const x = event.clientX - oldest.x;
      const y = event.clientY - oldest.y;
      const scale = Math.min((step * 2) / elapsed, 30 / (Math.hypot(x, y) || 1));
      velocity = { x: x * scale, y: y * scale };
    }
    Composite.remove(engine.world, drag.grip);
    drag = undefined;
    delete button.dataset.grabbed;
    Body.setVelocity(ball, velocity);
  }

  resize();
  const { clientWidth: width, clientHeight: height } = viewport;
  const spawnX = 0.4 + Math.random() * 0.48;
  Body.setPosition(ball, { x: width * spawnX, y: height - radius - 1 });
  drawBall();

  const listeners = new AbortController();
  const { signal } = listeners;
  button.addEventListener("pointerdown", grab, { signal });
  button.addEventListener("pointermove", move, { signal });
  button.addEventListener("pointerup", release, { signal });
  button.addEventListener("pointercancel", release, { signal });
  button.addEventListener("lostpointercapture", release, { signal });
  button.addEventListener("click", event => {
    if (event.detail !== 0 || drag) return;
    Sleeping.set(ball, false);
    Body.setVelocity(ball, { x: ball.position.x < viewport.clientWidth / 2 ? 9 : -9, y: -18 });
  }, { signal });

  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  observer.observe(skeleton);
  Events.on(engine, "beforeUpdate", () => {
    syncSkeleton();
    previousPosition = { ...ball.position };
  });
  Events.on(engine, "afterUpdate", checkBasket);
  Events.on(runner, "afterTick", drawBall);
  Runner.run(runner, engine);

  return () => {
    listeners.abort();
    netMotion?.cancel();
    if (drag && button.hasPointerCapture(drag.pointerId)) button.releasePointerCapture(drag.pointerId);
    delete button.dataset.grabbed;
    observer.disconnect();
    Runner.stop(runner);
    Events.off(runner);
    Events.off(engine);
  };
}

export default function Basketball({ viewportRef, skeletonRef, hoopRef }) {
  const buttonRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    const desktop = window.matchMedia(playingQuery);
    let stop;
    function update() {
      stop?.();
      const button = buttonRef.current;
      button.hidden = !desktop.matches;
      setPlaying(desktop.matches);
      stop = desktop.matches
        ? playBasketball(viewportRef.current, skeletonRef.current, hoopRef.current, button, () => {
          setScore(points => points + 2);
          document.dispatchEvent(new Event("basketball-score"));
        })
        : undefined;
    }
    update();
    desktop.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      stop?.();
    };
  }, [hoopRef, skeletonRef, viewportRef]);

  return (
    <>
      <button className="basketball" type="button" ref={buttonRef} hidden aria-label="Basketball. Press Enter or Space to toss it.">
        <img src={`${import.meta.env.BASE_URL}images/basketball.png`} alt="" draggable={false} />
      </button>
      <output className="basketball-score" hidden={!playing} aria-live="polite">Score {score}</output>
    </>
  );
}
