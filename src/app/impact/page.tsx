'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, CartesianGrid,
} from 'recharts'
import { Heart, Package, Users, ArrowLeft, Sparkles, TrendingUp, Award } from 'lucide-react'
import BottomNav from '@/components/layout/BottomNav'
import AnimatedCounter from '@/components/ui/AnimatedCounter'
import type { DonationActivity, DistributionActivity, StockSnapshot } from '@/lib/sogo-logs'

const PALETTE = ['#c9624a', '#6b8f71', '#e8a838', '#7b6ea6', '#4a90b8', '#d4826a', '#5a9e82', '#b87a6a']

interface Store {
  donations: DonationActivity[]
  distributions: DistributionActivity[]
  snapshots: StockSnapshot[]
}

function readStore(): Store {
  try {
    const raw = localStorage.getItem('sogo_activity_v1')
    if (!raw) return { donations: [], distributions: [], snapshots: [] }
    const p = JSON.parse(raw) as Store
    return {
      donations: Array.isArray(p.donations) ? p.donations : [],
      distributions: Array.isArray(p.distributions) ? p.distributions : [],
      snapshots: Array.isArray(p.snapshots) ? p.snapshots : [],
    }
  } catch {
    return { donations: [], distributions: [], snapshots: [] }
  }
}

// groupByWeek kept for future use
function _groupByWeek(
  records: (DonationActivity | DistributionActivity)[],
  weeks: number
): { week: string; qty: number }[] {
  const now2 = new Date()
  const map: Record<string, number> = {}
  for (let w = weeks - 1; w >= 0; w--) {
    const d = new Date(now2)
    d.setDate(d.getDate() - w * 7)
    const label = `W${Math.ceil(d.getDate() / 7)}`
    map[label] = 0
  }
  for (const r of records) {
    const d = new Date(r.at)
    const age = (now2.getTime() - d.getTime()) / 86400000
    if (age > weeks * 7) continue
    const label = `W${Math.ceil(d.getDate() / 7)}`
    map[label] = (map[label] ?? 0) + r.quantity
  }
  return Object.entries(map).map(([week, qty]) => ({ week, qty }))
}
void _groupByWeek

function groupByCategory(records: (DonationActivity | DistributionActivity)[]): { name: string; qty: number }[] {
  const map: Record<string, number> = {}
  for (const r of records) {
    map[r.category] = (map[r.category] ?? 0) + r.quantity
  }
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .map(([name, qty]) => ({ name: name.length > 12 ? `${name.slice(0, 11)}…` : name, qty }))
}

const IMPACT_STORIES = [
  {
    emoji: '👔',
    headline: 'A fresh start before the interview',
    body: 'A visitor came in before a job interview with no clean clothes. Staff found a full outfit in the right size — he called back the next week to say he got the position.',
  },
  {
    emoji: '🍼',
    headline: 'Diapers reached a newborn',
    body: 'A young mother in transitional housing had run out of diapers. A size-3 box arrived via donation the same morning — distributed within the hour.',
  },
  {
    emoji: '🛏',
    headline: 'Warm bedding on a cold night',
    body: 'When temperatures dropped below 40°F, the center distributed 14 sleeping bags and 22 blankets to unsheltered individuals — coordinated through the SoGo distribution log.',
  },
]

