import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium tracking-normal whitespace-nowrap transition-colors duration-200',
  {
    variants: {
      variant: {
        default:
          'border-primary/40 bg-primary text-primary-foreground font-semibold',
        secondary:
          'border-border bg-secondary text-secondary-foreground',
        destructive:
          'border-destructive/40 bg-destructive text-destructive-foreground',
        outline:
          'border-border bg-card text-muted-foreground',
        amber:
          'border-primary/35 bg-primary/12 text-primary font-semibold',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
