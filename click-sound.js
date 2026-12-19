const soundUrl = '5.wav';
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioContext =
  AudioContextClass && location.protocol !== 'file:'
    ? new AudioContextClass({ latencyHint: 'interactive' })
    : null;
const clickGain = audioContext?.createGain();
clickGain?.connect(audioContext.destination);

const muteButton = document.createElement('button');
const muteIcon = document.createElement('img');
muteButton.type = 'button';
muteButton.className = 'sound-toggle';
muteButton.setAttribute('aria-label', 'Mute hi-hat');
muteIcon.alt = '';
muteButton.append(muteIcon);

const mutePreference = 'hi-hat-muted';
let muted = false;
let fallbackSound;
let clickBuffer;
let playWhenReady = false;
let retryOnClick = false;

function setMuted(value) {
  muted = value;
  muteButton.setAttribute('aria-pressed', String(muted));
  muteIcon.src = muted ? 'muted.png' : 'unmuted.png';
  if (clickGain) clickGain.gain.value = muted ? 0 : 1;
  if (muted) {
    playWhenReady = false;
    retryOnClick = false;
    fallbackSound?.pause();
  }
}

function restoreMutePreference() {
  try {
    setMuted(sessionStorage.getItem(mutePreference) === 'true');
  } catch {
    setMuted(muted);
  }
}

restoreMutePreference();
window.addEventListener('pageshow', restoreMutePreference);

muteButton.addEventListener('click', () => {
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
  document.addEventListener(
    'DOMContentLoaded',
    () => document.body.prepend(muteButton),
    { once: true },
  );

async function loadSound() {
  if (audioContext) {
    try {
      const response = await fetch(soundUrl);
      if (response.ok) {
        clickBuffer = await audioContext.decodeAudioData(
          await response.arrayBuffer(),
        );
        return;
      }
    } catch {
      // If decoding or loading fails, try the native audio player.
    }
  }
  fallbackSound = new Audio(soundUrl);
}

function resumeAudio() {
  if (audioContext && !fallbackSound && audioContext.state !== 'running') {
    audioContext.resume().catch(() => {});
  }
}

function playClickSound() {
  playWhenReady = false;
  if (muted) return;
  if (fallbackSound) {
    retryOnClick = false;
    fallbackSound.currentTime = 0;
    fallbackSound.play().catch((error) => {
      retryOnClick = error.name === 'NotAllowedError';
    });
    return;
  }

  resumeAudio();
  if (!clickBuffer) {
    playWhenReady = true;
    return;
  }

  const source = audioContext.createBufferSource();
  source.buffer = clickBuffer;
  source.connect(clickGain);
  source.start();
}

loadSound().then(() => {
  if (playWhenReady) playClickSound();
});

document.addEventListener(
  'pointerdown',
  (event) => {
    if (event.button === 0 && !muteButton.contains(event.target))
      playClickSound();
  },
  { capture: true },
);

document.addEventListener(
  'click',
  (event) => {
    if (muted || muteButton.contains(event.target)) return;
    if (retryOnClick || event.detail === 0) playClickSound();
    else resumeAudio(); // Touch can unlock audio when the tap ends.
  },
  { capture: true },
);
