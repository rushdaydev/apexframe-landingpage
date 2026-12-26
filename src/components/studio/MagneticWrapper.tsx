import { useEffect, useRef, type ReactNode } from 'react';
import { canUseFinePointerMotion, gsap } from '@/lib/gsap';
import { computeMagneticOffset } from '@/lib/motion';

interface MagneticWrapperProps {
  children: ReactNode;
  maxPullPx?: number;
  className?: string;
}

export function MagneticWrapper({
  children,
  maxPullPx = 7,
  className = 'inline-flex',
}: MagneticWrapperProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || !canUseFinePointerMotion()) return;

    quickXRef.current = gsap.quickTo(el, 'x', {
      duration: 0.34,
      ease: 'power3.out',
    });
    quickYRef.current = gsap.quickTo(el, 'y', {
      duration: 0.34,
      ease: 'power3.out',
    });

    return () => {
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform' });
      quickXRef.current = null;
      quickYRef.current = null;
    };
  }, []);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = wrapperRef.current;
    if (!el || !quickXRef.current || !quickYRef.current) return;
    const { x, y } = computeMagneticOffset(
      event.clientX,
      event.clientY,
      el.getBoundingClientRect(),
      maxPullPx
    );
    quickXRef.current(x);
    quickYRef.current(y);
  }

  function handlePointerLeave() {
    const el = wrapperRef.current;
    if (!el || !quickXRef.current || !quickYRef.current) return;
    gsap.to(el, {
      x: 0,
      y: 0,
      duration: 0.55,
      ease: 'elastic.out(1, 0.52)',
      overwrite: 'auto',
    });
  }

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={className}
    >
      {children}
    </div>
  );
}
