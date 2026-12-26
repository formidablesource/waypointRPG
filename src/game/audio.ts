import type { DayPhase, WeatherKind } from '../shared/homestead';
import type { ZoneId } from '../shared/dungeon';

export type CombatVoiceKind = 'GRUNT' | 'SHOUT' | 'CAST' | 'DODGE' | 'HURT' | 'BOSS_ROAR';
export type FootstepSurface = 'STONE' | 'GRASS' | 'WOOD' | 'DUNGEON' | 'WET';

// Musical note frequencies (Hz) for zone-specific procedural lute & harp motifs
const TOWN_DAY_SCALE = [293.66, 329.63, 349.23, 392.0, 440.0, 523.25, 587.33, 659.25]; // D Dorian
const TOWN_NIGHT_SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25]; // A minor pentatonic
const HOMESTEAD_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33]; // C major pentatonic
const DUNGEON_SCALE = [146.83, 164.81, 174.61, 220.0, 233.08, 261.63, 293.66]; // D Phrygian/minor low register

const LUTE_PHRASE_PATTERNS: number[][] = [
  [0, 2, 4, 2, 3, 5, 4, 2],
  [0, 4, 3, 2, 1, 2, 4, 3],
  [2, 4, 6, 4, 5, 3, 2, 0],
  [0, 1, 2, 4, 2, 3, 1, 0],
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public ambientEnabled = true;
  public musicEnabled = true;
  public voiceEnabled = true;
  public volumeScale = 0.45;

  private ambienceInitialized = false;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private lastAmbienceBurstAt = 0;
  private lastBirdAt = 0;
  private lastDripAt = 0;
  private lastPlinkAt = 0;
  private lastFootstepAt = 0;

  // Procedural lute/harp sequencer state
  private nextNoteAt = 0;
  private noteStep = 0;
  private phraseIndex = 0;
  private lastZone: ZoneId | null = null;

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
      this.droneOsc = droneOsc;
      this.droneGain = droneGain;
    } catch {
      // Ignore WebAudio node initialization failures on restricted browsers
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  /** Soft plucked lute/harp note using dual-oscillator attack & warm low-pass decay */
  private pluckLute(freq: number, gainPeak: number, duration: number, warmthHz = 1650): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scaled = Math.max(0.0002, gainPeak * Math.max(0.05, Math.min(1, this.volumeScale)));

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'triangle';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, now);
    oscB.frequency.setValueAtTime(freq * 2, now);

    const mixA = ctx.createGain();
    const mixB = ctx.createGain();
    mixA.gain.value = 0.78;
    mixB.gain.value = 0.22;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(warmthHz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.15), now + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(scaled, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscA.connect(mixA);
    oscB.connect(mixB);
    mixA.connect(filter);
    mixB.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.04);
    oscB.stop(now + duration + 0.04);
  }

  private tickMusic(params: {
    zone: ZoneId;
    weather: WeatherKind;
    dayPhase: DayPhase;
  }): void {
    if (this.muted || !this.musicEnabled || this.volumeScale <= 0.02) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const ms = performance.now();
    if (this.lastZone !== params.zone) {
      this.lastZone = params.zone;
      this.noteStep = 0;
      this.phraseIndex = (this.phraseIndex + 1) % LUTE_PHRASE_PATTERNS.length;
      this.nextNoteAt = ms + 450;
      return;
    }
    if (ms < this.nextNoteAt) return;

    const isDungeon = params.zone === 'DUNGEON';
    const isHomestead = params.zone === 'HOMESTEAD';
    const isNight = params.dayPhase === 'NIGHT';
    const isStorm = params.weather === 'STORM';

    const scale = isDungeon
      ? DUNGEON_SCALE
      : isHomestead
        ? HOMESTEAD_SCALE
        : isNight
          ? TOWN_NIGHT_SCALE
          : TOWN_DAY_SCALE;
    const pattern = LUTE_PHRASE_PATTERNS[this.phraseIndex];
    const idx = pattern[this.noteStep % pattern.length] % scale.length;
    const freq = scale[idx];

    if (isDungeon) {
      // Sparse deep cavern harp/chord with long tail
      this.pluckLute(freq, 0.048, 2.2, 720);
      if (this.noteStep % 4 === 0) {
        this.pluckLute(scale[0] * 0.5, 0.036, 3.0, 420);
      }
      this.nextNoteAt = ms + (1450 + Math.random() * 950);
    } else if (isHomestead) {
      // Warm gentle acoustic homestead cadence
      this.pluckLute(freq, 0.052, 1.35, 1600);
      if (this.noteStep % 4 === 0) {
        this.pluckLute(scale[0] * 0.5, 0.032, 1.8, 920);
      }
      this.nextNoteAt = ms + (620 + Math.random() * 240);
    } else {
      // Britannia town lute: brisker daytime, hushed nocturnal lullaby
      const gain = isStorm ? 0.034 : isNight ? 0.04 : 0.048;
      const dur = isNight ? 1.65 : 1.15;
      const warmth = isNight ? 1150 : 1850;
      this.pluckLute(freq, gain, dur, warmth);
      if (this.noteStep % 4 === 0) {
        const bassIdx = this.noteStep % 8 === 0 ? 0 : 3;
        this.pluckLute(scale[bassIdx % scale.length] * 0.5, gain * 0.65, 1.75, 860);
      }
      this.nextNoteAt = ms + (isNight ? 880 + Math.random() * 340 : 520 + Math.random() * 190);
    }

    this.noteStep += 1;
    if (this.noteStep >= pattern.length) {
      this.noteStep = 0;
      this.phraseIndex = (this.phraseIndex + 1 + (Math.random() < 0.35 ? 1 : 0)) % LUTE_PHRASE_PATTERNS.length;
      // Gentle musical breath between phrases
      this.nextNoteAt += isDungeon ? 1600 + Math.random() * 1400 : isNight ? 1100 + Math.random() * 900 : 750 + Math.random() * 550;
    }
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
            ? 0.062 * master
            : params.weather === 'SNOW'
              ? 0.048 * master
              : params.weather === 'RAIN' || params.weather === 'OVERCAST'
                ? 0.028 * master
                : 0.014 * master;

    const rainTarget =
      master <= 0 || params.zone === 'DUNGEON'
        ? 0.0001
        : params.weather === 'STORM'
          ? 0.078 * master
          : params.weather === 'RAIN'
            ? 0.056 * master
            : 0.0001;

    const droneTarget = master <= 0 ? 0.0001 : params.zone === 'DUNGEON' ? 0.036 * master : 0.0001;

    if (this.windGain) this.windGain.gain.setTargetAtTime(windTarget, now, 0.45);
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(
        params.weather === 'STORM' ? 540 : params.weather === 'SNOW' ? 420 : 280,
        now,
        0.5,
      );
    }
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.45);
    if (this.droneGain) this.droneGain.gain.setTargetAtTime(droneTarget, now, 0.55);
    if (this.droneOsc && params.zone === 'DUNGEON') {
      // Subtle slow cavern pitch breathing
      this.droneOsc.frequency.setTargetAtTime(60 + Math.sin(now * 0.25) * 4.5, now, 0.3);
    }

    this.tickMusic(params);

    if (master <= 0.03) return;
    const ms = performance.now();

    // Hearth crackle or night crickets
    if (ms - this.lastAmbienceBurstAt > 1100) {
      this.lastAmbienceBurstAt = ms;
      if (params.nearFire || params.zone === 'HOMESTEAD') {
        if (Math.random() < 0.72) {
          this.tone(1800 + Math.random() * 1400, 900, 0.035, 'square', 0.015);
        }
      } else if (params.zone === 'TOWN' && params.dayPhase === 'NIGHT' && params.weather === 'CLEAR') {
        if (Math.random() < 0.55) {
          this.tone(3200, 3450, 0.06, 'sine', 0.011);
          this.tone(3200, 3450, 0.06, 'sine', 0.011, 0.09);
        }
      }
    }

    // Dawn / daytime birdsong in Britannia towns & homestead during calm weather
    if (
      params.zone !== 'DUNGEON' &&
      (params.dayPhase === 'DAWN' || params.dayPhase === 'DAY') &&
      (params.weather === 'CLEAR' || params.weather === 'OVERCAST') &&
      ms - this.lastBirdAt > 3600
    ) {
      this.lastBirdAt = ms + Math.random() * 3400;
      const base = 1850 + Math.random() * 900;
      this.tone(base, base * 1.28, 0.09, 'sine', 0.016);
      this.tone(base * 1.18, base * 0.92, 0.08, 'sine', 0.014, 0.11);
      if (Math.random() < 0.5) {
        this.tone(base * 1.35, base * 1.52, 0.07, 'sine', 0.012, 0.24);
      }
    }

    // Subtle raindrop plinks on puddles/roofs during rain or storm
    if (
      params.zone !== 'DUNGEON' &&
      (params.weather === 'RAIN' || params.weather === 'STORM') &&
      ms - this.lastPlinkAt > (params.weather === 'STORM' ? 280 : 480)
    ) {
      this.lastPlinkAt = ms + Math.random() * 240;
      const f = 1400 + Math.random() * 1400;
      this.tone(f, f * 1.32, 0.045, 'sine', 0.01);
    }

    // Resonant dungeon cavern water drips with faint echo
    if (params.zone === 'DUNGEON' && ms - this.lastDripAt > 2400) {
      this.lastDripAt = ms + Math.random() * 2800;
      const f = 760 + Math.random() * 480;
      this.tone(f, f * 1.55, 0.09, 'sine', 0.022);
      this.tone(f * 0.98, f * 1.48, 0.07, 'sine', 0.008, 0.22);
    }
  }

  public playFootstep(surface: FootstepSurface = 'STONE'): void {
    if (this.muted || !this.ambientEnabled) return;
    const ms = performance.now();
    if (ms - this.lastFootstepAt < 250) return;
    this.lastFootstepAt = ms;
    const jitter = 0.9 + Math.random() * 0.22;

    if (surface === 'WET') {
      this.tone(620 * jitter, 240 * jitter, 0.065, 'triangle', 0.028);
      this.tone(1600 * jitter, 900 * jitter, 0.045, 'sine', 0.018, 0.012);
    } else if (surface === 'GRASS') {
      this.tone(190 * jitter, 95 * jitter, 0.06, 'triangle', 0.022);
    } else if (surface === 'WOOD') {
      this.tone(240 * jitter, 118 * jitter, 0.055, 'triangle', 0.03);
    } else if (surface === 'DUNGEON') {
      this.tone(165 * jitter, 76 * jitter, 0.07, 'triangle', 0.032);
      this.tone(155 * jitter, 70 * jitter, 0.06, 'sine', 0.01, 0.09);
    } else {
      this.tone(290 * jitter, 128 * jitter, 0.048, 'triangle', 0.026);
    }
  }

  public playThunder(intensity = 0.85): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientEnabled) return;
    const scale = Math.max(0.05, Math.min(1, this.volumeScale)) * Math.max(0.35, Math.min(1.1, intensity));
    this.tone(110, 32, 0.95, 'sawtooth', 0.14 * scale);
    this.tone(72, 26, 1.35, 'triangle', 0.17 * scale, 0.12);
    this.tone(54, 24, 1.1, 'sine', 0.11 * scale, 0.42);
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

