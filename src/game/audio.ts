import type { Season } from './types';

/**
 * 100% procedural Web Audio API atmospheric & interaction sound engine.
 * Supports Summer (breeze + birdsong) vs Winter (crisp wind + snow crunch),
 * plus wooden door latches, footsteps, fireplace crackle, coffee, and fountain.
 */
export class HouseAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private outdoorGain: GainNode | null = null;
  private outdoorFilter: BiquadFilterNode | null = null;
  private indoorGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private fountainGain: GainNode | null = null;
  private muted = false;
  private initialized = false;
  private birdTimer: number | null = null;
  private isIndoor = false;
  private season: Season = 'summer';
  private fireOn = true;
  private fountainOn = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.42;
      master.connect(ctx.destination);
      this.masterGain = master;

      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }

      // 1. Outdoor breeze / winter wind
      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = noiseBuffer;
      breezeSrc.loop = true;
      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'bandpass';
      breezeFilter.frequency.value = this.season === 'winter' ? 520 : 340;
      breezeFilter.Q.value = this.season === 'winter' ? 1.5 : 0.7;
      const outdoorGain = ctx.createGain();
      outdoorGain.gain.value = this.isIndoor ? 0.02 : 0.14;
      breezeSrc.connect(breezeFilter).connect(outdoorGain).connect(master);
      breezeSrc.start();
      this.outdoorGain = outdoorGain;
      this.outdoorFilter = breezeFilter;

      // 2. Indoor soft warm room tone
      const roomSrc = ctx.createBufferSource();
      roomSrc.buffer = noiseBuffer;
      roomSrc.loop = true;
      const roomFilter = ctx.createBiquadFilter();
      roomFilter.type = 'lowpass';
      roomFilter.frequency.value = 170;
      const indoorGain = ctx.createGain();
      indoorGain.gain.value = this.isIndoor ? 0.085 : 0.01;
      roomSrc.connect(roomFilter).connect(indoorGain).connect(master);
      roomSrc.start();
      this.indoorGain = indoorGain;

      // 3. Fireplace subtle crackle
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = noiseBuffer;
      fireSrc.loop = true;
      const fireFilter = ctx.createBiquadFilter();
      fireFilter.type = 'bandpass';
      fireFilter.frequency.value = 620;
      fireFilter.Q.value = 1.4;
      const fireGain = ctx.createGain();
      fireGain.gain.value = this.fireOn && this.isIndoor ? 0.08 : 0;
      fireSrc.connect(fireFilter).connect(fireGain).connect(master);
      fireSrc.start();
      this.fireGain = fireGain;

      // 4. Fountain water flow (summer only)
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = noiseBuffer;
      waterSrc.loop = true;
      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 1150;
      waterFilter.Q.value = 0.8;
      const fountainGain = ctx.createGain();
      fountainGain.gain.value = this.fountainOn && !this.isIndoor && this.season === 'summer' ? 0.1 : 0;
      waterSrc.connect(waterFilter).connect(fountainGain).connect(master);
      waterSrc.start();
      this.fountainGain = fountainGain;

      this.initialized = true;
      this.scheduleBirdChirp();
    } catch {
      // Headless or restricted audio contexts fail silently
    }
  }

  private scheduleBirdChirp(): void {
    if (this.birdTimer !== null) return;
    this.birdTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        this.muted ||
        this.isIndoor ||
        this.season === 'winter' ||
        this.ctx.state !== 'running'
      ) {
        return;
      }
      if (Math.random() > 0.45) return;
      this.playBirdNote();
    }, 3600);
  }

  private playBirdNote(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 2200 + Math.random() * 900;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.19);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.08);
    }
  }

  public updateAmbience(
    isIndoor: boolean,
    season: Season,
    fireOn: boolean,
    fountainOn: boolean,
  ): void {
    this.isIndoor = isIndoor;
    this.season = season;
    this.fireOn = fireOn;
    this.fountainOn = fountainOn;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.outdoorFilter?.frequency.setTargetAtTime(season === 'winter' ? 540 : 340, t, 0.35);
    this.outdoorGain?.gain.setTargetAtTime(
      isIndoor ? 0.015 : season === 'winter' ? 0.17 : 0.13,
      t,
      0.4,
    );
    this.indoorGain?.gain.setTargetAtTime(isIndoor ? 0.085 : 0.01, t, 0.4);
    this.fireGain?.gain.setTargetAtTime(fireOn ? (isIndoor ? 0.08 : 0.015) : 0, t, 0.3);
    this.fountainGain?.gain.setTargetAtTime(
      fountainOn && season === 'summer' ? (isIndoor ? 0.015 : 0.1) : 0,
      t,
      0.3,
    );
  }

  public playFootstep(surface: 'wood' | 'grass' | 'snow'): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pitchJitter = 0.92 + Math.random() * 0.16;

    if (surface === 'wood') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.065);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else if (surface === 'snow') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.09);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    }

    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playInteraction(kind: 'door' | 'lamp' | 'fireplace' | 'coffee' | 'fountain' | 'ui'): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (kind === 'door') {
      // Soft wooden door latch click + gentle warm swing tone
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    if (kind === 'lamp' || kind === 'ui') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'lamp' ? 680 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'lamp' ? 960 : 720, now + 0.06);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    if (kind === 'coffee') {
      [440, 554, 659].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const start = now + idx * 0.09;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.07, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
        osc.connect(gain).connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.27);
      });
      return;
    }

    if (kind === 'fireplace') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + 0.35);
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.35);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(filter).connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.4);
      return;
    }

    if (kind === 'fountain') {
      [587, 784, 987].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.075;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
        osc.connect(gain).connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.34);
      });
    }
  }

  public dispose(): void {
    if (this.birdTimer !== null) {
      clearInterval(this.birdTimer);
      this.birdTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
