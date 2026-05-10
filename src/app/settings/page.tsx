'use client'

import { useState } from 'react'
import Link from 'next/link'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import { LogOut, Database, Trash2, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/components/providers/AuthProvider'
import { roleLabel } from '@/lib/auth-role'
import { seedDemoData } from '@/lib/seed-demo-data'

const TOGGLE_SETTINGS = [
  {
    key: 'anon_recipients',
    icon: '🔒',
    label: 'Anonymize all recipients',
    desc: 'Recipients stored without identifying info',
    default: true,
    locked: true,
  },
  {
    key: 'optional_donor',
    icon: '🤝',
    label: 'Optional donor name',
    desc: 'Donor name field is never required',
    default: true,
    locked: false,
  },
  {
    key: 'low_stock_alerts',
    icon: '🔔',
    label: 'Low-stock notifications',
    desc: 'Alert when items fall below threshold',
    default: true,
    locked: false,
  },
]

const LOCAL_STORAGE_KEYS = [
  'sogo_activity_v1',
  'wellspring_tasks',
  'wellspring_visitors',
  'wellspring_stock_subcategories',
  'sogo_guest_checkins',
  'sogo_guest_wellbeing_profile',
]

export default function SettingsPage() {
  const { user, role, signOut } = useAuth()
  const [toggles, setToggles] = useState<Record<string, boolean>>(
    Object.fromEntries(TOGGLE_SETTINGS.map(s => [s.key, s.default]))
  )
  const [seeding, setSeeding] = useState(false)

  const flip = (key: string, locked: boolean) => {
    if (locked) { toast.info('This setting is locked for privacy protection'); return }
    setToggles(t => ({ ...t, [key]: !t[key] }))
    toast.success('Preference saved locally')
  }

  const handleSeedData = () => {
    setSeeding(true)
    setTimeout(() => {
      try {
        seedDemoData()
        toast.success('Demo data loaded! Visit Reports & Impact to see trends.', { duration: 4000 })
      } catch (e) {
        toast.error('Failed to load demo data')
        console.error(e)
      }
      setSeeding(false)
    }, 50)
  }

  const handleClearData = () => {
    LOCAL_STORAGE_KEYS.forEach(k => localStorage.removeItem(k))
    toast.success('Local data cleared')
  }

  return (
    <div className="page-container">
      <TopBar />
      <div className="page-content">
        <div className="bg-warm-100 border-b border-warm-200 px-4 py-4">
          <h1 className="font-serif text-2xl text-warm-900">Settings</h1>
          <p className="text-xs text-warm-400 mt-1">SoGo account & preferences</p>
        </div>

        <div className="px-4 py-4 space-y-5">
          {/* Account */}
          <div>
            <h2 className="text-xs font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Account
            </h2>
            <div className="card divide-y divide-warm-100">
              <div className="px-4 py-3">
                <div className="text-xs text-warm-400 mb-1">Signed in as</div>
                <div className="text-sm font-medium text-warm-900 truncate">{user?.email ?? '—'}</div>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-warm-800">Portal role</div>
                  <div className="text-xs text-warm-400 mt-0.5">From your invite · admins configure in Supabase</div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
                  {roleLabel(role)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => { void signOut(); window.location.href = '/login' }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </div>

          {/* Demo Data */}
          <div>
            <h2 className="text-xs font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Demo & Testing
            </h2>
            <div className="card divide-y divide-warm-100">
              <div className="px-4 py-4">
                <div className="flex items-start gap-3 mb-3">
                  <Database size={18} className="text-violet-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-warm-800">Load demo data</div>
                    <div className="text-xs text-warm-400 mt-0.5 leading-relaxed">
                      Populates 90 days of realistic donations, distributions, visitor check-ins, and tasks — great for exploring Reports & Impact.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSeedData}
                  disabled={seeding}
                  className="w-full btn-primary text-sm py-2.5 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Database size={15} />
                  {seeding ? 'Generating data…' : 'Load 90-day demo dataset'}
                </button>
                <p className="text-[10px] text-warm-400 text-center mt-2">
                  Overwrites existing local data. Supabase tables are not affected.
                </p>
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-warm-800 flex items-center gap-1">
                    <Trash2 size={14} className="text-red-400" /> Clear all local data
                  </div>
                  <div className="text-xs text-warm-400 mt-0.5">Removes logs, tasks, visitors, and stock from this browser</div>
                </div>
                <button
                  type="button"
                  onClick={handleClearData}
                  className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-100 transition-colors font-medium"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>

          {/* Privacy & Access */}
          <div>
            <h2 className="text-xs font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Privacy & Access
            </h2>
            <div className="card divide-y divide-warm-100">
              {TOGGLE_SETTINGS.map(s => (
                <div key={s.key} className="flex items-center gap-3 px-4 py-3">
                  <span className="text-lg">{s.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-warm-800">{s.label}</div>
                    <div className="text-xs text-warm-400 mt-0.5">{s.desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => flip(s.key, s.locked)}
                    className={`w-10 h-6 rounded-full relative transition-colors flex-shrink-0
                      ${toggles[s.key] ? 'bg-sage-500' : 'bg-warm-200'}
                      ${s.locked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all
                      ${toggles[s.key] ? 'left-[18px]' : 'left-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h2 className="text-xs font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Quick links
            </h2>
            <div className="card divide-y divide-warm-100">
              {[
                { href: '/impact', label: '⚡ Impact Report', desc: 'See community-wide metrics' },
                { href: '/resources', label: '🗺 Community Resources', desc: 'Davis/Yolo County services' },
                { href: '/wellbeing', label: '💚 Guest Wellbeing Portal', desc: 'Visitor personal dashboard & chat' },
              ].map(({ href, label, desc }) => (
                <Link key={href} href={href} className="flex items-center justify-between px-4 py-3 hover:bg-warm-50">
                  <div>
                    <div className="text-sm font-medium text-warm-800">{label}</div>
                    <div className="text-xs text-warm-400">{desc}</div>
                  </div>
                  <ExternalLink size={14} className="text-warm-300" />
                </Link>
              ))}
            </div>
          </div>

          {/* About */}
          <div>
            <h2 className="text-xs font-semibold text-warm-400 uppercase tracking-wider mb-2">About</h2>
            <div className="card px-4 py-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500 via-amber-600 to-violet-700
                                flex items-center justify-center text-white font-bold text-xs">S</div>
                <div>
                  <div className="text-sm font-semibold text-warm-800">SoGo</div>
                  <div className="text-xs text-warm-400">Operations floor app · HackDavis 2026</div>
                </div>
              </div>
              <p className="text-xs text-warm-500 leading-relaxed">
                Open-source ops software for donation centers, mutual aid networks, and social services — built at UC Davis for social good.
              </p>
            </div>
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
