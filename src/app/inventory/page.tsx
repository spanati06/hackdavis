'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp, Plus, Minus, Edit3, Check, Package } from 'lucide-react'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import { useAuth } from '@/components/providers/AuthProvider'
import { CATEGORY_CONFIG, CATEGORY_SUBCATEGORIES } from '@/lib/constants'
import type { ItemCategory } from '@/types'
import { toast } from 'sonner'

const STOCK_KEY = 'wellspring_stock_subcategories'

type StockData = Record<string, Record<string, Record<string, number>>>

const MAIN_CATEGORIES: ItemCategory[] = [
  'Clothing', 'Baby & Kids', 'Household', 'Hygiene', 'Food', 'Bedding', 'Shoes', 'Other',
]
const MISC_CATEGORY = 'Miscellaneous'
const ALL_CATEGORIES = [...MAIN_CATEGORIES, MISC_CATEGORY]

function getDefaultStock(): StockData {
  const stock: StockData = {}
  for (const cat of ALL_CATEGORIES) {
    const subs = CATEGORY_SUBCATEGORIES[cat] ?? []
    stock[cat] = {}
    for (const group of subs) {
      stock[cat][group.groupLabel] = {}
      for (const item of group.items) {
        stock[cat][group.groupLabel][item] = 0
      }
    }
  }
  return stock
}

function categoryTotal(stock: StockData, cat: string): number {
  let total = 0
  for (const group of Object.values(stock[cat] ?? {})) {
    for (const qty of Object.values(group)) {
      total += qty
    }
  }
  return total
}

