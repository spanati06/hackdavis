'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  PackagePlus, ArrowUpFromLine, BarChart3,
  CheckSquare, Square, Plus, Trash2, ChevronDown, ChevronUp,
  TrendingUp, Heart, MapPin, Sparkles,
} from 'lucide-react'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import AnimatedCounter from '@/components/ui/AnimatedCounter'
import { LowStockAlert } from '@/components/ui/Badges'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/AuthProvider'
import { formatDate } from '@/lib/utils'
import type { Task, Distribution } from '@/types'
import { toast } from 'sonner'
import { getLocalLogTotals } from '@/lib/seed-demo-data'

const TASK_STORAGE_KEY = 'wellspring_tasks'
const PRIORITY_CONFIG = {
  high:   { label: 'High',   color: 'text-red-600',    bg: 'bg-red-50',    border: 'border-red-200'   },
  medium: { label: 'Medium', color: 'text-amber-600',  bg: 'bg-amber-50',  border: 'border-amber-200' },
  low:    { label: 'Low',    color: 'text-sage-600',   bg: 'bg-sage-50',   border: 'border-sage-200'  },
}

function getWeekStart(): string {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay())
  return d.toISOString().split('T')[0]
}

export default function DashboardPage() {
  const { role } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskPriority, setNewTaskPriority] = useState<Task['priority']>('medium')
  const [showAddTask, setShowAddTask] = useState(false)
  const [tasksExpanded, setTasksExpanded] = useState(true)

  // Stats — prefer Supabase; fall back to local logs
  const [totalInStock, setTotalInStock] = useState(0)
  const [lowCount, setLowCount] = useState(0)
  const [weekDistCount, setWeekDistCount] = useState(0)
  const [localTotals, setLocalTotals] = useState({ itemsAdded: 0, itemsGiven: 0, uniqueVisitors: 0 })
  const [weekDist, setWeekDist] = useState<(Distribution & { inventory_items?: { name: string; category: string } })[]>([])
  const [loading, setLoading] = useState(true)
  const [usingLocalData, setUsingLocalData] = useState(false)

  useEffect(() => {
    // Load local log totals immediately (no async)
    setLocalTotals(getLocalLogTotals())
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem(TASK_STORAGE_KEY)
    if (stored) {
      try { setTasks(JSON.parse(stored)) } catch { setTasks([]) }
    } else {
      const defaults: Task[] = [
        { id: '1', title: 'Restock hygiene section', description: 'Check and refill hygiene cabinet', priority: 'high', completed: false, createdAt: new Date().toISOString() },
        { id: '2', title: 'Sort incoming clothing donations', priority: 'medium', completed: false, createdAt: new Date().toISOString() },
        { id: '3', title: 'Update inventory count for food pantry', priority: 'low', completed: false, createdAt: new Date().toISOString() },
      ]
      setTasks(defaults)
      localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(defaults))
    }
  }, [])

  useEffect(() => {
    const supabase = createClient()
    const weekStart = getWeekStart()

    const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), 3500))

    Promise.race([
      Promise.all([
        supabase.from('inventory_items').select('quantity, status'),
        supabase.from('distributions')
          .select('*, inventory_items(name, category)')
          .gte('distribution_date', weekStart)
          .order('created_at', { ascending: false }),
        supabase.from('inventory_items').select('id').in('status', ['low_stock', 'out_of_stock']),
      ]),
      timeout,
    ]).then(result => {
      if (!result) {
        // Timed out or error — show local data
        setUsingLocalData(true)
        const lt = getLocalLogTotals()
        setWeekDistCount(lt.weekDistributions)
        setLoading(false)
        return
      }
      const [inv, dist, low] = result
      setTotalInStock((inv.data ?? []).reduce((s, i) => s + i.quantity, 0))
      setWeekDist((dist.data as (Distribution & { inventory_items?: { name: string; category: string } })[]) ?? [])
      setLowCount(low.data?.length ?? 0)
      setLoading(false)
    }).catch(() => {
      setUsingLocalData(true)
      const lt = getLocalLogTotals()
      setWeekDistCount(lt.weekDistributions)
      setLoading(false)
    })
  }, [])

  const saveTasks = useCallback((updated: Task[]) => {
    setTasks(updated)
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(updated))
  }, [])

  const toggleTask = (id: string) => {
    const updated = tasks.map(t =>
      t.id === id
        ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : undefined }
        : t
    )
    saveTasks(updated)
    const task = tasks.find(t => t.id === id)
    if (task && !task.completed) toast.success('Task marked complete!')
  }

  const addTask = () => {
    if (!newTaskTitle.trim()) return
    const task: Task = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      priority: newTaskPriority,
      completed: false,
      createdAt: new Date().toISOString(),
    }
    saveTasks([...tasks, task])
    setNewTaskTitle('')
    setShowAddTask(false)
    toast.success('Task added')
  }

  const deleteTask = (id: string) => {
    saveTasks(tasks.filter(t => t.id !== id))
    toast.success('Task removed')
  }

  const pendingTasks = tasks.filter(t => !t.completed)
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 }
      return order[a.priority] - order[b.priority]
    })
  const completedTasks = tasks.filter(t => t.completed)

  const displayInStock = usingLocalData
    ? localTotals.itemsAdded - localTotals.itemsGiven
    : totalInStock
  const displayThisWeek = usingLocalData ? weekDistCount : weekDist.length
  const displayLow = usingLocalData ? 0 : lowCount

  return (
    <div className="page-container">
      <TopBar />
      <div className="page-content">
        {/* Hero */}
        <div className="relative bg-gradient-to-br from-rose-500 via-rose-600 to-rose-700 px-4 py-6 text-white overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle at 80% 20%, white 0%, transparent 55%)',
            }}
          />
          <p className="text-rose-200 text-sm mb-1">Welcome back 🌸</p>
          <h1 className="font-serif text-2xl leading-snug relative">
            SoGo<br />Floor dashboard
          </h1>
          {role !== 'volunteer' && (
            <span className="mt-2 inline-block text-xs bg-white/20 text-white px-2.5 py-0.5 rounded-full capitalize">
              {role} view
            </span>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 px-4 pt-4 pb-2">
          <div className="stat-card">
            <div className="stat-number">
              {loading ? '—' : <AnimatedCounter target={Math.max(0, displayInStock)} />}
            </div>
            <div className="stat-label">In Stock</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">
              {loading ? '—' : <AnimatedCounter target={displayThisWeek} />}
            </div>
            <div className="stat-label">Given this week</div>
          </div>
          <div className="stat-card">
            <div className={`stat-number ${displayLow > 0 ? 'text-amber-600' : ''}`}>
              {loading ? '—' : <AnimatedCounter target={displayLow} />}
            </div>
            <div className="stat-label">Low Stock</div>
          </div>
        </div>

        {lowCount > 0 && !usingLocalData && (
          <div className="px-4 py-1">
            <LowStockAlert count={lowCount} />
          </div>
        )}

        {/* Local activity hint */}
        {!loading && localTotals.itemsAdded > 0 && (
          <div className="mx-4 mb-1 px-3 py-2 rounded-xl bg-sage-50 border border-sage-100 flex items-center gap-2">
            <TrendingUp size={14} className="text-sage-600 flex-shrink-0" />
            <span className="text-xs text-sage-700">
              <strong>{localTotals.itemsGiven.toLocaleString()}</strong> items distributed ·{' '}
              <strong>{localTotals.uniqueVisitors}</strong> visitors logged
            </span>
          </div>
        )}

        {/* Quick Actions */}
        <div className="px-4 pt-2 pb-1">
          <h2 className="section-title">Quick Actions</h2>
          <div className="grid grid-cols-3 gap-2">
            {[
              { href: '/donate',    icon: PackagePlus,     label: 'Log Donation', bg: 'bg-rose-50',   text: 'text-rose-700'  },
              { href: '/distribute',icon: ArrowUpFromLine, label: 'Distribute',   bg: 'bg-sage-50',   text: 'text-sage-700'  },
              { href: '/reports',   icon: BarChart3,       label: 'Reports',      bg: 'bg-amber-50',  text: 'text-amber-700' },
            ].map(({ href, icon: Icon, label, bg, text }) => (
              <Link key={href} href={href}
                className={`${bg} ${text} rounded-2xl p-3 flex flex-col gap-1.5 active:scale-95 transition-all duration-150`}>
                <Icon size={20} />
                <span className="text-xs font-medium leading-tight">{label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Impact & Community cards */}
        <div className="px-4 pt-3 pb-1 grid grid-cols-2 gap-2">
          <Link href="/impact"
            className="rounded-2xl p-3.5 bg-gradient-to-br from-violet-50 to-rose-50 border border-violet-100 flex flex-col gap-1.5 active:scale-95 transition-all">
            <Sparkles size={18} className="text-violet-500" />
            <span className="text-xs font-semibold text-violet-800">Impact Report</span>
            <span className="text-[10px] text-warm-400 leading-snug">See lives changed</span>
          </Link>
          <Link href="/resources"
            className="rounded-2xl p-3.5 bg-gradient-to-br from-sage-50 to-amber-50 border border-sage-100 flex flex-col gap-1.5 active:scale-95 transition-all">
            <MapPin size={18} className="text-sage-600" />
            <span className="text-xs font-semibold text-sage-800">Resources</span>
            <span className="text-[10px] text-warm-400 leading-snug">Local services finder</span>
          </Link>
        </div>

        {/* Wellbeing portal card */}
        <div className="px-4 pt-1 pb-1">
          <Link href="/wellbeing"
            className="flex items-center gap-3 card px-4 py-3 hover:bg-warm-50 active:scale-[0.99] transition-all">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-100 to-amber-50 flex items-center justify-center flex-shrink-0">
              <Heart size={16} className="text-rose-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-warm-800">Guest Wellbeing Portal</div>
              <div className="text-xs text-warm-400">Personalized dashboard for visitors</div>
            </div>
            <span className="text-xs text-rose-500 font-medium">Open →</span>
          </Link>
        </div>

        {/* Tasks Section */}
        <div className="px-4 pt-3 pb-1">
          <button
            onClick={() => setTasksExpanded(e => !e)}
            className="flex items-center justify-between w-full mb-2"
          >
            <div className="flex items-center gap-2">
              <h2 className="section-title mb-0">Tasks</h2>
              {pendingTasks.length > 0 && (
                <span className="text-xs bg-rose-500 text-white rounded-full px-2 py-0.5 font-medium">
                  {pendingTasks.length}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {(role === 'admin' || role === 'staff') && (
                <button
                  onClick={e => { e.stopPropagation(); setShowAddTask(s => !s) }}
                  className="flex items-center gap-1 text-xs text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 hover:bg-rose-100 transition-colors"
                >
                  <Plus size={12} /> Add Task
                </button>
              )}
              {tasksExpanded ? <ChevronUp size={16} className="text-warm-400" /> : <ChevronDown size={16} className="text-warm-400" />}
            </div>
          </button>

          <AnimatePresence>
            {tasksExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <AnimatePresence>
                  {showAddTask && (role === 'admin' || role === 'staff') && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="card p-3 mb-2"
                    >
                      <input
                        value={newTaskTitle}
                        onChange={e => setNewTaskTitle(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addTask()}
                        className="form-input mb-2 text-sm"
                        placeholder="Task title…"
                        autoFocus
                      />
                      <div className="flex gap-2 items-center">
                        <div className="flex gap-1 flex-1">
                          {(['low', 'medium', 'high'] as const).map(p => (
                            <button key={p} onClick={() => setNewTaskPriority(p)}
                              className={`text-xs px-2.5 py-1 rounded-full border capitalize transition-all
                                ${newTaskPriority === p
                                  ? `${PRIORITY_CONFIG[p].bg} ${PRIORITY_CONFIG[p].color} ${PRIORITY_CONFIG[p].border}`
                                  : 'bg-white text-warm-500 border-warm-200'}`}>
                              {p}
                            </button>
                          ))}
                        </div>
                        <button onClick={addTask} className="btn-primary text-xs px-3 py-1.5">Add</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {pendingTasks.length === 0 && completedTasks.length === 0 ? (
                  <div className="card px-4 py-6 text-center text-warm-400 text-sm">
                    No tasks yet{(role === 'admin' || role === 'staff') ? ' — add one above' : ''}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pendingTasks.map((task, i) => (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className={`card px-3 py-2.5 flex items-start gap-3 border ${PRIORITY_CONFIG[task.priority].border}`}
                      >
                        <button onClick={() => toggleTask(task.id)} className="mt-0.5 flex-shrink-0">
                          <Square size={18} className="text-warm-300 hover:text-rose-500 transition-colors" />
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-warm-900">{task.title}</div>
                          {task.description && (
                            <div className="text-xs text-warm-400 mt-0.5">{task.description}</div>
                          )}
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${PRIORITY_CONFIG[task.priority].bg} ${PRIORITY_CONFIG[task.priority].color} mt-1 inline-block`}>
                            {task.priority}
                          </span>
                        </div>
                        {(role === 'admin' || role === 'staff') && (
                          <button onClick={() => deleteTask(task.id)} className="text-warm-300 hover:text-red-400 transition-colors flex-shrink-0">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </motion.div>
                    ))}

                    {completedTasks.length > 0 && (
                      <div className="card divide-y divide-warm-100 opacity-60">
                        {completedTasks.slice(0, 3).map(task => (
                          <div key={task.id} className="px-3 py-2 flex items-center gap-3">
                            <button onClick={() => toggleTask(task.id)} className="flex-shrink-0">
                              <CheckSquare size={18} className="text-sage-500" />
                            </button>
                            <span className="text-sm text-warm-500 line-through flex-1">{task.title}</span>
                            {(role === 'admin' || role === 'staff') && (
                              <button onClick={() => deleteTask(task.id)} className="text-warm-300 hover:text-red-400">
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Distributions This Week */}
        <div className="px-4 pt-3 pb-8">
          <h2 className="section-title">Distributions This Week</h2>
          <div className="card divide-y divide-warm-100">
            {loading ? (
              <div className="px-4 py-6 text-center text-warm-400 text-sm">Loading…</div>
            ) : usingLocalData ? (
              <div className="px-4 py-6 text-center">
                <div className="text-2xl mb-2">📦</div>
                <p className="text-warm-600 text-sm font-medium">
                  {displayThisWeek > 0
                    ? `${displayThisWeek} units given this week (from local logs)`
                    : 'No local distributions logged yet'}
                </p>
                <Link href="/distribute" className="text-xs text-rose-600 font-medium mt-2 block">
                  + Log a distribution
                </Link>
              </div>
            ) : weekDist.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <div className="text-3xl mb-2">📤</div>
                <p className="text-warm-400 text-sm">No distributions this week yet</p>
              </div>
            ) : (
              weekDist.map(d => (
                <div key={d.id} className="item-row px-4">
                  <div className="w-8 h-8 rounded-full bg-sage-50 flex items-center justify-center flex-shrink-0">
                    <ArrowUpFromLine size={14} className="text-sage-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-warm-900 truncate">
                      {d.quantity}× {d.inventory_items?.name ?? 'Item'}
                    </div>
                    <div className="text-xs text-warm-400 mt-0.5">
                      {d.recipient_type} · {formatDate(d.distribution_date)}
                    </div>
                  </div>
                  <span className="text-[10px] bg-sage-50 text-sage-700 px-2 py-0.5 rounded-full border border-sage-200 flex-shrink-0">
                    {d.inventory_items?.category ?? 'General'}
                  </span>
                </div>
              ))
            )}
            {!loading && !usingLocalData && weekDist.length > 0 && (
              <div className="px-4 py-2 text-center">
                <Link href="/distribute" className="text-xs text-rose-600 font-medium">
                  + Log new distribution
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
