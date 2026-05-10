'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Users, BarChart3, Package, ShieldAlert } from 'lucide-react'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import { useAuth } from '@/components/providers/AuthProvider'

export default function AdminPortalPage() {
  const { role, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && role !== 'admin') {
      router.replace('/dashboard')
    }
  }, [loading, role, router])

  if (loading || role !== 'admin') {
    return (
      <div className="page-container">
        <TopBar title="Admin" />
        <div className="flex-1 flex items-center justify-center text-warm-400 text-sm">Checking access…</div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <TopBar title="Admin portal" />
      <div className="page-content">
        <div className="bg-gradient-to-br from-violet-900 via-violet-800 to-rose-900 px-4 py-6 text-white">
          <p className="text-violet-200 text-xs uppercase tracking-wider mb-1">SoGo</p>
          <h1 className="font-serif text-2xl">Administrator</h1>
          <p className="text-sm text-violet-200/90 mt-2 leading-relaxed">
            Tasks, roster policies, and elevated reporting live here. Volunteers are routed to the standard floor app.
          </p>
        </div>

        <div className="px-4 py-4 space-y-3">
          <Link
            href="/dashboard"
            className="card flex items-center gap-4 px-4 py-4 active:scale-[0.99] transition-transform"
          >
            <div className="w-11 h-11 rounded-2xl bg-rose-50 flex items-center justify-center">
              <ShieldAlert className="text-rose-600" size={20} />
            </div>
            <div>
              <div className="text-sm font-semibold text-warm-900">Floor overview</div>
              <div className="text-xs text-warm-400">Home · tasks · weekly distributions</div>
            </div>
          </Link>

          <Link
            href="/reports"
            className="card flex items-center gap-4 px-4 py-4 active:scale-[0.99] transition-transform"
          >
            <div className="w-11 h-11 rounded-2xl bg-gold-50 flex items-center justify-center">
              <BarChart3 className="text-amber-700" size={20} />
            </div>
            <div>
              <div className="text-sm font-semibold text-warm-900">Reports & exports</div>
              <div className="text-xs text-warm-400">Logs, CSV/PDF, categories</div>
            </div>
          </Link>

          <Link
            href="/inventory"
            className="card flex items-center gap-4 px-4 py-4 active:scale-[0.99] transition-transform"
          >
            <div className="w-11 h-11 rounded-2xl bg-sage-50 flex items-center justify-center">
              <Package className="text-sage-700" size={20} />
            </div>
            <div>
              <div className="text-sm font-semibold text-warm-900">Stock structure</div>
              <div className="text-xs text-warm-400">Category shells · sub-lines edited by volunteers</div>
            </div>
          </Link>

          <Link
            href="/visitors"
            className="card flex items-center gap-4 px-4 py-4 active:scale-[0.99] transition-transform"
          >
            <div className="w-11 h-11 rounded-2xl bg-violet-50 flex items-center justify-center">
              <Users className="text-violet-700" size={20} />
            </div>
            <div>
              <div className="text-sm font-semibold text-warm-900">Visitors program</div>
              <div className="text-xs text-warm-400">Trends & consent-based intake</div>
            </div>
          </Link>
        </div>

        <p className="px-4 pb-10 text-[11px] text-warm-400 leading-relaxed">
          Promote staff or volunteers by setting <code className="text-warm-600">user_metadata.role</code> to{' '}
          <code className="text-warm-600">staff</code> or <code className="text-warm-600">admin</code> in Supabase, or list admin emails in{' '}
          <code className="text-warm-600">NEXT_PUBLIC_ADMIN_EMAILS</code>.
        </p>
      </div>
      <BottomNav />
    </div>
  )
}
