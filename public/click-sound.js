const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let audioBuffer = null;

// 1. Fetch and decode the file ahead of time
fetch("5.wav")
  .then((response) => response.arrayBuffer())
  .then((data) => audioCtx.decodeAudioData(data))
  .then((buffer) => {
    audioBuffer = buffer;
  });

// 2. Play instantly on pointerdown (fires faster than click)
document.getElementById("playBtn").addEventListener("pointerdown", () => {
  if (!audioBuffer) return;

  // Resume context if browser suspended it prior to user interaction
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioCtx.destination);
  source.start(0);
});
