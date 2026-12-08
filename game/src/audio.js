// audio.js — tiny synthesized sounds, no audio files: a kick thump, a
// referee whistle and a goal cheer made from noise. Created lazily on the
// first user gesture so the page never autoplay-blocks.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  let cheerNodes = [];

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }

  function noiseBurst(dur, gain) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(g).connect(c.destination);
    src.start();
    cheerNodes.push(src);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    kick() {
      tone(150, 0.12, 'sine', 0.25, 60);
    },
    pass() {
      tone(320, 0.07, 'triangle', 0.12, 220);
    },
    whistle(long) {
      tone(2350, long ? 0.5 : 0.18, 'square', 0.08);
      setTimeout(() => tone(2350, long ? 0.5 : 0.18, 'square', 0.08), long ? 550 : 220);
      if (long) setTimeout(() => tone(2350, 0.6, 'square', 0.08), 1100);
    },
    goal() {
      noiseBurst(1.4, 0.22);
      tone(660, 0.25, 'triangle', 0.12, 880);
      setTimeout(() => tone(880, 0.3, 'triangle', 0.12, 1100), 220);
    },
  };
}
