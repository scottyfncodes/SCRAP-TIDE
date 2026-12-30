// Procedural WebAudio soundscape: waves against the hull, a low gusting howl, wind in the rigging, engines,
// rain and thunder, distant groaning steel, tolling bell buoys, hull strikes, winches and harpoons, creaks,
// a few lonely gulls, discovery stingers and sparse drowned-world music.
// Everything here is synthesized. Voice lines, the adaptive theme, stingers and a few impact layers are small files
// that src/audio/pack.ts lazy-loads on top of this soundscape (and it falls back to these synths when they can't load).

type Ctx = AudioContext;

export class Audio {
  ctx: Ctx | null = null;
  private master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  /** Set by the audio pack while the file-based theme is playing: the sparse synth phrases step aside. */
  themeOn = false;
  private waves!: GainNode;
  private wavesFilter!: BiquadFilterNode;
  private wind!: GainNode;
  private underwaterLP!: BiquadFilterNode;
  voiceOut!: GainNode;
  private noiseBuf!: AudioBuffer;
  sfxVol = 0.8;
  musicVol = 0.5;
  private nextGull = 4;
  private nextCreak = 2;
  private nextPhrase = 20;
  private region = 'shallows';
  private engineOsc: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain!: GainNode;
  private rainGain!: GainNode;
  private rigGain!: GainNode;
  private winchGain!: GainNode;
  private winchOsc: OscillatorNode | null = null;
  private nextSlap = 1;
  private howl!: GainNode;
  private nextGroan = 9;
  private nextBell = 2;
  private bellDist = Infinity;
  private wreckDist = Infinity;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    this.underwaterLP = ctx.createBiquadFilter();
    this.underwaterLP.type = 'lowpass';
    this.underwaterLP.frequency.value = 20000;
    this.master.connect(this.underwaterLP).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.sfxVol;
    this.sfxBus.connect(this.master);
    // whoever is on the radio or the telephone is not under the water, whatever you are
    this.voiceOut = ctx.createGain();
    this.voiceOut.gain.value = this.sfxVol * 0.9;
    this.voiceOut.connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.musicVol * 0.5;
    this.musicBus.connect(this.master);

