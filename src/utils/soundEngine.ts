// Web Audio API Synthesizer + Custom Media Audio Engine

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private customBgAudio: HTMLAudioElement | null = null;
  private currentMode: 'playful' | 'birthday' | null = null;
  private currentCustomUrl: string | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.customBgAudio) {
      this.customBgAudio.muted = muted;
      if (!muted && this.customBgAudio.paused && this.currentMode) {
        this.customBgAudio.play().catch(() => {});
      }
    }
    if (muted) {
      this.stopSynthLoop();
    } else if (this.currentMode && !this.currentCustomUrl) {
      this.startSynthLoop(this.currentMode);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number
  ) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(540, 0.08, 'sine', 0.1, 0, 720);
  }

  public playPop(customPopUrl?: string | null) {
    if (this.muted) return;
    if (customPopUrl) {
      this.playCustomSfx(customPopUrl, () => this.synthPop());
      return;
    }
    this.synthPop();
  }

  private synthPop() {
    // Funny cartoon bubble pop
    this.playTone(320, 0.09, 'sine', 0.22, 0, 920);
    this.playTone(760, 0.06, 'triangle', 0.12, 0.02, 180);
  }

  public playCatch() {
    this.playTone(587.33, 0.08, 'triangle', 0.14, 0);
    this.playTone(880, 0.14, 'sine', 0.14, 0.06);
  }

  public playBonk() {
    // Comical descending boing
    this.playTone(340, 0.16, 'sawtooth', 0.1, 0, 120);
    this.playTone(180, 0.2, 'triangle', 0.14, 0.08, 75);
  }

  public playDoor() {
    this.playTone(261.63, 0.14, 'triangle', 0.12, 0);
    this.playTone(329.63, 0.14, 'triangle', 0.12, 0.09);
    this.playTone(392.0, 0.18, 'sine', 0.14, 0.18);
    this.playTone(523.25, 0.28, 'sine', 0.14, 0.27);
  }

  public playDodge() {
    // Cartoon spring boing
    this.playTone(220, 0.18, 'sine', 0.15, 0, 660);
    this.playTone(440, 0.12, 'triangle', 0.08, 0.05, 290);
  }

  public playDiscovery() {
    // Cute sparkling Easter egg discovery chime
    const chime = [659.25, 783.99, 987.77, 1318.5];
    chime.forEach((freq, idx) => {
      this.playTone(freq, 0.16, 'sine', 0.14, idx * 0.07);
    });
  }

  public playWin(customWinUrl?: string | null) {
    if (this.muted) return;
    if (customWinUrl) {
      this.playCustomSfx(customWinUrl, () => this.synthWin());
      return;
    }
    this.synthWin();
  }

  private synthWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', 0.15, idx * 0.09);
    });
  }

  public playCustomSfx(url: string, fallback?: () => void) {
    if (this.muted) return;
    try {
      const audio = new Audio(url);
      audio.volume = 0.7;
      audio.play().catch(() => {
        if (fallback) fallback();
      });
    } catch {
      if (fallback) fallback();
    }
  }

  public startBgMusic(customMusicUrl?: string | null, mode: 'playful' | 'birthday' = 'playful') {
    if (this.currentMode === mode && this.currentCustomUrl === (customMusicUrl || null)) {
      if (customMusicUrl && this.customBgAudio && this.customBgAudio.paused && !this.muted) {
        this.customBgAudio.play().catch(() => {});
      }
      return;
    }

    this.stopBgMusic();
    this.currentMode = mode;
    this.currentCustomUrl = customMusicUrl || null;

    if (customMusicUrl) {
      const audio = new Audio(customMusicUrl);
      audio.loop = true;
      audio.volume = 0.38;
      audio.muted = this.muted;
      this.customBgAudio = audio;
      if (!this.muted) {
        audio.play().catch(() => {
          // Fallback to synth if custom audio fails
          this.startSynthLoop(mode);
        });
      }
      return;
    }

    if (!this.muted) {
      this.startSynthLoop(mode);
    }
  }

  public stopBgMusic() {
    this.stopSynthLoop();
    if (this.customBgAudio) {
      this.customBgAudio.pause();
      this.customBgAudio.src = '';
      this.customBgAudio = null;
    }
    this.currentMode = null;
    this.currentCustomUrl = null;
  }

  private stopSynthLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startSynthLoop(mode: 'playful' | 'birthday') {
    this.stopSynthLoop();
    this.stepIndex = 0;

    // Playful bouncy party melody (notes in Hz, 0 = rest)
    const playfulMelody = [
      523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 0,
      659.25, 587.33, 523.25, 659.25, 440.0, 0, 493.88, 0,
      587.33, 0, 659.25, 587.33, 493.88, 0, 659.25, 0,
      523.25, 587.33, 659.25, 783.99, 523.25, 0, 0, 0,
    ];

    const playfulBass = [
      130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      110.0, 0, 164.81, 0, 110.0, 0, 164.81, 0,
      146.83, 0, 196.0, 0, 123.47, 0, 196.0, 0,
      130.81, 0, 196.0, 0, 130.81, 0, 0, 0,
    ];

    // Cheerful Happy Birthday synth arrangement
    const birthdayMelody = [
      392.0, 392.0, 440.0, 392.0, 523.25, 493.88, 0, 0,
      392.0, 392.0, 440.0, 392.0, 587.33, 523.25, 0, 0,
      392.0, 392.0, 783.99, 659.25, 523.25, 493.88, 440.0, 0,
      698.46, 698.46, 659.25, 523.25, 587.33, 523.25, 0, 0,
    ];

    const birthdayBass = [
      130.81, 0, 196.0, 0, 196.0, 196.0, 0, 0,
      196.0, 0, 196.0, 0, 130.81, 130.81, 0, 0,
      130.81, 0, 164.81, 0, 174.61, 0, 174.61, 0,
      174.61, 0, 196.0, 0, 130.81, 130.81, 0, 0,
    ];

    const intervalMs = mode === 'birthday' ? 280 : 200;

    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const melody = mode === 'birthday' ? birthdayMelody : playfulMelody;
      const bass = mode === 'birthday' ? birthdayBass : playfulBass;
      const idx = this.stepIndex % melody.length;

      const leadNote = melody[idx];
      const bassNote = bass[idx];

      if (leadNote > 0) {
        this.playTone(leadNote, mode === 'birthday' ? 0.22 : 0.14, 'triangle', 0.045);
      }
      if (bassNote > 0) {
        this.playTone(bassNote, 0.18, 'sine', 0.04);
      }

      this.stepIndex++;
    }, intervalMs);
  }
}

export const soundEngine = new SoundEngine();
