// Tiny WebAudio synth: card snaps, hits, shields and a win flourish.
// No audio files, nothing loads over the network. M toggles mute.

let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  play: () => tone(620, 0.09, "triangle", 0.1, 880),
  hit: () => tone(160, 0.18, "sawtooth", 0.14, 70),
  guard: () => tone(330, 0.16, "sine", 0.12, 440),
  mend: () => { tone(523, 0.14, "sine", 0.1); tone(784, 0.2, "sine", 0.1, null, 0.09); },
  lantern: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.16, "triangle", 0.11, null, i * 0.07)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, "triangle", 0.13, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "sine", 0.12, null, i * 0.16)),
  denied: () => tone(140, 0.12, "square", 0.06),
};
