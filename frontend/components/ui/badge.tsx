import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-semibold w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1.5 [&>svg]:pointer-events-none transition-colors duration-[180ms]',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--bs-primary-soft)] text-[var(--bs-primary-strong)]',
        secondary:
          'border-transparent bg-[var(--bs-section-bg)] text-[var(--bs-text-secondary)]',
        destructive:
          'border-transparent bg-[var(--bs-danger-soft)] text-[var(--bs-danger)]',
        outline:
          'border-[var(--bs-border)] bg-[var(--bs-surface)] text-[var(--bs-text-secondary)]',
        success:
          'border-transparent bg-[var(--bs-success-soft)] text-[var(--bs-success)]',
        warning:
          'border-transparent bg-[var(--bs-warning-soft)] text-[var(--bs-warning)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'span'

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
