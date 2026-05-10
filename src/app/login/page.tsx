'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthShell } from '@/components/auth/AuthShell'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
const CREDS_MISSING =
  !SUPABASE_URL ||
  !SUPABASE_KEY ||
  SUPABASE_URL.includes('your-project') ||
  SUPABASE_KEY === 'your-anon-key'

function LoginCardSkeleton() {
  return (
    <div className="rounded-[28px] border border-warm-200 bg-white p-9 shadow-warm-lg animate-pulse">
      <div className="h-4 w-24 bg-warm-100 rounded mb-4" />
      <div className="h-8 w-48 bg-warm-100 rounded mb-8" />
      <div className="space-y-4">
        <div className="h-11 bg-warm-100 rounded-xl" />
        <div className="h-11 bg-warm-100 rounded-xl" />
        <div className="h-12 bg-warm-200 rounded-xl mt-6" />
      </div>
    </div>
  )
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErr(null)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setLoading(false)
    if (error) {
      setErr(error.message)
      return
    }
    const next = searchParams.get('next') ?? '/dashboard'
    router.push(next.startsWith('/') ? next : '/dashboard')
    router.refresh()
  }

  return (
    <div className="rounded-[28px] border border-warm-200/95 bg-white px-8 py-10 shadow-[0_24px_80px_rgba(45,31,23,0.09)]">
      <div className="mb-8">
        <p className="text-[11px] font-semibold tracking-[0.35em] text-rose-500 uppercase">
          SoGo
        </p>
        <h1 className="font-serif text-3xl text-warm-900 mt-3 leading-tight">Sign in</h1>
        <p className="text-sm text-warm-500 mt-2 leading-relaxed">
          Use the email your coordinator invited — same login for floor volunteers and leads.
        </p>
      </div>

      {CREDS_MISSING && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-4 mb-6">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Supabase not configured</p>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                Open <code className="bg-amber-100 px-1 rounded font-mono">.env.local</code> and replace the placeholder values with your real Supabase project URL and anon key, then restart the dev server.
              </p>
              <Link href="/dashboard" className="inline-block mt-3 text-xs font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors">
                Skip login → enter app →
              </Link>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {err && (
          <div className="rounded-xl bg-red-50 border border-red-100 px-3.5 py-2.5 text-sm text-red-800">
            {err}
          </div>
        )}
        <div>
          <label className="form-label" htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="form-input"
            placeholder="you@organization.org"
          />
        </div>
        <div>
          <label className="form-label" htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="form-input"
            placeholder="••••••••"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full mt-2 py-3.5 text-[15px] shadow-[0_12px_32px_rgba(201,98,74,0.28)]">
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={18} className="animate-spin" /> Signing in…
            </span>
          ) : (
            'Continue'
          )}
        </button>
      </form>

      <p className="text-center text-sm text-warm-500 mt-8">
        New here?{' '}
        <Link href="/signup" className="font-semibold text-rose-600 hover:text-rose-700 underline-offset-2 hover:underline">
          Create an account
        </Link>
      </p>

      <Link
        href="/"
        className="mt-10 flex items-center justify-center gap-2 text-sm font-medium text-warm-400 hover:text-warm-600 transition-colors"
      >
        ← Back to home
      </Link>
    </div>
  )
}

export default function LoginPage() {
  return (
    <AuthShell>
      <Suspense fallback={<LoginCardSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
