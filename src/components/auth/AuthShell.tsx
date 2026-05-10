'use client'

import type { ReactNode } from 'react'
import AuthHero from '@/components/auth/AuthHero'

interface AuthShellProps {
  children: ReactNode
}

/**
 * Split layout: immersive 3D hero (left/top) + warm form column (right/bottom).
 * Matches the main SoGo design system.
 */
export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="min-h-dvh w-full flex flex-col md:flex-row overflow-hidden bg-warm-50">
      {/* ── Hero column ─────────────────────────── */}
      <div
        className="relative shrink-0 w-full md:w-[46%] lg:w-[44%] overflow-hidden"
        style={{ minHeight: 'min(42vh, 320px)' }}
      >
        {/* AuthHero fills 100% of this column */}
        <div className="absolute inset-0">
          <AuthHero />
        </div>
      </div>

      {/* ── Form column ─────────────────────────── */}
      <div className="relative flex-1 flex flex-col justify-center bg-warm-50">
        {/* Subtle top fade on mobile so the 3D bleeds in nicely */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-8 md:hidden"
          style={{ background: 'linear-gradient(to bottom, #f5ede6, transparent)' }}
          aria-hidden
        />

        <div className="relative z-10 w-full max-w-[420px] mx-auto px-6 py-10 md:px-10 md:py-16">
          {children}
        </div>
      </div>
    </div>
  )
}
