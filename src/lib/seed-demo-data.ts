/**
 * Generates ~90 days of realistic demo data for SoGo.
 * Call seedDemoData() from Settings → "Load Demo Data".
 * Populates: sogo_activity_v1, wellspring_visitors, wellspring_tasks, sogo_guest_*.
 */
import type { DonationActivity, DistributionActivity, StockSnapshot } from './sogo-logs'
import type { Task, Visitor, GuestCheckIn } from '@/types'

const CATS = ['Clothing', 'Hygiene', 'Food', 'Baby & Kids', 'Bedding', 'Shoes', 'Household', 'Miscellaneous']

const CAT_ITEMS: Record<string, string[]> = {
  'Clothing':      ['T-Shirts (Adult M)', 'Jeans (32×30)', 'Winter Jackets (L)', 'Hoodies (XL)', 'Sweatpants (M)', 'Button-Up Shirts (M)'],
  'Hygiene':       ['Shampoo', 'Toothbrush Kits', 'Deodorant (Unscented)', 'Feminine Pads', 'Body Wash', 'Razors', 'Lotion'],
  'Food':          ['Canned Beans', 'Rice (5 lb)', 'Pasta', 'Canned Soup', 'Granola Bars', 'Peanut Butter', 'Oatmeal Packets'],
  'Baby & Kids':   ['Diapers (Size 3)', 'Diapers (Size 4)', 'Baby Formula', 'Baby Wipes', 'Baby Lotion'],
  'Bedding':       ['Twin Sheets', 'Fleece Blankets', 'Pillows', 'Sleeping Bag'],
  'Shoes':         ['Sneakers (M 10)', 'Boots (W 7)', 'Sandals (M 9)', 'Kids Shoes (4)'],
  'Household':     ['Dish Soap', 'Laundry Pods', 'Paper Towels', 'Trash Bags', 'Cleaning Spray'],
  'Miscellaneous': ['Backpacks', 'School Supplies Kit', 'Books (Adult)', 'Playing Cards', 'Notebooks'],
}

const RECIPIENT_TYPES = ['Walk-in', 'Resident', 'Walk-in', 'Walk-in', 'Resident', 'Partner Org']

const VOLUNTEERS = [
  { email: 'sarah@sogo.org', label: 'Sarah M.' },
  { email: 'james@sogo.org', label: 'James K.' },
  { email: 'priya@sogo.org', label: 'Priya R.' },
  { email: 'demo@sogo.org',  label: 'You (Demo)' },
]

const HOUSING_STATUSES: ('unhoused' | 'transitional' | 'housed' | 'prefer_not_to_say')[] = [
  'unhoused', 'unhoused', 'unhoused', 'transitional', 'transitional', 'housed', 'prefer_not_to_say',
]

const GOAL_NOTES = [
  'Need help getting my birth certificate replaced',
  'Working on getting a state ID',
  'Looking for temp work — have experience in warehousing',
  'Kids need school shoes before Monday',
  'Need winter coat before it gets colder',
  'Following up on shelter waitlist',
  undefined, undefined, undefined,
]

function rng(seed: number): number {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.floor(rng(seed) * arr.length)]
}

function randInt(min: number, max: number, seed: number): number {
  return Math.floor(rng(seed) * (max - min + 1)) + min
}

