import type { User } from '@supabase/supabase-js'

export type AppRole = 'volunteer' | 'staff' | 'admin'

/** Resolve role from Supabase user metadata + optional env allowlist */
export function resolveAppRole(user: User | null): AppRole {
  if (!user?.email) return 'volunteer'

  const admins = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(',').map(e => e.trim().toLowerCase()).filter(Boolean) ?? []
  if (admins.includes(user.email.toLowerCase())) return 'admin'

  const meta = user.user_metadata?.role as string | undefined
  if (meta === 'admin') return 'admin'
  if (meta === 'staff') return 'staff'
  return 'volunteer'
}

export function roleLabel(role: AppRole): string {
  if (role === 'admin') return 'Admin'
  if (role === 'staff') return 'Staff'
  return 'Volunteer'
}
