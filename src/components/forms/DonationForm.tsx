'use client'

import { useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, CheckCircle, Loader2, QrCode } from 'lucide-react'
import { toast } from 'sonner'
import { QRCodeSVG } from 'qrcode.react'
import { logDonation, uploadDonationPhoto, getInventoryItem } from '@/lib/data'
import { appendDonationActivity, recordStockSnapshotFromDb } from '@/lib/sogo-logs'
import { useAuth } from '@/components/providers/AuthProvider'
import { CATEGORIES, CONDITIONS, STORAGE_LOCATIONS } from '@/lib/constants'
import type { DonationFormData } from '@/types'

const schema = z.object({
  name:             z.string().min(2, 'Item name is required'),
  category:         z.enum(['Clothing','Hygiene','Food','Baby & Kids','Household','Bedding','Shoes','Other']),
  quantity:         z.coerce.number().min(1, 'Quantity must be at least 1').max(9999),
  condition:        z.enum(['New','Like New','Good','Fair']),
  storage_location: z.string().min(2, 'Storage location is required'),
  donor_name:       z.string().optional(),
  donor_contact:    z.string().optional(),
  notes:            z.string().optional(),
})

export default function DonationForm() {
  const { user } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [batchId, setBatchId] = useState<string | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<DonationFormData>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'Clothing', condition: 'Good', quantity: 1 },
  })

  const qty = watch('quantity')

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    const reader = new FileReader()
    reader.onload = ev => setPhotoPreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  const onSubmit = async (data: DonationFormData) => {
    setSubmitting(true)
    try {
      let photoUrl: string | undefined
      if (photoFile) {
        photoUrl = await uploadDonationPhoto(photoFile, 'temp') ?? undefined
      }

      const result = await logDonation(data, photoUrl)

      if (result.error) {
        toast.error(result.error)
        return
      }

      const email = user?.email ?? 'guest@local'
      const label =
        (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
        email.split('@')[0] ||
        'Volunteer'

      if (result.data?.inventory_item_id) {
        const inv = await getInventoryItem(result.data.inventory_item_id)
        appendDonationActivity({
          at: new Date().toISOString(),
          volunteerEmail: email,
          volunteerLabel: label,
          itemName: data.name,
          category: data.category,
          quantity: data.quantity,
          inventoryItemId: result.data.inventory_item_id,
          stockAfter: inv?.quantity ?? data.quantity,
        })
        void recordStockSnapshotFromDb(email)
      }

      toast.success('Donation logged successfully!')
      setBatchId(result.data?.batch_qr_code ?? null)
      setSuccess(true)
      setPhotoPreview(null)
      setPhotoFile(null)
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
          <h2 className="font-serif text-2xl text-warm-900 mb-1">Donation Logged!</h2>
          <p className="text-sm text-warm-500">Inventory has been updated automatically.</p>
        </div>

        {batchId && (
          <div className="card p-5 w-full">
            <p className="text-xs text-warm-500 mb-3 flex items-center gap-1.5">
              <QrCode size={13} /> Batch QR Code
            </p>
            <div className="flex justify-center mb-3">
              <QRCodeSVG value={batchId} size={120} includeMargin />
            </div>
            <p className="text-xs text-center text-warm-400 font-mono">{batchId}</p>
          </div>
        )}

        <button
          onClick={() => { setSuccess(false); setBatchId(null) }}
          className="btn-primary w-full"
        >
          Log Another Donation
        </button>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="px-4 py-4 space-y-4">
      {/* Item Name */}
      <div>
        <label className="form-label">Item Name *</label>
        <input
          {...register('name')}
          className="form-input"
          placeholder="e.g. Winter Coat, Shampoo, Baby Diapers..."
          autoFocus
        />
        {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
      </div>

      {/* Category + Condition */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Category *</label>
          <select {...register('category')} className="form-select">
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Condition *</label>
          <select {...register('condition')} className="form-select">
            {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Quantity */}
      <div>
        <label className="form-label">Quantity *</label>
        <input
          {...register('quantity')}
          type="number"
          min={1}
          max={9999}
          className="form-input"
          placeholder="1"
        />
        {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity.message}</p>}
      </div>

      {/* Storage Location */}
      <div>
        <label className="form-label">Storage Location *</label>
        <select {...register('storage_location')} className="form-select">
          <option value="">— Select location —</option>
          {STORAGE_LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        {errors.storage_location && (
          <p className="text-xs text-red-500 mt-1">{errors.storage_location.message}</p>
        )}
      </div>

      {/* Donor (optional) */}
      <div>
        <label className="form-label">
          Donor Name
          <span className="ml-1.5 text-warm-400 font-normal text-xs">(optional — leave blank to anonymize)</span>
        </label>
        <input
          {...register('donor_name')}
          className="form-input"
          placeholder="Leave blank to keep anonymous"
        />
      </div>

      {/* Notes */}
      <div>
        <label className="form-label">Notes <span className="text-warm-400 font-normal text-xs">(optional)</span></label>
        <textarea
          {...register('notes')}
          className="form-input resize-none"
          rows={2}
          placeholder="Size range, brand, special notes..."
        />
      </div>

      {/* Photo */}
      <div>
        <label className="form-label">Photo <span className="text-warm-400 font-normal text-xs">(optional)</span></label>
        <input ref={fileRef} type="file" accept="image/*" capture="environment"
          className="hidden" onChange={handlePhoto} />

        {photoPreview ? (
          <div className="relative">
            <img src={photoPreview} alt="Preview"
              className="w-full h-32 object-cover rounded-xl border border-warm-200" />
            <button type="button" onClick={() => { setPhotoPreview(null); setPhotoFile(null) }}
              className="absolute top-2 right-2 bg-white rounded-full w-7 h-7
                         flex items-center justify-center text-warm-500 text-xs shadow-warm-sm">
              ✕
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => fileRef.current?.click()}
            className="w-full py-4 border-2 border-dashed border-warm-200 rounded-xl
                       text-warm-400 text-sm flex items-center justify-center gap-2
                       hover:border-rose-300 hover:text-rose-400 transition-colors">
            <Camera size={16} /> Add Photo
          </button>
        )}
      </div>

      <div className="pt-2 pb-4">
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" /> Logging…
            </span>
          ) : (
            `Log ${qty > 1 ? qty + ' Items' : 'Donation'}`
          )}
        </button>
      </div>
    </form>
  )
}
