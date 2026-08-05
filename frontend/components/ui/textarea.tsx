import * as React from 'react'

import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex min-h-[80px] w-full rounded-[10px] border border-[var(--bs-border-strong)] bg-[var(--bs-surface)] px-3.5 py-2.5 text-sm text-[var(--bs-text)] placeholder:text-[var(--bs-text-muted)] shadow-[var(--bs-shadow-small)] transition-[border-color,box-shadow] outline-none focus-visible:ring-2 focus-visible:ring-[var(--bs-primary)]/35 focus-visible:border-[var(--bs-primary)] aria-invalid:ring-2 aria-invalid:ring-[var(--bs-danger)]/25 aria-invalid:border-[var(--bs-danger)] disabled:cursor-not-allowed disabled:opacity-50 resize-y',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
