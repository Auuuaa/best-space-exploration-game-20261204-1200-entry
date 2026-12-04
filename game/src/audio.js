// Synthesised sound: every effect is a short WebAudio oscillator phrase, so
// the game needs no audio files at all. The context is created on the first
// user gesture; before that (or during a screenshot run) every call is a
// silent no-op.
export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx !== null) return ctx;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return null;
      ctx = new AudioContextClass();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, dur, type, volume, slideTo) {
    const audioCtx = ensure();
    if (audioCtx === null) return;
    try {
      if (audioCtx.state === 'suspended') void audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {
      // Sound is garnish: a failure here must never stop the game.
    }
  }

  return {
    /** Call on any key or click so the context is allowed to start. */
    unlock() {
      ensure();
    },
    scanTick() {
      blip(1180, 0.07, 'sine', 0.05);
    },
    scanDone() {
      blip(660, 0.12, 'sine', 0.09);
      setTimeout(() => blip(990, 0.18, 'sine', 0.09), 110);
      setTimeout(() => blip(1320, 0.24, 'sine', 0.07), 230);
    },
    mine() {
      blip(520, 0.08, 'triangle', 0.08, 780);
    },
    pickup() {
      blip(880, 0.06, 'sine', 0.06, 1170);
    },
    hit() {
      blip(140, 0.22, 'sawtooth', 0.12, 60);
    },
    dock() {
      blip(330, 0.1, 'triangle', 0.08);
      setTimeout(() => blip(495, 0.14, 'triangle', 0.08), 100);
    },
    buy() {
      blip(740, 0.09, 'square', 0.05);
      setTimeout(() => blip(1108, 0.12, 'square', 0.05), 90);
    },
    denied() {
      blip(220, 0.12, 'square', 0.06, 160);
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, index) => {
        setTimeout(() => blip(freq, 0.3, 'sine', 0.09), index * 140);
      });
    },
    lose() {
      [392, 311, 233, 175].forEach((freq, index) => {
        setTimeout(() => blip(freq, 0.35, 'triangle', 0.08), index * 170);
      });
    },
  };
}
