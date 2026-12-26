import { useRef, useState } from 'react';
import { ExternalLink, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  PROCESS_CONTENT,
  REVIEWS_CONTENT,
  STUDIO_CONTACT,
} from '@/data/studioContent';
import { createResponsiveMotion, gsap, useGSAP } from '@/lib/gsap';
import { resolveLitProcessNodes } from '@/lib/motion';

export function ProcessAndProofSection() {
  const processRef = useRef<HTMLElement | null>(null);
  const reviewsRef = useRef<HTMLElement | null>(null);
  const [litNodes, setLitNodes] = useState<boolean[]>([true, true, true]);

  useGSAP(
    () => {
      createResponsiveMotion((profile) => {
        const tl = gsap.timeline({
          defaults: { ease: profile.easePrimary },
          scrollTrigger: {
            trigger: processRef.current,
            start: profile.scrollStart,
            once: true,
          },
        });

        tl.from('[data-process-header]', {
          y: profile.sectionY,
          opacity: 0,
          duration: profile.sectionDuration,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-process-step]',
            {
              y: profile.cardY,
              opacity: 0,
              duration: profile.cardDuration,
              stagger: profile.cardStagger,
              clearProps: 'transform,opacity',
            },
            '-=0.22'
          )
          .from(
            '[data-process-callout]',
            {
              y: Math.round(profile.sectionY * 0.75),
              opacity: 0,
              duration: profile.sectionDuration * 0.9,
              clearProps: 'transform,opacity',
            },
            '-=0.18'
          );

        if (profile.drawProcessLine) {
          setLitNodes([false, false, false]);
          gsap.fromTo(
            '[data-process-line]',
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: 'none',
              transformOrigin: 'left center',
              scrollTrigger: {
                trigger: '[data-process-grid]',
                start: 'top 80%',
                end: 'center 46%',
                scrub: 0.4,
                onUpdate: (self) => {
                  const nextLit = resolveLitProcessNodes(self.progress);
                  setLitNodes((prev) =>
                    prev[0] === nextLit[0] &&
                    prev[1] === nextLit[1] &&
                    prev[2] === nextLit[2]
                      ? prev
                      : nextLit
                  );
                },
              },
            }
          );
        } else {
          setLitNodes([true, true, true]);
        }
      });
    },
    { scope: processRef }
  );

  useGSAP(
    () => {
      createResponsiveMotion((profile) => {
        const tl = gsap.timeline({
          defaults: { ease: profile.easePrimary },
          scrollTrigger: {
            trigger: reviewsRef.current,
            start: profile.scrollStart,
            once: true,
          },
        });

        tl.from('[data-reviews-header]', {
          y: profile.sectionY,
          opacity: 0,
          duration: profile.sectionDuration,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-reviews-notice]',
            {
              y: Math.round(profile.sectionY * 0.8),
              opacity: 0,
              duration: profile.sectionDuration * 0.9,
              clearProps: 'transform,opacity',
            },
            '-=0.26'
          )
          .from(
            '[data-reviews-slot]',
            {
              y: profile.cardY,
              opacity: 0,
              duration: profile.cardDuration,
              stagger: profile.cardStagger,
              clearProps: 'transform,opacity',
            },
            '-=0.24'
          );
      });
    },
    { scope: reviewsRef }
  );

  return (
    <>
      <section
        id="process"
        ref={processRef}
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div data-process-header="" className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">How It Works</p>
          <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {PROCESS_CONTENT.heading}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {PROCESS_CONTENT.subtitle}
          </p>
        </div>

        <div
          aria-hidden="true"
          className="relative mt-10 mb-5 hidden md:block"
        >
          <div className="h-px w-full bg-border" />
          <div
            data-process-line=""
            className="absolute inset-y-0 left-0 h-px w-full origin-left bg-primary"
          />
          <div className="pointer-events-none grid grid-cols-3 gap-6">
            {PROCESS_CONTENT.steps.map((step, idx) => {
              const isLit = litNodes[idx];
              return (
                <div key={step.number} className="relative -mt-[6px] pl-6">
                  <span
                    data-process-node={idx}
                    data-lit={isLit ? 'true' : 'false'}
                    className={`block size-3 rounded-full border transition-[background-color,border-color,transform] duration-300 ${
                      isLit
                        ? 'scale-110 border-primary bg-primary ring-4 ring-primary/25'
                        : 'scale-100 border-border-hover bg-background'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div
          data-process-grid=""
          className="mt-10 grid grid-cols-1 gap-6 md:mt-0 md:grid-cols-3"
        >
          {PROCESS_CONTENT.steps.map((step, idx) => {
            const isLit = litNodes[idx];
            return (
              <div key={step.number} data-process-step="" className="flex">
                <Card
                  className={`w-full bg-card transition-colors duration-300 ${
                    isLit
                      ? 'border-primary/45 hover:border-primary/70'
                      : 'border-border hover:border-border-hover'
                  }`}
                >
                  <CardHeader className="space-y-3">
                    <span className="font-display text-3xl font-extrabold text-primary tabular-nums">
                      {step.number}
                    </span>
                    <CardTitle className="text-xl">{step.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step.detail}
                    </p>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>

        <div data-process-callout="">
          <Card className="mt-6 border-border bg-card p-6 hover:border-border-hover sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <Sparkles className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-bold text-foreground">
                  {PROCESS_CONTENT.styleCallout.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {PROCESS_CONTENT.styleCallout.body}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section
        id="reviews"
        ref={reviewsRef}
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div
          data-reviews-header=""
          className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">
              {REVIEWS_CONTENT.launchTitle}
            </p>
            <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {REVIEWS_CONTENT.heading}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              {REVIEWS_CONTENT.subtitle}
            </p>
          </div>

          <Button
            variant="outline"
            asChild
            className="w-full shrink-0 sm:w-auto"
          >
            <a
              href={STUDIO_CONTACT.redditReviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{REVIEWS_CONTENT.ctaLabel}</span>
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </Button>
        </div>

        <div data-reviews-notice="">
          <Card className="mt-8 border-border bg-card p-6 hover:border-border-hover sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-primary">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </div>
              <p className="text-base leading-relaxed text-foreground/95">
                {REVIEWS_CONTENT.launchNotice}
              </p>
            </div>
          </Card>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {REVIEWS_CONTENT.slots.map((slot) => (
            <div key={slot.id} data-reviews-slot="" className="flex">
              <Card className="w-full border-border/80 bg-card/80 p-6 hover:border-border-hover">
                <p className="font-display text-sm font-bold text-foreground">
                  {slot.label}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {slot.detail}
                </p>
              </Card>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