export default function StockPage() {
  const { role } = useAuth()
  const [stock, setStock] = useState<StockData>({})
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [editingCell, setEditingCell] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  useEffect(() => {
    const stored = localStorage.getItem(STOCK_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as StockData
        // Merge with defaults to ensure all categories/subcategories exist
        const defaults = getDefaultStock()
        for (const cat of ALL_CATEGORIES) {
          defaults[cat] = defaults[cat] ?? {}
          for (const group of Object.keys(defaults[cat])) {
            defaults[cat][group] = { ...defaults[cat][group], ...(parsed[cat]?.[group] ?? {}) }
          }
        }
        setStock(defaults)
      } catch {
        setStock(getDefaultStock())
      }
    } else {
      setStock(getDefaultStock())
    }
  }, [])

  const saveStock = useCallback((updated: StockData) => {
    setStock(updated)
    localStorage.setItem(STOCK_KEY, JSON.stringify(updated))
  }, [])

  const adjustQty = (cat: string, group: string, item: string, delta: number) => {
    const updated = { ...stock }
    updated[cat] = { ...updated[cat] }
    updated[cat][group] = { ...updated[cat][group] }
    const newQty = Math.max(0, (updated[cat][group][item] ?? 0) + delta)
    updated[cat][group][item] = newQty
    saveStock(updated)
  }

  const startEdit = (cat: string, group: string, item: string) => {
    const key = `${cat}::${group}::${item}`
    setEditingCell(key)
    setEditValue(String(stock[cat]?.[group]?.[item] ?? 0))
  }

  const commitEdit = (cat: string, group: string, item: string) => {
    const val = parseInt(editValue, 10)
    if (!isNaN(val) && val >= 0) {
      const updated = { ...stock }
      updated[cat] = { ...updated[cat] }
      updated[cat][group] = { ...updated[cat][group] }
      updated[cat][group][item] = val
      saveStock(updated)
      toast.success('Updated')
    }
    setEditingCell(null)
    setEditValue('')
  }

  const toggleExpand = (cat: string) => {
    setExpanded(e => ({ ...e, [cat]: !e[cat] }))
  }

  const totalAllItems = ALL_CATEGORIES.reduce((s, cat) => s + categoryTotal(stock, cat), 0)

  if (Object.keys(stock).length === 0) {
    return (
      <div className="page-container">
        <TopBar />
        <div className="flex-1 flex items-center justify-center text-warm-400 text-sm">Loading…</div>
        <BottomNav />
      </div>
    )
  }

  return (
    <div className="page-container">
      <TopBar />
      <div className="page-content">
        {/* Header */}
        <div className="bg-warm-100 border-b border-warm-200 px-4 py-4">
          <h1 className="font-serif text-2xl text-warm-900">Stock</h1>
          <p className="text-xs text-warm-400 mt-0.5">
            {totalAllItems.toLocaleString()} total units tracked · tap a category to expand
          </p>
          {role === 'volunteer' && (
            <p className="text-xs text-sage-600 mt-1">You can update subcategory quantities</p>
          )}
        </div>

        {/* Category list */}
        <div className="px-4 py-3 space-y-2">
          {ALL_CATEGORIES.map(cat => {
            const config = CATEGORY_CONFIG[cat as ItemCategory]
            const groups = CATEGORY_SUBCATEGORIES[cat] ?? []
            const total = categoryTotal(stock, cat)
            const isOpen = !!expanded[cat]
            const isMisc = cat === MISC_CATEGORY

            return (
              <div key={cat} className="card overflow-hidden">
                {/* Category header — not editable by volunteers */}
                <button
                  onClick={() => toggleExpand(cat)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left"
                >
                  <span className="text-xl flex-shrink-0">
                    {isMisc ? '🗂️' : config?.icon ?? '📦'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-warm-900">{cat}</div>
                    <div className="text-xs text-warm-400">{total} units</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {total > 0 && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                        ${total < 5 ? 'bg-red-100 text-red-600' :
                          total < 20 ? 'bg-amber-100 text-amber-600' :
                          'bg-sage-100 text-sage-700'}`}>
                        {total < 5 ? 'Low' : total < 20 ? 'Ok' : 'Good'}
                      </span>
                    )}
                    {isOpen
                      ? <ChevronUp size={16} className="text-warm-400" />
                      : <ChevronDown size={16} className="text-warm-400" />}
                  </div>
                </button>

                {/* Subcategory panel */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-warm-100">
                        {groups.map((group, gi) => (
                          <div key={gi}>
                            <div className="px-4 pt-3 pb-1">
                              <span className="text-[10px] font-bold text-warm-400 uppercase tracking-wider">
                                {group.groupLabel}
                              </span>
                            </div>
                            <div className="px-3 pb-2 grid grid-cols-1 gap-1.5">
                              {group.items.map(item => {
                                const qty = stock[cat]?.[group.groupLabel]?.[item] ?? 0
                                const cellKey = `${cat}::${group.groupLabel}::${item}`
                                const isEditing = editingCell === cellKey

                                return (
                                  <div key={item}
                                    className={`flex items-center gap-2 rounded-xl px-3 py-2 transition-colors
                                      ${qty === 0 ? 'bg-red-50/60' : qty < 3 ? 'bg-amber-50/60' : 'bg-warm-50'}`}>
                                    <span className="text-xs text-warm-700 flex-1 font-medium">{item}</span>
                                    
                                    {isEditing ? (
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="number"
                                          min={0}
                                          value={editValue}
                                          onChange={e => setEditValue(e.target.value)}
                                          onBlur={() => commitEdit(cat, group.groupLabel, item)}
                                          onKeyDown={e => e.key === 'Enter' && commitEdit(cat, group.groupLabel, item)}
                                          className="w-14 text-center text-sm border border-rose-300 rounded-lg px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-rose-400"
                                          autoFocus
                                        />
                                        <button onClick={() => commitEdit(cat, group.groupLabel, item)}
                                          className="text-sage-600 hover:text-sage-800">
                                          <Check size={14} />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          onClick={() => adjustQty(cat, group.groupLabel, item, -1)}
                                          className="w-6 h-6 rounded-full bg-white border border-warm-200 flex items-center justify-center text-warm-500 hover:bg-warm-100 active:scale-90 transition-all"
                                        >
                                          <Minus size={10} />
                                        </button>
                                        <button
                                          onClick={() => startEdit(cat, group.groupLabel, item)}
                                          className={`min-w-[2rem] text-center text-sm font-semibold px-1
                                            ${qty === 0 ? 'text-red-500' : qty < 3 ? 'text-amber-600' : 'text-warm-800'}`}
                                        >
                                          {qty}
                                        </button>
                                        <button
                                          onClick={() => adjustQty(cat, group.groupLabel, item, 1)}
                                          className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center hover:bg-rose-600 active:scale-90 transition-all"
                                        >
                                          <Plus size={10} />
                                        </button>
                                        <button
                                          onClick={() => startEdit(cat, group.groupLabel, item)}
                                          className="text-warm-300 hover:text-warm-500 ml-0.5"
                                        >
                                          <Edit3 size={12} />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                        {groups.length === 0 && (
                          <div className="px-4 py-4 text-center text-warm-400 text-xs">
                            No subcategories defined
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

        {/* Summary card */}
        <div className="px-4 pb-8">
          <div className="card px-4 py-3 flex items-center gap-3">
            <Package size={20} className="text-rose-500 flex-shrink-0" />
            <div>
              <div className="text-sm font-semibold text-warm-900">
                {totalAllItems.toLocaleString()} total units tracked
              </div>
              <div className="text-xs text-warm-400">
                across {ALL_CATEGORIES.length} categories
              </div>
            </div>
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
