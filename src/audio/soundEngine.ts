/**
 * Moteur sonore entièrement synthétisé avec la Web Audio API : aucun fichier à télécharger.
 * Le contexte n'est créé qu'après un geste du visiteur.
 */

const NOTE: Record<string, number> = {
  C3: 130.81, F3: 174.61, G3: 196.0, A3: 220.0,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.5, F6: 1396.9, G6: 1568,
};

/** « Douce nuit » (F. X. Gruber, 1818, domaine public) : [note, durée en temps]. */
const MELODY: [string, number][] = [
  ["G5", 1.5], ["A5", 0.5], ["G5", 1], ["E5", 3], ["G5", 1.5], ["A5", 0.5], ["G5", 1], ["E5", 3],
  ["D6", 2], ["D6", 1], ["B5", 3], ["C6", 2], ["C6", 1], ["G5", 3],
  ["A5", 2], ["A5", 1], ["C6", 1.5], ["B5", 0.5], ["A5", 1], ["G5", 1.5], ["A5", 0.5], ["G5", 1], ["E5", 3],
  ["A5", 2], ["A5", 1], ["C6", 1.5], ["B5", 0.5], ["A5", 1], ["G5", 1.5], ["A5", 0.5], ["G5", 1], ["E5", 3],
  ["D6", 2], ["D6", 1], ["F6", 1.5], ["D6", 0.5], ["B5", 1], ["C6", 3], ["E6", 3],
  ["C6", 1], ["G5", 1], ["E5", 1], ["G5", 1.5], ["F5", 0.5], ["D5", 1], ["C5", 6],
];
/** Accords, un par mesure de trois temps. */
const CHORDS = "C C C C G G C C F F C C F F C C G G C C C G C C".split(" ");
const VOICING: Record<string, string[]> = {
  C: ["C3", "G3", "E4"],
  G: ["G3", "D4", "B4"],
  F: ["F3", "C4", "A4"],
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private fx!: GainNode;
  private reverb!: ConvolverNode;
  private noise!: AudioBuffer;
  private timer = 0;
  private cursor = 0;
  private nextNote = 0;
  private nextBar = 0;
  private bar = 0;
  private lastChime = 0;
  private volume = 0.7;
  enabled = false;

  private init() {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    this.master.connect(limiter).connect(ctx.destination);

    this.music = ctx.createGain();
    this.music.gain.value = 0.42;
    this.fx = ctx.createGain();
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(ctx, 3.6);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    this.music.connect(this.master);
    this.fx.connect(this.master);
    this.music.connect(this.reverb);
    this.fx.connect(this.reverb);
    this.reverb.connect(wet).connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  private impulse(ctx: AudioContext, seconds: number) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let low = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        low += (Math.random() * 2 - 1 - low) * (0.55 - 0.45 * t);
        d[i] = low * Math.pow(1 - t, 3);
      }
    }
    return buf;
  }

  /** À appeler depuis un geste utilisateur. */
  async enable() {
    if (typeof AudioContext === "undefined") return false;
    const ctx = this.init();
    this.enabled = true;
    try {
      await ctx.resume();
    } catch {
      this.enabled = false;
      return false;
    }
    if (!this.enabled) return false;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.12);
    return true;
  }

  disable() {
    this.enabled = false;
    if (!this.ctx) return;
    this.stopMusic();
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    window.setTimeout(() => {
      if (!this.enabled) void this.ctx?.suspend();
    }, 500);
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx && this.enabled) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  /** Met en pause quand l'onglet est masqué. */
  setHidden(hidden: boolean) {
    if (!this.ctx || !this.enabled) return;
    void (hidden ? this.ctx.suspend() : this.ctx.resume());
  }

  private tone(freq: number, at: number, decay: number, gain: number, out: AudioNode, type: OscillatorType = "sine") {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + decay + 0.05);
  }

  /** Grande cloche : partiels inharmoniques d'une cloche accordée. */
  bell(strength = 1) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    const f = 392;
    const partials: [number, number, number][] = [
      [0.5, 6, 0.2], [1, 4.8, 0.3], [1.19, 3.6, 0.17], [1.5, 2.8, 0.1], [2, 3.4, 0.24],
      [2.51, 1.9, 0.1], [2.66, 1.6, 0.08], [3.01, 1.4, 0.09], [4.17, 0.9, 0.07], [5.43, 0.55, 0.05],
    ];
    for (const [ratio, decay, gain] of partials) {
      this.tone(f * ratio, t, decay, gain * strength * 0.8, this.fx);
      this.tone(f * ratio * 1.0022, t, decay * 0.9, gain * strength * 0.35, this.fx);
    }
  }

  /** Petites clochettes d'interaction ; gamme pentatonique, jamais deux fois la même suite. */
  chime(count = 3) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastChime < 0.12) return;
    this.lastChime = now;
    const scale = ["C6", "D6", "E6", "G6", "A5", "G5"];
    for (let i = 0; i < count; i++) {
      const f = NOTE[scale[Math.floor(Math.random() * scale.length)]] * (Math.random() < 0.3 ? 2 : 1);
      const at = now + i * (0.07 + Math.random() * 0.04);
      this.tone(f, at, 1.5, 0.09, this.fx);
      this.tone(f * 2.76, at, 0.5, 0.025, this.fx);
    }
  }

  /** Explosion lointaine et douce, avec crépitement. */
  explosion(delay = 0, strength = 1) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.frequency.setValueAtTime(110 + Math.random() * 30, t);
    boom.frequency.exponentialRampToValueAtTime(38, t + 0.4);
    bg.gain.setValueAtTime(0, t);
    bg.gain.linearRampToValueAtTime(0.28 * strength, t + 0.012);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    boom.connect(bg).connect(this.fx);
    boom.start(t);
    boom.stop(t + 0.7);

    const crackle = (type: BiquadFilterType, freq: number, gain: number, attack: number, decay: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain * strength, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      src.connect(filter).connect(g).connect(this.fx);
      src.start(t, Math.random(), attack + decay + 0.1);
    };
    crackle("lowpass", 900, 0.16, 0.008, 0.45);
    crackle("highpass", 5200, 0.028, 0.35, 1.1);
  }

  /** Souffle montant pendant la naissance du sapin. */
  rise(seconds: number) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    ["C4", "E4", "G4", "C5", "E5", "G5", "C6", "E6"].forEach((n, i, all) => {
      const at = t + (i / all.length) * seconds;
      this.tone(NOTE[n], at, 2.6, 0.075, this.fx);
      this.tone(NOTE[n] * 2, at, 1.4, 0.03, this.fx);
    });
  }

  startMusic() {
    if (!this.ctx || this.timer || !this.enabled) return;
    const t = this.ctx.currentTime + 0.4;
    this.cursor = 0;
    this.bar = 0;
    this.nextNote = t;
    this.nextBar = t;
    this.timer = window.setInterval(() => this.schedule(), 140);
  }

  private stopMusic() {
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  /** Boîte à musique et nappe : programme les notes un peu en avance. */
  private schedule() {
    const ctx = this.ctx!;
    const beat = 0.72;
    const horizon = ctx.currentTime + 0.5;
    while (this.nextNote < horizon && this.cursor < MELODY.length) {
      const [n, d] = MELODY[this.cursor++];
      const f = NOTE[n];
      const soft = 0.85 + Math.random() * 0.15;
      this.tone(f, this.nextNote, 2.2, 0.2 * soft, this.music);
      this.tone(f * 3.01, this.nextNote, 0.5, 0.03 * soft, this.music);
      this.nextNote += d * beat;
    }
    while (this.nextBar < horizon && this.bar < CHORDS.length) {
      for (const n of VOICING[CHORDS[this.bar]]) this.pad(NOTE[n], this.nextBar, beat * 3);
      this.bar++;
      this.nextBar += beat * 3;
    }
    if (this.cursor >= MELODY.length && this.bar >= CHORDS.length) {
      // Longue respiration avant de reprendre, pour ne pas lasser
      const resume = Math.max(this.nextNote, this.nextBar) + 14;
      this.cursor = 0;
      this.bar = 0;
      this.nextNote = resume;
      this.nextBar = resume;
    }
  }

  private pad(freq: number, at: number, length: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.value = freq;
    o.detune.value = Math.random() * 8 - 4;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.05, at + length * 0.35);
    g.gain.linearRampToValueAtTime(0, at + length * 1.35);
    o.connect(g).connect(this.music);
    o.start(at);
    o.stop(at + length * 1.4);
  }
}

export const soundEngine = new SoundEngine();
