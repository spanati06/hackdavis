import { createClient } from '@/lib/supabase/client'
import type {
  InventoryItem, InventorySummary, Donation, Distribution,
  DonationFormData, DistributionFormData, NeedsBoardEntry,
  CategorySummary, ReportSummary, ApiResponse,
} from '@/types'
import { generateBatchId } from '@/lib/utils'

const supabase = createClient()

// ── Inventory ──────────────────────────────────────────────────────────────

export async function getInventory(): Promise<InventorySummary[]> {
  const { data, error } = await supabase
    .from('inventory_summary')
    .select('*')
    .order('category')
    .order('name')

  if (error) throw error
  return data ?? []
}

export async function getInventoryItem(id: string): Promise<InventorySummary | null> {
  const { data, error } = await supabase
    .from('inventory_summary')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return data
}

export async function getLowStockItems(): Promise<InventoryItem[]> {
  const { data, error } = await supabase
    .from('inventory_items')
    .select('*')
    .in('status', ['low_stock', 'out_of_stock'])
    .order('quantity')

  if (error) throw error
  return data ?? []
}

export async function findOrCreateInventoryItem(
  formData: Pick<DonationFormData, 'name' | 'category' | 'condition' | 'storage_location'>
): Promise<string> {
  // Try to find an existing item with same name/category/location/condition
  const { data: existing } = await supabase
    .from('inventory_items')
    .select('id')
    .eq('name', formData.name)
    .eq('category', formData.category)
    .eq('storage_location', formData.storage_location)
    .eq('condition', formData.condition)
    .single()

  if (existing) return existing.id

  // Create new item (starting at 0 — donation trigger will increment)
  const { data: created, error } = await supabase
    .from('inventory_items')
    .insert({
      name: formData.name,
      category: formData.category,
      condition: formData.condition,
      storage_location: formData.storage_location,
      quantity: 0,
    })
    .select('id')
    .single()

  if (error || !created) throw error ?? new Error('Failed to create inventory item')
  return created.id
}

// ── Donations ──────────────────────────────────────────────────────────────

export async function logDonation(
  formData: DonationFormData,
  photoUrl?: string
): Promise<ApiResponse<Donation>> {
  try {
    // 1. Find or create inventory item
    const inventoryItemId = await findOrCreateInventoryItem(formData)

    // 2. Generate batch QR code
    const batchQrCode = generateBatchId()

    // 3. Insert donation (trigger auto-increments inventory)
    const { data, error } = await supabase
      .from('donations')
      .insert({
        inventory_item_id: inventoryItemId,
        quantity:          formData.quantity,
        donor_name:        formData.donor_name || null,
        donor_contact:     formData.donor_contact || null,
        condition:         formData.condition,
        notes:             formData.notes || null,
        photo_url:         photoUrl || null,
        batch_qr_code:     batchQrCode,
        received_date:     new Date().toISOString().split('T')[0],
      })
      .select()
      .single()

    if (error) throw error

    // 4. Log activity (fire-and-forget)
    supabase.from('activity_log').insert({
      action: 'donation_added',
      entity_type: 'donation',
      entity_id: data.id,
      metadata: { item_name: formData.name, qty: formData.quantity, category: formData.category },
    }).then(() => {})

    return { data, error: null }
  } catch (err) {
    return { data: null, error: (err as Error).message }
  }
}

export async function getDonations(limit = 50): Promise<Donation[]> {
  const { data, error } = await supabase
    .from('donations')
    .select(`
      *,
      inventory_items(name, category)
    `)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data ?? []).map(d => ({
    ...d,
    item_name: d.inventory_items?.name,
    item_category: d.inventory_items?.category,
  }))
}

// ── Distributions ──────────────────────────────────────────────────────────

