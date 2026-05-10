'use client'

import Link from 'next/link'
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UserPlus, Users, TrendingUp, Heart, ChevronDown, ChevronUp,
  X, Check, Calendar, Activity,
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell,
} from 'recharts'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import type { Visitor, HousingStatus, HealthRating } from '@/types'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'

const VISITORS_KEY = 'wellspring_visitors'
const PIE_COLORS = ['#c9624a', '#6b8f71', '#e8a838', '#7b6ea6']

const HOUSING_LABELS: Record<HousingStatus, string> = {
  housed: 'Housed',
  transitional: 'Transitional Housing',
  unhoused: 'Unhoused / Experiencing Homelessness',
  prefer_not_to_say: 'Prefer not to say',
}

const CONSENT_TEXT = `By participating, you agree to share the following optional information with Wellspring Donation Center for the purpose of improving our services:
• Age range
• Height & weight (used to calculate BMI trends)
• Housing status
• General health self-rating (1–5)
• Whether you have children

All data is stored locally and anonymized. You may decline any field. Your participation helps us better serve our community.`

function calcBMI(heightCm: number, weightKg: number): number {
  const heightM = heightCm / 100
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10
}

function bmiCategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: 'Underweight', color: 'text-blue-600' }
  if (bmi < 25)   return { label: 'Normal', color: 'text-sage-600' }
  if (bmi < 30)   return { label: 'Overweight', color: 'text-amber-600' }
  return { label: 'Obese', color: 'text-red-600' }
}

