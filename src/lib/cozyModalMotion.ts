import gsap from 'gsap';

export type ClayMotionVariant = 'modal' | 'drawer-desktop' | 'drawer-mobile';

export type ClayOpenCloseSpec = {
  reducedMotion: boolean;
  transformOrigin: string;
  open: {
    fromScale: number;
    toScale: number;
    duration: number;
    ease: string;
    overlayDuration: number;
    overlayEase: string;
  };
  close: {
    toScale: number;
    duration: number;
    ease: string;
    overlayDuration: number;
    overlayEase: string;
  };
};

export function resolveClayMotionSpec(
  variant: ClayMotionVariant,
  reducedMotion: boolean
): ClayOpenCloseSpec {
  const transformOrigin =
    variant === 'drawer-desktop'
      ? '100% 50%'
      : variant === 'drawer-mobile'
        ? '50% 100%'
        : '50% 50%';

  if (reducedMotion) {
    return {
      reducedMotion: true,
      transformOrigin,
      open: {
        fromScale: 1,
        toScale: 1,
        duration: 0.14,
        ease: 'power1.out',
        overlayDuration: 0.14,
        overlayEase: 'power1.out',
      },
      close: {
        toScale: 1,
        duration: 0.12,
        ease: 'power1.in',
        overlayDuration: 0.12,
        overlayEase: 'power1.in',
      },
    };
  }

  const isDrawer = variant !== 'modal';
  const overshoot = isDrawer ? 1.85 : 2;

  return {
    reducedMotion: false,
    transformOrigin,
    open: {
      fromScale: 0,
      toScale: 1,
      duration: 0.5,
      ease: `back.out(${overshoot})`,
      overlayDuration: 0.48,
      overlayEase: 'power2.out',
    },
    close: {
      toScale: 0,
      duration: isDrawer ? 0.44 : 0.5,
      ease: `back.in(${overshoot})`,
      overlayDuration: 0.38,
      overlayEase: 'power2.in',
    },
  };
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Plays a crisp toy-like pop entrance (scale 0 -> 1.13x overshoot -> 1 via back.out(2))
 * synchronized with a smooth backdrop fade.
 */
export function playClayModalOpen(
  panelEl: HTMLElement,
  overlayEl: HTMLElement | null,
  variant: ClayMotionVariant = 'modal'
): gsap.core.Timeline {
  const spec = resolveClayMotionSpec(variant, prefersReducedMotion());
  const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });

  if (overlayEl) {
    tl.fromTo(
      overlayEl,
      { opacity: 0 },
      {
        opacity: 1,
        duration: spec.open.overlayDuration,
        ease: spec.open.overlayEase,
      },
      0
    );
  }

  tl.fromTo(
    panelEl,
    {
      scale: spec.open.fromScale,
      opacity: 0,
      transformOrigin: spec.transformOrigin,
    },
    {
      scale: spec.open.toScale,
      opacity: 1,
      duration: spec.open.duration,
      ease: spec.open.ease,
      clearProps: 'transform',
    },
    0
  );

  return tl;
}

/**
 * Plays a symmetric anticipation pop-out exit (scales up to ~1.13x then collapses to 0
 * via back.in(2)) before invoking onComplete to unmount.
 */
export function playClayModalClose(
  panelEl: HTMLElement,
  overlayEl: HTMLElement | null,
  onComplete: () => void,
  variant: ClayMotionVariant = 'modal'
): gsap.core.Timeline {
  const spec = resolveClayMotionSpec(variant, prefersReducedMotion());
  const tl = gsap.timeline({
    defaults: { overwrite: 'auto' },
    onComplete,
  });

  if (overlayEl) {
    tl.to(
      overlayEl,
      {
        opacity: 0,
        duration: spec.close.overlayDuration,
        ease: spec.close.overlayEase,
      },
      0
    );
  }

  tl.to(
    panelEl,
    {
      scale: spec.close.toScale,
      opacity: 0,
      transformOrigin: spec.transformOrigin,
      duration: spec.close.duration,
      ease: spec.close.ease,
    },
    0
  );

  return tl;
}

export function playClayTabSwitch(panel: HTMLElement): gsap.core.Tween {
  if (prefersReducedMotion()) {
    return gsap.fromTo(
      panel,
      { opacity: 0 },
      { opacity: 1, duration: 0.12, ease: 'power1.out', clearProps: 'opacity' }
    );
  }

  return gsap.fromTo(
    panel,
    { opacity: 0, y: 12, scale: 0.96 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.32,
      ease: 'back.out(1.85)',
      clearProps: 'transform,opacity',
    }
  );
}
