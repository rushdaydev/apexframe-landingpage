import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, ExternalLink, Mail } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { MagneticWrapper } from '@/components/studio/MagneticWrapper';
import {
  CLIMAX_CTA_CONTENT,
  FAQ_ITEMS,
  STUDIO_CONTACT,
} from '@/data/studioContent';
import { createResponsiveMotion, gsap, useGSAP } from '@/lib/gsap';
import type { PackageId } from '@/lib/pricing';

interface FaqAndFooterSectionProps {
  onOpenIntake: (packageId?: PackageId) => void;
}

export function FaqAndFooterSection({ onOpenIntake }: FaqAndFooterSectionProps) {
  const faqRef = useRef<HTMLElement | null>(null);
  const ctaRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopyEmail() {
    const email = STUDIO_CONTACT.email;
    let copied = false;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(email);
        copied = true;
      }
    } catch {
      // Fallback below when Clipboard API is restricted in sandboxed iframes
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = email;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    setEmailCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setEmailCopied(false);
    }, 2200);
  }

  useGSAP(
    () => {
      createResponsiveMotion((profile) => {
        gsap.from('[data-faq-reveal]', {
          y: profile.sectionY,
          opacity: 0,
          duration: profile.sectionDuration,
          stagger: 0.1,
          ease: profile.easePrimary,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: faqRef.current,
            start: profile.scrollStart,
            once: true,
          },
        });
      });
    },
    { scope: faqRef }
  );

  useGSAP(
    () => {
      createResponsiveMotion((profile) => {
        gsap.from('[data-cta-card]', {
          y: profile.cardY,
          scale: 0.99,
          opacity: 0,
          duration: profile.sectionDuration + 0.06,
          ease: profile.easePrimary,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: ctaRef.current,
            start: profile.scrollStart,
            once: true,
          },
        });
      });
    },
    { scope: ctaRef }
  );

  return (
    <>
      <section
        id="faq"
        ref={faqRef}
        className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div data-faq-reveal="" className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Clear Terms</p>
          <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            FAQ & Revision Rules
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Direct answers on revision boundaries, audio tracks, PayPal Goods & Services billing, and channel privacy.
          </p>
        </div>

        <div data-faq-reveal="">
          <Card className="mt-8 border-border bg-card px-5 py-2 hover:border-border-hover sm:px-7">
            <Accordion type="single" collapsible defaultValue={FAQ_ITEMS[0].id}>
              {FAQ_ITEMS.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent>{item.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </div>
      </section>

      <section
        ref={ctaRef}
        className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8"
      >
        <div data-cta-card="">
          <Card className="border-primary/40 bg-card px-6 py-12 text-center sm:px-10 sm:py-16">
            <div className="mx-auto max-w-3xl">
              <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                {CLIMAX_CTA_CONTENT.headline}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {CLIMAX_CTA_CONTENT.subcopy}
              </p>

              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <MagneticWrapper maxPullPx={7} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={() => onOpenIntake('pilot')}
                  >
                    <span>{CLIMAX_CTA_CONTENT.intakeButton}</span>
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
                    href={STUDIO_CONTACT.redditProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>{CLIMAX_CTA_CONTENT.redditButton}</span>
                    <ExternalLink className="size-4" aria-hidden="true" />
                  </a>
                </Button>

                <div className="inline-flex w-full items-stretch overflow-hidden rounded-lg border border-border bg-transparent transition-colors duration-200 hover:border-border-hover sm:w-auto">
                  <a
                    href={STUDIO_CONTACT.mailtoUrl}
                    className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-5 py-3 text-base font-medium text-foreground transition-colors duration-200 hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <Mail className="size-4 text-primary" aria-hidden="true" />
                    <span>{CLIMAX_CTA_CONTENT.emailButton}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label={`Copy email address ${STUDIO_CONTACT.email}`}
                    className={`inline-flex min-h-12 min-w-12 shrink-0 cursor-pointer items-center justify-center gap-1.5 border-l border-border px-3.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                      emailCopied
                        ? 'bg-primary/15 text-primary'
                        : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                    }`}
                  >
                    {emailCopied ? (
                      <>
                        <Check className="size-4" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-4" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6 lg:px-8">
        <Separator className="mb-8" />
        <div className="flex flex-col items-start justify-between gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <p>{CLIMAX_CTA_CONTENT.footerCopyright}</p>
          <p className="font-medium text-foreground/80">
            {CLIMAX_CTA_CONTENT.footerStack}
          </p>
        </div>
      </footer>
    </>
  );
}
