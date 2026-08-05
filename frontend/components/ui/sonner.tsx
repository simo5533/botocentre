'use client'

import { useTheme } from 'next-themes'
import { Toaster as Sonner, ToasterProps } from 'sonner'

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: 'bs-glass bs-depth-3 !border-[var(--bs-border)] !text-[var(--bs-navy)]',
          success: '!border-[rgba(22,132,91,0.25)]',
          error: '!border-[rgba(200,60,74,0.28)]',
          warning: '!border-[rgba(183,121,31,0.28)]',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--bs-glass-bg)',
          '--normal-text': 'var(--bs-navy)',
          '--normal-border': 'var(--bs-border)',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
