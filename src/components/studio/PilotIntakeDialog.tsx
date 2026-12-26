import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Copy, Layers, Plus, Volume2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { gsap } from '@/lib/gsap';
import {
  BRAND_COLOR_PRESETS,
  formatPilotIntakeMessage,
  validatePilotIntake,
  type VideoFormat,
  type VoicePreference,
} from '@/lib/intake';
import {
  ADDON_CATALOG,
  calculateQuote,
  getAddonPriceForCategory,
  toggleAddonId,
  type AddonId,
  type PackageId,
} from '@/lib/pricing';

interface PilotIntakeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageId: PackageId;
  initialAddons: AddonId[];
}

export function PilotIntakeDialog({
  open,
  onOpenChange,
  packageId,
  initialAddons,
}: PilotIntakeDialogProps) {
  const [scriptOrTopic, setScriptOrTopic] = useState('');
  const [format, setFormat] = useState<VideoFormat>('9:16');
  const [voicePreference, setVoicePreference] =
    useState<VoicePreference>('elevenlabs');
  const [brandColor, setBrandColor] = useState<string>(BRAND_COLOR_PRESETS[0]);
  const [selectedAddons, setSelectedAddons] = useState<AddonId[]>(initialAddons);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [colorError, setColorError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const modalBodyRef = useRef<HTMLFormElement | null>(null);

  const quote = calculateQuote(packageId, selectedAddons);

  useEffect(() => {
    if (open) {
      const nextQuote = calculateQuote(packageId, initialAddons);
      setFormat(nextQuote.packageOption.defaultFormat);
      setSelectedAddons(initialAddons);
      setCopied(false);
    }
  }, [open, packageId, initialAddons]);

  useEffect(() => {
    if (!open) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const rafId = requestAnimationFrame(() => {
      const container = modalBodyRef.current;
      if (!container) return;

      const items = container.querySelectorAll('[data-modal-stagger]');
      if (items.length === 0) return;

      gsap.fromTo(
        items,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.34,
          stagger: 0.045,
          delay: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    });

    return () => cancelAnimationFrame(rafId);
  }, [open]);

  const formattedMessage = formatPilotIntakeMessage({
    packageName: `${quote.packageOption.name} (${quote.formattedBasePrice})`,
    scriptOrTopic,
    format,
    voicePreference,
    brandColor,
    addons: quote.selectedAddons,
    estimatedTotal: quote.formattedTotal,
    turnaroundLabel: quote.turnaroundLabel,
  });

  async function copyToClipboard(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below when Clipboard API is restricted in sandboxed iframes
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const succeeded = document.execCommand('copy');
      document.body.removeChild(textarea);
      return succeeded;
    } catch {
      return false;
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validatePilotIntake({
      packageName: quote.packageOption.name,
      scriptOrTopic,
      format,
      voicePreference,
      brandColor,
    });

    setScriptError(validation.errors.scriptOrTopic ?? null);
    setColorError(validation.errors.brandColor ?? null);

    if (!validation.valid) {
      setCopied(false);
      return;
    }

    await copyToClipboard(formattedMessage);
    setCopied(true);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[860px] gap-0 p-0 sm:p-0">
        <form
          ref={modalBodyRef}
          onSubmit={handleSubmit}
          className="flex max-h-[90dvh] flex-col overflow-hidden"
          noValidate
        >
          <DialogHeader
            data-modal-stagger=""
            className="shrink-0 border-b border-border px-6 pb-4 pt-5 sm:px-7"
          >
            <div className="mb-1 flex flex-wrap items-center gap-2 pr-8">
              <Badge variant="amber">{quote.packageOption.name}</Badge>
              <Badge
                variant="outline"
                className="border-primary/40 font-display tabular-nums text-foreground"
              >
                <span>Est. {quote.formattedTotal}</span>
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
                <Clock className="size-3 text-primary" aria-hidden="true" />
                <span>{quote.turnaroundLabel}</span>
              </Badge>
            </div>
            <DialogTitle>Start Your 3D Video Brief</DialogTitle>
            <DialogDescription>
              Fill out these 4 fields, toggle any optional add-ons, and copy your formatted brief straight into a Reddit DM or email.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="min-h-0 flex-1">
            <div className="grid grid-cols-1 gap-5 px-6 py-4 sm:px-7 md:grid-cols-12 md:gap-6">
              <div className="space-y-3.5 md:col-span-7">
                <div data-modal-stagger="" className="space-y-1.5">
                  <label
                    htmlFor="intake-script"
                    className="block text-sm font-semibold text-foreground"
                  >
                    1. Script or Topic
                  </label>
                  <textarea
                    id="intake-script"
                    rows={3}
                    value={scriptOrTopic}
                    onChange={(e) => {
                      setScriptOrTopic(e.target.value);
                      if (scriptError) setScriptError(null);
                      if (copied) setCopied(false);
                    }}
                    placeholder="Paste your finished script or describe your topic (e.g., Why airplane windows have a tiny breather hole)..."
                    aria-invalid={Boolean(scriptError)}
                    aria-describedby={
                      scriptError ? 'intake-script-error' : undefined
                    }
                    className="no-native-scrollbar w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-200 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {scriptError ? (
                    <p
                      id="intake-script-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {scriptError}
                    </p>
                  ) : null}
                </div>

                <div
                  data-modal-stagger=""
                  className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
                >
                  <fieldset className="space-y-1.5">
                    <legend className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Layers
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      <span>2. Format</span>
                    </legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(['9:16', '16:9'] as const).map((option) => {
                        const active = format === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setFormat(option);
                              if (copied) setCopied(false);
                            }}
                            className={`min-h-10 cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[13px] ${
                              active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-muted-foreground hover:border-border-hover hover:text-foreground'
                            }`}
                          >
                            {option === '9:16' ? '9:16 Short' : '16:9 Long'}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-1.5">
                    <legend className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Volume2
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      <span>3. Voice Preference</span>
                    </legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'elevenlabs', label: 'ElevenLabs' },
                          { id: 'own-mp3', label: 'My Own MP3' },
                        ] as const
                      ).map((option) => {
                        const active = voicePreference === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setVoicePreference(option.id);
                              if (copied) setCopied(false);
                            }}
                            className={`min-h-10 cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[13px] ${
                              active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-muted-foreground hover:border-border-hover hover:text-foreground'
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                <div data-modal-stagger="" className="space-y-1.5">
                  <label
                    htmlFor="intake-brand-color"
                    className="block text-sm font-semibold text-foreground"
                  >
                    4. Brand / Caption Color
                  </label>
                  <input
                    id="intake-brand-color"
                    type="text"
                    value={brandColor}
                    onChange={(e) => {
                      setBrandColor(e.target.value);
                      if (colorError) setColorError(null);
                      if (copied) setCopied(false);
                    }}
                    placeholder="e.g., Warm Amber, Crisp White, or channel hex"
                    aria-invalid={Boolean(colorError)}
                    className="min-h-10 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-200 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {colorError ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {colorError}
                    </p>
                  ) : null}
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {BRAND_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setBrandColor(preset);
                          if (copied) setCopied(false);
                        }}
                        className={`min-h-9 cursor-pointer truncate rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          brandColor === preset
                            ? 'border-primary bg-primary/15 text-primary'
                            : 'border-border bg-secondary/70 text-muted-foreground hover:border-border-hover hover:text-foreground'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <fieldset data-modal-stagger="" className="space-y-1.5">
                  <legend className="text-sm font-semibold text-foreground">
                    Optional Add-Ons
                  </legend>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {ADDON_CATALOG.map((addon) => {
                      const price = getAddonPriceForCategory(
                        addon,
                        quote.packageOption.category
                      );
                      const unavailable = price === null;
                      const active =
                        !unavailable && selectedAddons.includes(addon.id);

                      return (
                        <button
                          key={addon.id}
                          type="button"
                          disabled={unavailable}
                          aria-pressed={active}
                          onClick={() => {
                            setSelectedAddons((prev) =>
                              toggleAddonId(prev, addon.id)
                            );
                            if (copied) setCopied(false);
                          }}
                          className={`flex min-h-10 items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            unavailable
                              ? 'cursor-not-allowed border-border/50 bg-background/40 text-muted-foreground/60'
                              : active
                                ? 'cursor-pointer border-primary bg-primary/15 text-primary'
                                : 'cursor-pointer border-border bg-background text-muted-foreground hover:border-border-hover hover:text-foreground'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1 truncate">
                            {active ? (
                              <Check className="size-3 shrink-0" aria-hidden="true" />
                            ) : (
                              <Plus className="size-3 shrink-0" aria-hidden="true" />
                            )}
                            <span className="truncate">{addon.shortLabel}</span>
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {unavailable ? 'Short' : `+$${price}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              <div
                data-modal-stagger=""
                className="flex flex-col space-y-2 md:col-span-5"
              >
                <Separator className="mb-2 md:hidden" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Ready-to-paste Reddit DM / Email Preview
                  </span>
                  {copied ? (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </span>
                  ) : null}
                </div>
                <ScrollArea className="h-56 rounded-xl border border-border bg-background md:h-full md:min-h-[300px]">
                  <pre className="whitespace-pre-wrap p-4 font-sans text-xs leading-relaxed text-foreground/90">
                    {formattedMessage}
                  </pre>
                </ScrollArea>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter
            data-modal-stagger=""
            className="shrink-0 border-t border-border px-6 py-4 sm:px-7"
          >
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button type="submit">
              {copied ? (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  <span>Copied for Reddit DM / Email</span>
                </>
              ) : (
                <>
                  <Copy className="size-4" aria-hidden="true" />
                  <span>Copy Formatted Message ({quote.formattedTotal})</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