export function seedDemoData(): void {
  const now = new Date()
  const donations: DonationActivity[] = []
  const distributions: DistributionActivity[] = []
  const snapshots: StockSnapshot[] = []

  // Start with a realistic base stock
  const catTotals: Record<string, number> = {
    'Clothing': 185, 'Hygiene': 130, 'Food': 220, 'Baby & Kids': 78,
    'Bedding': 52, 'Shoes': 90, 'Household': 65, 'Miscellaneous': 42,
  }

  let globalSeed = 42

  for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
    const date = new Date(now)
    date.setDate(date.getDate() - daysAgo)
    const dateKey = date.toISOString().split('T')[0]
    const dow = date.getDay() // 0=Sun

    // Weekend donation spikes
    const isDonationHeavy = dow === 0 || dow === 6
    const numDonations = isDonationHeavy
      ? randInt(3, 7, ++globalSeed)
      : randInt(1, 3, ++globalSeed)

    for (let i = 0; i < numDonations; i++) {
      const cat = pick(CATS, ++globalSeed)
      const items = CAT_ITEMS[cat]
      const itemName = pick(items, ++globalSeed)
      const qty = randInt(3, 18, ++globalSeed)
      const vol = pick(VOLUNTEERS, ++globalSeed)

      catTotals[cat] = (catTotals[cat] ?? 0) + qty

      const at = new Date(date)
      at.setHours(randInt(9, 17, ++globalSeed))
      at.setMinutes(randInt(0, 59, ++globalSeed))

      donations.push({
        id: `d-${daysAgo}-${i}`,
        at: at.toISOString(),
        volunteerEmail: vol.email,
        volunteerLabel: vol.label,
        itemName,
        category: cat,
        quantity: qty,
        inventoryItemId: `demo-${cat.toLowerCase().replace(/\s/g, '-')}`,
        stockAfter: catTotals[cat],
      })
    }

    // Weekday distribution spikes
    const isDistHeavy = dow >= 1 && dow <= 5
    const numDist = isDistHeavy
      ? randInt(3, 8, ++globalSeed)
      : randInt(1, 3, ++globalSeed)

    for (let i = 0; i < numDist; i++) {
      // Weight toward Hygiene, Clothing, Food (most-needed)
      const catWeighted = [
        ...CATS,
        'Hygiene', 'Clothing', 'Food', 'Food', 'Hygiene',
      ]
      const cat = pick(catWeighted, ++globalSeed)
      const items = CAT_ITEMS[cat]
      const itemName = pick(items, ++globalSeed)
      const qty = randInt(1, 5, ++globalSeed)
      const vol = pick(VOLUNTEERS, ++globalSeed)
      const recipientType = pick(RECIPIENT_TYPES, ++globalSeed)

      catTotals[cat] = Math.max(0, (catTotals[cat] ?? 0) - qty)

      const at = new Date(date)
      at.setHours(randInt(10, 18, ++globalSeed))
      at.setMinutes(randInt(0, 59, ++globalSeed))

      distributions.push({
        id: `g-${daysAgo}-${i}`,
        at: at.toISOString(),
        volunteerEmail: vol.email,
        volunteerLabel: vol.label,
        itemName,
        category: cat,
        quantity: qty,
        inventoryItemId: `demo-${cat.toLowerCase().replace(/\s/g, '-')}`,
        stockAfter: catTotals[cat],
        recipientType,
      })
    }

    const totalUnits = Object.values(catTotals).reduce((s, v) => s + v, 0)
    snapshots.push({
      id: `snap-${daysAgo}`,
      at: new Date(date).toISOString(),
      dateKey,
      categoryTotals: { ...catTotals },
      totalUnits,
    })
  }

  localStorage.setItem(
    'sogo_activity_v1',
    JSON.stringify({
      donations: donations.slice(0, 800),
      distributions: distributions.slice(0, 800),
      snapshots,
    })
  )

  // ── Visitor records ──────────────────────────────────────────────────────────
  const visitors: Visitor[] = []
  let vs = 100
  const NOTES_LIST = [
    'Needs referral to county housing navigator',
    'Has 2 kids in local school — needs backpacks',
    'Interested in job readiness program',
    'Follow-up needed for ID replacement',
    undefined,
  ]
  for (let i = 0; i < 42; i++) {
    const daysBack = randInt(0, 30, ++vs)
    const vd = new Date(now)
    vd.setDate(vd.getDate() - daysBack)
    const hasConsent = rng(++vs) > 0.28
    const hs = pick(HOUSING_STATUSES, ++vs)
    const h = randInt(152, 188, ++vs)
    const w = randInt(48, 100, ++vs)
    const bmi = Math.round((w / (h / 100) ** 2) * 10) / 10
    const children = rng(++vs) > 0.55

    visitors.push({
      id: `v-${i}`,
      visitDate: vd.toISOString(),
      consentGiven: hasConsent,
      age: hasConsent ? randInt(19, 68, ++vs) : undefined,
      heightCm: hasConsent ? h : undefined,
      weightKg: hasConsent ? w : undefined,
      housingStatus: hasConsent ? hs : undefined,
      healthRating: hasConsent ? (randInt(1, 5, ++vs) as 1 | 2 | 3 | 4 | 5) : undefined,
      hasChildren: hasConsent ? children : undefined,
      numberOfChildren: (hasConsent && children) ? randInt(1, 4, ++vs) : undefined,
      needsFollowUp: hasConsent ? rng(++vs) > 0.65 : undefined,
      notes: hasConsent && rng(++vs) > 0.7 ? (pick(NOTES_LIST, ++vs) ?? undefined) : undefined,
      bmi: hasConsent ? bmi : undefined,
    })
  }
  localStorage.setItem('wellspring_visitors', JSON.stringify(visitors))

  // ── Guest wellbeing check-ins ─────────────────────────────────────────────
  const checkins: GuestCheckIn[] = []
  for (let i = 13; i >= 0; i--) {
    const ci = new Date(now)
    ci.setDate(ci.getDate() - i)
    // Simulate gradual improvement
    const base = i > 7 ? 2 : 3
    const goalIdx = i < 3 ? i : undefined
    checkins.push({
      id: `ci-${i}`,
      at: ci.toISOString(),
      mood: Math.min(5, base + randInt(0, 1, i * 7)) as 1 | 2 | 3 | 4 | 5,
      stress: Math.max(1, (i > 7 ? 4 : 3) - randInt(0, 1, i * 13)) as 1 | 2 | 3 | 4 | 5,
      housingToday: i > 9 ? 'unhoused' : i > 4 ? 'transitional' : 'transitional',
      goalNote: goalIdx !== undefined ? pick(GOAL_NOTES.filter(Boolean) as string[], i) : undefined,
    })
  }
  localStorage.setItem('sogo_guest_checkins', JSON.stringify(checkins))
  localStorage.setItem(
    'sogo_guest_wellbeing_profile',
    JSON.stringify({
      nickname: 'Alex',
      consentAt: new Date(now.getTime() - 14 * 86400000).toISOString(),
    })
  )

  // ── Tasks ────────────────────────────────────────────────────────────────────
  const demoTasks: Task[] = [
    {
      id: 't1',
      title: 'Sort incoming clothing (weekend donation drive)',
      description: '3 bags from St. James Church — sort by size and gender',
      priority: 'high',
      completed: false,
      createdAt: now.toISOString(),
    },
    {
      id: 't2',
      title: 'Restock hygiene cabinet A (deodorant & toothbrushes)',
      priority: 'high',
      completed: false,
      createdAt: new Date(now.getTime() - 86400000).toISOString(),
    },
    {
      id: 't3',
      title: 'Follow up: Davis Community Meals — Friday food pantry partnership',
      priority: 'medium',
      completed: false,
      createdAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
    },
    {
      id: 't4',
      title: 'Photograph shoe donations for online catalog',
      priority: 'low',
      completed: false,
      createdAt: new Date(now.getTime() - 3 * 86400000).toISOString(),
    },
    {
      id: 't5',
      title: 'Update low-stock threshold for diapers (Size 4)',
      priority: 'medium',
      completed: true,
      completedAt: new Date(now.getTime() - 86400000).toISOString(),
      createdAt: new Date(now.getTime() - 4 * 86400000).toISOString(),
    },
    {
      id: 't6',
      title: 'Prepare April distribution summary for board',
      priority: 'medium',
      completed: true,
      completedAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
      createdAt: new Date(now.getTime() - 5 * 86400000).toISOString(),
    },
  ]
  localStorage.setItem('wellspring_tasks', JSON.stringify(demoTasks))
}

