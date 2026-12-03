/**
 * Tiny synthesised sound kit (Web Audio, no audio files).
 * The AudioContext is created on the first user gesture, as browsers require.
 */
export type SoundName = "step" | "hit" | "win" | "bonus" | "click";

const STORAGE_KEY = "demo-sound-muted";

export class Sound {
  private ctx: AudioContext | null = null;
  muted: boolean;

  constructor() {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    this.muted = saved === "1";
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem(STORAGE_KEY, m ? "1" : "0");
    } catch {
      /* ignore */
    }
  }

  play(name: SoundName) {
    if (this.muted) return;
    const ctx = this.context();
    if (!ctx) return;
    const t = ctx.currentTime;
    switch (name) {
      case "click":
        this.tone(ctx, t, 520, 0.05, "square", 0.04);
        break;
      case "step":
        this.tone(ctx, t, 440, 0.07, "triangle", 0.12);
        this.tone(ctx, t + 0.06, 660, 0.09, "triangle", 0.12);
        break;
      case "hit":
        this.noise(ctx, t, 0.35, 0.35);
        this.tone(ctx, t, 140, 0.35, "sawtooth", 0.18, 50);
        break;
      case "win":
        [523, 659, 784, 1047].forEach((f, i) => this.tone(ctx, t + i * 0.08, f, 0.16, "triangle", 0.14));
        break;
      case "bonus":
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(ctx, t + i * 0.1, f, 0.25, "sine", 0.16));
        break;
    }
  }

  private context(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return this.ctx;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    return this.ctx;
  }

  private tone(ctx: AudioContext, at: number, freq: number, dur: number, type: OscillatorType, vol: number, endFreq?: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  private noise(ctx: AudioContext, at: number, dur: number, vol: number) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1200;
    gain.gain.value = vol;
    src.buffer = buffer;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(at);
  }
}
