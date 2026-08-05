'use client'

import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { CheckIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer size-[18px] shrink-0 rounded-[5px] border border-[var(--bs-border-strong)] bg-[var(--bs-surface)] shadow-[var(--bs-shadow-xs)] transition-[background,border-color,box-shadow] outline-none',
        'data-[state=checked]:border-[var(--bs-primary)] data-[state=checked]:bg-[var(--bs-primary)] data-[state=checked]:text-white',
        'focus-visible:border-[var(--bs-primary)] focus-visible:ring-2 focus-visible:ring-[var(--bs-primary)]/35 focus-visible:ring-offset-2',
        'aria-invalid:border-[var(--bs-danger)] aria-invalid:ring-2 aria-invalid:ring-[var(--bs-danger)]/25',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current transition-none"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
