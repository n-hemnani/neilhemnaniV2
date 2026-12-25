import { useLayoutEffect, useRef, useState } from "react";
import { setupSkeletonMotion } from "../animation/skeletonMotion.js";
import Basketball from "./Basketball.jsx";

const skeletonAnimation = `${import.meta.env.BASE_URL}images/giphy.gif`;
const skeletonStill = `${import.meta.env.BASE_URL}images/skeleton-still.png`;
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export default function DancingSkeleton({ showBasketball }) {
  const viewportRef = useRef(null);
  const skeletonRef = useRef(null);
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
      <Basketball active={showBasketball} viewportRef={viewportRef} skeletonRef={skeletonRef} />
    </div>
  );
}
