/**
 * ============================================================================
 *  PROCEDURAL 8-BIT SOUND ENGINE (Web Audio API)
 *  Zero external audio files. Warm, cozy retro game SFX + dreamy music box BGM.
 * ============================================================================
 */
(function () {
  class RetroAudio {
    constructor(config) {
      this.cfg = config.audio || {
        defaultEnabled: true,
        bgmEnabled: true,
        sfxVolume: 0.28,
        bgmVolume: 0.085,
      };
      this.ctx = null;
      this.noiseBuffer = null;
      this.enabled = Boolean(this.cfg.defaultEnabled);
      this.bgmEnabled = Boolean(this.cfg.bgmEnabled);
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmPlaying = false;
      this.lastTickTime = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this._buildNoiseBuffer();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (this.enabled && this.bgmEnabled && !this.bgmPlaying) {
        this.startBGM();
      }
    }

    setEnabled(next) {
      this.enabled = Boolean(next);
      if (this.enabled) {
        this.ensureContext();
        if (this.bgmEnabled && !this.bgmPlaying) {
          this.startBGM();
        }
        this.playButtonClick();
      } else {
        this.stopBGM();
      }
      return this.enabled;
    }

    toggle() {
      return this.setEnabled(!this.enabled);
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.65);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    _noteToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    /** Soft rising 8-bit chirp + cozy purr pulse when petting the cat */
    playPet(stepIndex = 0) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const vol = this.cfg.sfxVolume;
      const semitoneLift = Math.min(stepIndex, 6) * 1.5;
      const baseFreq = 392 * Math.pow(2, semitoneLift / 12); // starts around G4

      // Cute rising chirp
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.085);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.56, now + 0.14);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.62, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);

      // Gentle purr harmonic undertone
      const purr = ctx.createOscillator();
      const purrGain = ctx.createGain();
      const purrFilter = ctx.createBiquadFilter();
      purr.type = "square";
      purr.frequency.setValueAtTime(118 + stepIndex * 6, now);
      purrFilter.type = "lowpass";
      purrFilter.frequency.setValueAtTime(340, now);

      purrGain.gain.setValueAtTime(0.0001, now);
      purrGain.gain.linearRampToValueAtTime(vol * 0.14, now + 0.03);
      purrGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

      purr.connect(purrFilter);
      purrFilter.connect(purrGain);
      purrGain.connect(ctx.destination);
      purr.start(now);
      purr.stop(now + 0.16);
    }

    /** Joyful RPG sparkling arpeggio chime (C5-E5-G5-C6-E6) */
    playRevealChime() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const vol = this.cfg.sfxVolume;
      const notes = [72, 76, 79, 84, 88, 91]; // C5 E5 G5 C6 E6 G6

      notes.forEach((midi, idx) => {
        const start = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        const freq = this._noteToFreq(midi);
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);

        overtone.type = "sine";
        overtone.frequency.setValueAtTime(freq * 2, start);

        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.18, start);

        const dur = idx === notes.length - 1 ? 0.52 : 0.28;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(vol * 0.48, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(gain);
        overtone.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        overtone.start(start);
        osc.stop(start + dur + 0.02);
        overtone.stop(start + dur + 0.02);
      });
    }

    /** Soft rising firework launch whoosh */
    playFireworkLaunch() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;

      const now = ctx.currentTime;
      const vol = this.cfg.sfxVolume * 0.22;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(3.2, now);
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1450, now + 0.22);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.28);
    }

    /** Warm, softly low-pass-filtered pixel crackle / burst pop */
    playFireworkBurst() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;

      const now = ctx.currentTime;
      const vol = this.cfg.sfxVolume * 0.32;

      // Soft thump
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(145 + Math.random() * 25, now);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      thumpGain.gain.setValueAtTime(vol * 0.65, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      thump.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.2);

      // Filtered warm crackle noise
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.38);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(vol * 0.72, now + 0.012);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.44);

      // Subtle sparkle pixel chime on some bursts
      if (Math.random() < 0.45) {
        const spark = ctx.createOscillator();
        const sGain = ctx.createGain();
        spark.type = "triangle";
        const f = this._noteToFreq(84 + Math.floor(Math.random() * 10));
        spark.frequency.setValueAtTime(f, now + 0.03);
        sGain.gain.setValueAtTime(0.0001, now + 0.03);
        sGain.gain.linearRampToValueAtTime(vol * 0.18, now + 0.045);
        sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        spark.connect(sGain);
        sGain.connect(ctx.destination);
        spark.start(now + 0.03);
        spark.stop(now + 0.24);
      }
    }

    /** Very quiet muted blip for typewriter characters */
    playTypeTick() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      if (now - this.lastTickTime < 0.032) return;
      this.lastTickTime = now;

      const vol = this.cfg.sfxVolume * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      const pitch = 520 + (Math.random() * 90 - 45);
      osc.frequency.setValueAtTime(pitch, now);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1100, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    }

    /** Cozy button tap */
    playButtonClick() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.cfg.sfxVolume * 0.26, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);
      // Playful button tap
      osc.start(now);
      osc.stop(now + 0.1);
    }

    /** Cute comical boop when cat bumps an obstacle in Meow Meow */
    playBoop() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.14);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.cfg.sfxVolume * 0.42, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    /** Tiny hop sound for moving in Meow Meow */
    playHop() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.065);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.cfg.sfxVolume * 0.22, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    /** Joyful RPG treasure-unlocked fanfare chime */
    playChestOpen() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const vol = this.cfg.sfxVolume;
      // Classic bright Zelda/RPG-inspired rising fanfare into shimmering chord
      const melody = [
        { midi: 72, t: 0.0, d: 0.14 },  // C5
        { midi: 76, t: 0.09, d: 0.14 }, // E5
        { midi: 79, t: 0.18, d: 0.14 }, // G5
        { midi: 84, t: 0.27, d: 0.22 }, // C6
        { midi: 83, t: 0.41, d: 0.12 }, // B5
        { midi: 84, t: 0.51, d: 0.55 }, // C6 sustained
      ];

      melody.forEach((n) => {
        const start = now + n.t;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        const gain = ctx.createGain();

        const f = this._noteToFreq(n.midi);
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, start);

        over.type = "sine";
        over.frequency.setValueAtTime(f * 2, start);
        overGain.gain.setValueAtTime(0.22, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(vol * 0.46, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n.d);

        osc.connect(gain);
        over.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        over.start(start);
        osc.stop(start + n.d + 0.03);
        over.stop(start + n.d + 0.03);
      });

      // Warm sparkling final chord (E5 + G5 + C6 + E6)
      [76, 79, 88].forEach((midi) => {
        const start = now + 0.51;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(this._noteToFreq(midi), start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(vol * 0.2, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.75);
      });
    }

    /** Gentle looping 8-bit music-box BGM */
    startBGM() {
      if (this.bgmPlaying || !this.enabled || !this.bgmEnabled) return;
      this.ensureContext();
      this.bgmPlaying = true;
      this.bgmStep = 0;

      // Dreamy New Year music-box pattern (MIDI numbers, null = rest)
      // Gentle progression: Cmaj7 -> Am7 -> Fmaj7 -> G6
      const melody = [
        76, null, 79, 84, 83, null, 79, null,
        72, null, 76, 81, 79, null, 76, null,
        74, null, 77, 81, 79, null, 77, 74,
        79, null, 83, 86, 84, null, null, null,
      ];
      const bass = [
        48, null, null, null, 55, null, null, null,
        45, null, null, null, 52, null, null, null,
        41, null, null, null, 48, null, null, null,
        43, null, null, null, 50, null, null, null,
      ];

      const stepMs = 310;
      const playStep = () => {
        if (!this.bgmPlaying || !this.enabled || !this.bgmEnabled) return;
        const ctx = this.ctx;
        if (!ctx || ctx.state !== "running") return;

        const now = ctx.currentTime;
        const mNote = melody[this.bgmStep % melody.length];
        const bNote = bass[this.bgmStep % bass.length];
        const vol = this.cfg.bgmVolume;

        if (mNote !== null) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(this._noteToFreq(mNote), now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(vol, now + 0.014);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.58);
        }

        if (bNote !== null) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(this._noteToFreq(bNote), now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(vol * 0.55, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.88);
        }

        this.bgmStep += 1;
      };

      playStep();
      this.bgmTimer = window.setInterval(playStep, stepMs);
    }

    stopBGM() {
      this.bgmPlaying = false;
      if (this.bgmTimer) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  window.retroAudio = new RetroAudio(window.APP_CONFIG);
})();
