'use client'

import Link from 'next/link'
import { Settings, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/components/providers/AuthProvider'
import { roleLabel } from '@/lib/auth-role'

interface TopBarProps {
  title?: string
}

export default function TopBar({ title }: TopBarProps) {
  const { role } = useAuth()

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-warm-200/90">
      <div className="flex items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 via-amber-600 to-violet-700
                          flex items-center justify-center text-white font-bold text-xs shadow-md shrink-0">
            S
          </div>
          <span className="font-serif text-rose-900 text-lg leading-none truncate">
            {title ?? 'SoGo'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {role === 'admin' && (
            <Link
              href="/admin"
              className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-violet-700 bg-violet-50 px-2 py-1.5 rounded-lg border border-violet-200 hover:bg-violet-100 transition-colors"
            >
              <Shield size={12} />
              Admin
            </Link>
          )}
          <span className={cn(
            'text-[10px] font-semibold px-2 py-1 rounded-full max-w-[88px] truncate',
            role === 'admin' || role === 'staff'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-warm-100 text-warm-600'
          )}>
            {roleLabel(role)}
          </span>
          <Link href="/settings"
            className="p-1.5 rounded-lg hover:bg-warm-100 transition-colors text-warm-400"
            aria-label="Settings"
          >
            <Settings size={18} />
          </Link>
        </div>
      </div>
    </header>
  )
}
