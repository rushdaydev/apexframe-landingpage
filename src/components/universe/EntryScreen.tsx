import { useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export type EntryPhase = 'idle' | 'loading' | 'revealing' | 'done';

type EntryScreenProps = {
  phase: EntryPhase;
  progress: number;
  statusLabel: string;
  errorMessage: string | null;
  onEnter: (withSound: boolean) => void;
  onRevealDiorama?: () => void;
  onRevealComplete: () => void;
};

export function EntryScreen({
  phase,
  progress,
  statusLabel,
  errorMessage,
  onEnter,
  onRevealDiorama,
  onRevealComplete,
}: EntryScreenProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onRevealComplete);
  onCompleteRef.current = onRevealComplete;
  const onRevealDioramaRef = useRef(onRevealDiorama);
  onRevealDioramaRef.current = onRevealDiorama;

  useEffect(() => {
    if (phase !== 'revealing') return;
    const el = cardRef.current;
    if (!el) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onRevealDioramaRef.current?.();
      el.style.transition = 'opacity 220ms ease-out';
      el.style.opacity = '0';
      const timer = window.setTimeout(() => onCompleteRef.current(), 240);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;
    let tl: { kill: () => void } | null = null;
    let settleTimer = 0;

    // Brief 40ms settle after first WebGL frame so card drop starts immediately without hitching
    settleTimer = window.setTimeout(() => {
      void import('gsap').then(({ default: gsap }) => {
        if (cancelled || !cardRef.current) return;
        const target = cardRef.current;
        gsap.set(target, {
          transformOrigin: '50% 50%',
          transformPerspective: 1000,
          force3D: true,
        });

        tl = gsap
          .timeline({
            onComplete: () => {
              if (!cancelled) onCompleteRef.current();
            },
          })
          // Beat 1: snappy micro-inhale
          .to(target, {
            scale: 1.025,
            duration: 0.18,
            ease: 'power2.out',
          })
          // Beat 2: shrink into framed rounded clay card
          .to(target, {
            scale: 0.76,
            borderRadius: '2.25rem',
            duration: 0.38,
            ease: 'power3.inOut',
          })
          // Beat 3: smooth 3D tilt + gravity fall off-screen
          .to(
            target,
            {
              y: '115vh',
              rotateZ: -4,
              rotateY: -4,
              rotateX: 8,
              scale: 0.7,
              duration: 0.56,
              ease: 'power2.in',
            },
            '-=0.1'
          )
          // Fire diorama spring reveal as the card clears the center of the viewport
          .call(
            () => {
              if (!cancelled) onRevealDioramaRef.current?.();
            },
            undefined,
            '-=0.28'
          );
      });
    }, 40);

    return () => {
      cancelled = true;
      window.clearTimeout(settleTimer);
      tl?.kill();
    };
  }, [phase]);

  if (phase === 'done') return null;

  const isEntered = phase === 'loading' || phase === 'revealing';
  const isRevealing = phase === 'revealing';
  const percent = Math.max(5, Math.min(100, Math.round(progress * 100)));

  return (
    <div
      ref={cardRef}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden px-6 py-10 transition-colors duration-500 will-change-transform ${
        isEntered
          ? 'bg-[#f5ede7] text-[#2d221d] border-[6px] border-[#dfd0c4] shadow-[0_24px_60px_rgba(45,34,29,0.22)]'
          : 'bg-[#211d35] text-[#faf5f0]'
      } ${isRevealing ? 'pointer-events-none' : ''}`}
    >
      {/* Top subtle studio mark */}
      <div className="text-center">
        <p
          className={`font-display text-sm font-bold tracking-wide transition-colors duration-500 ${
            isEntered ? 'text-[#62534a]' : 'text-[#cec4de]'
          }`}
        >
          Cozy Universe · by Rushday.dev
        </p>
      </div>

      {/* Center primary action / greeting state */}
      <div className="flex flex-col items-center gap-5 text-center">
        {!isEntered ? (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#faf5f0] sm:text-4xl">
              Cozy Studio 3D
            </h1>
            <button
              type="button"
              onClick={() => onEnter(true)}
              className="group inline-flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-[6px] border-[#181427] bg-[#2b2540] px-9 py-3 font-display text-xl font-bold text-[#faf5f0] shadow-[0_6px_0_#181427,0_12px_28px_rgba(0,0,0,0.28)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 hover:bg-[#373052] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
            >
              <span>Enter!</span>
              <Volume2
                className="size-5 text-[#f59e0b] transition-transform duration-300 group-hover:scale-110"
                aria-hidden="true"
              />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="inline-flex min-h-14 items-center justify-center rounded-2xl border-[4px] border-[#d1bfb2] bg-[#fffdf9] px-8 py-3 font-display text-xl font-bold text-[#2d221d] shadow-[0_4px_0_#dfd0c4]">
              ~ Welcome to Cozy Studio ~
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="max-w-xs rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive"
              >
                {errorMessage}
              </div>
            ) : (
              <div
                className={`w-56 space-y-1.5 transition-opacity duration-300 ${
                  isRevealing ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <div
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Loading 3D Cozy Universe studio room"
                  className="h-2.5 w-full overflow-hidden rounded-full bg-[#e5d8ce]"
                >
                  <div
                    className="h-full rounded-full bg-[#b45309] transition-[width] duration-200 ease-out"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="text-xs font-semibold text-[#62534a] tabular-nums">
                  {statusLabel} · {percent}%
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom secondary sound toggle + navigation hint */}
      <div className="flex flex-col items-center gap-3 text-center">
        {!isEntered ? (
          <button
            type="button"
            onClick={() => onEnter(false)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-[#cec4de] transition-colors hover:text-[#faf5f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            <VolumeX className="size-4" aria-hidden="true" />
            <span>Enter without Sound</span>
          </button>
        ) : (
          <div className="h-10" aria-hidden="true" />
        )}

        <p
          className={`text-xs font-semibold transition-colors duration-500 ${
            isEntered ? 'text-[#62534a]' : 'text-[#cec4de]'
          }`}
        >
          Drag to orbit · Scroll to zoom · Click signs &amp; characters to explore
        </p>
      </div>
    </div>
  );
}
