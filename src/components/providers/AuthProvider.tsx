'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { resolveAppRole, type AppRole } from '@/lib/auth-role'

interface AuthState {
  user: User | null
  session: Session | null
  role: AppRole
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
    const credsMissing = !url || !key || url.includes('your-project') || key === 'your-anon-key'

    if (credsMissing) {
      // No real Supabase — run as unauthenticated guest in dev
      setLoading(false)
      return
    }

    const supabase = createClient()

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s ?? null)
      setUser(s?.user ?? null)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setUser(s?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signOut = useCallback(async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
    setSession(null)
  }, [])

  const role = useMemo(() => resolveAppRole(user), [user])

  const value = useMemo(
    () => ({ user, session, role, loading, signOut }),
    [user, session, role, loading, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
