import { Box, Gift, Layers, Sparkles } from 'lucide-react';
import type { ModalId } from '@/types/universe.types';

type QuickDockProps = {
  labOpen: boolean;
  activeModal: ModalId | null;
  onOpenModal: (modal: ModalId) => void;
  onToggleLab: () => void;
};

export function QuickDock({
  labOpen,
  activeModal,
  onOpenModal,
  onToggleLab,
}: QuickDockProps) {
  return (
    <nav
      aria-label="Cozy Universe quick navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-2.5 pb-3.5 sm:px-4 sm:pb-5"
    >
      <div className="pointer-events-auto cozy-hud-pill flex max-w-full items-center gap-0.5 rounded-2xl p-1 sm:gap-1.5 sm:p-1.5">
        <button
          type="button"
          onClick={() => onOpenModal('packs')}
          aria-pressed={activeModal === 'packs'}
          className={`cozy-tactile-btn inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-1.5 sm:px-3.5 sm:text-sm ${
            activeModal === 'packs'
              ? 'bg-accent text-accent-foreground'
              : 'text-foreground hover:bg-muted'
          }`}
        >
          <Box className="size-3.5 shrink-0 text-primary sm:size-4" aria-hidden="true" />
          <span>Packs</span>
        </button>

        <button
          type="button"
          onClick={onToggleLab}
          aria-pressed={labOpen}
          className={`cozy-tactile-btn inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-1.5 sm:px-3.5 sm:text-sm ${
            labOpen
              ? 'bg-accent text-accent-foreground'
              : 'text-foreground hover:bg-muted'
          }`}
        >
          <Sparkles className="size-3.5 shrink-0 text-primary sm:size-4" aria-hidden="true" />
          <span>Try Rig</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenModal('cast')}
          aria-pressed={activeModal === 'cast'}
          className={`cozy-tactile-btn inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-1.5 sm:px-3.5 sm:text-sm ${
            activeModal === 'cast'
              ? 'bg-accent text-accent-foreground'
              : 'text-foreground hover:bg-muted'
          }`}
        >
          <Layers className="size-3.5 shrink-0 text-primary sm:size-4" aria-hidden="true" />
          <span>Specs</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenModal('free-raka')}
          className="cozy-tactile-btn inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-primary px-2.5 py-2 text-xs font-extrabold text-primary-foreground shadow-sm hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-1.5 sm:px-4 sm:text-sm"
        >
          <Gift className="size-3.5 shrink-0 sm:size-4" aria-hidden="true" />
          <span>Free Samples</span>
        </button>
      </div>
    </nav>
  );
}
