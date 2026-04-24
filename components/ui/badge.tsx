import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-semibold w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1.5 [&>svg]:pointer-events-none transition-all duration-200',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-emerald-100 text-emerald-700 [a&]:hover:bg-emerald-200',
        secondary:
          'border-transparent bg-slate-100 text-slate-700 [a&]:hover:bg-slate-200',
        destructive:
          'border-transparent bg-red-100 text-red-700 [a&]:hover:bg-red-200',
        outline:
          'border-emerald-200 bg-white text-emerald-700 [a&]:hover:bg-emerald-50',
        success:
          'border-transparent bg-emerald-100 text-emerald-700',
        warning:
          'border-transparent bg-amber-100 text-amber-700',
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
