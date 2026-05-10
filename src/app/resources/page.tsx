'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeft, Search, Phone, Clock, MapPin, ExternalLink, Heart } from 'lucide-react'
import BottomNav from '@/components/layout/BottomNav'

const TYPES = ['All', 'Shelter', 'Food', 'Health', 'Social Services', 'Employment', 'Legal Aid', 'Youth'] as const
type ResourceType = (typeof TYPES)[number]

interface Resource {
  name: string
  type: Exclude<ResourceType, 'All'>
  address: string
  phone?: string
  hours?: string
  desc: string
  link?: string
  urgent?: boolean
  walkIn?: boolean
}

const RESOURCES: Resource[] = [
  // Shelter
  {
    name: 'Yolo County Housing',
    type: 'Shelter',
    address: '25 N Cottonwood St, Woodland, CA',
    phone: '(530) 668-5272',
    hours: 'Mon–Fri 8am–5pm',
    desc: 'Coordinated Entry System (CES) access point for emergency shelter placement and long-term housing assistance across Yolo County.',
    link: 'https://www.yolocountyhcd.com',
    urgent: true,
  },
  {
    name: 'Room at the Inn (Davis)',
    type: 'Shelter',
    address: '1220 B St, Davis, CA 95616',
    phone: '(530) 219-7048',
    hours: 'Nightly check-in 7pm (seasonal)',
    desc: 'Emergency overnight shelter hosted by Davis faith communities during cold months. Rotating church locations.',
    urgent: true,
    walkIn: true,
  },
  {
    name: 'Sacramento Steps Forward — 211',
    type: 'Shelter',
    address: 'Call 211 (phone/text)',
    phone: '211',
    hours: '24 hours / 7 days',
    desc: 'Crisis line and referral hub for shelter, food, mental health, and social services. Covers Sacramento & Yolo County.',
    urgent: true,
    walkIn: false,
  },
  // Food
  {
    name: 'Yolo Food Bank',
    type: 'Food',
    address: '233 Harter Ave, Woodland, CA 95776',
    phone: '(530) 668-0690',
    hours: 'Mon–Fri 8am–4pm · Mobile pantry schedule online',
    desc: 'Free food distributions across Yolo County, including mobile pantry stops in Davis. No ID required for most sites.',
    link: 'https://www.yolofoodbank.org',
    walkIn: true,
  },
  {
    name: 'Davis Community Meals',
    type: 'Food',
    address: '646 A St, Davis, CA 95616',
    hours: 'Sun & Wed 5:30–7pm',
    desc: 'Free community dinners open to all. No registration needed. Vegetarian options available. Pet-friendly outdoor seating.',
    walkIn: true,
    urgent: false,
  },
  {
    name: 'The Pantry (UC Davis)',
    type: 'Food',
    address: '101 North Hall, UC Davis',
    hours: 'Mon–Fri 10am–6pm',
    desc: 'Free grocery-style pantry for UC Davis students and Yolo County community members. Accepts CalFresh.',
    link: 'https://pantry.ucdavis.edu',
    walkIn: true,
  },
  {
    name: 'Second Harvest of the Greater Valley',
    type: 'Food',
    address: '3315 Marysville Blvd, Sacramento, CA',
    phone: '(209) 239-2091',
    hours: 'Mon–Fri 8am–4:30pm',
    desc: 'Distributes over 100,000 lbs of food per week across 13 counties. Find nearest pantry at their site.',
    link: 'https://www.shfb.org',
  },
  // Health
  {
    name: 'Communicare Health Centers',
    type: 'Health',
    address: '500 Jefferson Blvd, West Sacramento, CA',
    phone: '(916) 375-7150',
    hours: 'Mon–Fri 8am–5pm',
    desc: 'FQHC offering sliding-scale primary care, dental, behavioral health, and pharmacy. Serves uninsured and Medi-Cal patients.',
    link: 'https://www.communicarehealth.org',
    walkIn: true,
  },
  {
    name: 'Yolo County Mental Health',
    type: 'Health',
    address: '137 N Cottonwood St, Woodland, CA',
    phone: '(800) 545-0817',
    hours: 'Crisis line 24/7 · Clinic Mon–Fri 8am–5pm',
    desc: 'Outpatient mental health services, crisis support, and substance use treatment. Medi-Cal accepted. Walk-in crisis appointments available.',
    urgent: true,
  },
  {
    name: 'Sutter Davis Hospital Emergency',
    type: 'Health',
    address: '2000 Sutter Pl, Davis, CA 95616',
    phone: '(530) 757-5111',
    hours: '24 / 7 Emergency',
    desc: 'Emergency care available regardless of ability to pay. Financial assistance programs available — ask the social worker.',
    urgent: true,
  },
  // Social Services
  {
    name: 'Yolo County HHSA — Benefits',
    type: 'Social Services',
    address: '20 N Cottonwood St, Woodland, CA',
    phone: '(530) 661-2750',
    hours: 'Mon–Fri 8am–5pm',
    desc: 'Apply for CalFresh (SNAP), Medi-Cal, General Relief, CalWORKS, and emergency housing assistance.',
    link: 'https://www.yolocounty.gov/health-human-services',
  },
  {
    name: 'Human Race — Yolo Crisis Nursery',
    type: 'Social Services',
    address: '600 A St, Davis, CA',
    phone: '(530) 757-5558',
    hours: '24 / 7 crisis child care',
    desc: 'Free temporary child care for families in crisis. Accepts children 0–5 up to 72 hours to allow parents to stabilize.',
    urgent: true,
  },
  {
    name: 'Davis Social Services',
    type: 'Social Services',
    address: '226 F St, Davis, CA 95616',
    phone: '(530) 757-5380',
    hours: 'Mon–Fri 9am–5pm',
    desc: 'City of Davis social services: rent/utility assistance, referrals, transportation, and emergency basic needs.',
    walkIn: true,
  },
  // Employment
  {
    name: 'Yolo Employment Connection (America\'s Job Center)',
    type: 'Employment',
    address: '25 N Cottonwood St, Woodland, CA',
    phone: '(530) 661-2740',
    hours: 'Mon–Fri 8am–5pm',
    desc: 'Free job search assistance, resume help, skills training, and workshops. CalJobs and employment navigator on site.',
    link: 'https://yec.yolocounty.org',
  },
  {
    name: 'Yolo Mutual Aid Network',
    type: 'Employment',
    address: 'Virtual / Community-wide',
    desc: 'Peer-to-peer mutual aid for gig work, day labor, skill swaps, childcare exchanges. Facebook group + text hotline.',
  },
  // Legal Aid
  {
    name: 'Legal Services of Northern California',
    type: 'Legal Aid',
    address: '517 12th St, Sacramento, CA',
    phone: '(916) 551-2150',
    hours: 'Mon–Fri 9am–12pm (intake)',
    desc: 'Free civil legal aid: eviction defense, benefits, family, immigration, consumer. Yolo County residents served.',
    link: 'https://www.lsnc.net',
  },
  {
    name: 'UC Davis Law — King Hall Clinics',
    type: 'Legal Aid',
    address: 'King Hall, UC Davis School of Law',
    phone: '(530) 752-7463',
    desc: 'Law student clinics under faculty supervision. Covers immigration, small business, farmworker, and community development law.',
    link: 'https://law.ucdavis.edu/clinics',
  },
  // Youth
  {
    name: 'DJUSD McKinney-Vento Liaison',
    type: 'Youth',
    address: 'Davis Joint Unified School District',
    phone: '(530) 757-5300',
    desc: 'Immediate school enrollment for homeless youth (ages 4–18) regardless of documents. Transportation provided. Contact school office.',
    urgent: true,
  },
  {
    name: 'YES Nature to Neighborhoods (Youth)',
    type: 'Youth',
    address: '2010 Shibumi Ln, Davis, CA',
    phone: '(530) 297-5437',
    hours: 'Seasonal programs — check site',
    desc: 'Free and sliding-scale outdoor education programs for youth experiencing housing instability. Scholarships available.',
  },
]

