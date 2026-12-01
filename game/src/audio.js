// Synthesised sound effects through WebAudio: no audio files, no network.
// The context is created on the first user gesture (browsers block audio
// before one); every call before that is a silent no-op.
export function createSoundBank() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (context !== null || muted) return context;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        muted = true;
        return null;
      }
      context = new AudioContextClass();
    } catch {
      muted = true;
      context = null;
    }
    return context;
  }

  function tone(startFreq, endFreq, duration, type, volume, delay = 0) {
    const ctx = ensureContext();
    if (ctx === null) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, startFreq), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + duration);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // Sound is garnish: a failure here must never stop the game.
    }
  }

  return {
    unlock() {
      ensureContext();
    },
    pickup(combo) {
      tone(520 + combo * 60, 920 + combo * 60, 0.12, 'sine', 0.12);
    },
    deliver() {
      tone(392, 784, 0.16, 'triangle', 0.16);
      tone(523, 1046, 0.2, 'triangle', 0.14, 0.09);
    },
    pulse() {
      tone(180, 60, 0.25, 'sawtooth', 0.12);
    },
    shatter() {
      tone(300, 90, 0.18, 'square', 0.08);
    },
    hit() {
      tone(220, 40, 0.4, 'sawtooth', 0.2);
      tone(110, 30, 0.5, 'square', 0.12, 0.05);
    },
    nearMiss() {
      tone(1200, 1600, 0.07, 'sine', 0.06);
    },
    waveClear() {
      tone(523, 523, 0.12, 'triangle', 0.14);
      tone(659, 659, 0.12, 'triangle', 0.14, 0.11);
      tone(784, 784, 0.22, 'triangle', 0.14, 0.22);
    },
    gameOver() {
      tone(392, 392, 0.18, 'triangle', 0.14);
      tone(330, 330, 0.18, 'triangle', 0.14, 0.17);
      tone(262, 196, 0.4, 'triangle', 0.14, 0.34);
    },
  };
}