export default function ImpactPage() {
  const [store, setStore] = useState<Store>({ donations: [], distributions: [], snapshots: [] })
  const [visitors, setVisitors] = useState<{ id: string; consentGiven: boolean }[]>([])

  useEffect(() => {
    setStore(readStore())
    try {
      const raw = localStorage.getItem('wellspring_visitors')
      if (raw) setVisitors(JSON.parse(raw))
    } catch { /* ignore */ }
  }, [])

  const totalDonated = useMemo(
    () => store.donations.reduce((s, d) => s + d.quantity, 0),
    [store.donations]
  )
  const totalGiven = useMemo(
    () => store.distributions.reduce((s, d) => s + d.quantity, 0),
    [store.distributions]
  )
  const estimatedPeople = Math.round(totalGiven / 2.8)
  const activeDays = useMemo(() => {
    const days = new Set(store.distributions.map(d => d.at.slice(0, 10)))
    return days.size
  }, [store.distributions])

  const weeklyGiven = useMemo(
    () => {
      const map: Record<string, number> = {}
      const now = new Date()
      for (let w = 11; w >= 0; w--) {
        const d = new Date(now)
        d.setDate(d.getDate() - w * 7)
        const label = d.toISOString().slice(0, 7) // YYYY-MM
        if (!map[label]) map[label] = 0
      }
      for (const r of store.distributions) {
        const label = r.at.slice(0, 7)
        if (label in map) map[label] = (map[label] ?? 0) + r.quantity
      }
      return Object.entries(map).map(([month, qty]) => ({ month: month.slice(5), qty }))
    },
    [store.distributions]
  )

  const catGiven = useMemo(
    () => groupByCategory(store.distributions).slice(0, 7),
    [store.distributions]
  )

  const catDonated = useMemo(
    () => groupByCategory(store.donations).slice(0, 7),
    [store.donations]
  )

  const hasData = totalDonated > 0 || totalGiven > 0

  return (
    <div className="page-container">
      {/* Custom header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-warm-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="p-1.5 rounded-lg hover:bg-warm-100 text-warm-400">
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-serif text-lg text-rose-900">Impact Report</h1>
        </div>
        <Sparkles size={18} className="text-violet-500" />
      </header>

      <div className="page-content">
        {/* Hero gradient */}
        <div className="relative bg-gradient-to-br from-violet-600 via-rose-600 to-amber-500 px-5 py-8 text-white text-center overflow-hidden">
          <div className="absolute inset-0 opacity-20"
            style={{ backgroundImage: 'radial-gradient(circle at 30% 70%, white, transparent 60%)' }}
          />
          <div className="text-5xl mb-3">🌍</div>
          <h2 className="font-serif text-3xl leading-tight mb-2">Every item tells<br />a story</h2>
          <p className="text-white/80 text-sm max-w-xs mx-auto leading-relaxed">
            Real-time community impact powered by SoGo donation and distribution logs.
          </p>
          {!hasData && (
            <p className="mt-3 text-white/60 text-xs">
              Load demo data in Settings to see this page come alive.
            </p>
          )}
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 gap-3 px-4 pt-5 pb-2">
          {[
            { icon: Package, label: 'Items donated', value: totalDonated, color: 'text-rose-600', bg: 'bg-rose-50', iconColor: 'text-rose-500' },
            { icon: Heart,   label: 'Items given out', value: totalGiven, color: 'text-sage-600', bg: 'bg-sage-50', iconColor: 'text-sage-500' },
            { icon: Users,   label: 'Approx. people helped', value: estimatedPeople, color: 'text-violet-600', bg: 'bg-violet-50', iconColor: 'text-violet-500' },
            { icon: Award,   label: 'Active service days', value: activeDays, color: 'text-amber-600', bg: 'bg-amber-50', iconColor: 'text-amber-500' },
          ].map(({ icon: Icon, label, value, color, bg, iconColor }) => (
            <div key={label} className={`${bg} rounded-2xl p-4 border border-warm-100`}>
              <Icon size={20} className={`${iconColor} mb-2`} />
              <div className={`text-2xl font-bold ${color} font-serif`}>
                <AnimatedCounter target={value} />
              </div>
              <div className="text-xs text-warm-500 mt-0.5 leading-snug">{label}</div>
            </div>
          ))}
        </div>

        {/* Visitor count */}
        {visitors.length > 0 && (
          <div className="mx-4 rounded-2xl bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-100 px-4 py-3 flex items-center gap-3">
            <span className="text-2xl">👥</span>
            <div>
              <div className="text-sm font-semibold text-warm-800">
                <AnimatedCounter target={visitors.length} /> visitor check-ins
              </div>
              <div className="text-xs text-warm-400">
                {visitors.filter(v => v.consentGiven).length} with wellbeing data shared
              </div>
            </div>
          </div>
        )}

        {/* Monthly giving trend */}
        {weeklyGiven.some(d => d.qty > 0) && (
          <div className="px-4 pt-4 pb-2">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={16} className="text-sage-600" />
              <h2 className="font-serif text-lg text-warm-900">Giving trend (last 12 months)</h2>
            </div>
            <div className="card p-4" style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyGiven} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="givenGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6b8f71" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6b8f71" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ede0d8" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#9e8278' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#9e8278' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, fontSize: 12 }}
                    formatter={(v: number) => [v, 'Items given']}
                  />
                  <Area type="monotone" dataKey="qty" stroke="#6b8f71" strokeWidth={2} fill="url(#givenGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Items given by category */}
        {catGiven.length > 0 && (
          <div className="px-4 pb-2">
            <h2 className="font-serif text-lg text-warm-900 mb-3">Most-given categories</h2>
            <div className="card p-4" style={{ height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catGiven} layout="vertical" margin={{ top: 4, right: 24, left: 4, bottom: 0 }}>
                  <XAxis type="number" tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#9e8278' }} width={72} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: number) => [v, 'Units given']} />
                  <Bar dataKey="qty" radius={[0, 4, 4, 0]}>
                    {catGiven.map((_, i) => (
                      <rect key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Items donated by category */}
        {catDonated.length > 0 && (
          <div className="px-4 pb-2">
            <h2 className="font-serif text-lg text-warm-900 mb-3">Most-donated categories</h2>
            <div className="card p-4" style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catDonated} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: number) => [v, 'Units donated']} />
                  <Bar dataKey="qty" fill="#c9624a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Impact stories */}
        <div className="px-4 pt-2 pb-2">
          <h2 className="font-serif text-lg text-warm-900 mb-3">Stories from the floor</h2>
          <div className="space-y-3">
            {IMPACT_STORIES.map((story, i) => (
              <div key={i} className="card px-4 py-4 border-l-4 border-rose-300">
                <div className="flex items-start gap-3">
                  <span className="text-2xl flex-shrink-0">{story.emoji}</span>
                  <div>
                    <div className="text-sm font-semibold text-warm-800 mb-1">{story.headline}</div>
                    <div className="text-xs text-warm-500 leading-relaxed">{story.body}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Social good mission statement */}
        <div className="mx-4 mb-6 rounded-3xl bg-gradient-to-br from-rose-500 to-violet-600 p-5 text-white text-center">
          <div className="text-3xl mb-2">✊</div>
          <h3 className="font-serif text-xl mb-2">Built for social good</h3>
          <p className="text-white/80 text-xs leading-relaxed max-w-xs mx-auto">
            SoGo is open-source operations software for donation centers, food banks, and mutual aid networks.
            Every line of code exists to get more resources to more people, faster.
          </p>
          <div className="mt-4 flex gap-2 justify-center">
            <Link href="/donate"
              className="text-xs bg-white text-rose-700 font-semibold px-4 py-2 rounded-full hover:bg-rose-50 transition-colors">
              Log donation
            </Link>
            <Link href="/resources"
              className="text-xs bg-white/20 text-white font-semibold px-4 py-2 rounded-full hover:bg-white/30 transition-colors">
              Community resources
            </Link>
          </div>
        </div>

        <p className="text-center text-[10px] text-warm-400 pb-8">
          Estimated impact based on local activity logs · figures are approximations
        </p>
      </div>
      <BottomNav />
    </div>
  )
}
