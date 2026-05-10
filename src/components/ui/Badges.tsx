import { AlertTriangle, CheckCircle, XCircle, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { STATUS_CONFIG, URGENCY_CONFIG } from '@/lib/constants'
import type { ItemStatus, UrgencyLevel } from '@/types'

export function StatusBadge({ status }: { status: ItemStatus }) {
  const config = STATUS_CONFIG[status]
  return (
    <span className={cn('badge text-xs', config.color)}>
      {config.label}
    </span>
  )
}

export function UrgencyBadge({ level }: { level: UrgencyLevel }) {
  const config = URGENCY_CONFIG[level]
  const icons = {
    out_of_stock: XCircle,
    urgent:       AlertTriangle,
    good:         CheckCircle,
    overstocked:  Clock,
  }
  const Icon = icons[level]

  return (
    <span className={cn('badge', config.badge)}>
      <Icon size={11} />
      {config.label}
    </span>
  )
}

export function LowStockAlert({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <div className="alert alert-warn mx-4 mb-3 cursor-pointer hover:bg-amber-100 transition-colors">
      <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
      <div>
        <div className="font-medium text-sm">
          {count} item{count > 1 ? 's' : ''} running low
        </div>
        <div className="text-xs text-amber-600 mt-0.5">
          Tap Inventory to view and reorder
        </div>
      </div>
    </div>
  )
}

export function PrivacyBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                     bg-warm-100 text-warm-500 text-[10px] font-medium">
      🔒 anon
    </span>
  )
}
