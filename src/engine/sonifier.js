/** Lightweight Web Audio sonification for compares / writes. */
export function createSonifier() {
  let ctx = null;
  let enabled = false;

  function ensure() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function beep(freq, dur = 0.05, type = "sine", gain = 0.035) {
    if (!enabled) return;
    const ac = ensure();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    setEnabled(v) {
      enabled = Boolean(v);
      if (enabled) ensure();
    },
    isEnabled: () => enabled,
    compare(value = 50, max = 100) {
      beep(180 + (value / max) * 520, 0.04, "triangle", 0.028);
    },
    write(value = 50, max = 100) {
      beep(120 + (value / max) * 380, 0.055, "square", 0.02);
    },
    win() {
      beep(523, 0.08, "sine", 0.04);
      setTimeout(() => beep(659, 0.1, "sine", 0.04), 90);
      setTimeout(() => beep(784, 0.14, "sine", 0.045), 180);
    },
  };
}
