import { useRef, useState } from 'react';
import { ArrowRight, Calculator, Check, Clock, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { MagneticWrapper } from '@/components/studio/MagneticWrapper';
import { TiltCard } from '@/components/studio/TiltCard';
import { PRICING_CONTENT } from '@/data/studioContent';
import { createResponsiveMotion, gsap, useGSAP } from '@/lib/gsap';
import {
  ADDON_CATALOG,
  PACKAGE_CATALOG,
  PACKAGE_ORDER,
  calculateQuote,
  getAddonPriceForCategory,
  toggleAddonId,
  type AddonId,
  type PackageId,
} from '@/lib/pricing';

interface PricingSectionProps {
  onOpenIntake: (packageId?: PackageId, addons?: AddonId[]) => void;
}

export function PricingSection({ onOpenIntake }: PricingSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [monthlyVariant, setMonthlyVariant] = useState<'monthly-8' | 'monthly-15'>(
    'monthly-8'
  );
  const [bundleVariant, setBundleVariant] = useState<'bundle-1' | 'bundle-4'>(
    'bundle-1'
  );
  const [selectedPackageId, setSelectedPackageId] = useState<PackageId>('pilot');
  const [selectedAddons, setSelectedAddons] = useState<AddonId[]>([]);

  const quote = calculateQuote(selectedPackageId, selectedAddons);

  useGSAP(
    () => {
      createResponsiveMotion((profile) => {
        const tl = gsap.timeline({
          defaults: { ease: profile.easePrimary },
          scrollTrigger: {
            trigger: sectionRef.current,
            start: profile.scrollStart,
            once: true,
          },
        });

        tl.from('[data-pricing-header]', {
          y: profile.sectionY,
          opacity: 0,
          duration: profile.sectionDuration,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-pricing-card]',
            {
              y: profile.cardY,
              opacity: 0,
              duration: profile.cardDuration,
              stagger: profile.cardStagger,
              clearProps: 'transform,opacity',
            },
            '-=0.28'
          )
          .from(
            '[data-pricing-addons]',
            {
              y: Math.round(profile.sectionY * 0.7),
              opacity: 0,
              duration: profile.sectionDuration * 0.85,
              clearProps: 'transform,opacity',
            },
            '-=0.2'
          );
      });
    },
    { scope: sectionRef }
  );

  function getTierPackageId(tierId: 'pilot' | 'monthly' | 'bundle'): PackageId {
    if (tierId === 'monthly') return monthlyVariant;
    if (tierId === 'bundle') return bundleVariant;
    return 'pilot';
  }

  function handleSelectPackage(pkgId: PackageId) {
    setSelectedPackageId(pkgId);
    if (pkgId === 'monthly-8' || pkgId === 'monthly-15') {
      setMonthlyVariant(pkgId);
    }
    if (pkgId === 'bundle-1' || pkgId === 'bundle-4') {
      setBundleVariant(pkgId);
    }
  }

  return (
    <section
      id="pricing"
      ref={sectionRef}
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <div data-pricing-header="" className="max-w-3xl">
        <p className="text-sm font-semibold text-primary">Transparent Rates</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {PRICING_CONTENT.heading}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          {PRICING_CONTENT.intro}
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {PRICING_CONTENT.tiers.map((tier) => {
          const tierPackageId = getTierPackageId(tier.id);
          const pkg = PACKAGE_CATALOG[tierPackageId];
          const isSelectedForQuote = selectedPackageId === tierPackageId;

          return (
            <div key={tier.id} data-pricing-card="" className="flex">
              <TiltCard maxDeg={4} className="flex h-full w-full">
                <Card
                  className={
                    tier.highlighted || isSelectedForQuote
                      ? 'flex w-full flex-col border-primary bg-card hover:border-primary'
                      : 'flex w-full flex-col border-border bg-card hover:border-border-hover'
                  }
                >
                  <CardHeader className="space-y-4">
                    <div className="flex min-h-7 items-center justify-between gap-2">
                      <CardTitle className="text-xl">{tier.name}</CardTitle>
                      {tier.badge ? (
                        <Badge variant="amber">{tier.badge}</Badge>
                      ) : isSelectedForQuote ? (
                        <Badge variant="outline" className="border-primary/60 text-primary">
                          In Quote
                        </Badge>
                      ) : null}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-4xl font-extrabold tracking-tight text-foreground tabular-nums">
                          {pkg.basePrice === 69
                            ? '$69'
                            : `$${pkg.basePrice.toLocaleString('en-US')}${pkg.billingSuffix}`}
                        </span>
                        <span className="text-sm font-medium text-muted-foreground">
                          ({pkg.unitLabel})
                        </span>
                      </div>

                      {tier.id === 'monthly' ? (
                        <div
                          role="group"
                          aria-label="Monthly Shorts volume"
                          className="inline-flex rounded-lg border border-border bg-background p-1"
                        >
                          <button
                            type="button"
                            aria-pressed={monthlyVariant === 'monthly-8'}
                            onClick={() => handleSelectPackage('monthly-8')}
                            className={`min-h-8 cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              monthlyVariant === 'monthly-8'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            8 Shorts
                          </button>
                          <button
                            type="button"
                            aria-pressed={monthlyVariant === 'monthly-15'}
                            onClick={() => handleSelectPackage('monthly-15')}
                            className={`min-h-8 cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              monthlyVariant === 'monthly-15'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            15 Shorts
                          </button>
                        </div>
                      ) : tier.id === 'bundle' ? (
                        <div
                          role="group"
                          aria-label="Dual-Format Bundle volume"
                          className="inline-flex rounded-lg border border-border bg-background p-1"
                        >
                          <button
                            type="button"
                            aria-pressed={bundleVariant === 'bundle-1'}
                            onClick={() => handleSelectPackage('bundle-1')}
                            className={`min-h-8 cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              bundleVariant === 'bundle-1'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            1 Pack
                          </button>
                          <button
                            type="button"
                            aria-pressed={bundleVariant === 'bundle-4'}
                            onClick={() => handleSelectPackage('bundle-4')}
                            className={`min-h-8 cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              bundleVariant === 'bundle-4'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            4 Packs / mo
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Single project test order
                        </p>
                      )}
                    </div>

                    <CardDescription>{tier.description}</CardDescription>
                  </CardHeader>

                  <CardContent className="flex-1">
                    <Separator className="mb-5" />
                    <ul className="space-y-3 text-sm text-foreground/90">
                      {tier.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5">
                          <Check
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="leading-snug">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>

                  <CardFooter className="pt-2">
                    {tier.highlighted ? (
                      <MagneticWrapper maxPullPx={6} className="w-full">
                        <Button
                          variant="default"
                          className="w-full"
                          onClick={() => {
                            handleSelectPackage(tierPackageId);
                            onOpenIntake(tierPackageId, selectedAddons);
                          }}
                        >
                          <span>{tier.ctaLabel}</span>
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Button>
                      </MagneticWrapper>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          handleSelectPackage(tierPackageId);
                          onOpenIntake(tierPackageId, selectedAddons);
                        }}
                      >
                        <span>{tier.ctaLabel}</span>
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              </TiltCard>
            </div>
          );
        })}
      </div>

      <div data-pricing-addons="">
        <Card className="mt-8 border-border bg-card p-5 hover:border-border-hover sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 font-display text-sm font-bold text-primary">
                <Calculator className="size-4" aria-hidden="true" />
                <span>Interactive Add-Ons & Live Quote</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Pick a base package and toggle add-ons to calculate your exact total before opening the brief.
              </p>
            </div>

            <div
              role="group"
              aria-label="Select package for quote calculator"
              className="flex flex-wrap items-center gap-1.5"
            >
              {PACKAGE_ORDER.map((pkgId) => {
                const option = PACKAGE_CATALOG[pkgId];
                const active = selectedPackageId === pkgId;
                return (
                  <button
                    key={pkgId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectPackage(pkgId)}
                    className={`min-h-9 cursor-pointer whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:border-border-hover hover:text-foreground'
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {ADDON_CATALOG.map((addon) => {
              const priceForPkg = getAddonPriceForCategory(
                addon,
                quote.packageOption.category
              );
              const unavailable = priceForPkg === null;
              const isChecked =
                !unavailable && selectedAddons.includes(addon.id);

              return (
                <button
                  key={addon.id}
                  type="button"
                  disabled={unavailable}
                  aria-pressed={isChecked}
                  onClick={() =>
                    setSelectedAddons((prev) => toggleAddonId(prev, addon.id))
                  }
                  className={`flex min-h-[88px] flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    unavailable
                      ? 'cursor-not-allowed border-border/60 bg-background/40 opacity-55'
                      : isChecked
                        ? 'cursor-pointer border-primary bg-primary/10'
                        : 'cursor-pointer border-border bg-background hover:border-border-hover'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <span className="font-display text-sm font-bold text-foreground">
                      {addon.label}
                    </span>
                    <span
                      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-colors ${
                        isChecked
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground'
                      }`}
                      aria-hidden="true"
                    >
                      {isChecked ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Plus className="size-3.5" />
                      )}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">
                      {unavailable ? 'Available on Short packages only' : addon.detail}
                    </span>
                    <span
                      className={`shrink-0 font-display font-bold tabular-nums ${
                        isChecked ? 'text-primary' : 'text-foreground'
                      }`}
                    >
                      {unavailable ? 'Shorts only' : `+$${priceForPkg}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <Separator className="my-5" />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Estimated Total
                </span>
                <span
                  data-testid="live-quote-total"
                  className="font-display text-3xl font-extrabold tracking-tight text-primary tabular-nums"
                >
                  {quote.formattedTotal}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/90">
                  <Clock className="size-3.5 text-primary" aria-hidden="true" />
                  <span>{quote.turnaroundLabel}</span>
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {quote.packageOption.name} ({quote.formattedBasePrice})
                {quote.selectedAddons.length > 0
                  ? ` + ${quote.selectedAddons
                      .map((item) => `${item.label} (+$${item.price})`)
                      .join(', ')}`
                  : ' with no add-ons selected'}
              </p>
            </div>

            <MagneticWrapper maxPullPx={5} className="w-full sm:w-auto">
              <Button
                size="default"
                className="w-full sm:w-auto"
                onClick={() => onOpenIntake(selectedPackageId, selectedAddons)}
              >
                <span>Book Selected Quote ({quote.formattedTotal})</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </MagneticWrapper>
          </div>
        </Card>
      </div>
    </section>
  );
}
