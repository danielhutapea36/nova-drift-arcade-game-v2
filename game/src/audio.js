// NOVA DRIFT — all sound is synthesised with WebAudio oscillators, no audio
// files: a short blip for a shot, a noise burst for an explosion, a rising
// chirp for a pickup, a low thud for losing a life. Silent until the first
// user gesture creates the audio context (browsers require one).
export function createAudio() {
  let context = null;
  let muted = false;
  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }
  function tone(freqStart, freqEnd, seconds, type, gainValue) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), ctx.currentTime + seconds);
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }
  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(720, 240, 0.07, 'square', 0.04);
    },
    explode() {
      tone(220, 40, 0.22, 'sawtooth', 0.09);
    },
    hit() {
      tone(160, 50, 0.3, 'sawtooth', 0.12);
    },
    pickup() {
      tone(520, 1040, 0.14, 'sine', 0.08);
    },
    graze() {
      tone(1200, 1600, 0.05, 'sine', 0.03);
    },
    waveClear() {
      tone(440, 880, 0.25, 'triangle', 0.08);
    },
    gameOver() {
      tone(330, 55, 0.6, 'triangle', 0.1);
    },
  };
}
