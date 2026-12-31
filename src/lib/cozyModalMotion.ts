import gsap from 'gsap';

export type ClayMotionVariant = 'modal' | 'drawer-desktop' | 'drawer-mobile';

export type ClayEntranceSpec = {
  reducedMotion: boolean;
  from: {
    opacity: number;
    x: number;
    y: number;
    scaleX: number;
    scaleY: number;
    rotation: number;
    transformOrigin: string;
  };
  duration: number;
  ease: string;
  stagger: number;
  itemDuration: number;
  itemEase: string;
};

export function resolveClayEntranceSpec(
  variant: ClayMotionVariant,
  reducedMotion: boolean
): ClayEntranceSpec {
  if (reducedMotion) {
    return {
      reducedMotion: true,
      from: {
        opacity: 0,
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        transformOrigin: '50% 50%',
      },
      duration: 0.14,
      ease: 'power1.out',
      stagger: 0,
      itemDuration: 0.12,
      itemEase: 'power1.out',
    };
  }

  if (variant === 'drawer-desktop') {
    return {
      reducedMotion: false,
      from: {
        opacity: 0,
        x: 34,
        y: 0,
        scaleX: 1.07,
        scaleY: 0.92,
        rotation: 1.1,
        transformOrigin: '100% 50%',
      },
      duration: 0.58,
      ease: 'elastic.out(1, 0.58)',
      stagger: 0.035,
      itemDuration: 0.3,
      itemEase: 'back.out(1.6)',
    };
  }

  if (variant === 'drawer-mobile') {
    return {
      reducedMotion: false,
      from: {
        opacity: 0,
        x: 0,
        y: 34,
        scaleX: 0.9,
        scaleY: 1.08,
        rotation: 0,
        transformOrigin: '50% 100%',
      },
      duration: 0.56,
      ease: 'elastic.out(1, 0.58)',
      stagger: 0.03,
      itemDuration: 0.28,
      itemEase: 'back.out(1.5)',
    };
  }

  return {
    reducedMotion: false,
    from: {
      opacity: 0,
      x: 0,
      y: 26,
      scaleX: 0.87,
      scaleY: 1.09,
      rotation: -1.4,
      transformOrigin: '50% 62%',
    },
    duration: 0.62,
    ease: 'elastic.out(1, 0.56)',
    stagger: 0.032,
    itemDuration: 0.34,
    itemEase: 'back.out(1.65)',
  };
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Plays a Squishy Clay / Jelly Bounce GSAP timeline on a modal or drawer shell
 * and micro-staggers any descendant marked with `[data-clay-item]`.
 */
export function playSquishyClayEntrance(
  container: HTMLElement,
  variant: ClayMotionVariant
): gsap.core.Timeline {
  const spec = resolveClayEntranceSpec(variant, prefersReducedMotion());
  const items = Array.from(
    container.querySelectorAll<HTMLElement>('[data-clay-item]')
  );

  const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });

  tl.fromTo(
    container,
    spec.from,
    {
      opacity: 1,
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      duration: spec.duration,
      ease: spec.ease,
      clearProps: 'transform',
    },
    0
  );

  if (items.length > 0 && !spec.reducedMotion) {
    tl.fromTo(
      items,
      { opacity: 0, y: 12, scale: 0.96 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: spec.itemDuration,
        ease: spec.itemEase,
        stagger: spec.stagger,
        clearProps: 'transform,opacity',
      },
      0.08
    );
  }

  return tl;
}

export function playClayTabSwitch(panel: HTMLElement): gsap.core.Tween {
  const reduced = prefersReducedMotion();
  if (reduced) {
    return gsap.fromTo(
      panel,
      { opacity: 0 },
      { opacity: 1, duration: 0.12, ease: 'power1.out', clearProps: 'opacity' }
    );
  }

  return gsap.fromTo(
    panel,
    { opacity: 0, y: 10, scale: 0.985 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.3,
      ease: 'back.out(1.7)',
      clearProps: 'transform,opacity',
    }
  );
}
