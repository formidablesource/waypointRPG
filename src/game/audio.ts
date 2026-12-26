import type { DayPhase, WeatherKind } from '../shared/homestead';
import type { ZoneId } from '../shared/dungeon';

export type CombatVoiceKind = 'GRUNT' | 'SHOUT' | 'CAST' | 'DODGE' | 'HURT' | 'BOSS_ROAR';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public ambientEnabled = true;
  public voiceEnabled = true;
  public volumeScale = 0.45;

  private ambienceInitialized = false;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private lastAmbienceBurstAt = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volumeScale <= 0) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambienceInitialized && this.ctx) {
      this.initAmbienceNodes(this.ctx);
    }
    return this.ctx;
  }

  private initAmbienceNodes(ctx: AudioContext): void {
    this.ambienceInitialized = true;
    try {
      const sampleRate = ctx.sampleRate;
      const len = sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 2.5;
      }

      // Wind bed
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.6;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.0001;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSrc.start();
      this.windFilter = windFilter;
      this.windGain = windGain;

      // Rain / crisp patter bed
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1400;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.0001;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(ctx.destination);
      rainSrc.start();
      this.rainGain = rainGain;

      // Subterranean dungeon resonance drone
      const droneOsc = ctx.createOscillator();
      droneOsc.type = 'triangle';
      droneOsc.frequency.value = 64;
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 140;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.0001;
      droneOsc.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(ctx.destination);
      droneOsc.start();
      this.droneGain = droneGain;
    } catch {
      // Ignore WebAudio node initialization failures on restricted browsers
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateAmbience(params: {
    zone: ZoneId;
    weather: WeatherKind;
    dayPhase: DayPhase;
    nearFire: boolean;
  }): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceInitialized) return;
    const now = ctx.currentTime;
    const master = this.muted || !this.ambientEnabled ? 0 : Math.max(0, Math.min(1, this.volumeScale));

    const windTarget =
      master <= 0
        ? 0.0001
        : params.zone === 'DUNGEON'
          ? 0.012 * master
          : params.weather === 'STORM'
            ? 0.055 * master
            : params.weather === 'SNOW'
              ? 0.045 * master
              : params.weather === 'RAIN' || params.weather === 'OVERCAST'
                ? 0.025 * master
                : 0.014 * master;

    const rainTarget =
      master <= 0 || params.zone === 'DUNGEON'
        ? 0.0001
        : params.weather === 'STORM'
          ? 0.072 * master
          : params.weather === 'RAIN'
            ? 0.052 * master
            : 0.0001;

    const droneTarget = master <= 0 ? 0.0001 : params.zone === 'DUNGEON' ? 0.032 * master : 0.0001;

    if (this.windGain) this.windGain.gain.setTargetAtTime(windTarget, now, 0.45);
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(
        params.weather === 'STORM' ? 520 : params.weather === 'SNOW' ? 420 : 280,
        now,
        0.5,
      );
    }
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.45);
    if (this.droneGain) this.droneGain.gain.setTargetAtTime(droneTarget, now, 0.55);

    // Subtle organic hearth crackle or night crickets every ~1.2s
    const ms = performance.now();
    if (master > 0.03 && ms - this.lastAmbienceBurstAt > 1100) {
      this.lastAmbienceBurstAt = ms;
      if (params.nearFire || params.zone === 'HOMESTEAD') {
        if (Math.random() < 0.72) {
          this.tone(1800 + Math.random() * 1400, 900, 0.035, 'square', 0.014);
        }
      } else if (params.zone === 'TOWN' && params.dayPhase === 'NIGHT' && params.weather === 'CLEAR') {
        if (Math.random() < 0.55) {
          this.tone(3200, 3450, 0.06, 'sine', 0.01);
          this.tone(3200, 3450, 0.06, 'sine', 0.01, 0.09);
        }
      }
    }
  }

  public playThunder(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientEnabled) return;
    const scale = Math.max(0.05, Math.min(1, this.volumeScale));
    this.tone(95, 34, 0.85, 'sawtooth', 0.14 * scale);
    this.tone(68, 28, 1.15, 'triangle', 0.16 * scale, 0.12);
  }

  public playCombatVoice(kind: CombatVoiceKind): void {
    if (!this.voiceEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (kind === 'GRUNT') {
      const f = 145 + Math.random() * 25;
      this.tone(f, f * 0.68, 0.12, 'sawtooth', 0.07);
      this.tone(f * 2.1, f * 1.4, 0.09, 'triangle', 0.04, 0.01);
    } else if (kind === 'SHOUT') {
      this.tone(185, 240, 0.14, 'sawtooth', 0.085);
      this.tone(240, 130, 0.24, 'sawtooth', 0.075, 0.12);
    } else if (kind === 'CAST') {
      this.tone(260, 340, 0.18, 'triangle', 0.055);
      this.tone(390, 460, 0.22, 'sine', 0.045, 0.08);
    } else if (kind === 'DODGE') {
      this.tone(240, 150, 0.09, 'triangle', 0.045);
    } else if (kind === 'HURT') {
      this.tone(210, 92, 0.16, 'sawtooth', 0.095);
    } else if (kind === 'BOSS_ROAR') {
      this.tone(105, 48, 0.55, 'sawtooth', 0.14);
      this.tone(158, 62, 0.62, 'square', 0.08, 0.04);
    }
  }

  public playHomesteadWater(): void {
    this.tone(520, 780, 0.12, 'sine', 0.05);
    this.tone(680, 440, 0.14, 'triangle', 0.04, 0.08);
  }

  public playHomesteadHarvest(): void {
    this.tone(480, 720, 0.12, 'triangle', 0.06);
    this.tone(720, 960, 0.16, 'sine', 0.06, 0.08);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scaledPeak = Math.max(0.0002, gainPeak * Math.max(0.05, Math.min(1, this.volumeScale)));
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSwordSwing(): void {
    this.tone(420, 140, 0.12, 'triangle', 0.08);
    this.tone(240, 110, 0.09, 'sawtooth', 0.04, 0.03);
  }

  public playParryBash(): void {
    this.tone(180, 65, 0.18, 'square', 0.1);
    this.tone(680, 290, 0.16, 'triangle', 0.09, 0.01);
  }

  public playFireball(): void {
    this.tone(520, 160, 0.28, 'sawtooth', 0.07);
    this.tone(240, 95, 0.24, 'triangle', 0.09, 0.04);
  }

  public playFlameStrike(): void {
    this.tone(130, 52, 0.48, 'sawtooth', 0.12);
    this.tone(620, 180, 0.36, 'triangle', 0.08, 0.02);
  }

  public playHeal(): void {
    this.tone(440, 660, 0.22, 'sine', 0.07);
    this.tone(554, 880, 0.28, 'sine', 0.07, 0.08);
    this.tone(659, 987, 0.34, 'triangle', 0.05, 0.16);
  }

  public playMeditate(): void {
    this.tone(220, 330, 0.5, 'sine', 0.06);
    this.tone(330, 440, 0.55, 'triangle', 0.04, 0.1);
  }

  public playDodge(): void {
    this.tone(300, 540, 0.14, 'triangle', 0.06);
  }

  public playPlayerHit(): void {
    this.tone(150, 58, 0.16, 'sawtooth', 0.1);
  }

  public playGather(kind: 'ORE' | 'WOOD' | 'FISH'): void {
    if (kind === 'ORE') {
      this.tone(920, 640, 0.11, 'square', 0.05);
      this.tone(1280, 980, 0.09, 'triangle', 0.05, 0.03);
    } else if (kind === 'WOOD') {
      this.tone(190, 95, 0.12, 'triangle', 0.09);
    } else {
      this.tone(320, 680, 0.18, 'sine', 0.05);
    }
  }

  public playCraft(): void {
    this.tone(760, 520, 0.14, 'triangle', 0.07);
    this.tone(1020, 740, 0.18, 'sine', 0.06, 0.12);
  }

  public playLoot(): void {
    this.tone(660, 990, 0.14, 'sine', 0.07);
    this.tone(990, 1320, 0.18, 'triangle', 0.06, 0.07);
  }

  public playSkillGain(): void {
    this.tone(523, 659, 0.16, 'triangle', 0.06);
    this.tone(659, 784, 0.22, 'sine', 0.07, 0.09);
    this.tone(784, 1046, 0.28, 'sine', 0.06, 0.18);
  }

  public playBossDefeated(): void {
    this.tone(262, 392, 0.26, 'triangle', 0.08);
    this.tone(392, 523, 0.3, 'triangle', 0.08, 0.16);
    this.tone(523, 784, 0.55, 'sine', 0.09, 0.32);
  }
}

export const soundEngine = new SoundEngine();

