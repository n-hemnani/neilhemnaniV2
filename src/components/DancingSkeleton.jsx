import { useLayoutEffect, useRef, useState } from "react";
import { setupSkeletonMotion } from "../animation/skeletonMotion.js";
import Basketball from "./Basketball.jsx";

const skeletonAnimation = `${import.meta.env.BASE_URL}images/giphy.gif`;
const skeletonStill = `${import.meta.env.BASE_URL}images/skeleton-still.png`;
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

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
