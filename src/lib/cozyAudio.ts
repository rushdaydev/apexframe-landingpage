import type { ThemeMood } from '@/types/universe.types';

export const BGM_TRACKS: Record<ThemeMood, string> = {
  day: '/audio/cozy-day.mp3',
  night: '/audio/cozy-night.mp3',
};

export const BGM_TARGET_VOLUME = 0.36;
export const BGM_FADE_IN_MS = 700;
export const BGM_FADE_OUT_MS = 350;
export const BGM_CROSSFADE_MS = 1200;

export type CrossfadePair = {
  outgoing: number;
  incoming: number;
};

/**
 * Equal-power sine/cosine crossfade curve so Day <-> Night transitions keep
 * steady perceived loudness without a mid-fade dip.
 */
export function resolveCrossfadeVolumes(
  rawProgress: number,
  targetVolume: number = BGM_TARGET_VOLUME
): CrossfadePair {
  const t = Math.min(1, Math.max(0, rawProgress));
  const clampedTarget = Math.min(1, Math.max(0, targetVolume));
  const angle = t * (Math.PI / 2);
  return {
    outgoing: Math.cos(angle) * clampedTarget,
    incoming: Math.sin(angle) * clampedTarget,
  };
}

/**
 * Dual-track Day/Night BGM player with equal-power crossfading + lightweight
 * procedural Web Audio SFX for tactile clicks, hovers, and chimes.
 * Defaults to muted and lazy-loads MP3s only when enabled by user gesture.
 */
