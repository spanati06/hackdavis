'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { CheckCircle, Loader2, Shield } from 'lucide-react'
import { toast } from 'sonner'
import { recordDistribution, getInventoryItem } from '@/lib/data'
import { appendDistributionActivity, recordStockSnapshotFromDb } from '@/lib/sogo-logs'
import { useAuth } from '@/components/providers/AuthProvider'
import { RECIPIENT_TYPES } from '@/lib/constants'
import type { DistributionFormData, InventorySummary } from '@/types'
import { CategoryIcon } from '@/components/ui/CategoryBadge'

const schema = z.object({
  inventory_item_id: z.string().min(1, 'Please select an item'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
  recipient_type: z.enum(['Resident','Walk-in','Partner Org','Staff','Other']),
  notes: z.string().max(500).optional(),
})

interface Props {
  items: InventorySummary[]
}

export default function DistributionForm({ items }: Props) {
  const { user } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const availableItems = items.filter(i => i.quantity > 0)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<DistributionFormData>({
    resolver: zodResolver(schema),
    defaultValues: { recipient_type: 'Resident', quantity: 1 },
  })

  const selectedId = watch('inventory_item_id')
  const qty = watch('quantity')
  const selected = items.find(i => i.id === selectedId)

  const onSubmit = async (data: DistributionFormData) => {
    if (selected && data.quantity > selected.quantity) {
      toast.error(`Only ${selected.quantity} units available`)
      return
    }
    setSubmitting(true)
    try {
      const result = await recordDistribution(data)
      if (result.error) { toast.error(result.error); return }

      const email = user?.email ?? 'guest@local'
      const label =
        (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
        email.split('@')[0] ||
        'Volunteer'

      const inv = await getInventoryItem(data.inventory_item_id)
      appendDistributionActivity({
        at: new Date().toISOString(),
        volunteerEmail: email,
        volunteerLabel: label,
        itemName: inv?.name ?? selected?.name ?? 'Item',
        category: (inv?.category ?? selected?.category ?? 'Other') as string,
        quantity: data.quantity,
        inventoryItemId: data.inventory_item_id,
        stockAfter: inv?.quantity ?? 0,
        recipientType: data.recipient_type,
      })
      void recordStockSnapshotFromDb(email)

      toast.success('Distribution recorded!')
      setSuccess(true)
      reset()
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-6 py-10 px-4 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 400, delay: 0.1 }}
          className="w-16 h-16 rounded-2xl bg-sage-100 flex items-center justify-center"
        >
          <CheckCircle className="text-sage-600" size={32} />
        </motion.div>
        <div>
          <h2 className="font-serif text-2xl text-warm-900 mb-1">Distribution Recorded</h2>
          <p className="text-sm text-warm-500">Inventory has been updated. No identifying data was stored.</p>
        </div>
        <button onClick={() => setSuccess(false)} className="btn-sage w-full">
          Record Another
        </button>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="px-4 py-4 space-y-4">
      {/* Privacy notice */}
      <div className="alert alert-success">
        <Shield size={15} className="flex-shrink-0 mt-0.5 text-sage-600" />
        <div className="text-xs text-sage-700">
          <strong className="font-semibold">Privacy protected.</strong> Recipient identity is never stored. Notes should describe situation, not the person.
        </div>
      </div>

      {/* Item selector */}
      <div>
        <label className="form-label">Select Item *</label>
        <select {...register('inventory_item_id')} className="form-select">
          <option value="">— Choose item —</option>
          {availableItems.map(item => (
            <option key={item.id} value={item.id}>
              {item.name} ({item.quantity} available)
            </option>
          ))}
        </select>
        {errors.inventory_item_id && (
          <p className="text-xs text-red-500 mt-1">{errors.inventory_item_id.message}</p>
        )}
      </div>

      {/* Selected item preview */}
      {selected && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-3 flex items-center gap-3"
        >
          <CategoryIcon category={selected.category} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-warm-900 truncate">{selected.name}</div>
            <div className="text-xs text-warm-500 mt-0.5">{selected.storage_location}</div>
            <div className="progress-bar mt-2">
              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(100, (selected.quantity / (selected.total_donated || selected.quantity)) * 100)}%`,
                  background: selected.quantity <= 5 ? '#ef4444' : '#6b8f71',
                }}
              />
            </div>
            <div className="text-[10px] text-warm-400 mt-1">{selected.quantity} units remaining</div>
          </div>
        </motion.div>
      )}

      {/* Quantity + Recipient type */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Quantity *</label>
          <input
            {...register('quantity')}
            type="number"
            min={1}
            max={selected?.quantity ?? 9999}
            className="form-input"
            placeholder="1"
          />
          {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity.message}</p>}
        </div>
        <div>
          <label className="form-label">Recipient Type</label>
          <select {...register('recipient_type')} className="form-select">
            {RECIPIENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="form-label">
          Notes
          <span className="ml-1.5 text-warm-400 font-normal text-xs">(situation context only, no names)</span>
        </label>
        <textarea
          {...register('notes')}
          className="form-input resize-none"
          rows={2}
          placeholder="e.g. Family with young children, emergency placement..."
        />
      </div>

      <div className="pt-2 pb-4">
        <button type="submit" disabled={submitting || !selectedId} className="btn-sage w-full">
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" /> Recording…
            </span>
          ) : (
            `Record Distribution${qty > 1 ? ` (${qty} units)` : ''}`
          )}
        </button>
      </div>
    </form>
  )
}
