import { useEffect, useRef, type ReactNode } from 'react';
import { canUseFinePointerMotion, gsap } from '@/lib/gsap';
import { computeCardTilt } from '@/lib/motion';

interface TiltCardProps {
  children: ReactNode;
  maxDeg?: number;
  className?: string;
}

export function TiltCard({
  children,
  maxDeg = 4,
  className = 'h-full w-full',
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const quickRotateXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickRotateYRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !canUseFinePointerMotion()) return;

    gsap.set(el, { transformPerspective: 1000, transformStyle: 'preserve-3d' });

    quickRotateXRef.current = gsap.quickTo(el, 'rotationX', {
      duration: 0.36,
      ease: 'power3.out',
    });
    quickRotateYRef.current = gsap.quickTo(el, 'rotationY', {
      duration: 0.36,
      ease: 'power3.out',
    });

    return () => {
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform,transformPerspective,transformStyle' });
      quickRotateXRef.current = null;
      quickRotateYRef.current = null;
    };
  }, []);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el || !quickRotateXRef.current || !quickRotateYRef.current) return;

    const { rotateX, rotateY } = computeCardTilt(
      event.clientX,
      event.clientY,
      el.getBoundingClientRect(),
      maxDeg
    );
    quickRotateXRef.current(rotateX);
    quickRotateYRef.current(rotateY);
  }

  function handlePointerLeave() {
    const el = cardRef.current;
    if (!el || !quickRotateXRef.current || !quickRotateYRef.current) return;
    gsap.to(el, {
      rotationX: 0,
      rotationY: 0,
      duration: 0.5,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={className}
    >
      {children}
    </div>
  );
}
