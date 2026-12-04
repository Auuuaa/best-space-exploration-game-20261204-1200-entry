// Synthesised WebAudio bleeps: scan chirps, ore pickups, alarms and
// a soft docking chime. No audio files are loaded; everything is
// generated with oscillators so the game stays fully offline.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freqStart, freqEnd, seconds, type, gainValue) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const now = ac.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + seconds);
    gain.gain.setValueAtTime(gainValue || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    scanTick() {
      tone(880, 1320, 0.09, 'sine', 0.05);
    },
    scanDone() {
      tone(660, 660, 0.12, 'sine', 0.09);
      setTimeout(() => tone(990, 990, 0.16, 'sine', 0.09), 110);
    },
    pickup() {
      tone(520, 1040, 0.14, 'triangle', 0.08);
    },
    alarm() {
      tone(220, 180, 0.22, 'square', 0.05);
    },
    dock() {
      tone(523, 523, 0.14, 'sine', 0.08);
      setTimeout(() => tone(784, 784, 0.2, 'sine', 0.08), 130);
    },
    thrust() {
      tone(90, 70, 0.08, 'sawtooth', 0.015);
    },
  };
}
