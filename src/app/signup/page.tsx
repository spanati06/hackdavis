'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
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

function SignupForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErr(null)
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim() || undefined,
          role: 'volunteer',
        },
      },
    })
    setLoading(false)
    if (error) {
      setErr(error.message)
      return
    }
    setDone(true)
    router.refresh()
  }

  if (done) {
    return (
      <div className="rounded-[28px] border border-warm-200/95 bg-white px-8 py-10 text-center shadow-[0_24px_80px_rgba(45,31,23,0.09)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-50 border border-sage-100 text-2xl">
          ✉️
        </div>
        <p className="text-[11px] font-semibold tracking-[0.35em] text-sage-600 uppercase">SoGo</p>
        <h2 className="font-serif text-2xl text-warm-900 mt-3">Check your inbox</h2>
        <p className="text-sm text-warm-500 mt-3 leading-relaxed">
          If your project confirms signups by email, use the link we sent. You can close this tab and open SoGo again after verifying.
        </p>
        <Link
          href="/login"
          className="inline-flex mt-8 items-center justify-center rounded-xl bg-warm-100 px-6 py-3 text-sm font-semibold text-warm-800 hover:bg-warm-200 transition-colors"
        >
          Go to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-[28px] border border-warm-200/95 bg-white px-8 py-10 shadow-[0_24px_80px_rgba(45,31,23,0.09)]">
      <div className="mb-8">
        <p className="text-[11px] font-semibold tracking-[0.35em] text-rose-500 uppercase">
          SoGo
        </p>
        <h1 className="font-serif text-3xl text-warm-900 mt-3 leading-tight">Create account</h1>
        <p className="text-sm text-warm-500 mt-2 leading-relaxed">
          Volunteer access by default. Coordinators can elevate roles in Supabase when you&apos;re ready.
        </p>
      </div>

      {CREDS_MISSING && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-4 mb-6">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Supabase not configured</p>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                Add your project URL and anon key to <code className="bg-amber-100 px-1 rounded font-mono">.env.local</code>, then restart to enable real accounts.
              </p>
              <Link href="/dashboard" className="inline-block mt-3 text-xs font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors">
                Skip → enter app →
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
          <label className="form-label" htmlFor="signup-name">Display name</label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            className="form-input"
            placeholder="Alex Kim"
          />
        </div>
        <div>
          <label className="form-label" htmlFor="signup-email">Email</label>
          <input
            id="signup-email"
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
          <label className="form-label" htmlFor="signup-password">Password</label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="form-input"
            placeholder="At least 6 characters"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full mt-2 py-3.5 text-[15px] shadow-[0_12px_32px_rgba(201,98,74,0.28)] bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={18} className="animate-spin" /> Creating your account…
            </span>
          ) : (
            'Sign up'
          )}
        </button>
      </form>

      <p className="text-center text-sm text-warm-500 mt-8">
        Already have access?{' '}
        <Link href="/login" className="font-semibold text-rose-600 hover:text-rose-700 underline-offset-2 hover:underline">
          Sign in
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

export default function SignupPage() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  )
}
