/**
 * Small audio helper. Uses real CC0 / CC-BY clips from OpenGameArt where they
 * exist (see CREDITS.md) and a WebAudio synth fallback for UI blips, so the
 * game still has feedback if a file 404s.
 */
type ClipName = "pop" | "menu" | "cheer" | "classroom";

interface Clip {
  buffer: AudioBuffer;
  offset: number;
  duration: number;
  gain: number;
}

export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private clips = new Map<ClipName, Clip>();
  private ambience: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  muted = false;

  async init() {
    if (this.ctx) return;
    // SAFETY: Safari <14 only exposes webkitAudioContext on window; the cast is a
    // single member lookup on a browser global, and we bail out below if both are absent.
    const legacy = window as unknown as { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext ?? legacy.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    await Promise.all([
      this.load("pop", "/audio/3pops.ogg", { offset: 0, duration: 0.5, gain: 0.55 }),
      this.load("menu", "/audio/vgmenuhighlight.ogg", { gain: 0.35 }),
      this.load("cheer", "/audio/applause.mp3", { offset: 0.1, duration: 3.2, gain: 0.5 }),
      // Distant classroom chatter. Rolled off at the source and mixed low so it
      // reads as a room tone, not a wall of shouting kids. (The clip itself is
      // quiet — ~-27 dBFS RMS — so 0.5 lands where the old loop's 0.34 did, a
      // few dB softer.)
      this.load("classroom", "/audio/classroom.mp3", { gain: 0.5 }),
    ]);
  }

  private async load(name: ClipName, url: string, opts: { offset?: number; duration?: number; gain?: number }) {
    if (!this.ctx) return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.arrayBuffer();
      const buffer = await this.ctx.decodeAudioData(data);
      this.clips.set(name, {
        buffer,
        offset: opts.offset ?? 0,
        duration: opts.duration ?? buffer.duration,
        gain: opts.gain ?? 0.5,
      });
    } catch {
      /* fall back to the synth */
    }
  }

  resume() {
    void this.ctx?.resume();
  }

  private playClip(name: ClipName) {
    const clip = this.clips.get(name);
    if (!this.ctx || !this.master || !clip) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = clip.buffer;
    const g = this.ctx.createGain();
    g.gain.value = clip.gain;
    src.connect(g).connect(this.master);
    src.start(0, clip.offset, Math.min(clip.duration, clip.buffer.duration - clip.offset));
    return true;
  }

  private blip(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.16, slideTo?: number) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** short UI tick */
  pop() {
    if (this.muted) return;
    if (!this.playClip("pop")) this.blip(660, 0.09, "triangle", 0.12, 990);
  }

  hover() {
    if (this.muted) return;
    if (!this.playClip("menu")) this.blip(880, 0.05, "sine", 0.06);
  }

  /** a kid reacts happily */
  cheer() {
    if (this.muted) return;
    if (!this.playClip("cheer")) {
      this.blip(600, 0.12, "triangle", 0.1, 900);
      setTimeout(() => this.blip(900, 0.14, "triangle", 0.08, 1200), 90);
    }
  }

  correct() {
    if (this.muted) return;
    this.blip(784, 0.12, "triangle", 0.14);
    setTimeout(() => this.blip(1175, 0.16, "triangle", 0.12), 100);
    setTimeout(() => this.blip(1568, 0.22, "sine", 0.1), 200);
  }

  wrong() {
    if (this.muted) return;
    this.blip(300, 0.16, "sawtooth", 0.1, 160);
    setTimeout(() => this.blip(200, 0.22, "sawtooth", 0.09, 110), 110);
  }

  step() {
    if (this.muted) return;
    this.blip(120 + Math.random() * 60, 0.05, "sine", 0.05);
  }

  /** loop the classroom-chatter clip quietly while a classroom is on screen */
  startAmbience() {
    if (!this.ctx || !this.master || this.ambience) return;
    const clip = this.clips.get("classroom");
    if (!clip) return;
    const src = this.ctx.createBufferSource();
    src.buffer = clip.buffer;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(g).connect(this.master);
    src.start();
    g.gain.linearRampToValueAtTime(clip.gain, this.ctx.currentTime + 1.2);
    this.ambience = { src, gain: g };
  }

  stopAmbience() {
    if (!this.ctx || !this.ambience) return;
    const { src, gain } = this.ambience;
    this.ambience = null;
    const t = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.linearRampToValueAtTime(0, t + 0.6);
    setTimeout(() => {
      try {
        src.stop();
      } catch {
        /* already stopped */
      }
    }, 700);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime + 0.15);
    }
    return this.muted;
  }
}
