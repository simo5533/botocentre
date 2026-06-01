import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-slate-900 placeholder:text-slate-400 selection:bg-blue-100 selection:text-blue-900 h-11 sm:h-10 w-full min-w-0 rounded-lg border border-blue-200 bg-white px-4 py-2 text-base sm:text-sm shadow-sm transition-all outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50',
        'focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400/20',
        'aria-invalid:ring-red-400/20 aria-invalid:border-red-300',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
