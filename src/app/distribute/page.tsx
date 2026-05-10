import { Suspense } from 'react'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import DistributionForm from '@/components/forms/DistributionForm'
import GiveLogWidget from '@/components/activity/GiveLogWidget'
import type { InventorySummary } from '@/types'

async function DistributeContent() {
  let items: InventorySummary[] = []
  try {
    // Dynamic import keeps supabase/server out of the edge runtime
    const { createServerSupabaseClient } = await import('@/lib/supabase/server')
    const supabase = createServerSupabaseClient()
    const { data } = await supabase
      .from('inventory_summary')
      .select('*')
      .gt('quantity', 0)
      .order('category')
      .order('name')
    items = (data ?? []) as InventorySummary[]
  } catch {
    // Supabase not configured or offline — show empty form
  }
  return <DistributionForm items={items} />
}

export default function DistributePage() {
  return (
    <div className="page-container">
      <TopBar />
      <div className="page-content flex flex-col">
        <div className="bg-sage-50 border-b border-sage-100 px-4 py-4 shrink-0">
          <h1 className="font-serif text-2xl text-sage-800">Give items</h1>
          <p className="text-xs text-sage-500 mt-1">SoGo · recipient identity is never stored</p>
        </div>
        <Suspense fallback={
          <div className="flex-1 flex items-center justify-center text-warm-400 text-sm py-12">
            Loading items…
          </div>
        }>
          <DistributeContent />
        </Suspense>
        <GiveLogWidget />
      </div>
      <BottomNav />
    </div>
  )
}
