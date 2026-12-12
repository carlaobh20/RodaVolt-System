import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';

const badgeVariants = cva(
  'inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-brand-600 text-white',
        secondary: 'border-transparent bg-[#EDF5FF] text-[#35527A]',
        success: 'border-transparent bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
        warning: 'border-transparent bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80',
        info: 'border-transparent bg-[#E6F1FF] text-brand-800 ring-1 ring-inset ring-[#C5DFFF]',
        destructive: 'border-transparent bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/80',
        outline: 'border-[#D3E4FF] bg-white text-[#35527A]',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
