import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-semibold transition-[background,color,box-shadow,border-color] duration-[180ms] ease-out disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-[18px] shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--bs-primary)]/35 focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          'bs-btn-premium bs-press text-white active:brightness-95',
        destructive:
          'bg-[var(--bs-danger)] text-white hover:bg-[#a83242] shadow-[var(--bs-depth-1)]',
        outline:
          'border border-[var(--bs-border-strong)] bg-[var(--bs-surface)] text-[var(--bs-text)] shadow-[var(--bs-depth-1)] hover:bg-[var(--bs-surface-soft)] hover:border-[var(--bs-primary)]/35',
        secondary:
          'border border-[var(--bs-border)] bg-[var(--bs-surface)] text-[var(--bs-text-secondary)] shadow-[var(--bs-depth-1)] hover:bg-[var(--bs-section-bg)]',
        ghost:
          'text-[var(--bs-text-secondary)] hover:bg-[rgba(30,99,233,0.08)] hover:text-[var(--bs-primary-strong)]',
        link: 'text-[var(--bs-primary)] underline-offset-4 hover:underline hover:text-[var(--bs-primary-strong)]',
        premium:
          'bs-btn-premium bs-shine bs-press text-white',
      },
      size: {
        default: 'h-11 px-4 py-2 has-[>svg]:px-3 sm:h-10',
        sm: 'h-9 rounded-[8px] gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-11 rounded-[10px] px-6 has-[>svg]:px-4',
        icon: 'size-10',
        'icon-sm': 'size-9',
        'icon-lg': 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
