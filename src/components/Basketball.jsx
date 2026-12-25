import { useEffect, useRef, useState } from "react";
import { playBasketball } from "../basketball/simulation.js";

const playingQuery = "(min-width: 48rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export default function Basketball({ viewportRef, skeletonRef, hoopRef }) {
  const buttonRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    const desktop = window.matchMedia(playingQuery);
    let stop;

    function onBasket() {
      setScore(points => points + 2);
      document.dispatchEvent(new Event("basketball-score"));
    }

    function update() {
      stop?.();
      const button = buttonRef.current;
      // The simulation measures the ball before React renders the score.
      button.hidden = !desktop.matches;
      setPlaying(desktop.matches);
      stop = desktop.matches
        ? playBasketball(viewportRef.current, skeletonRef.current, hoopRef.current, button, onBasket)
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
      <button
        className="basketball"
        type="button"
        ref={buttonRef}
        hidden
        aria-label="Basketball. Press Enter or Space to toss it."
      >
        <img src={`${import.meta.env.BASE_URL}images/basketball.png`} alt="" draggable={false} />
      </button>
      <output className="basketball-score" hidden={!playing} aria-live="polite">
        Score {score}
      </output>
    </>
  );
}