/** Returns aggregate totals directly from localStorage logs (no Supabase required) */
export function getLocalLogTotals(): {
  itemsAdded: number
  itemsGiven: number
  uniqueVisitors: number
  weekDistributions: number
} {
  try {
    const raw = localStorage.getItem('sogo_activity_v1')
    if (!raw) return { itemsAdded: 0, itemsGiven: 0, uniqueVisitors: 0, weekDistributions: 0 }
    const store = JSON.parse(raw) as {
      donations?: DonationActivity[]
      distributions?: DistributionActivity[]
    }
    const donations = store.donations ?? []
    const distributions = store.distributions ?? []
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const weekDist = distributions.filter(d => new Date(d.at) >= weekAgo)

    const raw2 = localStorage.getItem('wellspring_visitors')
    const visitors = raw2 ? (JSON.parse(raw2) as { id: string }[]) : []

    return {
      itemsAdded: donations.reduce((s, d) => s + d.quantity, 0),
      itemsGiven: distributions.reduce((s, d) => s + d.quantity, 0),
      uniqueVisitors: visitors.length,
      weekDistributions: weekDist.reduce((s, d) => s + d.quantity, 0),
    }
  } catch {
    return { itemsAdded: 0, itemsGiven: 0, uniqueVisitors: 0, weekDistributions: 0 }
  }
}
