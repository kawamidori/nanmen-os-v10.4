// Procedural Copperplate, Crystal & Mechanical Crown Tactile Sound + Haptic Engine

class SensoryTactileEngine {
  private ctx: AudioContext | null = null;
  public muted: boolean = false;
  private lastTickTime: number = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public vibrate(ms = 8) {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(ms);
      } catch {}
    }
  }

  // Mechanical watch-crown / copperplate engraving tick when scrubbing timeline or dials
  public playCrownTick() {
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 42) return;
    this.lastTickTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.018);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
    this.vibrate(5);
  }

  // Delicate crystal glass chime when tapping snowglobe or selecting a galaxy star
  public playCrystalTap(pitchMultiplier = 1.0) {
    const ctx = this.ensureContext();
    this.vibrate(10);
    if (!ctx) return;

    const now = ctx.currentTime;
    const baseFreq = 980 * pitchMultiplier;

    [1, 2.41].forEach((harmonic, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * harmonic, now);

      const amp = idx === 0 ? 0.045 : 0.016;
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (idx === 0 ? 0.42 : 0.18));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    });
  }

  // Deep velvet fluid swell when stirring the snowglobe or shaking phone
  public playFluidSwell(intensity = 0.5) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.45);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.055, intensity * 0.05), now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }
}

export const sensoryAudio = new SensoryTactileEngine();