    // noise buffer
    const len = ctx.sampleRate * 3;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // brown-ish
      d[i] = last * 3.5;
    }
    // waves bed
    const wsrc = ctx.createBufferSource();
    wsrc.buffer = this.noiseBuf;
    wsrc.loop = true;
    this.wavesFilter = ctx.createBiquadFilter();
    this.wavesFilter.type = 'lowpass';
    this.wavesFilter.frequency.value = 600;
    this.waves = ctx.createGain();
    this.waves.gain.value = 0.25;
    wsrc.connect(this.wavesFilter).connect(this.waves).connect(this.sfxBus);
    wsrc.start();
    // swell LFO on waves
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.12;
    lfo.connect(lfoG).connect(this.waves.gain);
    lfo.start();
    // wind
    const wn = ctx.createBufferSource();
    wn.buffer = this.noiseBuf;
    wn.loop = true;
    wn.playbackRate.value = 1.7;
    const wf = ctx.createBiquadFilter();
    wf.type = 'bandpass';
    wf.frequency.value = 900;
    wf.Q.value = 0.7;
    this.wind = ctx.createGain();
    this.wind.gain.value = 0.0;
    wn.connect(wf).connect(this.wind).connect(this.sfxBus);
    wn.start();
    // engine: two detuned saws through a lowpass, amplitude-modulated by a putter LFO
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    const ef = ctx.createBiquadFilter();
    ef.type = 'lowpass';
    ef.frequency.value = 420;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 48;
    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = 'square';
    this.engineOsc2.frequency.value = 24.3;
    const putter = ctx.createOscillator();
    putter.frequency.value = 11;
    const putterG = ctx.createGain();
    putterG.gain.value = 0.35;
    const am = ctx.createGain();
    am.gain.value = 0.6;
    putter.connect(putterG).connect(am.gain);
    this.engineOsc.connect(ef);
    this.engineOsc2.connect(ef);
    ef.connect(am).connect(this.engineGain).connect(this.sfxBus);
    this.engineOsc.start();
    this.engineOsc2.start();
    putter.start();
    // rain: bright filtered noise
    const rn = ctx.createBufferSource();
    rn.buffer = this.noiseBuf;
    rn.loop = true;
    rn.playbackRate.value = 3.2;
    const rf = ctx.createBiquadFilter();
    rf.type = 'highpass';
    rf.frequency.value = 2500;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    rn.connect(rf).connect(this.rainGain).connect(this.sfxBus);
    rn.start();
    // wind whistling in the rigging: resonant band that wanders
    const rg = ctx.createBufferSource();
    rg.buffer = this.noiseBuf;
    rg.loop = true;
    rg.playbackRate.value = 2.4;
    const rgf = ctx.createBiquadFilter();
    rgf.type = 'bandpass';
    rgf.frequency.value = 1700;
    rgf.Q.value = 14;
    const wander = ctx.createOscillator();
    wander.frequency.value = 0.21;
    const wanderG = ctx.createGain();
    wanderG.gain.value = 500;
    wander.connect(wanderG).connect(rgf.frequency);
    wander.start();
    this.rigGain = ctx.createGain();
    this.rigGain.gain.value = 0;
    rg.connect(rgf).connect(this.rigGain).connect(this.sfxBus);
    rg.start();
    this.winchGain = ctx.createGain();
    this.winchGain.gain.value = 0;
    this.winchGain.connect(this.sfxBus);
    // the howl: a low, gusting moan of wind over open water, never quite silent
    const hw = ctx.createBufferSource();
    hw.buffer = this.noiseBuf;
    hw.loop = true;
    hw.playbackRate.value = 0.6;
    const hf = ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.value = 320;
    hf.Q.value = 3.5;
    const hfl = ctx.createOscillator();
    hfl.frequency.value = 0.07;
    const hflG = ctx.createGain();
    hflG.gain.value = 140;
    hfl.connect(hflG).connect(hf.frequency);
    hfl.start();
    this.howl = ctx.createGain();
    this.howl.gain.value = 0;
    const gust = ctx.createOscillator();
    gust.frequency.value = 0.11;
    const gustG = ctx.createGain();
    gustG.gain.value = 0.025;
    gust.connect(gustG).connect(this.howl.gain);
    gust.start();
    hw.connect(hf).connect(this.howl).connect(this.sfxBus);
    hw.start();
  }

  /** Distances (m) to the nearest bell buoy and the nearest wreck/structure, for positional ambience. */
  proximity(bell: number, wreck: number) {
    this.bellDist = bell;
    this.wreckDist = wreck;
  }

  /** A drowned structure settling: a long, low, resonant groan of stressed steel somewhere out there. */
  groan(vol = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    const f0 = 46 + Math.random() * 30;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * (0.7 + Math.random() * 0.2), t + 2.6);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f0 * 2.03, t);
    o2.frequency.linearRampToValueAtTime(f0 * 1.6, t + 2.6);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 18;
    bp.frequency.setValueAtTime(240 + Math.random() * 200, t);
    bp.frequency.exponentialRampToValueAtTime(140, t + 2.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09 * vol, t + 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    let node: AudioNode = g;
    if (pan) {
      pan.pan.value = Math.random() * 1.6 - 0.8;
      g.connect(pan);
      node = pan;
    }
    o.connect(bp);
    o2.connect(bp);
    bp.connect(g);
    node.connect(this.sfxBus);
    o.start(t);
    o2.start(t);
    o.stop(t + 3.3);
    o2.stop(t + 3.3);
  }

  /** A bell buoy tolling in the swell: inharmonic partials with a long ring. */
  bell(vol = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = 392 + Math.random() * 6;
    [1, 2.76, 5.4, 8.93].forEach((k, i) => this.tone(f * k, t, 2.8 - i * 0.55, 'sine', (0.05 / (i + 1)) * vol));
    this.noiseBurst(t, 0.03, 2200, 0.05 * vol, 'highpass');
  }

  /** A church bell, a long way from any church: hum, prime, minor third, fifth and nominal, let ring. */
  toll(vol = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, f = 147;
    [[0.5, 0.05, 7], [1, 0.075, 5.5], [1.19, 0.06, 4.2], [1.5, 0.03, 3], [2, 0.055, 2.6], [2.66, 0.02, 1.6], [4.1, 0.012, 0.8]].forEach(([k, v, d]) => {
      this.tone(f * k, t, d, 'sine', v * vol);
      this.tone(f * k, t, d * 0.8, 'sine', v * vol * 0.5, undefined, 7); // (it beats against itself, as cast iron does)
    });
    this.noiseBurst(t, 0.05, 900, 0.12 * vol, 'bandpass');
  }

  private hearseBus: { gain: GainNode; osc: OscillatorNode[]; am: OscillatorNode; lp: BiquadFilterNode } | null = null;
  /** Captain Sunday's engine: a big, lazy V8 with nothing on the pipes. `level` 0: he is gone. */
  hearse(level: number, revs = 0.5) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (!this.hearseBus) {
      if (level <= 0.001) return;
      const gain = ctx.createGain(), lp = ctx.createBiquadFilter(), chop = ctx.createGain(), am = ctx.createOscillator(), depth = ctx.createGain();
      gain.gain.value = 0;
      lp.type = 'lowpass';
      lp.Q.value = 2.5;
      chop.gain.value = 0.55;
      depth.gain.value = 0.45;
      am.type = 'sawtooth';
      am.connect(depth).connect(chop.gain);
      const osc = [1, 0.5, 1.503].map((k, i) => {
        const o = ctx.createOscillator();
        o.type = i === 1 ? 'square' : 'sawtooth';
        o.frequency.value = 40 * k;
        o.connect(lp);
        o.start();
        return o;
      });
      lp.connect(chop).connect(gain).connect(this.sfxBus);
      am.start();
      this.hearseBus = { gain, osc, am, lp };
    }
    const h = this.hearseBus;
    h.gain.gain.setTargetAtTime(level * 0.3, t, 0.12);
    const f = 34 + revs * 40;
    [1, 0.5, 1.503].forEach((k, i) => h.osc[i].frequency.setTargetAtTime(f * k, t, 0.14));
    h.am.frequency.setTargetAtTime(7 + revs * 17, t, 0.14);
    h.lp.frequency.setTargetAtTime(150 + level * 380 + revs * 420, t, 0.12);
    if (level <= 0.001) {
      this.hearseBus = null;
      for (const o of [...h.osc, h.am]) o.stop(t + 1.2);
      setTimeout(() => h.gain.disconnect(), 1500);
    }
  }

  /** One tooth of the ratchet on his harpoon gun; `last`: it locks. */
  ratchet(last = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseBurst(t, last ? 0.09 : 0.03, last ? 1500 : 2600, last ? 0.5 : 0.22, 'bandpass');
    if (last) this.tone(96, t, 0.22, 'square', 0.12);
  }

  /** The music gets out of the way of something (0 gone .. 1 as it was). */
  musicTo(k: number, over = 1.5) {
    if (this.ctx) this.musicBus.gain.setTargetAtTime(this.musicVol * 0.5 * k, this.ctx.currentTime, over / 3);
  }

  /** Steel against steel: a crunch, a clang and the hull complaining about it. */
  hullHit(k = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseBurst(t, 0.35, 180, 0.35 + k * 0.4, 'lowpass');
    this.noiseBurst(t, 0.12, 1400, 0.15 + k * 0.15, 'bandpass');
    [1, 2.4, 3.9].forEach((m, i) => this.tone(130 * m + Math.random() * 10, t, 0.6 - i * 0.12, 'triangle', (0.07 - i * 0.015) * (0.6 + k)));
    setTimeout(() => this.creak(), 220);
  }

  /** Engine drone; level 0 = off. */
  engine(level: number, big = false) {
    if (!this.ctx || !this.engineOsc || !this.engineOsc2) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(level * (big ? 0.16 : 0.11), t, 0.25);
    const base = big ? 34 : 48;
    this.engineOsc.frequency.setTargetAtTime(base + level * (big ? 30 : 46), t, 0.3);
    this.engineOsc2.frequency.setTargetAtTime((base + level * (big ? 30 : 46)) * 0.506, t, 0.3);
  }
  engineStart(on: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (on) {
      for (let i = 0; i < 4; i++) {
        this.tone(55 + i * 6, t + i * 0.11, 0.1, 'sawtooth', 0.12);
        this.noiseBurst(t + i * 0.11, 0.08, 400, 0.2, 'lowpass');
      }
    } else this.tone(60, t, 0.4, 'sawtooth', 0.06);
  }
  thunder(strength = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseBurst(t, 2.4 * strength + 0.6, 120, 0.9 * strength, 'lowpass');
    this.noiseBurst(t + 0.05, 0.25, 1800, 0.25 * strength, 'bandpass');
    this.tone(38, t, 1.8, 'sine', 0.25 * strength);
  }
  winch(on: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (on && !this.winchOsc) {
      const o = this.ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = 7;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2200;
      f.Q.value = 3;
      o.connect(f).connect(this.winchGain);
      o.start();
      this.winchOsc = o;
      this.winchGain.gain.setTargetAtTime(0.05, t, 0.1);
    } else if (!on && this.winchOsc) {
      this.winchGain.gain.setTargetAtTime(0, t, 0.1);
      const o = this.winchOsc;
      setTimeout(() => o.stop(), 400);
      this.winchOsc = null;
    }
  }
  /** A pull on the winch. `k` is how far up the catch now is (0..1): each good pull lands a little higher than the last. */
  reel(ok: boolean, k = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (ok) {
      const up = Math.pow(2, (k * 7) / 12); // a fifth from the first pull to the last
      this.tone(196 * up, t, 0.15, 'square', 0.08);
      this.tone(294 * up, t + 0.08, 0.2, 'square', 0.08);
      this.noiseBurst(t, 0.3, 900, 0.3, 'lowpass');
    } else {
      this.tone(140, t, 0.3, 'sawtooth', 0.1);
      this.noiseBurst(t, 0.2, 3000, 0.2);
    }
  }
  harpoon() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseBurst(t, 0.12, 2500, 0.5, 'highpass');
    this.tone(900, t, 0.25, 'sawtooth', 0.06);
    setTimeout(() => this.splash(true), 250);
  }
  raiderHorn() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(196, t, 0.7, 'sawtooth', 0.08);
    this.tone(185, t + 0.75, 0.9, 'sawtooth', 0.08);
  }

  setVolumes(sfx: number, music: number) {
    this.sfxVol = sfx;
    this.musicVol = music;
    if (!this.ctx) return;
    this.sfxBus.gain.value = sfx;
    this.voiceOut.gain.value = sfx * 0.9;
    this.musicBus.gain.value = music * 0.5;
  }

  /** Called every frame with sailing state. */
  ambience(dt: number, speed: number, onShore: boolean, swell: number, region: string, storm = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.wind.gain.setTargetAtTime(Math.min(0.26, speed * 0.016 + swell * 0.12 + storm * 0.12), t, 0.5);
    this.howl.gain.setTargetAtTime(onShore ? 0.02 : 0.035 + swell * 0.03 + storm * 0.07, t, 1.2);
    // groaning steel: rare in open water, frequent among the wrecks
    this.nextGroan -= dt * (this.wreckDist < 90 ? 2.5 : this.wreckDist < 220 ? 1.2 : 0.5);
    if (this.nextGroan < 0) {
      this.nextGroan = 14 + Math.random() * 18;
      this.groan(this.wreckDist < 90 ? 1 : this.wreckDist < 220 ? 0.6 : 0.3);
    }
    if (this.bellDist < 160) {
      this.nextBell -= dt * (1 + storm);
      if (this.nextBell < 0) {
        this.nextBell = 3.2 + Math.random() * 3.5;
        this.bell(Math.max(0.08, 1 - this.bellDist / 160));
      }
    }
    this.wavesFilter.frequency.setTargetAtTime(onShore ? 900 : 500 + speed * 40 + swell * 500 + storm * 400, t, 0.5);
    this.waves.gain.setTargetAtTime(0.25 + storm * 0.25, t, 1);
    this.rainGain.gain.setTargetAtTime(storm > 0.08 ? storm * 0.14 : 0, t, 0.8);
    this.rigGain.gain.setTargetAtTime(onShore ? 0 : Math.min(0.05, speed * 0.003 + storm * 0.04), t, 0.6);
    // waves slapping the hull
    this.nextSlap -= dt * (0.6 + speed * 0.08 + storm);
    if (!onShore && this.nextSlap < 0) {
      this.nextSlap = 1.2 + Math.random() * 1.6;
      this.noiseBurst(t, 0.22, 260 + Math.random() * 160, 0.18 + storm * 0.2, 'lowpass');
    }
    this.nextGull -= dt;
    if (this.nextGull < 0) {
      this.nextGull = 18 + Math.random() * 24;
      this.gull();
    }
    this.nextCreak -= dt;
    if (!onShore && this.nextCreak < 0) {
      this.nextCreak = 3 + Math.random() * 5;
      this.creak();
    }
    if (region !== this.region) {
      this.region = region;
      this.nextPhrase = 1;
    }
    this.nextPhrase -= dt;
    if (this.nextPhrase < 0) {
      // Sparse musical phrases instead of a constant loop.
      this.nextPhrase = 35 + Math.random() * 40;
      this.phrase(region);
    }
  }

  private env(g: GainNode, t: number, a: number, peak: number, dec: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  private tone(freq: number, when: number, dur: number, type: OscillatorType, vol: number, bus?: AudioNode, detune = 0) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    const g = ctx.createGain();
    this.env(g, when, 0.01, vol, dur);
    o.connect(g).connect(bus ?? this.sfxBus);
    o.start(when);
    o.stop(when + dur + 0.05);
  }

  /** `offset` (s into the noise loop) defaults to a random spot; pass one to keep a sound free of Math.random. */
  private noiseBurst(when: number, dur: number, freq: number, vol: number, type: BiquadFilterType = 'bandpass', offset?: number) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.playbackRate.value = 2;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    this.env(g, when, 0.005, vol, dur);
    s.connect(f).connect(g).connect(this.sfxBus);
    s.start(when, offset ?? Math.random() * 2);
    s.stop(when + dur + 0.05);
  }

  gull() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      const g = this.ctx.createGain();
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1800;
      const w = t + i * 0.22;
      o.frequency.setValueAtTime(1050, w);
      o.frequency.exponentialRampToValueAtTime(600, w + 0.2);
      this.env(g, w, 0.02, 0.03, 0.16);
      o.connect(f).connect(g).connect(this.sfxBus);
      o.start(w);
      o.stop(w + 0.25);
    }
  }

  creak() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(90 + Math.random() * 40, t);
    o.frequency.linearRampToValueAtTime(70 + Math.random() * 30, t + 0.4);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 600;
    f.Q.value = 6;
    const g = this.ctx.createGain();
    this.env(g, t, 0.08, 0.035, 0.4);
    o.connect(f).connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.6);
  }

  /** One slap of a luffing sail (upwind sailing, #5): a soft low thwap and a cloth crack. `amount` 0..1. Pitch varies
   *  with the audio clock, not Math.random, so the seeded playtest run is untouched. */
  sailFlap(amount: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = 0.05 + 0.1 * Math.min(1, amount);
    const j = Math.sin(t * 13.7) * 0.5 + 0.5;
    this.noiseBurst(t, 0.09, 420 + j * 260, v * 1.4, 'lowpass', j * 1.9);
    this.noiseBurst(t + 0.035, 0.05, 1900 + j * 700, v * 0.55, 'bandpass', 1.9 - j * 1.9);
  }

  splash(big = false) {
    if (!this.ctx) return;
    this.noiseBurst(this.ctx.currentTime, big ? 0.9 : 0.4, big ? 700 : 1200, big ? 0.5 : 0.25, 'lowpass');
  }
  /** One footfall, fired by the gait at heel strike. `run` 0..1 (walk → run) makes it heavier; surfaces: dry sand
   *  crunch or a wet slap in the shallows. Slight random pitch and level per step. */
  footstep(surface: 'sand' | 'wet', run: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = (0.07 + run * 0.08) * (0.85 + Math.random() * 0.3);
    if (surface === 'wet') {
      this.noiseBurst(t, 0.12 + run * 0.06, 900 + Math.random() * 500, v * 1.5, 'lowpass');
      this.noiseBurst(t + 0.03, 0.08, 2600 + Math.random() * 800, v * 0.6);
    } else {
      this.noiseBurst(t, 0.07 + run * 0.04, 1500 + Math.random() * 900, v);
      this.noiseBurst(t + 0.012, 0.05, 4200 + Math.random() * 1200, v * 0.35);
      if (run > 0.5) this.tone(60, t, 0.07, 'sine', v * 0.9);
    }
  }
  dig() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseBurst(t, 0.18, 500, 0.5, 'lowpass');
    this.tone(70, t, 0.12, 'sine', 0.2);
  }
  clunk() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(160, t, 0.25, 'square', 0.12);
    this.tone(110, t + 0.02, 0.3, 'triangle', 0.2);
    this.noiseBurst(t, 0.1, 2000, 0.2);
  }
  anchor(down: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 8; i++) this.noiseBurst(t + i * 0.06, 0.04, 3000 + Math.random() * 2000, 0.12);
    if (down) setTimeout(() => this.splash(true), 450);
  }
  pickup() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(880, t, 0.12, 'triangle', 0.18);
    this.tone(1320, t + 0.07, 0.18, 'triangle', 0.14);
  }
  coins(n = 6) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < n; i++) {
      const w = t + i * 0.05 + Math.random() * 0.03;
      this.tone(2400 + Math.random() * 900, w, 0.12, 'square', 0.04);
      this.tone(3600 + Math.random() * 900, w, 0.08, 'sine', 0.05);
    }
  }
  ui() {
    if (!this.ctx) return;
    this.tone(660, this.ctx.currentTime, 0.06, 'sine', 0.08);
  }
  deny() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(220, t, 0.12, 'triangle', 0.15);
    this.tone(180, t + 0.1, 0.16, 'triangle', 0.15);
  }
  hammer() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      this.tone(320, t + i * 0.18, 0.08, 'square', 0.1);
      this.noiseBurst(t + i * 0.18, 0.06, 2500, 0.25);
    }
  }
  /** Rarity-scaled discovery fanfare. */
  discover(rarity: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const scale = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    const n = 3 + rarity;
    for (let i = 0; i < n; i++) {
      this.tone(scale[i % scale.length] * (i >= scale.length ? 2 : 1), t + i * 0.09, 0.5, 'triangle', 0.12);
      this.tone(scale[i % scale.length] * 0.5, t + i * 0.09, 0.4, 'sine', 0.06, undefined, 4);
    }
    if (rarity >= 2) {
      // shimmering pad
      for (const f of [523.25, 659.25, 783.99]) this.tone(f, t + n * 0.09, 1.6, 'sine', 0.06, undefined, 6);
    }
  }
  chestOpen() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(140, t, 0.5, 'sawtooth', 0.04);
    this.noiseBurst(t, 0.4, 800, 0.2);
    setTimeout(() => this.discover(3), 300);
    setTimeout(() => this.coins(14), 450);
  }
  /** A pull landed dead centre: a bright two-note ping (loop pass Phase 1). */
  perfect() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(1568, t, 0.16, 'triangle', 0.16);
    this.tone(2093, t + 0.06, 0.28, 'triangle', 0.14);
    this.tone(3136, t + 0.06, 0.2, 'sine', 0.05);
  }
  /** The haul breaks the surface: chain rattle, a heavy splash and a thud on deck. */
  haulUp(big = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) this.noiseBurst(t + i * 0.045, 0.035, 2600 + i * 300, 0.1);
    this.noiseBurst(t + 0.25, big ? 0.6 : 0.4, 900, big ? 0.35 : 0.25);
    this.tone(big ? 70 : 90, t + 0.5, 0.25, 'sine', big ? 0.35 : 0.25);
  }
  /** The hold is banked at a dock: a ship's bell, then a cash drawer of coins scaled to what it was worth. */
  bank(value = 50) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(988, t, 1.2, 'sine', 0.14, undefined, 5);
    this.tone(1976, t, 0.6, 'sine', 0.04);
    this.tone(740, t + 0.18, 1.0, 'sine', 0.1, undefined, 5);
    setTimeout(() => this.coins(Math.min(18, 4 + Math.round(value / 25))), 260);
    setTimeout(() => this.noiseBurst(this.ctx!.currentTime, 0.08, 4000, 0.15), 700);
  }
  /** The squall is coming: a low swell of wind and a far bell. */
  squallWarn() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseBurst(t, 1.4, 400, 0.22);
    this.tone(330, t + 0.2, 1.4, 'sine', 0.08, undefined, 4);
    this.tone(311, t + 0.9, 1.4, 'sine', 0.07, undefined, 4);
  }
  // ── the vehicles (loop pass Phase 4) ──
  private runnerGain: GainNode | null = null;
  private runnerOsc: OscillatorNode | null = null;
  private burnerGain: GainNode | null = null;
  /** The Wave Runner's two-stroke: a high, buzzy whine that climbs with speed (boost: higher). */
  runner(level: number, boost = false) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.runnerGain) {
      this.runnerGain = ctx.createGain();
      this.runnerGain.gain.value = 0;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1400;
      this.runnerOsc = ctx.createOscillator();
      this.runnerOsc.type = 'sawtooth';
      this.runnerOsc.frequency.value = 90;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 23;
      const lg = ctx.createGain();
      lg.gain.value = 18;
      lfo.connect(lg).connect(this.runnerOsc.frequency);
      this.runnerOsc.connect(f).connect(this.runnerGain).connect(this.sfxBus);
      this.runnerOsc.start();
      lfo.start();
    }
    const t = ctx.currentTime;
    this.runnerGain.gain.setTargetAtTime(level * 0.09, t, 0.08);
    this.runnerOsc!.frequency.setTargetAtTime(80 + level * 140 + (boost ? 70 : 0), t, 0.1);
  }
  /** The balloon's burner: a roar of filtered noise while you hold BURN. */
  burner(on: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.burnerGain) {
      this.burnerGain = ctx.createGain();
      this.burnerGain.gain.value = 0;
      const n = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = buf;
      n.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 320;
      f.Q.value = 0.7;
      n.connect(f).connect(this.burnerGain).connect(this.sfxBus);
      n.start();
    }
    if (!on) this.burnerLevel(0);
  }
  burnerLevel(k: number) {
    if (!this.ctx || !this.burnerGain) return;
    this.burnerGain.gain.setTargetAtTime(k * 0.35, this.ctx.currentTime, 0.06);
  }
  /** Short, sparse melodic phrase flavored by region. */
  phrase(region: string) {
    if (!this.ctx || this.musicVol <= 0 || this.themeOn) return;
    const t = this.ctx.currentTime;
    const sets: Record<string, number[]> = {
      shallows: [293.66, 329.63, 392, 440, 493.88, 587.33], // open, hopeful D pentatonic
      emerald: [220, 261.63, 293.66, 329.63, 392, 440], // A minor pentatonic: the drowned cities
      stormwall: [155.56, 185, 207.65, 233.08, 277.18], // low and uneasy
      harbor: [392, 440, 493.88, 587.33, 659.25],
    };
    const notes = sets[region] ?? sets.shallows;
    let w = t;
    const len = 6 + Math.floor(Math.random() * 4);
    for (let i = 0; i < len; i++) {
      const f = notes[Math.floor(Math.random() * notes.length)];
      const dur = [0.3, 0.45, 0.6][Math.floor(Math.random() * 3)];
      this.tone(f, w, dur * 1.6, 'triangle', 0.07, this.musicBus);
      if (i % 3 === 0) this.tone(f / 2, w, dur * 3, 'sine', 0.05, this.musicBus);
      if (i === 0) this.tone(f / 4, w, len * 0.5, 'sine', 0.035, this.musicBus, 3); // long drone under the phrase
      w += dur;
    }
  }
  setUnderwater(on: boolean) {
    if (!this.ctx) return;
    this.underwaterLP.frequency.setTargetAtTime(on ? 720 : 20000, this.ctx.currentTime, 0.2);
  }
}

export const audio = new Audio();
