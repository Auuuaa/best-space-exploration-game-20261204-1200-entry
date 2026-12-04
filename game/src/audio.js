// Synthesised sound: every effect is a short WebAudio oscillator phrase, so the game
// needs no audio files. The context is created on the first user gesture; before
// that (or in a screenshot run) every call is a silent no-op.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, volume, slideTo) {
    const ctx = ensure();
    if (ctx === null) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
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
      tone(1180, 0.07, 'sine', 0.05);
    },
    scanDone() {
      tone(660, 0.12, 'sine', 0.09);
      setTimeout(() => tone(990, 0.18, 'sine', 0.09), 110);
      setTimeout(() => tone(1320, 0.24, 'sine', 0.07), 230);
    },
    mine() {
      tone(520, 0.08, 'triangle', 0.08, 780);
    },
    pickup() {
      tone(880, 0.06, 'sine', 0.06, 1170);
    },
    hit() {
      tone(140, 0.22, 'sawtooth', 0.12, 60);
    },
    dock() {
      tone(330, 0.1, 'triangle', 0.08);
      setTimeout(() => tone(495, 0.14, 'triangle', 0.08), 100);
    },
    buy() {
      tone(740, 0.09, 'square', 0.05);
      setTimeout(() => tone(1108, 0.12, 'square', 0.05), 90);
    },
    denied() {
      tone(220, 0.12, 'square', 0.06, 160);
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.3, 'sine', 0.09), index * 140);
      });
    },
    lose() {
      [392, 311, 233, 175].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.35, 'triangle', 0.08), index * 170);
      });
    },
  };
}
