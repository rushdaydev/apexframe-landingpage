import { useRef } from 'react';
import { ArrowRight, Clock, Film, Layers, Play, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CinemaVideoPlayer } from '@/components/studio/CinemaVideoPlayer';
import { MagneticWrapper } from '@/components/studio/MagneticWrapper';
import { STUDIO_IMAGES } from '@/data/studioAssets';
import { HERO_CONTENT } from '@/data/studioContent';
import {
  createResponsiveMotion,
  gsap,
  smoothScrollToAnchor,
  useGSAP,
} from '@/lib/gsap';
import type { PackageId } from '@/lib/pricing';

interface HeroSectionProps {
  onOpenIntake: (packageId?: PackageId) => void;
}

const PROOF_ICON_MAP = {
  clock: Clock,
  layers: Layers,
  shield: ShieldCheck,
};

const HERO_HEADLINE_LINES = [
  'Stylized 3D Storytelling',
  'Videos Without AI Flicker.',
] as const;

export function HeroSection({ onOpenIntake }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      createResponsiveMotion((profile) => {
        const tl = gsap.timeline({
          defaults: {
            ease: profile.easePrimary,
          },
        });

        tl.from('[data-hero-badge]', {
          y: profile.heroItemY,
          opacity: 0,
          duration: profile.heroItemDuration * 0.8,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-hero-line]',
            {
              yPercent: 108,
              opacity: 0,
              duration: profile.heroItemDuration + 0.14,
              stagger: 0.1,
              ease: profile.easeClip,
              clearProps: 'transform,opacity',
            },
            '-=0.22'
          )
          .from(
            '[data-hero-stagger]',
            {
              y: profile.heroItemY,
              opacity: 0,
              duration: profile.heroItemDuration,
              stagger: profile.heroItemStagger,
              clearProps: 'transform,opacity',
            },
            '-=0.34'
          )
          .from(
            '[data-hero-showreel]',
            {
              y: profile.heroShowreelY,
              scale: profile.heroShowreelScale,
              opacity: 0,
              duration: profile.heroShowreelDuration,
              clearProps: 'transform,opacity',
            },
            '-=0.26'
          );

        if (profile.enableScrubbedDepth) {
          gsap.fromTo(
            '[data-hero-depth]',
            { scale: 0.985, y: 10 },
            {
              scale: 1,
              y: -12,
              ease: 'none',
              scrollTrigger: {
                trigger: '[data-hero-showreel]',
                start: 'top 78%',
                end: 'bottom 18%',
                scrub: 0.55,
              },
            }
          );
        }
      });
    },
    { scope: heroRef }
  );

  return (
    <section
      id="top"
      ref={heroRef}
      className="relative mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-12 lg:px-8 lg:pb-24 lg:pt-14"
    >
      <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
        <div data-hero-badge="">
          <Badge
            variant="outline"
            className="mb-5 border-border px-3 py-1.5 text-xs text-muted-foreground"
          >
            <Film className="size-3.5 text-primary" aria-hidden="true" />
            <span>{HERO_CONTENT.badge}</span>
          </Badge>
        </div>

        <h1 className="text-balance font-display text-[clamp(2.15rem,4.5vw,3.65rem)] font-extrabold leading-[1.08] tracking-[-0.02em] text-foreground">
          {HERO_HEADLINE_LINES.map((line, idx) => (
            <span
              key={line}
              className="block overflow-hidden pb-0.5"
            >
              <span data-hero-line="" className="block">
                {line}
                {idx === 0 ? ' ' : ''}
              </span>
            </span>
          ))}
        </h1>

        <p
          data-hero-stagger=""
          className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
        >
          {HERO_CONTENT.subcopy}
        </p>

        <div
          data-hero-stagger=""
          className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center"
        >
          <MagneticWrapper maxPullPx={7} className="w-full sm:w-auto">
            <Button
              size="lg"
              onClick={() => onOpenIntake('pilot')}
              className="w-full sm:w-auto"
            >
              <span>{HERO_CONTENT.primaryCta}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </MagneticWrapper>

          <Button
            variant="outline"
            size="lg"
            asChild
            className="w-full sm:w-auto"
          >
            <a
              href="#samples"
              onClick={(e) => {
                e.preventDefault();
                smoothScrollToAnchor('#samples');
              }}
            >
              <Play className="size-4 text-primary" aria-hidden="true" />
              <span>{HERO_CONTENT.secondaryCta}</span>
            </a>
          </Button>
        </div>

        <ul
          data-hero-stagger=""
          aria-label="Studio delivery guarantees"
          className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 border-y border-border/80 py-3 text-sm text-muted-foreground"
        >
          {HERO_CONTENT.proofItems.map((item) => {
            const Icon = PROOF_ICON_MAP[item.icon];
            return (
              <li
                key={item.id}
                className="inline-flex items-center gap-2 whitespace-nowrap font-medium text-foreground/90"
              >
                <Icon className="size-4 text-primary" aria-hidden="true" />
                <span>{item.label}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div data-hero-showreel="" className="mt-8 sm:mt-10">
        <div
          data-hero-depth=""
          className="overflow-hidden rounded-2xl border border-border bg-card transition-colors duration-200 hover:border-border-hover"
        >
          <CinemaVideoPlayer
            embedUrl={HERO_CONTENT.showreelEmbedUrl}
            title={HERO_CONTENT.showreelTitle}
            posterSrc={STUDIO_IMAGES[HERO_CONTENT.showreelPosterKey]}
            posterAlt={HERO_CONTENT.showreelPosterAlt}
            durationLabel={HERO_CONTENT.showreelDuration}
            formatLabel={HERO_CONTENT.showreelFormatLabel}
            aspectClass="aspect-video"
          />
        </div>
      </div>
    </section>
  );
}
