import { useEffect, useRef, useState } from "react";
import { playBasketball } from "../basketball/simulation.js";

const playingQuery = "(min-width: 48rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const images = `${import.meta.env.BASE_URL}images/`;
const digitNames = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

export default function Basketball({ active, viewportRef, skeletonRef }) {
  const buttonRef = useRef(null);
  const hoopRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (!active) return;

    const desktop = window.matchMedia(playingQuery);
    let stop;

    function onBasket() {
      setScore(points => points + 1);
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
  }, [active, skeletonRef, viewportRef]);

  if (!active) return null;

  return (
    <>
      <div className="basketball-hoop" aria-hidden="true">
        <img src={`${images}rim_rear.png`} width="640" height="960" alt="" />
      </div>
      <button
        className="basketball"
        type="button"
        ref={buttonRef}
        hidden
        aria-label="Basketball. Press Enter or Space to toss it."
      >
        <img src={`${images}basketball.png`} alt="" draggable={false} />
      </button>
      <div className="basketball-hoop" ref={hoopRef}>
        <img className="basketball-net" src={`${images}net.png`} width="640" height="960" alt="" />
        <img src={`${images}rim_front.png`} width="640" height="960" alt="" />
        <output className="basketball-score" hidden={!playing} aria-live="polite">
          <span className="basketball-score-label">Score {score}</span>
          {Array.from(String(score), (digit, index) => (
            <span className="basketball-score-digit" key={index} aria-hidden="true">
              <img src={`${images}digits/${digitNames[Number(digit)]}.png`} alt="" />
            </span>
          ))}
        </output>
      </div>
    </>
  );
}
