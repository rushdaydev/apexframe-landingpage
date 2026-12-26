import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  MOTION_PROFILES,
  MOTION_QUERIES,
  resolveMotionProfile,
  type MotionProfile,
} from '@/lib/motion';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, Flip, useGSAP);

export function createResponsiveMotion(
  setup: (profile: MotionProfile) => void
) {
  const mm = gsap.matchMedia();

  mm.add(MOTION_QUERIES, (context) => {
    const conditions = context.conditions ?? {};
    if (conditions.reduced) {
      return;
    }

    const profile = conditions.desktop
      ? MOTION_PROFILES.desktop
      : MOTION_PROFILES.mobile;

    if (!profile.enabled) {
      return;
    }

    setup(profile);
  });

  return mm;
}

export function canUseFinePointerMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const desktopWidth = window.matchMedia('(min-width: 768px)').matches;
  return !reduced && finePointer && desktopWidth;
}

export function smoothScrollToAnchor(targetSelector: string): void {
  if (typeof window === 'undefined') return;
  const target =
    targetSelector === '#top'
      ? 0
      : document.querySelector<HTMLElement>(targetSelector);

  if (target === null) return;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const profile = resolveMotionProfile({
    viewportWidth: window.innerWidth,
    prefersReducedMotion,
  });

  if (!profile.enabled || profile.scrollToDuration <= 0) {
    if (target === 0) {
      window.scrollTo(0, 0);
    } else {
      target.scrollIntoView({ behavior: 'auto' });
    }
    return;
  }

  gsap.to(window, {
    duration: profile.scrollToDuration,
    scrollTo: target === 0 ? { y: 0 } : { y: target, offsetY: 72 },
    ease: 'power3.inOut',
    overwrite: 'auto',
  });
}

export { gsap, Flip, ScrollToPlugin, ScrollTrigger, useGSAP };
