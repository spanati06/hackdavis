/**
 * SoGo — unified activity logs + stock snapshots (local persistence).
 * Powers donate/give widgets and report aggregates.
 */
import { createClient } from '@/lib/supabase/client'

const STORAGE_KEY = 'sogo_activity_v1'

export type ActivityPeriod = 'week' | 'month' | 'year' | 'all' | 'custom'

export interface DonationActivity {
  id: string
  at: string
  volunteerEmail: string
  volunteerLabel: string
  itemName: string
  category: string
  quantity: number
  inventoryItemId: string
  stockAfter: number
}

export interface DistributionActivity {
  id: string
  at: string
  volunteerEmail: string
  volunteerLabel: string
  itemName: string
  category: string
  quantity: number
  inventoryItemId: string
  stockAfter: number
  recipientType: string
}

export interface StockSnapshot {
  id: string
  at: string
  /** YYYY-MM-DD in local calendar */
  dateKey: string
  volunteerEmail?: string
  categoryTotals: Record<string, number>
  totalUnits: number
}

interface Store {
  donations: DonationActivity[]
  distributions: DistributionActivity[]
  snapshots: StockSnapshot[]
}

function emptyStore(): Store {
  return { donations: [], distributions: [], snapshots: [] }
}

function readStore(): Store {
  if (typeof window === 'undefined') return emptyStore()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyStore()
    const p = JSON.parse(raw) as Store
    return {
      donations: Array.isArray(p.donations) ? p.donations : [],
      distributions: Array.isArray(p.distributions) ? p.distributions : [],
      snapshots: Array.isArray(p.snapshots) ? p.snapshots : [],
    }
  } catch {
    return emptyStore()
  }
}

function writeStore(s: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  window.dispatchEvent(new CustomEvent('sogo-logs-updated'))
}

function trim<T>(arr: T[], max = 800): T[] {
  return arr.slice(0, max)
}

export function appendDonationActivity(entry: Omit<DonationActivity, 'id'>): void {
  const s = readStore()
  const id = crypto.randomUUID?.() ?? `d-${Date.now()}`
  s.donations = trim([{ ...entry, id }, ...s.donations])
  writeStore(s)
}

export function appendDistributionActivity(entry: Omit<DistributionActivity, 'id'>): void {
  const s = readStore()
  const id = crypto.randomUUID?.() ?? `g-${Date.now()}`
  s.distributions = trim([{ ...entry, id }, ...s.distributions])
  writeStore(s)
}

export function appendStockSnapshot(partial: {
  volunteerEmail?: string
  categoryTotals: Record<string, number>
  totalUnits: number
}): void {
  const s = readStore()
  const at = new Date().toISOString()
  const d = new Date()
  const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const id = crypto.randomUUID?.() ?? `snap-${Date.now()}`
  s.snapshots = trim(
    [{ id, at, dateKey, ...partial }, ...s.snapshots],
    2000
  )
  writeStore(s)
}

/** Aggregate inventory_items by category from Supabase and store snapshot */
export async function recordStockSnapshotFromDb(volunteerEmail?: string): Promise<void> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.from('inventory_items').select('category, quantity')
    if (error) throw error
    const categoryTotals: Record<string, number> = {}
    let totalUnits = 0
    for (const row of data ?? []) {
      const c = String(row.category)
      const q = Number(row.quantity) || 0
      categoryTotals[c] = (categoryTotals[c] ?? 0) + q
      totalUnits += q
    }
    appendStockSnapshot({ volunteerEmail, categoryTotals, totalUnits })
  } catch {
    // offline / missing table — skip silently
  }
}

export function getRecentDonations(limit = 25): DonationActivity[] {
  return readStore().donations.slice(0, limit)
}

export function getRecentDistributions(limit = 25): DistributionActivity[] {
  return readStore().distributions.slice(0, limit)
}

export function getAllSnapshots(): StockSnapshot[] {
  return readStore().snapshots
}

function startOfPeriod(period: ActivityPeriod): Date | null {
  const now = new Date()
  if (period === 'all' || period === 'custom') return null
  const d = new Date(now)
  if (period === 'week') {
    d.setDate(d.getDate() - 7)
    return d
  }
  if (period === 'month') {
    d.setMonth(d.getMonth() - 1)
    return d
  }
  if (period === 'year') {
    d.setFullYear(d.getFullYear() - 1)
    return d
  }
  return d
}

