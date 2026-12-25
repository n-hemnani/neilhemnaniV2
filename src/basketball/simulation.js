import Matter from "matter-js";
import { fitsThroughRim, hoopGeometry, step } from "./calculations.js";
import { attachControls } from "./controls.js";

const { Bodies, Body, Composite, Engine, Events, Query, Runner, Vertices } = Matter;

export function playBasketball(viewport, skeleton, hoop, button, onBasket) {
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
    const geometry = hoopGeometry(hoop.getBoundingClientRect());
    const { backboard, netOutline } = geometry;
    rim = geometry.rim;
    Composite.remove(engine.world, hoopBodies);
    hoopBodies = [
      Bodies.circle(rim.left, rim.y, rim.radius, { isStatic: true }),
      Bodies.circle(rim.right, rim.y, rim.radius, { isStatic: true }),
      Bodies.rectangle(backboard.x, backboard.y, backboard.width, backboard.height, { isStatic: true }),
    ];
    Composite.add(engine.world, hoopBodies);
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
    const { y } = ball.position;
    if (controls.dragging || y < rim.y) {
      enteredRim = false;
      netTouched = false;
      return;
    }

    if (previousPosition.y < rim.y) {
      enteredRim = fitsThroughRim(previousPosition, ball.position, radius, rim);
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

  resize();
  const { clientWidth: width, clientHeight: height } = viewport;
  const spawnX = 0.4 + Math.random() * 0.48;
  Body.setPosition(ball, { x: width * spawnX, y: height - radius - 1 });
  drawBall();

  const controls = attachControls(button, viewport, ball, engine.world);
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
    controls.dispose();
    netMotion?.cancel();
    observer.disconnect();
    Runner.stop(runner);
    Events.off(runner);
    Events.off(engine);
  };
}
