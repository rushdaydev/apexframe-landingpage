/**
 * Lightweight procedural Web Audio synthesizer for soft wooden pops, marimba
 * chimes, and gentle cozy ambient pads — zero external MP3 assets required.
 * Defaults to muted so visitors enter without surprise audio.
 */
export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      this.startAmbient();
      this.playChime('open');
    } else {
      this.stopAmbient();
    }
    return this.enabled;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.enabled);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientOscs.length > 0) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.018, ctx.currentTime + 0.9);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    master.connect(filter);
    filter.connect(ctx.destination);

    // Warm soft Fmaj7 cozy pad frequencies
    const freqs = [174.61, 220.0, 261.63, 329.63];
    this.ambientOscs = freqs.map((hz) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = hz;
      osc.connect(master);
      osc.start();
      return osc;
    });
    this.ambientGain = master;
  }

  private stopAmbient(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    try {
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(
        Math.max(this.ambientGain.gain.value, 0.0001),
        now
      );
      this.ambientGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    } catch {
      // Ignore audio scheduling errors during teardown
    }

    const oscs = this.ambientOscs;
    this.ambientOscs = [];
    this.ambientGain = null;
    setTimeout(() => {
      oscs.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Already stopped
        }
      });
    }, 300);
  }

  public playHover(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.tone(ctx, 520, 660, 0.055, 0.025, 'triangle');
  }

  public playChime(kind: 'click' | 'open' | 'mood' | 'steam'): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (kind === 'click') {
      this.tone(ctx, 392, 523.25, 0.09, 0.045, 'sine');
      return;
    }
    if (kind === 'mood') {
      this.tone(ctx, 440, 587.33, 0.14, 0.04, 'sine');
      setTimeout(() => this.tone(ctx, 587.33, 659.25, 0.16, 0.035, 'sine'), 70);
      return;
    }
    if (kind === 'steam') {
      this.tone(ctx, 659.25, 783.99, 0.11, 0.03, 'triangle');
      return;
    }
    this.tone(ctx, 523.25, 659.25, 0.12, 0.04, 'sine');
    setTimeout(() => this.tone(ctx, 659.25, 783.99, 0.16, 0.03, 'sine'), 85);
  }

  private tone(
    ctx: AudioContext,
    startHz: number,
    endHz: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public dispose(): void {
    this.stopAmbient();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