function getWeeklyVisitors(visitors: Visitor[]): { date: string; count: number }[] {
  const map: Record<string, number> = {}
  const today = new Date()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    map[d.toISOString().split('T')[0]] = 0
  }
  visitors.forEach(v => {
    const key = v.visitDate.split('T')[0]
    if (map[key] !== undefined) map[key]++
  })
  return Object.entries(map).map(([date, count]) => ({ date, count }))
}

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [showForm, setShowForm] = useState(false)
  const [consentStep, setConsentStep] = useState(true)
  const [statsOpen, setStatsOpen] = useState(true)
  const [historyOpen, setHistoryOpen] = useState(false)

  // Form state
  const [age, setAge] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [housing, setHousing] = useState<HousingStatus | ''>('')
  const [healthRating, setHealthRating] = useState<HealthRating | 0>(0)
  const [hasChildren, setHasChildren] = useState<boolean | null>(null)
  const [numChildren, setNumChildren] = useState('')
  const [needsFollowUp, setNeedsFollowUp] = useState(false)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const stored = localStorage.getItem(VISITORS_KEY)
    if (stored) {
      try { setVisitors(JSON.parse(stored)) } catch { setVisitors([]) }
    }
  }, [])

  const saveVisitors = useCallback((updated: Visitor[]) => {
    setVisitors(updated)
    localStorage.setItem(VISITORS_KEY, JSON.stringify(updated))
  }, [])

  const resetForm = () => {
    setAge('')
    setHeightCm('')
    setWeightKg('')
    setHousing('')
    setHealthRating(0)
    setHasChildren(null)
    setNumChildren('')
    setNeedsFollowUp(false)
    setNotes('')
    setConsentStep(true)
  }

  const handleLogVisitor = () => {
    const h = parseFloat(heightCm)
    const w = parseFloat(weightKg)
    const bmi = h > 0 && w > 0 ? calcBMI(h, w) : undefined

    const visitor: Visitor = {
      id: Date.now().toString(),
      visitDate: new Date().toISOString(),
      consentGiven: true,
      age: age ? parseInt(age, 10) : undefined,
      heightCm: h > 0 ? h : undefined,
      weightKg: w > 0 ? w : undefined,
      housingStatus: housing || undefined,
      healthRating: healthRating > 0 ? (healthRating as HealthRating) : undefined,
      hasChildren: hasChildren ?? undefined,
      numberOfChildren: hasChildren && numChildren ? parseInt(numChildren, 10) : undefined,
      needsFollowUp,
      notes: notes.trim() || undefined,
      bmi,
    }

    saveVisitors([visitor, ...visitors])
    setShowForm(false)
    resetForm()
    toast.success('Visitor logged successfully')
  }

  const handleAnonymousLog = () => {
    const visitor: Visitor = {
      id: Date.now().toString(),
      visitDate: new Date().toISOString(),
      consentGiven: false,
    }
    saveVisitors([visitor, ...visitors])
    setShowForm(false)
    toast.success('Anonymous visit logged')
  }

  // Stats
  const totalVisitors = visitors.length
  const todayCount = visitors.filter(v =>
    v.visitDate.startsWith(new Date().toISOString().split('T')[0])
  ).length
  const thisWeekCount = (() => {
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return visitors.filter(v => new Date(v.visitDate) >= weekAgo).length
  })()

  const consentedVisitors = visitors.filter(v => v.consentGiven)

  const avgHealth = consentedVisitors.filter(v => v.healthRating).length > 0
    ? Math.round(
        (consentedVisitors.reduce((s, v) => s + (v.healthRating ?? 0), 0) /
         consentedVisitors.filter(v => v.healthRating).length) * 10
      ) / 10
    : null

  const avgBMI = consentedVisitors.filter(v => v.bmi).length > 0
    ? Math.round(
        (consentedVisitors.reduce((s, v) => s + (v.bmi ?? 0), 0) /
         consentedVisitors.filter(v => v.bmi).length) * 10
      ) / 10
    : null

  const housingBreakdown = (['housed', 'transitional', 'unhoused', 'prefer_not_to_say'] as HousingStatus[]).map(h => ({
    name: HOUSING_LABELS[h],
    value: consentedVisitors.filter(v => v.housingStatus === h).length,
  })).filter(d => d.value > 0)

  const trendData = getWeeklyVisitors(visitors)

  const healthTrend = trendData.map((d, i) => {
    const dayVisitors = visitors.filter(v =>
      v.visitDate.startsWith(d.date) && v.healthRating
    )
    const avg = dayVisitors.length > 0
      ? Math.round((dayVisitors.reduce((s, v) => s + (v.healthRating ?? 0), 0) / dayVisitors.length) * 10) / 10
      : null
    return { ...d, avgHealth: avg }
  })

  return (
    <div className="page-container">
      <TopBar />
      <div className="page-content">
        {/* Header */}
        <div className="bg-gradient-to-br from-violet-500 to-purple-700 px-4 py-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-violet-200 text-xs mb-0.5">Community</p>
              <h1 className="font-serif text-2xl">Visitor Tracking</h1>
            </div>
            <div className="text-right">
              <div className="text-3xl font-serif">{totalVisitors}</div>
              <div className="text-violet-200 text-xs">total visits</div>
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-2 px-4 pt-4 pb-2">
          {[
            { label: 'Today', value: todayCount, icon: '📅' },
            { label: 'This Week', value: thisWeekCount, icon: '📈' },
            { label: 'With Data', value: consentedVisitors.length, icon: '📋' },
          ].map(s => (
            <div key={s.label} className="stat-card text-center">
              <div className="text-xl mb-0.5">{s.icon}</div>
              <div className="stat-number text-xl">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Guest wellbeing portal */}
        <div className="px-4 pb-3">
          <Link
            href="/wellbeing"
            className="block w-full text-center py-3 rounded-2xl border border-sage-200 bg-sage-50 text-sage-800 text-sm font-medium hover:bg-sage-100 transition-colors"
          >
            Open guest wellbeing portal — dashboard & chat
          </Link>
          <p className="text-[10px] text-warm-400 text-center mt-2 px-2">
            Share this link with visitors on their own device (saved locally on their phone).
          </p>
        </div>

        {/* Log Visitor Button */}
        <div className="px-4 pb-3">
          <button
            onClick={() => { setShowForm(true); setConsentStep(true) }}
            className="w-full flex items-center justify-center gap-2 btn-primary"
          >
            <UserPlus size={18} /> Log New Visitor
          </button>
        </div>

        {/* Visitor Form Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/40 flex items-end"
              onClick={e => { if (e.target === e.currentTarget) { setShowForm(false); resetForm() } }}
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="bg-white w-full max-w-sm mx-auto rounded-t-3xl max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                  <h2 className="font-serif text-xl text-warm-900">
                    {consentStep ? 'Visitor Consent' : 'Log Visitor'}
                  </h2>
                  <button onClick={() => { setShowForm(false); resetForm() }} className="text-warm-400 hover:text-warm-600">
                    <X size={20} />
                  </button>
                </div>

                {consentStep ? (
                  <div className="px-5 pb-6">
                    <div className="bg-violet-50 rounded-2xl p-4 mb-4 border border-violet-100">
                      <p className="text-xs text-warm-600 leading-relaxed whitespace-pre-line">{CONSENT_TEXT}</p>
                    </div>
                    <div className="space-y-2">
                      <button
                        onClick={() => setConsentStep(false)}
                        className="w-full btn-primary text-sm"
                      >
                        <Check size={15} className="inline mr-2" />
                        I agree — share optional info
                      </button>
                      <button
                        onClick={handleAnonymousLog}
                        className="w-full btn-secondary text-sm text-warm-600 border-warm-200"
                      >
                        Log anonymously (no data shared)
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="px-5 pb-6 space-y-4">
                    <p className="text-xs text-warm-400">All fields are optional. Enter what you&apos;re comfortable sharing.</p>

                    {/* Age */}
                    <div>
                      <label className="form-label">Age</label>
                      <input type="number" min={0} max={120} value={age} onChange={e => setAge(e.target.value)}
                        className="form-input" placeholder="e.g. 34" />
                    </div>

                    {/* Height & Weight */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="form-label">Height (cm)</label>
                        <input type="number" min={50} max={250} value={heightCm} onChange={e => setHeightCm(e.target.value)}
                          className="form-input" placeholder="e.g. 165" />
                      </div>
                      <div>
                        <label className="form-label">Weight (kg)</label>
                        <input type="number" min={10} max={300} value={weightKg} onChange={e => setWeightKg(e.target.value)}
                          className="form-input" placeholder="e.g. 65" />
                      </div>
                    </div>
                    {heightCm && weightKg && (
                      <div className="text-xs text-warm-500 bg-warm-50 rounded-xl px-3 py-2">
                        BMI: {calcBMI(parseFloat(heightCm), parseFloat(weightKg))} — {bmiCategory(calcBMI(parseFloat(heightCm), parseFloat(weightKg))).label}
                      </div>
                    )}

                    {/* Housing */}
                    <div>
                      <label className="form-label">Housing Status</label>
                      <div className="space-y-1.5">
                        {(['housed', 'transitional', 'unhoused', 'prefer_not_to_say'] as HousingStatus[]).map(h => (
                          <button key={h} onClick={() => setHousing(h === housing ? '' : h)}
                            className={`w-full text-left text-xs px-3 py-2 rounded-xl border transition-all
                              ${housing === h ? 'bg-violet-50 text-violet-700 border-violet-200' : 'bg-white text-warm-600 border-warm-200'}`}>
                            {HOUSING_LABELS[h]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Health Rating */}
                    <div>
                      <label className="form-label">Overall Health (self-rated)</label>
                      <div className="flex gap-2">
                        {([1, 2, 3, 4, 5] as HealthRating[]).map(r => (
                          <button key={r} onClick={() => setHealthRating(r === healthRating ? 0 : r)}
                            className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-all
                              ${healthRating === r
                                ? 'bg-violet-500 text-white border-violet-500'
                                : 'bg-white text-warm-500 border-warm-200'}`}>
                            {r}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-between text-[10px] text-warm-400 mt-1 px-1">
                        <span>Poor</span><span>Excellent</span>
                      </div>
                    </div>

                    {/* Children */}
                    <div>
                      <label className="form-label">Children</label>
                      <div className="flex gap-2">
                        {[['Yes', true], ['No', false]].map(([label, val]) => (
                          <button key={String(label)} onClick={() => setHasChildren(hasChildren === val ? null : val as boolean)}
                            className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-all
                              ${hasChildren === val ? 'bg-violet-500 text-white border-violet-500' : 'bg-white text-warm-500 border-warm-200'}`}>
                            {label as string}
                          </button>
                        ))}
                      </div>
                      {hasChildren === true && (
                        <input type="number" min={1} value={numChildren} onChange={e => setNumChildren(e.target.value)}
                          className="form-input mt-2" placeholder="Number of children" />
                      )}
                    </div>

                    {/* Follow-up */}
                    <div className="flex items-center gap-3">
                      <button onClick={() => setNeedsFollowUp(v => !v)}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all
                          ${needsFollowUp ? 'bg-violet-500 border-violet-500' : 'border-warm-300'}`}>
                        {needsFollowUp && <Check size={12} className="text-white" />}
                      </button>
                      <label className="text-sm text-warm-700">Needs follow-up / case management</label>
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="form-label">Staff Notes (optional)</label>
                      <textarea value={notes} onChange={e => setNotes(e.target.value)}
                        className="form-input min-h-[60px] resize-none" placeholder="Any relevant notes…" />
                    </div>

                    <button onClick={handleLogVisitor} className="w-full btn-primary">
                      Log Visit
                    </button>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trend Chart */}
        {visitors.length > 0 && (
          <div className="px-4 pb-2">
            <h2 className="section-title">Visitor Trends (14 days)</h2>
            <div className="card p-4" style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9e8278' }}
                    tickFormatter={d => d.slice(5)} />
                  <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                    formatter={(v: number) => [v, 'Visitors']}
                  />
                  <Bar dataKey="count" fill="#7b6ea6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Health & Stats Section */}
        {consentedVisitors.length > 0 && (
          <>
            <div className="px-4 pb-1">
              <button
                onClick={() => setStatsOpen(o => !o)}
                className="flex items-center justify-between w-full"
              >
                <h2 className="section-title mb-0">Health Overview</h2>
                {statsOpen ? <ChevronUp size={16} className="text-warm-400" /> : <ChevronDown size={16} className="text-warm-400" />}
              </button>
            </div>

            <AnimatePresence>
              {statsOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                >
                  {/* Summary stats */}
                  <div className="grid grid-cols-2 gap-3 px-4 pb-2">
                    {avgHealth && (
                      <div className="stat-card">
                        <div className="stat-number text-violet-600">{avgHealth}/5</div>
                        <div className="stat-label">Avg Health Rating</div>
                      </div>
                    )}
                    {avgBMI && (
                      <div className="stat-card">
                        <div className={`stat-number ${bmiCategory(avgBMI).color}`}>{avgBMI}</div>
                        <div className="stat-label">Avg BMI · {bmiCategory(avgBMI).label}</div>
                      </div>
                    )}
                    <div className="stat-card">
                      <div className="stat-number text-amber-600">
                        {consentedVisitors.filter(v => v.needsFollowUp).length}
                      </div>
                      <div className="stat-label">Need Follow-up</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-number text-sage-600">
                        {consentedVisitors.filter(v => v.hasChildren).length}
                      </div>
                      <div className="stat-label">Have Children</div>
                    </div>
                  </div>

                  {/* Housing breakdown pie */}
                  {housingBreakdown.length > 0 && (
                    <div className="px-4 pb-2">
                      <h2 className="section-title">Housing Status</h2>
                      <div className="card p-4" style={{ height: 200 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={housingBreakdown}
                              cx="50%"
                              cy="50%"
                              outerRadius={70}
                              dataKey="value"
                              label={({ name, percent }) =>
                                `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                              labelLine={false}
                            >
                              {housingBreakdown.map((_, i) => (
                                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 11 }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Health rating trend */}
                  {healthTrend.some(d => d.avgHealth !== null) && (
                    <div className="px-4 pb-2">
                      <h2 className="section-title">Health Rating Trend</h2>
                      <div className="card p-4" style={{ height: 150 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={healthTrend} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                            <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9e8278' }} tickFormatter={d => d.slice(5)} />
                            <YAxis domain={[0, 5]} tick={{ fontSize: 9, fill: '#9e8278' }} />
                            <Tooltip
                              contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                              formatter={(v: number) => [v?.toFixed(1), 'Avg Health']}
                            />
                            <Line type="monotone" dataKey="avgHealth" stroke="#7b6ea6" strokeWidth={2}
                              dot={{ r: 3 }} connectNulls />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* Recent visitors */}
        {visitors.length > 0 && (
          <div className="px-4 pb-8">
            <button
              onClick={() => setHistoryOpen(o => !o)}
              className="flex items-center justify-between w-full mb-2"
            >
              <h2 className="section-title mb-0">Recent Visits ({visitors.length})</h2>
              {historyOpen ? <ChevronUp size={16} className="text-warm-400" /> : <ChevronDown size={16} className="text-warm-400" />}
            </button>

            <AnimatePresence>
              {historyOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="card divide-y divide-warm-100"
                >
                  {visitors.slice(0, 20).map((v, i) => (
                    <div key={v.id} className="px-4 py-3 flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                        ${v.consentGiven ? 'bg-violet-100' : 'bg-warm-100'}`}>
                        {v.consentGiven ? (
                          <Activity size={14} className="text-violet-600" />
                        ) : (
                          <Users size={14} className="text-warm-500" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-warm-900">
                          Visit #{visitors.length - i}
                          {v.needsFollowUp && (
                            <span className="ml-2 text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">Follow-up needed</span>
                          )}
                        </div>
                        <div className="text-xs text-warm-400 mt-0.5">
                          {formatDate(v.visitDate)}
                          {v.age && ` · Age ${v.age}`}
                          {v.housingStatus && ` · ${HOUSING_LABELS[v.housingStatus]}`}
                        </div>
                        {v.consentGiven && (v.healthRating || v.bmi) && (
                          <div className="flex gap-3 mt-1">
                            {v.healthRating && (
                              <span className="text-[10px] text-violet-600 bg-violet-50 px-1.5 py-0.5 rounded-full">
                                Health: {v.healthRating}/5
                              </span>
                            )}
                            {v.bmi && (
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full bg-warm-50 ${bmiCategory(v.bmi).color}`}>
                                BMI: {v.bmi}
                              </span>
                            )}
                          </div>
                        )}
                        {!v.consentGiven && (
                          <span className="text-[10px] text-warm-400">Anonymous visit</span>
                        )}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {visitors.length === 0 && (
          <div className="px-4 pb-8 text-center">
            <div className="text-5xl mb-3">👥</div>
            <p className="text-warm-500 text-sm">No visitors logged yet.<br />Tap &quot;Log New Visitor&quot; to get started.</p>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  )
}