export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private mood: ThemeMood = 'day';
  private tracks: Partial<Record<ThemeMood, HTMLAudioElement>> = {};
  private fadeRafId: number | null = null;
  private pausedForHiddenTab = false;
  private readonly pendingChimeTimers = new Set<ReturnType<typeof setTimeout>>();
  private readonly handleVisibilityBound: () => void;

  constructor(initialMood: ThemeMood = 'day') {
    this.mood = initialMood;
    this.handleVisibilityBound = this.handleVisibilityChange.bind(this);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityBound);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getMood(): ThemeMood {
    return this.mood;
  }

  public setEnabled(next: boolean): boolean {
    if (this.enabled === next) return this.enabled;
    this.enabled = next;
    this.pausedForHiddenTab = false;

    if (next) {
      this.ensureContext();
      this.fadeInActiveTrack(BGM_FADE_IN_MS);
      this.playChime('open');
    } else {
      this.fadeOutAllTracks(BGM_FADE_OUT_MS);
    }
    return this.enabled;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.enabled);
  }

  public setMood(nextMood: ThemeMood): void {
    if (this.mood === nextMood) return;
    const prevMood = this.mood;
    this.mood = nextMood;

    if (!this.enabled || this.pausedForHiddenTab) return;
    this.crossfadeTracks(prevMood, nextMood, BGM_CROSSFADE_MS);
  }

  private getOrCreateTrack(mood: ThemeMood): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    const existing = this.tracks[mood];
    if (existing) return existing;

    const audio = new Audio(BGM_TRACKS[mood]);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;
    this.tracks[mood] = audio;
    return audio;
  }

  private cancelFade(): void {
    if (this.fadeRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
  }

  private safePlay(audio: HTMLAudioElement): void {
    const playResult = audio.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {});
    }
  }

  private fadeInActiveTrack(durationMs: number): void {
    const active = this.getOrCreateTrack(this.mood);
    if (!active) return;

    const otherMood: ThemeMood = this.mood === 'day' ? 'night' : 'day';
    const other = this.tracks[otherMood];
    if (other && !other.paused) {
      other.volume = 0;
      other.pause();
    }

    this.cancelFade();
    const startVol = active.volume;
    this.safePlay(active);

    const startTime = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      active.volume = Math.min(
        1,
        Math.max(0, startVol + (BGM_TARGET_VOLUME - startVol) * progress)
      );
      if (progress < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
      }
    };
    this.fadeRafId = requestAnimationFrame(step);
  }

  private fadeOutAllTracks(durationMs: number): void {
    this.cancelFade();
    const activeTracks = (['day', 'night'] as const)
      .map((m) => this.tracks[m])
      .filter((t): t is HTMLAudioElement => Boolean(t && !t.paused));

    if (activeTracks.length === 0) return;

    const startVolumes = activeTracks.map((t) => t.volume);
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      activeTracks.forEach((track, idx) => {
        track.volume = Math.max(0, startVolumes[idx] * (1 - progress));
      });
      if (progress < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        activeTracks.forEach((track) => {
          track.volume = 0;
          track.pause();
        });
        this.fadeRafId = null;
      }
    };
    this.fadeRafId = requestAnimationFrame(step);
  }

  private crossfadeTracks(
    fromMood: ThemeMood,
    toMood: ThemeMood,
    durationMs: number
  ): void {
    const incoming = this.getOrCreateTrack(toMood);
    if (!incoming) return;

    const outgoing = this.tracks[fromMood];
    this.cancelFade();

    incoming.volume = 0;
    this.safePlay(incoming);

    const outgoingStartVol = outgoing ? outgoing.volume : 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      const { outgoing: outCurve, incoming: inCurve } = resolveCrossfadeVolumes(
        progress,
        BGM_TARGET_VOLUME
      );

      incoming.volume = inCurve;
      if (outgoing) {
        const scale =
          BGM_TARGET_VOLUME > 0 ? outgoingStartVol / BGM_TARGET_VOLUME : 0;
        outgoing.volume = Math.max(0, outCurve * scale);
      }

      if (progress < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        incoming.volume = BGM_TARGET_VOLUME;
        if (outgoing) {
          outgoing.volume = 0;
          outgoing.pause();
        }
        this.fadeRafId = null;
      }
    };
    this.fadeRafId = requestAnimationFrame(step);
  }

  private handleVisibilityChange(): void {
    if (!this.enabled) return;
    if (document.hidden) {
      this.pausedForHiddenTab = true;
      this.fadeOutAllTracks(220);
      return;
    }
    if (this.pausedForHiddenTab) {
      this.pausedForHiddenTab = false;
      this.fadeInActiveTrack(550);
    }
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

  public playHover(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.tone(ctx, 520, 660, 0.055, 0.022, 'triangle');
  }

  public playChime(kind: 'click' | 'open' | 'mood' | 'steam'): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (kind === 'click') {
      this.tone(ctx, 392, 523.25, 0.09, 0.04, 'sine');
      return;
    }
    if (kind === 'mood') {
      this.tone(ctx, 440, 587.33, 0.14, 0.036, 'sine');
      this.scheduleChimeTone(ctx, 587.33, 659.25, 0.16, 0.032, 'sine', 70);
      return;
    }
    if (kind === 'steam') {
      this.tone(ctx, 659.25, 783.99, 0.11, 0.028, 'triangle');
      return;
    }
    this.tone(ctx, 523.25, 659.25, 0.12, 0.036, 'sine');
    this.scheduleChimeTone(ctx, 659.25, 783.99, 0.16, 0.028, 'sine', 85);
  }

  private scheduleChimeTone(
    ctx: AudioContext,
    startHz: number,
    endHz: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType,
    delayMs: number
  ): void {
    const timer = setTimeout(() => {
      this.pendingChimeTimers.delete(timer);
      if (!this.enabled || this.ctx !== ctx || ctx.state === 'closed') return;
      this.tone(ctx, startHz, endHz, durationSec, peakGain, type);
    }, delayMs);
    this.pendingChimeTimers.add(timer);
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
    this.cancelFade();
    for (const timer of this.pendingChimeTimers) {
      clearTimeout(timer);
    }
    this.pendingChimeTimers.clear();
    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityBound
      );
    }
    (['day', 'night'] as const).forEach((m) => {
      const track = this.tracks[m];
      if (!track) return;
      track.pause();
      track.src = '';
    });
    this.tracks = {};
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
