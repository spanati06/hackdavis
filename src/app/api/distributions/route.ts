import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const distributionSchema = z.object({
  inventory_item_id: z.string().uuid(),
  quantity:          z.number().min(1).max(9999),
  recipient_type:    z.enum(['Resident','Walk-in','Partner Org','Staff','Other']),
  notes:             z.string().max(500).optional().nullable(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = distributionSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
    }

    const data = parsed.data
    const supabase = createServerSupabaseClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Verify stock (DB trigger also checks, but fail fast here)
    const { data: item } = await supabase
      .from('inventory_items')
      .select('quantity, name')
      .eq('id', data.inventory_item_id)
      .single()

    if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    if (item.quantity < data.quantity) {
      return NextResponse.json({
        error: `Insufficient stock. Only ${item.quantity} units of "${item.name}" available.`
      }, { status: 409 })
    }

    // Record distribution (DB trigger decrements inventory)
    const { data: distribution, error: distErr } = await supabase
      .from('distributions')
      .insert({
        inventory_item_id: data.inventory_item_id,
        quantity: data.quantity,
        recipient_type: data.recipient_type,
        notes: data.notes ?? null,
        distributed_by: user.id,
        distribution_date: new Date().toISOString().split('T')[0],
      })
      .select()
      .single()

    if (distErr || !distribution) {
      return NextResponse.json({ error: distErr?.message ?? 'Failed to record distribution' }, { status: 500 })
    }

    // Activity log
    await supabase.from('activity_log').insert({
      action: 'distribution_recorded',
      entity_type: 'distribution',
      entity_id: distribution.id,
      actor_id: user.id,
      metadata: {
        item_name: item.name,
        qty: data.quantity,
        recipient_type: data.recipient_type,
      },
    })

    return NextResponse.json({ data: distribution, error: null }, { status: 201 })
  } catch (err) {
    console.error('/api/distributions POST error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Check role — volunteers cannot see full distribution list
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role === 'volunteer') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const limit  = Math.min(parseInt(searchParams.get('limit')  ?? '50'), 200)
    const offset = parseInt(searchParams.get('offset') ?? '0')

    const { data, error, count } = await supabase
      .from('distributions')
      .select('*, inventory_items(name, category)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ data, count, error: null })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
