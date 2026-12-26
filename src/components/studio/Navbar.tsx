import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MagneticWrapper } from '@/components/studio/MagneticWrapper';
import { STUDIO_CONTACT } from '@/data/studioContent';
import { ScrollTrigger, smoothScrollToAnchor } from '@/lib/gsap';
import type { PackageId } from '@/lib/pricing';

interface NavbarProps {
  onOpenIntake: (packageId?: PackageId) => void;
}

type NavSectionId = 'samples' | 'pricing' | 'faq';

const NAV_LINKS: Array<{ id: NavSectionId; href: string; label: string }> = [
  { id: 'samples', href: '#samples', label: 'Samples' },
  { id: 'pricing', href: '#pricing', label: 'Pricing' },
  { id: 'faq', href: '#faq', label: 'FAQ' },
];

export function Navbar({ onOpenIntake }: NavbarProps) {
  const [activeSection, setActiveSection] = useState<NavSectionId | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const triggers = NAV_LINKS.map((item) => {
      const element = document.querySelector<HTMLElement>(item.href);
      if (!element) return null;

      return ScrollTrigger.create({
        trigger: element,
        start: 'top 45%',
        end: 'bottom 35%',
        onEnter: () => setActiveSection(item.id),
        onEnterBack: () => setActiveSection(item.id),
        onLeave: () =>
          setActiveSection((prev) => (prev === item.id ? null : prev)),
        onLeaveBack: () =>
          setActiveSection((prev) => (prev === item.id ? null : prev)),
      });
    }).filter((t): t is ScrollTrigger => t !== null);

    function handleScroll() {
      setScrolled(window.scrollY > 24);
    }

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      triggers.forEach((trigger) => trigger.kill());
    };
  }, []);

  function handleAnchorClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) {
    event.preventDefault();
    smoothScrollToAnchor(href);
  }

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color] duration-200 ${
        scrolled
          ? 'border-border-hover/80 bg-background/95'
          : 'border-border bg-background/85'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => handleAnchorClick(e, '#top')}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-foreground transition-colors duration-200 hover:text-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span>{STUDIO_CONTACT.brandName}</span>
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-primary"
          />
        </a>

        <div className="flex items-center gap-5 sm:gap-8">
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className={`relative cursor-pointer whitespace-nowrap py-2 transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                    isActive ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  <span>{link.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0.5 h-0.5 origin-left rounded-full bg-primary transition-transform duration-200 ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <MagneticWrapper maxPullPx={6} className="inline-flex shrink-0">
            <Button
              size="sm"
              onClick={() => onOpenIntake('pilot')}
              className="shrink-0"
            >
              <span>Book $69 Pilot</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </MagneticWrapper>
        </div>
      </div>
    </header>
  );
}
