import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { playClayModalClose, playClayModalOpen } from '@/lib/cozyModalMotion';

type DialogMotionContextValue = {
  targetOpen: boolean;
  finishClose: () => void;
};

const DialogMotionContext = React.createContext<DialogMotionContextValue>({
  targetOpen: true,
  finishClose: () => {},
});

type DialogProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root>;

function Dialog({ open, onOpenChange, children, ...props }: DialogProps) {
  const isControlled = typeof open === 'boolean';
  const [rendered, setRendered] = React.useState(Boolean(open));

  React.useEffect(() => {
    if (!isControlled) return;
    if (open) {
      setRendered(true);
    }
  }, [open, isControlled]);

  const finishClose = React.useCallback(() => {
    setRendered(false);
  }, []);

  const rootOpen = isControlled ? Boolean(open) || rendered : open;
  const targetOpen = isControlled ? Boolean(open) : true;

  const contextValue = React.useMemo(
    () => ({ targetOpen, finishClose }),
    [targetOpen, finishClose]
  );

  return (
    <DialogMotionContext.Provider value={contextValue}>
      <DialogPrimitive.Root
        open={rootOpen}
        onOpenChange={onOpenChange}
        {...props}
      >
        {children}
      </DialogPrimitive.Root>
    </DialogMotionContext.Provider>
  );
}

const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-background/75 backdrop-blur-[5px]',
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

type DialogAnimatedShellProps = {
  overlayRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
};

/**
 * Mounted inside Radix DialogPrimitive.Content so `shellRef.current` is guaranteed
 * to exist in the DOM on the very first layout effect commit (before first paint).
 */
function DialogAnimatedShell({
  overlayRef,
  children,
}: DialogAnimatedShellProps) {
  const { targetOpen, finishClose } = React.useContext(DialogMotionContext);
  const shellRef = React.useRef<HTMLDivElement | null>(null);
  const activeTimelineRef = React.useRef<gsap.core.Timeline | null>(null);

  React.useLayoutEffect(() => {
    const panelEl = shellRef.current;
    if (!panelEl) return;

    activeTimelineRef.current?.kill();

    if (targetOpen) {
      activeTimelineRef.current = playClayModalOpen(
        panelEl,
        overlayRef.current,
        'modal'
      );
    } else {
      activeTimelineRef.current = playClayModalClose(
        panelEl,
        overlayRef.current,
        finishClose,
        'modal'
      );
    }

    return () => {
      activeTimelineRef.current?.kill();
    };
  }, [targetOpen, finishClose, overlayRef]);

  return (
    <div
      ref={shellRef}
      className="relative flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-3xl border-2 border-border bg-card text-card-foreground shadow-2xl will-change-transform"
    >
      {children}
      <DialogPrimitive.Close
        aria-label="Close dialog"
        className="absolute right-4 top-4 z-20 inline-flex size-9 -rotate-6 cursor-pointer items-center justify-center rounded-xl border border-border/80 bg-card/95 text-muted-foreground shadow-xs transition-[transform,background-color,border-color,color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-90 hover:scale-115 hover:border-border-hover hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        <X className="size-4" aria-hidden="true" />
      </DialogPrimitive.Close>
    </div>
  );
}

const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  const { targetOpen } = React.useContext(DialogMotionContext);
  const overlayRef = React.useRef<HTMLDivElement | null>(null);

  return (
    <DialogPortal>
      <DialogOverlay ref={overlayRef} />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 bg-transparent p-0 focus-visible:outline-none',
          !targetOpen && 'pointer-events-none',
          className
        )}
        {...props}
      >
        <DialogAnimatedShell overlayRef={overlayRef}>
          {children}
        </DialogAnimatedShell>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex flex-col space-y-1.5 text-left', className)}
    {...props}
  />
);
DialogHeader.displayName = 'DialogHeader';

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'flex flex-col-reverse gap-3 sm:flex-row sm:justify-end',
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = 'DialogFooter';

const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      'font-display text-xl font-bold leading-tight tracking-tight text-foreground sm:text-2xl',
      className
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm leading-relaxed text-muted-foreground', className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