export async function recordDistribution(
  formData: DistributionFormData
): Promise<ApiResponse<Distribution>> {
  try {
    const { data, error } = await supabase
      .from('distributions')
      .insert({
        inventory_item_id: formData.inventory_item_id,
        quantity:          formData.quantity,
        recipient_type:    formData.recipient_type,
        notes:             formData.notes || null,
        distribution_date: new Date().toISOString().split('T')[0],
      })
      .select()
      .single()

    if (error) throw error

    // Log activity
    supabase.from('activity_log').insert({
      action: 'distribution_recorded',
      entity_type: 'distribution',
      entity_id: data.id,
      metadata: { qty: formData.quantity, recipient_type: formData.recipient_type },
    }).then(() => {})

    return { data, error: null }
  } catch (err) {
    return { data: null, error: (err as Error).message }
  }
}

export async function getDistributions(limit = 50): Promise<Distribution[]> {
  const { data, error } = await supabase
    .from('distributions')
    .select(`
      *,
      inventory_items(name, category)
    `)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data ?? []).map(d => ({
    ...d,
    item_name: d.inventory_items?.name,
    item_category: d.inventory_items?.category,
  }))
}

// ── Needs Board ────────────────────────────────────────────────────────────

export async function getNeedsBoard(): Promise<NeedsBoardEntry[]> {
  const { data, error } = await supabase
    .from('needs_board')
    .select('*')
    .order('urgency_level')

  if (error) throw error
  return data ?? []
}

// ── Reports ────────────────────────────────────────────────────────────────

export async function getReportSummary(): Promise<ReportSummary> {
  const [inventory, donations, distributions, categorySummaries] = await Promise.all([
    supabase.from('inventory_items').select('quantity, status'),
    supabase.from('donations').select('quantity, received_date, created_at').order('received_date'),
    supabase.from('distributions').select('quantity, distribution_date, created_at').order('distribution_date'),
    supabase.from('category_summary').select('*'),
  ])

  const items = inventory.data ?? []
  const dons = donations.data ?? []
  const dists = distributions.data ?? []
  const cats = categorySummaries.data ?? []

  // Aggregate by day for sparklines
  const donByDay = groupByDay(dons, 'received_date', 30)
  const distByDay = groupByDay(dists, 'distribution_date', 30)

  return {
    totalInStock:        items.reduce((s, i) => s + i.quantity, 0),
    totalDonated:        dons.reduce((s, d) => s + d.quantity, 0),
    totalDistributed:    dists.reduce((s, d) => s + d.quantity, 0),
    totalDonations:      dons.length,
    totalDistributions:  dists.length,
    lowStockItems:       items.filter(i => i.status === 'low_stock').length,
    outOfStockItems:     items.filter(i => i.status === 'out_of_stock').length,
    categorySummaries:   cats as CategorySummary[],
    recentDonations:     [],
    recentDistributions: [],
    donationsByDay:      donByDay,
    distributionsByDay:  distByDay,
  }
}

function groupByDay(
  rows: { received_date?: string; distribution_date?: string; quantity: number }[],
  dateField: string,
  days: number
): { date: string; count: number; quantity: number }[] {
  const map: Record<string, { count: number; quantity: number }> = {}

  // Init last N days
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().split('T')[0]
    map[key] = { count: 0, quantity: 0 }
  }

  rows.forEach(row => {
    const raw = (row as Record<string, unknown>)[dateField]
    const key = typeof raw === 'string' ? raw : ''
    if (map[key]) {
      map[key].count++
      map[key].quantity += row.quantity
    }
  })

  return Object.entries(map).map(([date, v]) => ({ date, ...v }))
}

// ── Photo Upload ───────────────────────────────────────────────────────────

export async function uploadDonationPhoto(file: File, itemId: string): Promise<string | null> {
  const ext = file.name.split('.').pop()
  const path = `donations/${itemId}/${Date.now()}.${ext}`

  const { error } = await supabase.storage
    .from('donation-photos')
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (error) { console.error('Upload error:', error); return null }

  const { data } = supabase.storage.from('donation-photos').getPublicUrl(path)
  return data.publicUrl
}
