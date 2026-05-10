import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { generateBatchId } from '@/lib/utils'

const donationSchema = z.object({
  name:             z.string().min(2).max(200),
  category:         z.enum(['Clothing','Hygiene','Food','Baby & Kids','Household','Bedding','Shoes','Other']),
  quantity:         z.number().min(1).max(9999),
  condition:        z.enum(['New','Like New','Good','Fair']),
  storage_location: z.string().min(2).max(200),
  donor_name:       z.string().max(200).optional().nullable(),
  donor_contact:    z.string().max(200).optional().nullable(),
  notes:            z.string().max(1000).optional().nullable(),
  photo_url:        z.string().url().optional().nullable(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = donationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
    }

    const data = parsed.data
    const supabase = createServerSupabaseClient()

    // Auth check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Find or create inventory item
    const { data: existing } = await supabase
      .from('inventory_items')
      .select('id')
      .eq('name', data.name)
      .eq('category', data.category)
      .eq('storage_location', data.storage_location)
      .eq('condition', data.condition)
      .maybeSingle()

    let inventoryItemId: string

    if (existing) {
      inventoryItemId = existing.id
    } else {
      const { data: created, error: createErr } = await supabase
        .from('inventory_items')
        .insert({
          name: data.name,
          category: data.category,
          condition: data.condition,
          storage_location: data.storage_location,
          quantity: 0,
          added_by: user.id,
        })
        .select('id')
        .single()

      if (createErr || !created) {
        return NextResponse.json({ error: 'Failed to create inventory item' }, { status: 500 })
      }
      inventoryItemId = created.id
    }

    // Create donation record (trigger auto-updates inventory)
    const { data: donation, error: donErr } = await supabase
      .from('donations')
      .insert({
        inventory_item_id: inventoryItemId,
        quantity: data.quantity,
        donor_name: data.donor_name ?? null,
        donor_contact: data.donor_contact ?? null,
        condition: data.condition,
        notes: data.notes ?? null,
        photo_url: data.photo_url ?? null,
        received_by: user.id,
        batch_qr_code: generateBatchId(),
        received_date: new Date().toISOString().split('T')[0],
      })
      .select()
      .single()

    if (donErr || !donation) {
      return NextResponse.json({ error: donErr?.message ?? 'Failed to log donation' }, { status: 500 })
    }

    // Activity log
    await supabase.from('activity_log').insert({
      action: 'donation_added',
      entity_type: 'donation',
      entity_id: donation.id,
      actor_id: user.id,
      metadata: { item_name: data.name, qty: data.quantity, category: data.category },
    })

    return NextResponse.json({ data: donation, error: null }, { status: 201 })
  } catch (err) {
    console.error('/api/donations POST error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const limit  = Math.min(parseInt(searchParams.get('limit')  ?? '50'), 200)
    const offset = parseInt(searchParams.get('offset') ?? '0')

    const { data, error, count } = await supabase
      .from('donations')
      .select('*, inventory_items(name, category)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ data, count, error: null })
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
