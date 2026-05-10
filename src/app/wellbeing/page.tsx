'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {
  Heart, Send, LineChart as LineChartIcon, MessageCircle, Home, Shield, QrCode,
} from 'lucide-react'

const QRCodeSVG = dynamic(() => import('qrcode.react').then(m => ({ default: m.QRCodeSVG })), { ssr: false })
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts'
import type { HousingStatus, GuestCheckIn, GuestWellbeingProfile } from '@/types'
import type { ChatMessage } from '@/lib/wellbeing-chat'

const PROFILE_KEY = 'sogo_guest_wellbeing_profile'
const CHECKINS_KEY = 'sogo_guest_checkins'

const HOUSING_OPTIONS: { value: HousingStatus | ''; label: string }[] = [
  { value: '', label: 'Prefer not to say' },
  { value: 'unhoused', label: 'Unhoused / in shelter / outdoors' },
  { value: 'transitional', label: 'Transitional housing' },
  { value: 'housed', label: 'Housed' },
  { value: 'prefer_not_to_say', label: 'Rather not label' },
]

export default function WellbeingPortalPage() {
  const [profile, setProfile] = useState<GuestWellbeingProfile>({})
  const [checkins, setCheckins] = useState<GuestCheckIn[]>([])
  const [nicknameInput, setNicknameInput] = useState('')
  const [consentOk, setConsentOk] = useState(false)

  const [mood, setMood] = useState(3)
  const [stress, setStress] = useState(3)
  const [housingToday, setHousingToday] = useState<HousingStatus | ''>('')
  const [goalNote, setGoalNote] = useState('')

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Welcome. This space is for gentle ideas — meals, sleep, paperwork, housing navigation — not medical advice. What feels hardest today?',
    },
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  useEffect(() => {
    try {
      const p = localStorage.getItem(PROFILE_KEY)
      if (p) {
        const parsed = JSON.parse(p) as GuestWellbeingProfile
        setProfile(parsed)
        if (parsed.nickname) setNicknameInput(parsed.nickname)
        if (parsed.consentAt) setConsentOk(true)
      }
      const c = localStorage.getItem(CHECKINS_KEY)
      if (c) setCheckins(JSON.parse(c) as GuestCheckIn[])
    } catch { /* ignore */ }
  }, [])

  const persistProfile = useCallback((next: GuestWellbeingProfile) => {
    setProfile(next)
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
  }, [])

  const persistCheckins = useCallback((next: GuestCheckIn[]) => {
    setCheckins(next)
    localStorage.setItem(CHECKINS_KEY, JSON.stringify(next))
  }, [])

  const saveNickname = () => {
    const n = nicknameInput.trim()
    persistProfile({
      ...profile,
      nickname: n || undefined,
      consentAt: consentOk ? profile.consentAt ?? new Date().toISOString() : undefined,
    })
  }

  const saveCheckIn = () => {
    if (!consentOk) return
    const row: GuestCheckIn = {
      id: `${Date.now()}`,
      at: new Date().toISOString(),
      mood,
      stress,
      housingToday: housingToday || undefined,
      goalNote: goalNote.trim() || undefined,
    }
    persistCheckins([row, ...checkins])
    setGoalNote('')
  }

  const moodSeries = useMemo(() => {
    const sorted = [...checkins].sort(
      (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
    )
    return sorted.slice(-14).map(c => ({
      day: c.at.slice(5, 10),
      mood: c.mood,
      stress: c.stress,
    }))
  }, [checkins])

  const sendChat = async () => {
    const text = chatInput.trim()
    if (!text || chatLoading) return
    const nextMsgs: ChatMessage[] = [...messages, { role: 'user', content: text }]
    setMessages(nextMsgs)
    setChatInput('')
    setChatLoading(true)
    try {
      const res = await fetch('/api/wellbeing-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMsgs,
          profile: {
            nickname: profile.nickname ?? nicknameInput.trim(),
            checkins,
          },
        }),
      })
      const data = await res.json()
      const reply = typeof data.reply === 'string' ? data.reply : 'Try again in a moment.'
      setMessages([...nextMsgs, { role: 'assistant', content: reply }])
    } catch {
      setMessages([
        ...nextMsgs,
        {
          role: 'assistant',
          content: 'Could not reach the assistant. Check your connection and try again.',
        },
      ])
    } finally {
      setChatLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-rose-50/80 to-warm-50 pb-24">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-warm-100 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="text-rose-500" size={22} />
          <div>
            <h1 className="font-serif text-lg text-rose-900 leading-tight">Your wellbeing</h1>
            <p className="text-[10px] text-warm-400">Private on this device · not medical advice</p>
          </div>
        </div>
        <Link
          href="/"
          className="text-xs text-warm-500 flex items-center gap-1 hover:text-rose-700"
        >
          <Home size={14} /> Staff home
        </Link>
      </header>

      <div className="px-4 pt-4 space-y-6 max-w-lg mx-auto">
        <section className="card p-4 border border-amber-100 bg-amber-50/50">
          <div className="flex gap-2 mb-2">
            <Shield size={18} className="text-amber-700 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-warm-700 leading-relaxed">
              Check-ins and chat notes stay in your browser unless your organization connects a secure account later.
              If you are in crisis, call <strong>988</strong> or <strong>911</strong>.
            </div>
          </div>
          <label className="flex items-start gap-2 cursor-pointer text-xs text-warm-800">
            <input
              type="checkbox"
              checked={consentOk}
              onChange={e => {
                const ok = e.target.checked
                setConsentOk(ok)
                if (ok) persistProfile({ ...profile, consentAt: new Date().toISOString() })
                else persistProfile({ ...profile, consentAt: undefined })
              }}
              className="mt-1 rounded border-warm-300"
            />
            <span>I understand — save my optional wellbeing entries on this device only.</span>
          </label>
        </section>

        <section className="card p-4 space-y-3">
          <h2 className="font-serif text-base text-warm-900 flex items-center gap-2">
            <LineChartIcon size={18} className="text-violet-600" /> Personal dashboard
          </h2>
          <div className="space-y-2">
            <label className="text-xs text-warm-500">What should we call you?</label>
            <div className="flex gap-2">
              <input
                value={nicknameInput}
                onChange={e => setNicknameInput(e.target.value)}
                placeholder="Nickname (optional)"
                className="form-input flex-1 text-sm py-2"
                disabled={!consentOk}
              />
              <button
                type="button"
                onClick={saveNickname}
                disabled={!consentOk}
                className="btn-secondary text-xs px-3 py-2 whitespace-nowrap disabled:opacity-40"
              >
                Save
              </button>
            </div>
          </div>

          {moodSeries.length > 1 ? (
            <div className="pt-2">
              <p className="text-xs text-warm-400 mb-2">Mood & stress (last check-ins)</p>
              <div style={{ height: 160 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={moodSeries} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#9e8278' }} />
                    <YAxis domain={[1, 5]} tick={{ fontSize: 10, fill: '#9e8278' }} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Line type="monotone" dataKey="mood" name="Mood" stroke="#c9624a" strokeWidth={2} dot />
                    <Line type="monotone" dataKey="stress" name="Stress" stroke="#7b6ea6" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <p className="text-xs text-warm-400 py-2">
              Add two or more check-ins below to see your trend chart.
            </p>
          )}

          {checkins.length > 0 && (
            <div className="pt-2">
              <p className="text-xs text-warm-400 mb-2">Stress snapshot</p>
              <div style={{ height: 120 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[...checkins].slice(0, 7).reverse().map(c => ({
                      label: c.at.slice(5, 10),
                      stress: c.stress,
                    }))}
                    margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                  >
                    <XAxis dataKey="label" tick={{ fontSize: 9 }} />
                    <YAxis domain={[1, 5]} tick={{ fontSize: 9 }} />
                    <Tooltip />
                    <Bar dataKey="stress" fill="#7b6ea6" radius={[4, 4, 0, 0]} name="Stress" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </section>

        <section className="card p-4 space-y-3">
          <h2 className="font-serif text-base text-warm-900">Quick check-in</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-warm-500 block mb-1">Mood (1–5)</label>
              <input
                type="range"
                min={1}
                max={5}
                value={mood}
                onChange={e => setMood(Number(e.target.value))}
                disabled={!consentOk}
                className="w-full accent-rose-500"
              />
              <span className="text-sm font-medium text-warm-800">{mood}</span>
            </div>
            <div>
              <label className="text-xs text-warm-500 block mb-1">Stress (1–5)</label>
              <input
                type="range"
                min={1}
                max={5}
                value={stress}
                onChange={e => setStress(Number(e.target.value))}
                disabled={!consentOk}
                className="w-full accent-violet-500"
              />
              <span className="text-sm font-medium text-warm-800">{stress}</span>
            </div>
          </div>
          <div>
            <label className="text-xs text-warm-500 block mb-1">Housing today</label>
            <select
              value={housingToday}
              onChange={e => setHousingToday(e.target.value as HousingStatus | '')}
              disabled={!consentOk}
              className="form-input w-full text-sm py-2"
            >
              {HOUSING_OPTIONS.map(o => (
                <option key={o.value || 'x'} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-warm-500 block mb-1">One goal or worry (optional)</label>
            <textarea
              value={goalNote}
              onChange={e => setGoalNote(e.target.value)}
              disabled={!consentOk}
              rows={2}
              placeholder="e.g. ID renewal, kids’ school, foot pain…"
              className="form-input w-full text-sm py-2 resize-none"
            />
          </div>
          <button
            type="button"
            onClick={saveCheckIn}
            disabled={!consentOk}
            className="btn-primary w-full py-2.5 text-sm disabled:opacity-40"
          >
            Save check-in
          </button>
        </section>

        <section className="card p-4 flex flex-col min-h-[320px]">
          <h2 className="font-serif text-base text-warm-900 flex items-center gap-2 mb-3">
            <MessageCircle size={18} className="text-sage-600" /> Chat & ideas
          </h2>
          <p className="text-[11px] text-warm-400 mb-3">
            Suggestions are general wellness ideas for people facing housing instability — always ask staff and clinicians for your situation.
          </p>
          <div className="flex-1 space-y-2 max-h-[280px] overflow-y-auto mb-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`text-xs rounded-xl px-3 py-2 max-w-[95%] whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-rose-100 text-rose-900 ml-auto'
                    : 'bg-warm-50 text-warm-800 border border-warm-100'
                }`}
              >
                {m.content.replace(/\*\*(.*?)\*\*/g, '$1')}
              </div>
            ))}
            {chatLoading && (
              <div className="text-xs text-warm-400 italic px-2">Thinking…</div>
            )}
          </div>
          <div className="flex gap-2">
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendChat())}
              placeholder="Ask about sleep, food, paperwork…"
              className="form-input flex-1 text-sm py-2"
            />
            <button
              type="button"
              onClick={sendChat}
              disabled={chatLoading || !chatInput.trim()}
              className="btn-primary px-4 py-2 disabled:opacity-40"
              aria-label="Send"
            >
              <Send size={18} />
            </button>
          </div>
        </section>

        {/* QR Code for sharing */}
        <section className="card p-4 text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <QrCode size={18} className="text-warm-500" />
            <h2 className="font-serif text-base text-warm-900">Share this portal</h2>
          </div>
          <p className="text-xs text-warm-400">
            Scan or share this QR code so anyone can open their own private wellbeing dashboard.
          </p>
          <div className="flex justify-center">
            <div className="rounded-2xl border border-warm-200 p-3 bg-white inline-block">
              <QRCodeSVG
                value={typeof window !== 'undefined' ? `${window.location.origin}/wellbeing` : 'https://sogo.app/wellbeing'}
                size={140}
                fgColor="#7b3f35"
                bgColor="#ffffff"
                level="M"
              />
            </div>
          </div>
          <p className="text-[10px] text-warm-400">Each person&apos;s data stays private on their own device.</p>
        </section>

        {/* Resources link */}
        <Link href="/resources"
          className="block card px-4 py-3 text-center text-sm font-medium text-sage-700 hover:bg-sage-50 transition-colors">
          🗺 Find local services — shelter, food, health, more →
        </Link>

        <p className="text-center text-[10px] text-warm-400 pb-8">
          Staff log visits separately on the Visitors screen — this portal is just for you on this phone or computer.
        </p>
      </div>
    </div>
  )
}
