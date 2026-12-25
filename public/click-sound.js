const soundUrl = "5.wav";
const clapUrl = "Pierre%20Clap.wav";
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioContext =
  AudioContextClass && location.protocol !== "file:"
    ? new AudioContextClass({ latencyHint: "interactive" })
    : null;
const clickGain = audioContext?.createGain();
clickGain?.connect(audioContext.destination);

const muteButton = document.createElement("button");
const muteIcon = document.createElement("img");
muteButton.type = "button";
muteButton.className = "sound-toggle";
muteButton.setAttribute("aria-label", "Mute site sounds");
muteIcon.alt = "";
muteButton.append(muteIcon);

const mutePreference = "hi-hat-muted";
let muted = false;
let fallbackSound;
let fallbackClap;
let clickBuffer;
let playWhenReady = false;
let retryOnClick = false;
const pendingSounds = new Map();
const maxResumeDelay = 100;

function setMuted(value) {
  muted = value;
  muteButton.setAttribute("aria-pressed", String(muted));
  muteIcon.src = muted ? "images/muted.png" : "images/unmuted.png";
  if (clickGain) clickGain.gain.value = muted ? 0 : 1;
  if (muted) {
    playWhenReady = false;
    retryOnClick = false;
    pendingSounds.clear();
    fallbackSound?.pause();
    fallbackClap?.pause();
  }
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

async function decodeSound(url) {
  if (audioContext) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return await audioContext.decodeAudioData(await response.arrayBuffer());
      }
    } catch {
      // If decoding or loading fails, try the native audio player.
    }
  }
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
  source.connect(clickGain);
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

function playClickSound() {
  playWhenReady = false;
  if (muted) return;
  if (fallbackSound) {
    retryOnClick = false;
    fallbackSound.currentTime = 0;
    fallbackSound.play().catch((error) => {
      retryOnClick = error.name === "NotAllowedError";
    });
    return;
  }

  if (!clickBuffer) {
    playWhenReady = true;
    resumeAudio();
    return;
  }

  playBuffer(clickBuffer);
}

decodeSound(soundUrl).then(buffer => {
  clickBuffer = buffer;
  if (!buffer) fallbackSound = new Audio(soundUrl);
  if (playWhenReady) playClickSound();
});

const clapReady = decodeSound(clapUrl).then(buffer => {
  if (!buffer) fallbackClap = new Audio(clapUrl);
  return buffer;
});

document.addEventListener("basketball-score", async () => {
  if (muted) return;
  const clapBuffer = await clapReady;
  if (muted) return;

  if (clapBuffer) {
    playBuffer(clapBuffer);
  } else {
    fallbackClap.currentTime = 0;
    fallbackClap.play().catch(() => {});
  }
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