const TYPE_ICONS: Record<Exclude<ResourceType, 'All'>, string> = {
  'Shelter': '🏠',
  'Food': '🥫',
  'Health': '💚',
  'Social Services': '🤝',
  'Employment': '💼',
  'Legal Aid': '⚖️',
  'Youth': '🎒',
}

const TYPE_COLORS: Record<Exclude<ResourceType, 'All'>, string> = {
  'Shelter':         'bg-rose-50 text-rose-700 border-rose-200',
  'Food':            'bg-amber-50 text-amber-700 border-amber-200',
  'Health':          'bg-sage-50 text-sage-700 border-sage-200',
  'Social Services': 'bg-blue-50 text-blue-700 border-blue-200',
  'Employment':      'bg-violet-50 text-violet-700 border-violet-200',
  'Legal Aid':       'bg-stone-50 text-stone-700 border-stone-200',
  'Youth':           'bg-pink-50 text-pink-700 border-pink-200',
}

export default function ResourcesPage() {
  const [query, setQuery] = useState('')
  const [activeType, setActiveType] = useState<ResourceType>('All')

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    return RESOURCES.filter(r => {
      if (activeType !== 'All' && r.type !== activeType) return false
      if (q && !r.name.toLowerCase().includes(q) && !r.desc.toLowerCase().includes(q) && !r.address.toLowerCase().includes(q)) return false
      return true
    })
  }, [query, activeType])

  return (
    <div className="page-container">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-warm-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="p-1.5 rounded-lg hover:bg-warm-100 text-warm-400">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="font-serif text-lg text-rose-900 leading-tight">Community Resources</h1>
            <p className="text-[10px] text-warm-400">Yolo &amp; Sacramento County · updated May 2026</p>
          </div>
        </div>
        <Heart size={18} className="text-rose-400" />
      </header>

      <div className="page-content">
        <div className="bg-gradient-to-r from-sage-50 to-amber-50 px-4 py-3 border-b border-warm-100">
          <p className="text-xs text-warm-600 leading-relaxed">
            Free local services for people experiencing housing instability, food insecurity, or other challenges.
            Share this with anyone who needs it. 
            <Link href="/wellbeing" className="text-rose-600 font-medium ml-1">→ Personal wellbeing portal</Link>
          </p>
        </div>

        {/* Search */}
        <div className="px-4 pt-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-warm-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search resources…"
              className="form-input pl-9 w-full text-sm py-2.5"
            />
          </div>
        </div>

        {/* Type filter chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pt-3 pb-1">
          {TYPES.map(t => (
            <button
              key={t}
              onClick={() => setActiveType(t)}
              className={`flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                activeType === t
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white text-warm-600 border-warm-200 hover:border-warm-300'
              }`}
            >
              {t !== 'All' && `${TYPE_ICONS[t as Exclude<ResourceType,'All'>]} `}{t}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="px-4 pt-3 pb-24 space-y-3">
          {filtered.length === 0 && (
            <div className="card px-4 py-8 text-center text-warm-400 text-sm">
              No resources match your search. Try a different keyword.
            </div>
          )}
          {filtered.map((r, i) => (
            <div key={i} className={`card overflow-hidden ${r.urgent ? 'border-l-4 border-rose-400' : ''}`}>
              <div className="px-4 py-3">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-warm-900">{r.name}</span>
                      {r.urgent && (
                        <span className="text-[10px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded-full font-medium border border-rose-200">
                          Urgent
                        </span>
                      )}
                      {r.walkIn && (
                        <span className="text-[10px] bg-sage-100 text-sage-700 px-1.5 py-0.5 rounded-full font-medium border border-sage-200">
                          Walk-in
                        </span>
                      )}
                    </div>
                    <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border mt-1 ${TYPE_COLORS[r.type]}`}>
                      {TYPE_ICONS[r.type]} {r.type}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-warm-600 leading-relaxed mb-2">{r.desc}</p>

                <div className="space-y-1">
                  {r.address && (
                    <div className="flex items-start gap-1.5 text-xs text-warm-500">
                      <MapPin size={12} className="mt-0.5 flex-shrink-0" />
                      <span>{r.address}</span>
                    </div>
                  )}
                  {r.phone && (
                    <a href={`tel:${r.phone.replace(/\D/g, '')}`} className="flex items-center gap-1.5 text-xs text-rose-600 hover:underline">
                      <Phone size={12} className="flex-shrink-0" />
                      <span>{r.phone}</span>
                    </a>
                  )}
                  {r.hours && (
                    <div className="flex items-start gap-1.5 text-xs text-warm-400">
                      <Clock size={12} className="mt-0.5 flex-shrink-0" />
                      <span>{r.hours}</span>
                    </div>
                  )}
                  {r.link && (
                    <a href={r.link} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-violet-600 hover:underline">
                      <ExternalLink size={12} className="flex-shrink-0" />
                      <span>{r.link.replace('https://', '')}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}

          <div className="card px-4 py-4 text-center">
            <p className="text-xs text-warm-500 leading-relaxed">
              Missing a resource? Contact <strong>211</strong> (call or text) for Yolo &amp; Sacramento County.
              In a life-threatening emergency, call <strong>911</strong>.
            </p>
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
