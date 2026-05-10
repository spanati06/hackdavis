import Link from 'next/link'
import { Zap, Lock, BarChart3, Bell, Heart, MapPin, Sparkles } from 'lucide-react'

const FEATURES = [
  { icon: Zap,      label: 'Fast intake',       desc: 'Log donations in under 30 seconds' },
  { icon: Lock,     label: 'Privacy-first',      desc: 'Recipients are anonymized by default' },
  { icon: BarChart3, label: 'Live reports',      desc: 'Logs drive analytics — by category & time range' },
  { icon: Bell,     label: 'Low-stock alerts',   desc: 'Know exactly what you need and when' },
]

const SOCIAL_LINKS = [
  { href: '/wellbeing', icon: Heart,   label: 'Visitor portal',   desc: 'Personal wellbeing dashboard for guests', color: 'from-rose-50 to-amber-50 border-rose-100' },
  { href: '/resources', icon: MapPin,  label: 'Resources',        desc: 'Local shelter, food & health services',   color: 'from-sage-50 to-amber-50 border-sage-100' },
  { href: '/impact',    icon: Sparkles, label: 'Impact report',   desc: 'See community-wide giving metrics',        color: 'from-violet-50 to-rose-50 border-violet-100' },
]

export default function LandingPage() {
  return (
    <main className="min-h-dvh bg-[radial-gradient(ellipse_at_top,_#fff5f0_0%,_#f5ede6_45%,_#ebe4dc_100%)]
                     flex flex-col items-center px-6 py-10 max-w-sm mx-auto">

      <div className="w-20 h-20 rounded-[28px] bg-gradient-to-br from-rose-500 via-amber-600 to-violet-700
                      flex items-center justify-center text-4xl shadow-[0_20px_60px_rgba(180,80,60,0.35)] mb-8 mt-4">
        S
      </div>

      <div className="text-[11px] font-bold tracking-[0.45em] text-rose-500/90 uppercase mb-3">
        SoGo
      </div>

      <h1 className="font-serif text-4xl text-warm-900 text-center leading-tight mb-3">
        Operations,<br />on the floor
      </h1>

      <p className="text-warm-600 text-center text-sm leading-relaxed mb-2 max-w-[280px]">
        Fast donation intake, distribution tracking, and real-time reporting for teams on the ground.
      </p>
      <p className="text-rose-600 text-center text-xs font-semibold mb-8">
        ✊ Built for social good · HackDavis 2026
      </p>

      <div className="grid grid-cols-2 gap-2.5 w-full mb-8">
        {FEATURES.map(({ icon: Icon, label, desc }) => (
          <div key={label}
            className="bg-white/90 backdrop-blur-sm rounded-2xl border border-warm-200/80 p-3.5
                       shadow-[0_8px_30px_rgba(45,31,23,0.06)] flex flex-col gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-50 to-amber-50 flex items-center justify-center border border-warm-100">
              <Icon size={16} className="text-rose-600" />
            </div>
            <div>
              <div className="text-xs font-semibold text-warm-800">{label}</div>
              <div className="text-[10px] text-warm-500 mt-0.5 leading-relaxed">{desc}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Public community links — no login required */}
      <div className="w-full mb-6 space-y-2">
        <p className="text-[11px] text-warm-400 uppercase tracking-widest font-semibold text-center mb-2">
          Community tools · no login needed
        </p>
        {SOCIAL_LINKS.map(({ href, icon: Icon, label, desc, color }) => (
          <Link key={href} href={href}
            className={`flex items-center gap-3 w-full bg-gradient-to-r ${color} border rounded-2xl px-4 py-3 hover:opacity-90 active:scale-[0.98] transition-all`}>
            <Icon size={18} className="text-rose-600 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-warm-800">{label}</div>
              <div className="text-[11px] text-warm-500">{desc}</div>
            </div>
            <span className="text-warm-400 text-xs">→</span>
          </Link>
        ))}
      </div>

      <Link href="/login"
        className="btn-primary w-full text-center text-base py-4 rounded-2xl shadow-[0_16px_40px_rgba(201,98,74,0.35)] mb-3">
        Staff / Volunteer sign in →
      </Link>

      <Link href="/dashboard"
        className="w-full text-center py-3 rounded-2xl border border-warm-200 bg-white/80 text-warm-700 text-sm font-medium hover:bg-white transition-colors mb-3">
        Try demo (no account needed)
      </Link>

      <Link href="/signup" className="text-sm text-rose-700 font-medium mt-1 hover:text-rose-900">
        Create account
      </Link>

      <p className="text-[11px] text-warm-400 mt-8 text-center leading-relaxed pb-4">
        Mobile-first · privacy-first · open source · Supabase-powered
      </p>
    </main>
  )
}
