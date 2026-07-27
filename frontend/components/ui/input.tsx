import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-[var(--bs-text)] placeholder:text-[var(--bs-text-muted)] selection:bg-[var(--bs-primary-soft)] selection:text-[var(--bs-primary-strong)] h-11 w-full min-w-0 rounded-[10px] border border-[var(--bs-border-strong)] bg-[var(--bs-surface)] px-3.5 py-2 text-sm text-[var(--bs-text)] shadow-[var(--bs-shadow-small)] transition-[border-color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[var(--bs-surface-soft)]',
        'focus-visible:border-[var(--bs-primary)] focus-visible:ring-2 focus-visible:ring-[var(--bs-primary)]/25',
        'aria-invalid:ring-[var(--bs-danger)]/20 aria-invalid:border-[var(--bs-danger)]',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
