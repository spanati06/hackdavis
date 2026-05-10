'use client'

import { useEffect, useState } from 'react'
import { PackagePlus, Clock, User } from 'lucide-react'
import type { DonationActivity } from '@/lib/sogo-logs'
import { getRecentDonations } from '@/lib/sogo-logs'
import { formatRelative } from '@/lib/utils'

export default function AdmissionLogWidget() {
  const [rows, setRows] = useState<DonationActivity[]>([])

  const load = () => setRows(getRecentDonations(12))

  useEffect(() => {
    load()
    const onStorage = () => load()
    window.addEventListener('storage', onStorage)
    window.addEventListener('sogo-logs-updated', onStorage as EventListener)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('sogo-logs-updated', onStorage as EventListener)
    }
  }, [])

  if (rows.length === 0) {
    return (
      <div className="mx-4 mb-6 mt-2 rounded-2xl border border-warm-200/80 bg-white/90 px-4 py-6 text-center backdrop-blur-sm">
        <p className="text-xs text-warm-400">Recent admissions will appear here after you log donations.</p>
      </div>
    )
  }

  return (
    <div className="mx-4 mb-24 mt-2 rounded-2xl border border-warm-200/80 bg-white/95 shadow-warm-sm backdrop-blur-sm overflow-hidden">
      <div className="flex items-center gap-2 border-b border-warm-100 px-4 py-3 bg-gradient-to-r from-rose-50/90 to-transparent">
        <PackagePlus size={16} className="text-rose-600" />
        <span className="text-sm font-semibold text-warm-900">Recently admitted</span>
      </div>
      <ul className="divide-y divide-warm-100 max-h-[320px] overflow-y-auto">
        {rows.map(r => (
          <li key={r.id} className="px-4 py-3 flex gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-warm-900 truncate">{r.itemName}</div>
              <div className="text-[11px] text-warm-400 mt-0.5 truncate">
                {r.category} · stock now <span className="font-semibold text-warm-700">{r.stockAfter}</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-warm-400">
                <User size={11} />
                <span className="truncate">{r.volunteerLabel}</span>
                <span className="flex items-center gap-0.5 ml-auto flex-shrink-0">
                  <Clock size={11} />
                  {formatRelative(r.at)}
                </span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="inline-flex items-center justify-center min-w-[2rem] rounded-lg bg-rose-100 text-rose-800 text-sm font-serif font-semibold px-2 py-1">
                +{r.quantity}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
