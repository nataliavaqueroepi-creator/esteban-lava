/**
 * Procedural Web Audio API sound & arcade rhythm engine.
 * Safe against autoplay policies — resumes cleanly on first user interaction.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private isBossMusic = false;
  private lastSpeechAt = 0;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopMusic();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech cancellation error
        }
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore resume rejection prior to gesture
      });
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, volume = 0.12, filterFreq = 800) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playJump(isDouble = false) {
    if (isDouble) {
      this.tone(420, 860, 0.13, 'triangle', 0.14);
      this.tone(620, 1080, 0.11, 'sine', 0.08, 0.04);
    } else {
      this.tone(240, 560, 0.13, 'triangle', 0.15);
    }
  }

  public playStomp(combo = 1) {
    const boost = Math.min(combo, 6) * 55;
    this.tone(180 + boost, 480 + boost, 0.12, 'square', 0.11);
    this.tone(110, 60, 0.09, 'sawtooth', 0.12);
    this.noise(0.07, 0.09, 1200);
  }

  public playCoin() {
    this.tone(880, 880, 0.06, 'sine', 0.11);
    this.tone(1320, 1320, 0.12, 'sine', 0.12, 0.055);
  }

  public playPowerup() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.02, 0.11, 'triangle', 0.13, idx * 0.055);
    });
  }

  public playAllySummon() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n, 0.13, 'square', 0.09, idx * 0.045);
    });
  }

  /** Cheerful trilling sports whistle ("pito") */
  public playWhistle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Two crisp upbeat referee whistle blasts with authentic pea-trill vibrato
    const blasts = [
      { start: 0, dur: 0.14, freq: 2780 },
      { start: 0.17, dur: 0.24, freq: 2960 },
    ];

    for (const b of blasts) {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.freq, now + b.start);
      osc.frequency.linearRampToValueAtTime(b.freq * 1.06, now + b.start + b.dur);

      // Authentic whistle pea-trill (~34Hz frequency modulation)
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(34, now + b.start);
      lfoGain.gain.setValueAtTime(115, now + b.start);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.0001, now + b.start);
      gain.gain.linearRampToValueAtTime(0.14, now + b.start + 0.018);
      gain.gain.setValueAtTime(0.13, now + b.start + b.dur - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + b.start + b.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + b.start);
      lfo.start(now + b.start);
      osc.stop(now + b.start + b.dur + 0.02);
      lfo.stop(now + b.start + b.dur + 0.02);
    }

    // Subtle airy puff
    this.noise(0.12, 0.045, 3800);
  }

  /** Sparkling firework pop & crackle bursts */
  public playFireworks(bursts = 2) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    for (let i = 0; i < bursts; i++) {
      const delay = i * 0.16;
      // Launch whistle whoosh + burst pop
      this.tone(480, 1280, 0.09, 'sine', 0.05, delay);
      window.setTimeout(() => {
        if (!this.enabled) return;
        this.tone(190, 58, 0.14, 'triangle', 0.11);
        this.noise(0.22, 0.12, 2600);
      }, Math.round((delay + 0.08) * 1000));
    }
  }

  /** Enthusiastic Spanish voice cheering "¡Bien, Esteban!" */
  public speakBienEsteban(force = false) {
    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = Date.now();
    if (!force && now - this.lastSpeechAt < 1400) return;
    this.lastSpeechAt = now;

    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance('¡Bien, Esteban!');
      utter.lang = 'es-ES';
      utter.rate = 1.12;
      utter.pitch = 1.18;
      utter.volume = 1;

      const voices = synth.getVoices();
      const esVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('es'));
      if (esVoice) {
        utter.voice = esVoice;
      }
      synth.speak(utter);
    } catch {
      // Gracefully ignore speech API restrictions
    }
  }

  /** Loud thunderous crash/rumble ("estruendo") for mistakes/damage */
  public playEstruendo() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Deep sub-bass thunderous impact drop
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(135, now);
    subOsc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.65);

    // 2. Heavy thunder rumble broadband noise burst
    const dur = 0.65;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Crackle envelope for dramatic thunderous roar
      const t = i / bufferSize;
      data[i] = (Math.random() * 2 - 1) * (1 - t * 0.65);
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1400, now);
    lowpass.frequency.exponentialRampToValueAtTime(180, now + dur);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.32, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noiseSrc.connect(lowpass);
    lowpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);

    // 3. Sharp alarm-like dissonant horn stab
    this.tone(185, 110, 0.34, 'sawtooth', 0.16);
    this.tone(196, 102, 0.34, 'square', 0.11, 0.03);
  }

  public playHurt() {
    this.playEstruendo();
  }

  public playShieldBreak() {
    this.playEstruendo();
    this.tone(620, 260, 0.18, 'triangle', 0.12);
  }

  public playBossWarning() {
    this.tone(220, 180, 0.16, 'sawtooth', 0.12);
    this.tone(260, 200, 0.16, 'sawtooth', 0.12, 0.18);
  }

  public playBossSlam() {
    this.tone(140, 42, 0.28, 'sawtooth', 0.18);
    this.noise(0.24, 0.18, 420);
  }

  public playBossHit() {
    this.tone(190, 520, 0.14, 'square', 0.15);
    this.tone(95, 45, 0.2, 'sawtooth', 0.16);
    this.noise(0.15, 0.15, 1100);
  }

  public playStageClear() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    melody.forEach((n, i) => {
      this.tone(n, n, i === melody.length - 1 ? 0.34 : 0.11, 'triangle', 0.14, i * 0.085);
    });
  }

  public playVictoryFanfare() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    melody.forEach((n, i) => {
      this.tone(n, n, i === melody.length - 1 ? 0.55 : 0.14, 'triangle', 0.16, i * 0.11);
      this.tone(n * 0.5, n * 0.5, 0.14, 'sine', 0.09, i * 0.11);
    });
  }

  public playGameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.tone(n, n * 0.96, 0.22, 'sawtooth', 0.1, i * 0.15);
    });
  }

  public startMusic(bossMode: boolean) {
    if (!this.enabled) return;
    if (this.musicTimer !== null && this.isBossMusic === bossMode) return;
    this.stopMusic();
    this.isBossMusic = bossMode;
    this.musicStep = 0;

    const tempoMs = bossMode ? 155 : 185;
    const roadBass = [130.81, 130.81, 164.81, 146.83, 174.61, 174.61, 196.0, 146.83];
    const roadLead = [523.25, 0, 659.25, 587.33, 698.46, 0, 783.99, 659.25];
    const bossBass = [110.0, 110.0, 130.81, 116.54, 110.0, 146.83, 138.59, 98.0];
    const bossLead = [440.0, 466.16, 440.0, 0, 523.25, 493.88, 440.0, 392.0];

    this.musicTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.musicStep % 8;
      const bass = this.isBossMusic ? bossBass[idx] : roadBass[idx];
      const lead = this.isBossMusic ? bossLead[idx] : roadLead[idx];

      this.tone(bass, bass, 0.11, 'triangle', 0.045);
      if (lead > 0 && (this.musicStep % 2 === 0 || this.isBossMusic)) {
        this.tone(lead, lead, 0.09, 'sine', 0.032);
      }
      this.musicStep++;
    }, tempoMs);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
