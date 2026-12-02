// All sound is synthesized with the Web Audio API — short oscillator
// blips, no audio files, nothing to load. The context is created on
// the first user gesture (browsers demand that), and every effect is
// a tiny envelope so the mix never clips.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, slideTo, volume) {
    if (muted || !ensure()) return;
    if (context.state === 'suspended') void context.resume();
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    sting() {
      tone(880, 0.07, 'square', 1320, 0.25);
    },
    pop() {
      tone(520, 0.12, 'triangle', 90, 0.6);
    },
    graze() {
      tone(1560, 0.05, 'sine', 2100, 0.3);
    },
    orb() {
      tone(660, 0.1, 'sine', 990, 0.4);
      tone(990, 0.12, 'sine', 1320, 0.3);
    },
    jelly() {
      tone(523, 0.1, 'sine', 523, 0.4);
      tone(659, 0.1, 'sine', 659, 0.4);
      tone(784, 0.16, 'sine', 784, 0.4);
    },
    waveClear() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.14, 'triangle', f, 0.4), i * 70);
      });
    },
    hit() {
      tone(220, 0.35, 'sawtooth', 55, 0.7);
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => {
        setTimeout(() => tone(f, 0.3, 'triangle', f * 0.9, 0.5), i * 160);
      });
    },
  };
}
