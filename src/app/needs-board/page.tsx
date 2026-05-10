import { Suspense } from 'react'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import { UrgencyBadge } from '@/components/ui/Badges'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { CATEGORY_CONFIG, URGENCY_CONFIG } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { NeedsBoardEntry, ItemCategory } from '@/types'

const URGENCY_ORDER: NeedsBoardEntry['urgency_level'][] = [
  'out_of_stock', 'urgent', 'good', 'overstocked',
]

async function NeedsBoardContent() {
  let entries: NeedsBoardEntry[] = []
  try {
    const supabase = createServerSupabaseClient()
    const { data } = await supabase.from('needs_board').select('*')
    entries = (data ?? []) as NeedsBoardEntry[]
  } catch {
    // offline / not configured
  }

  const sorted = [...entries].sort((a, b) =>
    URGENCY_ORDER.indexOf(a.urgency_level) - URGENCY_ORDER.indexOf(b.urgency_level)
  )

  const sections = {
    out_of_stock: sorted.filter(e => e.urgency_level === 'out_of_stock'),
    urgent:       sorted.filter(e => e.urgency_level === 'urgent'),
    good:         sorted.filter(e => e.urgency_level === 'good'),
    overstocked:  sorted.filter(e => e.urgency_level === 'overstocked'),
  }

  const sectionLabels = {
    out_of_stock: '🚨 Out of Stock',
    urgent:       '⚠️ Urgently Needed',
    good:         '✅ Well Stocked',
    overstocked:  '📦 Not Needed Right Now',
  }

  if (entries.length === 0) {
    return (
      <div className="px-4 py-12 text-center text-warm-400 text-sm space-y-2">
        <div className="text-3xl">📋</div>
        <p>No entries yet — add items to inventory and configure the needs board in Supabase.</p>
      </div>
    )
  }

  return (
    <div className="px-4 py-4 space-y-4">
      {Object.entries(sections).map(([level, items]) => {
        if (items.length === 0) return null
        const urgLevel = level as NeedsBoardEntry['urgency_level']
        const config = URGENCY_CONFIG[urgLevel]

        return (
          <div key={level}>
            <h2 className="text-sm font-semibold text-warm-600 mb-2">
              {sectionLabels[urgLevel]}
            </h2>
            <div className="space-y-2">
              {items.map(entry => {
                const catConfig = CATEGORY_CONFIG[entry.category as ItemCategory]
                return (
                  <div
                    key={entry.category}
                    className={cn('flex items-center gap-3 p-3.5 rounded-2xl border',
                      config.bg, config.border)}
                  >
                    {entry.is_pinned && (
                      <span className="absolute text-[10px] text-warm-400">📌</span>
                    )}
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0',
                      'bg-white bg-opacity-60'
                    )}>
                      {catConfig?.icon ?? '📦'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={cn('text-sm font-semibold', config.text)}>
                        {entry.category}
                      </div>
                      {entry.display_message ? (
                        <div className={cn('text-xs mt-0.5', config.text, 'opacity-75')}>
                          {entry.display_message}
                        </div>
                      ) : (
                        <div className={cn('text-xs mt-0.5', config.text, 'opacity-60')}>
                          {entry.total_quantity === 0 ? 'None available' :
                            `${entry.total_quantity} unit${entry.total_quantity === 1 ? '' : 's'} in stock`}
                        </div>
                      )}
                    </div>
                    <UrgencyBadge level={urgLevel} />
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function NeedsBoardPage() {
  return (
    <div className="page-container">
      <TopBar />
      <div className="page-content">
        {/* Hero */}
        <div style={{ background: 'linear-gradient(135deg, #fdf3e7, #fdf0e8)' }}
          className="border-b border-amber-100 px-4 py-4">
          <h1 className="font-serif text-2xl text-rose-800">Needs Board</h1>
          <p className="text-xs text-warm-400 mt-1">
            What Wellspring Women's Center currently needs most
          </p>
        </div>

        <Suspense fallback={
          <div className="text-center py-16 text-warm-400 text-sm">Loading needs board…</div>
        }>
          <NeedsBoardContent />
        </Suspense>
      </div>
      <BottomNav />
    </div>
  )
}
