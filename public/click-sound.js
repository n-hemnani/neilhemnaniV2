const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioContext =
  AudioContextClass && location.protocol !== "file:"
    ? new AudioContextClass({ latencyHint: "interactive" })
    : null;
const soundGain = audioContext?.createGain();
soundGain?.connect(audioContext.destination);

const muteButton = document.createElement("button");
const muteIcon = document.createElement("img");
muteButton.type = "button";
muteButton.className = "sound-toggle";
muteButton.setAttribute("aria-label", "Mute site sounds");
muteIcon.alt = "";
muteButton.append(muteIcon);

const mutePreference = "hi-hat-muted";
let muted = false;
let clickSound;
let clapSound;
let playWhenReady = false;
let retryOnClick = false;
const pendingSounds = new Map();
const maxResumeDelay = 100;

function setMuted(value) {
  muted = value;
  muteButton.setAttribute("aria-pressed", String(muted));
  muteIcon.src = muted ? "images/muted.png" : "images/unmuted.png";
  if (soundGain) soundGain.gain.value = muted ? 0 : 1;
  if (!muted) return;

  playWhenReady = false;
  retryOnClick = false;
  pendingSounds.clear();
  clickSound?.fallback?.pause();
  clapSound?.fallback?.pause();
}

function restoreMutePreference() {
  try {
    setMuted(sessionStorage.getItem(mutePreference) === "true");
  } catch {
    setMuted(muted);
  }
}

restoreMutePreference();
window.addEventListener("pageshow", restoreMutePreference);

muteButton.addEventListener("click", () => {
  setMuted(!muted);
  if (!muted) resumeAudio();
  try {
    sessionStorage.setItem(mutePreference, String(muted));
  } catch {
    // The button still works when storage is unavailable.
  }
});

if (document.body) document.body.prepend(muteButton);
else
  document.addEventListener("DOMContentLoaded", () => document.body.prepend(muteButton), {
    once: true,
  });

async function loadSound(url) {
  if (audioContext) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const buffer = await audioContext.decodeAudioData(await response.arrayBuffer());
        if (buffer) return { buffer };
      }
    } catch {
      // If decoding or loading fails, try the native audio player.
    }
  }
  return { fallback: new Audio(url) };
}

function resumeAudio() {
  if (audioContext && audioContext.state !== "running") {
    audioContext.resume().catch(() => {});
  }
}

function playBuffer(buffer) {
  if (audioContext.state !== "running") {
    pendingSounds.set(buffer, performance.now());
    resumeAudio();
    return;
  }

  pendingSounds.delete(buffer);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(soundGain);
  source.start();
}

audioContext?.addEventListener("statechange", () => {
  if (audioContext.state !== "running") return;

  const now = performance.now();
  // A sound that missed its interaction would be distracting on resume.
  for (const [buffer, requestedAt] of pendingSounds) {
    if (now - requestedAt <= maxResumeDelay) playBuffer(buffer);
  }
  pendingSounds.clear();
});

function playSound(sound) {
  if (sound.buffer) return playBuffer(sound.buffer);

  const audio = sound.fallback;
  audio.currentTime = 0;
  audio.play().catch((error) => {
    if (sound === clickSound) retryOnClick = error.name === "NotAllowedError";
  });
}

function playClickSound() {
  playWhenReady = false;
  if (muted) return;
  if (!clickSound) {
    playWhenReady = true;
    resumeAudio();
    return;
  }

  retryOnClick = false;
  playSound(clickSound);
}

loadSound("5.wav").then(sound => {
  clickSound = sound;
  if (playWhenReady) playClickSound();
});

const clapReady = loadSound("Pierre%20Clap.wav").then(sound => {
  clapSound = sound;
});

document.addEventListener("basketball-score", async () => {
  if (muted) return;
  await clapReady;
  if (!muted) playSound(clapSound);
});

document.addEventListener(
  "pointerdown",
  (event) => {
    if (event.button === 0 && !muteButton.contains(event.target)) playClickSound();
  },
  { capture: true },
);

document.addEventListener(
  "click",
  (event) => {
    if (muted || muteButton.contains(event.target)) return;
    if (retryOnClick || event.detail === 0) playClickSound();
    else resumeAudio(); // Touch can unlock audio when the tap ends.
  },
  { capture: true },
);