export function filterByCategories<T extends { category: string }>(
  rows: T[],
  categories: string[]
): T[] {
  if (!categories.length) return rows
  const set = new Set(categories)
  return rows.filter(r => set.has(r.category))
}

export function sumDonationsByCategory(
  donations: DonationActivity[],
  categories: string[]
): Record<string, number> {
  const rows = categories.length ? donations.filter(d => categories.includes(d.category)) : donations
  const out: Record<string, number> = {}
  for (const d of rows) {
    out[d.category] = (out[d.category] ?? 0) + d.quantity
  }
  return out
}

export function sumDistributionsByCategory(
  rows: DistributionActivity[],
  categories: string[]
): Record<string, number> {
  const filtered = categories.length ? rows.filter(d => categories.includes(d.category)) : rows
  const out: Record<string, number> = {}
  for (const d of filtered) {
    out[d.category] = (out[d.category] ?? 0) + d.quantity
  }
  return out
}

export function aggregateForReports(options: {
  period: ActivityPeriod
  categories: string[]
  customStart?: Date
  customEnd?: Date
}): {
  itemsAdded: number
  itemsGiven: number
  addedByCategory: Record<string, number>
  givenByCategory: Record<string, number>
  stockSnapshotsInRange: StockSnapshot[]
} {
  const { period, categories, customStart, customEnd } = options
  const s = readStore()
  let start = startOfPeriod(period)
  let end: Date | null = null
  if (period === 'custom' && customStart && customEnd) {
    start = customStart
    end = customEnd
  }

  const inRange = (iso: string) => {
    const t = new Date(iso).getTime()
    if (period === 'custom' && customStart && customEnd) {
      return t >= customStart.getTime() && t <= customEnd.getTime()
    }
    if (start && t < start.getTime()) return false
    if (end && t > end.getTime()) return false
    return true
  }

  const donations = s.donations.filter(d => inRange(d.at))
  const distributions = s.distributions.filter(d => inRange(d.at))
  const cats = categories

  const dFiltered = cats.length ? donations.filter(d => cats.includes(d.category)) : donations
  const gFiltered = cats.length ? distributions.filter(d => cats.includes(d.category)) : distributions

  const itemsAdded = dFiltered.reduce((sum, d) => sum + d.quantity, 0)
  const itemsGiven = gFiltered.reduce((sum, d) => sum + d.quantity, 0)

  const addedByCategory = sumDonationsByCategory(dFiltered, cats)
  const givenByCategory = sumDistributionsByCategory(gFiltered, cats)

  const snapshots = s.snapshots.filter(sn => inRange(sn.at))

  return {
    itemsAdded,
    itemsGiven,
    addedByCategory,
    givenByCategory,
    stockSnapshotsInRange: snapshots,
  }
}

/** One point per calendar day — latest snapshot that day (total warehouse units). */
export function getStockTimeline(
  period: ActivityPeriod,
  customStart?: Date,
  customEnd?: Date
): { date: string; totalUnits: number }[] {
  const s = readStore().snapshots
  let start = startOfPeriod(period)
  let end: Date | null = null
  if (period === 'custom' && customStart && customEnd) {
    start = customStart
    end = customEnd
  }

  const inRange = (iso: string) => {
    const t = new Date(iso).getTime()
    if (period === 'custom' && customStart && customEnd) {
      return t >= customStart.getTime() && t <= customEnd.getTime()
    }
    if (start && t < start.getTime()) return false
    if (end && t > end.getTime()) return false
    return true
  }

  const filtered = s.filter(sn => inRange(sn.at))
  const byDay = new Map<string, StockSnapshot>()
  for (const snap of filtered) {
    const prev = byDay.get(snap.dateKey)
    if (!prev || new Date(snap.at) > new Date(prev.at)) {
      byDay.set(snap.dateKey, snap)
    }
  }

  return Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, snap]) => ({ date, totalUnits: snap.totalUnits }))
}

/** Latest snapshot total units at or before instant `dateIso` */
export function latestStockTotalBefore(dateIso: string): number | null {
  const end = new Date(dateIso).getTime()
  const snaps = readStore().snapshots.filter(s => new Date(s.at).getTime() <= end)
  if (!snaps.length) return null
  let best = snaps[0]
  for (const s of snaps) {
    if (new Date(s.at).getTime() > new Date(best.at).getTime()) best = s
  }
  return best.totalUnits
}
