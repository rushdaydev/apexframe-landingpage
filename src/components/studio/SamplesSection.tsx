import { useRef, useState } from 'react';
import { Box, ExternalLink, Film, Layers, Play, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CinemaVideoPlayer } from '@/components/studio/CinemaVideoPlayer';
import { DioramaViewport } from '@/components/studio/DioramaViewport';
import { TiltCard } from '@/components/studio/TiltCard';
import { STUDIO_IMAGES } from '@/data/studioAssets';
import { SAMPLES_CONTENT } from '@/data/studioContent';
import {
  createResponsiveMotion,
  Flip,
  gsap,
  ScrollTrigger,
  useGSAP,
} from '@/lib/gsap';

type SampleTabKey = 'showreel' | 'live3d' | 'short' | 'longform';

interface ResilientPreviewImageProps {
  src: string;
  alt: string;
  aspectClass: string;
  fallbackLabel: string;
}

function ResilientPreviewImage({
  src,
  alt,
  aspectClass,
  fallbackLabel,
}: ResilientPreviewImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-border bg-secondary ${aspectClass}`}
    >
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-secondary p-4 text-center">
          <Film className="size-7 text-primary" aria-hidden="true" />
          <span className="font-display text-sm font-semibold text-foreground">
            {fallbackLabel}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      )}
    </div>
  );
}

export function SamplesSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const tabStageRef = useRef<HTMLDivElement | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const hasInteractedRef = useRef(false);
  const [activeTab, setActiveTab] = useState<SampleTabKey>('showreel');
  const { tabs } = SAMPLES_CONTENT;

  useGSAP(
    () => {
      createResponsiveMotion((profile) => {
        gsap.from('[data-samples-reveal]', {
          y: profile.sectionY,
          opacity: 0,
          duration: profile.sectionDuration,
          stagger: 0.08,
          ease: profile.easePrimary,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: profile.scrollStart,
            once: true,
          },
        });
      });
    },
    { scope: sectionRef }
  );

  useGSAP(
    () => {
      if (!hasInteractedRef.current) {
        return;
      }

      createResponsiveMotion((profile) => {
        if (profile.enableFlipTabs && flipStateRef.current) {
          const nextIndicator = tabListRef.current?.querySelector(
            '[data-flip-id="samples-active-pill"]'
          );
          if (nextIndicator) {
            Flip.from(flipStateRef.current, {
              targets: nextIndicator,
              duration: 0.32,
              ease: 'power3.out',
              simple: true,
            });
          }
          flipStateRef.current = null;
        }

        const panelTargets = tabStageRef.current?.querySelectorAll(
          '[data-tab-panel]'
        );
        if (panelTargets && panelTargets.length > 0) {
          gsap.fromTo(
            panelTargets,
            { y: profile.tabY, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: profile.tabDuration,
              ease: profile.easeTab,
              clearProps: 'transform,opacity',
            }
          );
        }

        if (activeTab === 'longform') {
          const v4Cards = tabStageRef.current?.querySelectorAll('[data-v4-card]');
          if (v4Cards && v4Cards.length > 0) {
            gsap.fromTo(
              v4Cards,
              { y: Math.round(profile.cardY * 0.65), opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: profile.tabDuration + 0.08,
                stagger: profile.cardStagger,
                delay: 0.06,
                ease: profile.easePrimary,
                clearProps: 'transform,opacity',
              }
            );
          }
        }
      });

      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    },
    { scope: tabStageRef, dependencies: [activeTab] }
  );

  function handleTabChange(nextValue: string) {
    if (
      nextValue === 'showreel' ||
      nextValue === 'live3d' ||
      nextValue === 'short' ||
      nextValue === 'longform'
    ) {
      if (nextValue === activeTab) return;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReducedMotion) {
        const currentIndicator = tabListRef.current?.querySelector(
          '[data-flip-id="samples-active-pill"]'
        );
        if (currentIndicator) {
          flipStateRef.current = Flip.getState(currentIndicator);
        }
      }

      hasInteractedRef.current = true;
      setActiveTab(nextValue);
    }
  }

  return (
    <section
      id="samples"
      ref={sectionRef}
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <div data-samples-reveal="" className="max-w-2xl">
        <p className="text-sm font-semibold text-primary">Production Samples</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {SAMPLES_CONTENT.heading}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          {SAMPLES_CONTENT.subtitle}
        </p>
      </div>

      <div ref={tabStageRef} data-samples-reveal="">
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="mt-8"
        >
          <TabsList
            ref={tabListRef}
            aria-label="Video sample categories"
            className="relative isolate flex-wrap"
          >
            <TabsTrigger
              value={tabs.showreel.value}
              className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground"
            >
              {activeTab === tabs.showreel.value ? (
                <span
                  data-flip-id="samples-active-pill"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 rounded-lg bg-primary"
                />
              ) : null}
              <Play className="size-4" aria-hidden="true" />
              <span>{tabs.showreel.label}</span>
            </TabsTrigger>

            <TabsTrigger
              value={tabs.live3d.value}
              className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground"
            >
              {activeTab === tabs.live3d.value ? (
                <span
                  data-flip-id="samples-active-pill"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 rounded-lg bg-primary"
                />
              ) : null}
              <Box className="size-4" aria-hidden="true" />
              <span>{tabs.live3d.label}</span>
            </TabsTrigger>

            <TabsTrigger
              value={tabs.short.value}
              className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground"
            >
              {activeTab === tabs.short.value ? (
                <span
                  data-flip-id="samples-active-pill"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 rounded-lg bg-primary"
                />
              ) : null}
              <Layers className="size-4" aria-hidden="true" />
              <span>{tabs.short.label}</span>
            </TabsTrigger>

            <TabsTrigger
              value={tabs.longform.value}
              className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground"
            >
              {activeTab === tabs.longform.value ? (
                <span
                  data-flip-id="samples-active-pill"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 rounded-lg bg-primary"
                />
              ) : null}
              <Film className="size-4" aria-hidden="true" />
              <span>{tabs.longform.label}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value={tabs.showreel.value}>
            <div data-tab-panel="">
              <Card className="overflow-hidden border-border hover:border-border-hover">
                <CinemaVideoPlayer
                  embedUrl={tabs.showreel.embedUrl}
                  title={tabs.showreel.title}
                  posterSrc={STUDIO_IMAGES[tabs.showreel.posterKey]}
                  posterAlt={tabs.showreel.posterAlt}
                  durationLabel={tabs.showreel.durationLabel}
                  formatLabel={tabs.showreel.formatLabel}
                  aspectClass="aspect-video"
                />
                <CardContent className="space-y-3 p-6">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <h3 className="font-display text-xl font-bold text-foreground">
                      {tabs.showreel.label}
                    </h3>
                    <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                      {tabs.showreel.specs.map((spec) => (
                        <span
                          key={spec}
                          className="inline-flex items-center whitespace-nowrap rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-xs font-medium text-foreground/90"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {tabs.showreel.caption}
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value={tabs.live3d.value}>
            <div data-tab-panel="">
              <Card className="overflow-hidden border-border hover:border-border-hover">
                <DioramaViewport />
                <CardContent className="space-y-3 p-6">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <h3 className="font-display text-xl font-bold text-foreground">
                      {tabs.live3d.title}
                    </h3>
                    <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                      {tabs.live3d.specs.map((spec) => (
                        <span
                          key={spec}
                          className="inline-flex items-center whitespace-nowrap rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-xs font-medium text-foreground/90"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {tabs.live3d.caption}
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value={tabs.short.value}>
            <div data-tab-panel="">
              <Card className="border-border p-6 hover:border-border-hover sm:p-8">
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="flex justify-center lg:col-span-5">
                    <div className="w-full max-w-[300px] rounded-[2rem] border border-border-hover bg-background p-3 sm:max-w-[320px]">
                      <div className="overflow-hidden rounded-[1.35rem] border border-border bg-card">
                        <CinemaVideoPlayer
                          embedUrl={tabs.short.embedUrl}
                          title={tabs.short.title}
                          posterSrc={STUDIO_IMAGES[tabs.short.posterKey]}
                          posterAlt={tabs.short.posterAlt}
                          durationLabel={tabs.short.durationLabel}
                          formatLabel={tabs.short.formatLabel}
                          aspectClass="aspect-[9/16]"
                          compact
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 lg:col-span-7">
                    <p className="text-sm font-semibold text-primary">
                      Vertical Teaser Pipeline
                    </p>
                    <h3 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                      Old Honda 37s Dual-Format Short
                    </h3>
                    <p className="text-base leading-relaxed text-muted-foreground">
                      {tabs.short.caption}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                      {tabs.short.specs.map((spec) => (
                        <span
                          key={spec}
                          className="inline-flex items-center whitespace-nowrap rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-xs font-medium text-foreground/90"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value={tabs.longform.value}>
            <div data-tab-panel="" className="space-y-6">
              <TiltCard maxDeg={2.8}>
                <Card className="group overflow-hidden border-border p-6 hover:border-border-hover">
                  <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <ResilientPreviewImage
                        src={STUDIO_IMAGES[tabs.longform.featuredEpisode.imageKey]}
                        alt={tabs.longform.featuredEpisode.imageAlt}
                        aspectClass="aspect-video"
                        fallbackLabel={tabs.longform.featuredEpisode.title}
                      />
                    </div>
                    <div className="flex flex-col items-start gap-4 lg:col-span-5">
                      <Badge variant="amber">
                        {tabs.longform.featuredEpisode.badge}
                      </Badge>
                      <div className="space-y-2">
                        <h3 className="font-display text-2xl font-bold text-foreground">
                          {tabs.longform.featuredEpisode.title}
                        </h3>
                        <p className="text-xs font-medium text-muted-foreground">
                          16:9 YouTube Episode / {tabs.longform.featuredEpisode.runtime}
                        </p>
                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                          {tabs.longform.featuredEpisode.summary}
                        </p>
                      </div>
                      <Button variant="outline" asChild className="mt-1">
                        <a
                          href={tabs.longform.featuredEpisode.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>Open Episode on YouTube</span>
                          <ExternalLink className="size-4" aria-hidden="true" />
                        </a>
                      </Button>
                    </div>
                  </div>
                </Card>
              </TiltCard>

              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Sparkles className="size-4 text-primary" aria-hidden="true" />
                  <h3>{tabs.longform.upcomingHeading}</h3>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {tabs.longform.upcomingShorts.map((item) => (
                    <div key={item.id} data-v4-card="">
                      <TiltCard maxDeg={3.8}>
                        <Card className="group h-full overflow-hidden border-border p-5 hover:border-border-hover">
                          <ResilientPreviewImage
                            src={STUDIO_IMAGES[item.imageKey]}
                            alt={item.imageAlt}
                            aspectClass="aspect-[4/3]"
                            fallbackLabel={item.title}
                          />
                          <div className="mt-4 space-y-1.5">
                            <p className="text-xs font-medium text-muted-foreground">
                              {item.worldType} / {item.schedule}
                            </p>
                            <h4 className="font-display text-lg font-bold text-foreground">
                              {item.title}
                            </h4>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {item.note}
                            </p>
                          </div>
                        </Card>
                      </TiltCard>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
