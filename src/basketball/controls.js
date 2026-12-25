import Matter from "matter-js";
import { throwVelocity, throwWindow } from "./calculations.js";

const { Body, Composite, Constraint, Sleeping } = Matter;

export function attachControls(button, viewport, ball, world) {
  let drag;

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
    Composite.add(world, grip);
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
    const velocity = throwVelocity(drag.samples, event);
    Composite.remove(world, drag.grip);
    drag = undefined;
    delete button.dataset.grabbed;
    Body.setVelocity(ball, velocity);
  }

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

  return {
    get dragging() {
      return Boolean(drag);
    },
    dispose() {
      listeners.abort();
      if (drag && button.hasPointerCapture(drag.pointerId)) button.releasePointerCapture(drag.pointerId);
      delete button.dataset.grabbed;
    },
  };
}
