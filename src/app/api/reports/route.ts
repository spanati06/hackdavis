import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const days = parseInt(searchParams.get('days') ?? '30')
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    const startStr = startDate.toISOString().split('T')[0]

    const [
      inventoryRes,
      categoryRes,
      donationsRes,
      distributionsRes,
    ] = await Promise.all([
      supabase.from('inventory_items').select('quantity, status'),
      supabase.from('category_summary').select('*'),
      supabase.from('donations')
              .select('quantity, received_date')
              .gte('received_date', startStr)
              .order('received_date'),
      supabase.from('distributions')
              .select('quantity, distribution_date, recipient_type')
              .gte('distribution_date', startStr)
              .order('distribution_date'),
    ])

    const items = inventoryRes.data ?? []
    const dons  = donationsRes.data ?? []
    const dists = distributionsRes.data ?? []

    // Recipient type breakdown
    const byRecipientType: Record<string, number> = {}
    dists.forEach(d => {
      byRecipientType[d.recipient_type] = (byRecipientType[d.recipient_type] ?? 0) + d.quantity
    })

    return NextResponse.json({
      data: {
        totalInStock:       items.reduce((s, i) => s + i.quantity, 0),
        totalDonated:       dons.reduce((s, d) => s + d.quantity, 0),
        totalDistributed:   dists.reduce((s, d) => s + d.quantity, 0),
        totalDonations:     dons.length,
        totalDistributions: dists.length,
        lowStockItems:      items.filter(i => i.status === 'low_stock').length,
        outOfStockItems:    items.filter(i => i.status === 'out_of_stock').length,
        categorySummaries:  categoryRes.data ?? [],
        byRecipientType,
        period: { days, startDate: startStr },
      },
      error: null,
    })
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
