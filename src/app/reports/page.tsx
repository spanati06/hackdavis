'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, Legend,
} from 'recharts'
import { Download, FileText, Brain, CheckSquare, Square, ChevronDown, ChevronUp, Sparkles, RefreshCw } from 'lucide-react'
import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import AnimatedCounter from '@/components/ui/AnimatedCounter'
import { getCategoryChipClasses, REPORT_CATEGORIES } from '@/lib/constants'
import { exportToCSV } from '@/lib/utils'
import { getReportSummary } from '@/lib/data'
import {
  aggregateForReports,
  getStockTimeline,
  type ActivityPeriod,
} from '@/lib/sogo-logs'
import type { ReportSummary, Visitor } from '@/types'
import { summarizeVisitorsForReports } from '@/lib/visitor-insights'
import { toast } from 'sonner'

const PALETTE = ['#c9624a', '#6b8f71', '#e8a838', '#7b6ea6', '#4a90b8', '#d4826a', '#5a9e82', '#b87a6a']

function generateAIInsights(report: ReportSummary, selectedCats: string[]): string[] {
  const insights: string[] = []
  const cats = report.categorySummaries.filter(c =>
    selectedCats.length === 0 || selectedCats.includes(c.category)
  )

  if (cats.length === 0) return ['Select categories to generate insights.']

  const totalQty = cats.reduce((s, c) => s + c.total_quantity, 0)
  const topCat = [...cats].sort((a, b) => b.total_quantity - a.total_quantity)[0]
  const lowCats = cats.filter(c => c.low_stock_count > 0 || c.out_of_stock_count > 0)
  const outCats = cats.filter(c => c.out_of_stock_count > 0)
  const wellStocked = cats.filter(c => c.total_quantity > 50)
  const avgItems = Math.round(totalQty / cats.length)

  if (topCat) {
    const pct = Math.round((topCat.total_quantity / totalQty) * 100)
    insights.push(`📦 "${topCat.category}" is your largest category at ${topCat.total_quantity} units (${pct}% of total stock).`)
  }

  if (outCats.length > 0) {
    insights.push(`🚨 ${outCats.length} category${outCats.length > 1 ? 'ies are' : ' is'} completely out of stock: ${outCats.map(c => c.category).join(', ')}. Prioritize immediate restocking.`)
  }

  if (lowCats.length > 0 && outCats.length < lowCats.length) {
    const onlyLow = lowCats.filter(c => c.out_of_stock_count === 0)
    if (onlyLow.length > 0)
      insights.push(`⚠️ ${onlyLow.length} categor${onlyLow.length > 1 ? 'ies are' : 'y is'} running low: ${onlyLow.map(c => c.category).join(', ')}. Consider requesting donations.`)
  }

  if (wellStocked.length > 0) {
    insights.push(`✅ ${wellStocked.map(c => c.category).join(' and ')} ${wellStocked.length > 1 ? 'are' : 'is'} well stocked. Consider redistributing surplus to other programs.`)
  }

  const donTrend = report.donationsByDay.slice(-7)
  const donQtyRecent = donTrend.reduce((s, d) => s + d.quantity, 0)
  const donQtyPrev = report.donationsByDay.slice(-14, -7).reduce((s, d) => s + d.quantity, 0)
  if (donQtyPrev > 0) {
    const change = Math.round(((donQtyRecent - donQtyPrev) / donQtyPrev) * 100)
    insights.push(
      change >= 0
        ? `📈 Donations are up ${change}% this week compared to last week (${donQtyRecent} vs ${donQtyPrev} units).`
        : `📉 Donations are down ${Math.abs(change)}% this week (${donQtyRecent} vs ${donQtyPrev} units). Consider a donation drive.`
    )
  }

  const distTrend = report.distributionsByDay.slice(-7)
  const distQtyRecent = distTrend.reduce((s, d) => s + d.quantity, 0)
  if (distQtyRecent > 0) {
    insights.push(`🤝 ${distQtyRecent} units distributed in the past 7 days across all categories.`)
  }

  const highVariance = cats.filter(c => c.max_quantity - c.min_quantity > 20)
  if (highVariance.length > 0) {
    insights.push(`📊 High variance in ${highVariance.map(c => c.category).join(', ')} — some items are overstocked while others run short. Review individual item levels.`)
  }

  if (totalQty < 100) {
    insights.push(`💡 Overall inventory is relatively low at ${totalQty} total units. This is a good time to reach out to donation partners.`)
  } else if (totalQty > 1000) {
    insights.push(`💡 Strong total inventory of ${totalQty.toLocaleString()} units. Ensure efficient storage and rotation of older items.`)
  }

  return insights.length > 0 ? insights : ['No notable patterns detected. Data looks balanced.']
}

export default function ReportsPage() {
  const [report, setReport] = useState<ReportSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedCats, setSelectedCats] = useState<string[]>([])
  const [catFilterOpen, setCatFilterOpen] = useState(false)
  const [aiInsights, setAiInsights] = useState<string[]>([])
  const [aiLoading, setAiLoading] = useState(false)
  const [aiShown, setAiShown] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)
  const [timeRange, setTimeRange] = useState<ActivityPeriod>('month')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  const [visitorSnapshot, setVisitorSnapshot] = useState<Visitor[]>([])

  useEffect(() => {
    getReportSummary().then(r => {
      setReport(r)
      setLoading(false)
    })
    try {
      const raw = localStorage.getItem('wellspring_visitors')
      if (raw) setVisitorSnapshot(JSON.parse(raw) as Visitor[])
    } catch { /* ignore */ }
  }, [])

  const mergedCatNames = useMemo(() => {
    const fromDb = (report?.categorySummaries ?? []).map(c => c.category)
    return Array.from(new Set([...REPORT_CATEGORIES, ...fromDb])).sort()
  }, [report])

  const logAgg = useMemo(() => {
    const cs = customStart ? new Date(`${customStart}T12:00:00`) : undefined
    const ce = customEnd ? new Date(`${customEnd}T12:00:00`) : undefined
    return aggregateForReports({
      period: timeRange,
      categories: selectedCats,
      customStart: timeRange === 'custom' ? cs : undefined,
      customEnd: timeRange === 'custom' ? ce : undefined,
    })
  }, [timeRange, selectedCats, customStart, customEnd])

  const stockTimeline = useMemo(() => {
    const cs = customStart ? new Date(`${customStart}T12:00:00`) : undefined
    const ce = customEnd ? new Date(`${customEnd}T12:00:00`) : undefined
    return getStockTimeline(
      timeRange,
      timeRange === 'custom' ? cs : undefined,
      timeRange === 'custom' ? ce : undefined
    )
  }, [timeRange, customStart, customEnd])

  const activityBarData = useMemo(() => {
    const cats = selectedCats.length ? selectedCats : mergedCatNames
    return cats.map(cat => ({
      name: cat.length > 10 ? `${cat.slice(0, 9)}…` : cat,
      fullName: cat,
      added: logAgg.addedByCategory[cat] ?? 0,
      given: logAgg.givenByCategory[cat] ?? 0,
    }))
  }, [logAgg, mergedCatNames, selectedCats])

  const activityPieAdded = useMemo(
    () => activityBarData.filter(d => d.added > 0).map(d => ({ name: d.fullName, value: d.added })),
    [activityBarData]
  )

  const activityPieGiven = useMemo(
    () => activityBarData.filter(d => d.given > 0).map(d => ({ name: d.fullName, value: d.given })),
    [activityBarData]
  )

  const hasActivityCharts =
    activityPieAdded.length > 0 || activityPieGiven.length > 0 ||
    activityBarData.some(d => d.added > 0 || d.given > 0)

  const allCatNames = mergedCatNames
  const activeCats = selectedCats.length === 0 ? allCatNames : selectedCats

  const filteredCats = (report?.categorySummaries ?? []).filter(c =>
    activeCats.includes(c.category)
  )

  const catChartData = filteredCats.map(c => ({
    name: c.category.length > 8 ? c.category.slice(0, 7) + '…' : c.category,
    fullName: c.category,
    qty: c.total_quantity,
    low: c.low_stock_count,
    out: c.out_of_stock_count,
  }))

  const pieData = filteredCats.map(c => ({
    name: c.category,
    value: c.total_quantity,
  })).filter(d => d.value > 0)

  const toggleCat = (cat: string) => {
    setSelectedCats(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    )
  }

  const handleExportCSV = () => {
    if (!report) return
    exportToCSV(
      filteredCats.map(c => ({
        Category: c.category,
        'Total Quantity': c.total_quantity,
        'Item Types': c.item_types,
        'Low Stock': c.low_stock_count,
        'Out of Stock': c.out_of_stock_count,
        'Min Quantity': c.min_quantity,
        'Max Quantity': c.max_quantity,
      })),
      'sogo_inventory_report'
    )
    toast.success('CSV exported')
  }

  const handleExportActivityLogs = () => {
    const cats = new Set([
      ...Object.keys(logAgg.addedByCategory),
      ...Object.keys(logAgg.givenByCategory),
    ])
    const rows = Array.from(cats).sort().map(cat => ({
      Category: cat,
      'Items Added (logs)': logAgg.addedByCategory[cat] ?? 0,
      'Items Given (logs)': logAgg.givenByCategory[cat] ?? 0,
    }))
    exportToCSV(rows, 'sogo_activity_by_category')
    toast.success('Activity CSV exported')
  }

  const handleExportPDF = () => {
    window.print()
  }

  const handleAnalyze = () => {
    if (!report) return
    setAiLoading(true)
    setAiShown(true)
    setTimeout(() => {
      const wellbeing = summarizeVisitorsForReports(visitorSnapshot)
      const inventory = generateAIInsights(report, selectedCats)
      setAiInsights([...wellbeing, ...inventory])
      setAiLoading(false)
    }, 900)
  }

  const filteredTotal = filteredCats.reduce((s, c) => s + c.total_quantity, 0)
  const filteredLow = filteredCats.reduce((s, c) => s + c.low_stock_count, 0)
  const filteredOut = filteredCats.reduce((s, c) => s + c.out_of_stock_count, 0)

  if (loading) {
    return (
      <div className="page-container">
        <TopBar />
        <div className="flex-1 flex items-center justify-center text-warm-400 text-sm">Loading report…</div>
        <BottomNav />
      </div>
    )
  }

  return (
    <div className="page-container" ref={printRef}>
      <TopBar />
      <div className="page-content">
        {/* Header */}
        <div className="bg-gold-50 border-b border-amber-100 px-4 py-4 print:hidden">
          <h1 className="font-serif text-2xl text-rose-800">Reports</h1>
          <p className="text-xs text-warm-400 mt-1">SoGo · Supabase inventory + local intake/give logs</p>
        </div>

        {/* Log-driven metrics (same pipeline as Log / Give widgets) */}
        <div className="px-4 pt-3 pb-2 print:hidden space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['week', 'Week'],
              ['month', 'Month'],
              ['year', 'Year'],
              ['all', 'All'],
              ['custom', 'Custom'],
            ] as const).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setTimeRange(v)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all
                  ${timeRange === v ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-warm-600 border-warm-200'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {timeRange === 'custom' && (
            <div className="flex gap-2 items-center flex-wrap">
              <input
                type="date"
                value={customStart}
                onChange={e => setCustomStart(e.target.value)}
                className="form-input text-xs py-2 max-w-[140px]"
              />
              <span className="text-warm-400 text-xs">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={e => setCustomEnd(e.target.value)}
                className="form-input text-xs py-2 max-w-[140px]"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div className="stat-card py-3">
              <div className="stat-number text-xl text-rose-700">
                <AnimatedCounter target={logAgg.itemsAdded} />
              </div>
              <div className="stat-label">Items added</div>
            </div>
            <div className="stat-card py-3">
              <div className="stat-number text-xl text-sage-700">
                <AnimatedCounter target={logAgg.itemsGiven} />
              </div>
              <div className="stat-label">Items given</div>
            </div>
          </div>
          {stockTimeline.length > 1 && (
            <div>
              <h2 className="font-serif text-lg text-warm-900 mb-2">Stock on day</h2>
              <p className="text-[11px] text-warm-400 mb-2">Warehouse units after logged actions (daily snapshot).</p>
              <div className="card p-3" style={{ height: 150 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stockTimeline} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9e8278' }} tickFormatter={d => d.slice(5)} />
                    <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                      formatter={(v: number) => [v, 'On hand']}
                    />
                    <Line type="monotone" dataKey="totalUnits" stroke="#7b6ea6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* Category filter checklist */}
        <div className="px-4 pt-3 pb-1 print:hidden">
          <button
            onClick={() => setCatFilterOpen(o => !o)}
            className="w-full flex items-center justify-between card px-4 py-2.5"
          >
            <span className="text-sm font-medium text-warm-800">
              {selectedCats.length === 0
                ? 'All categories selected'
                : `${selectedCats.length} categor${selectedCats.length > 1 ? 'ies' : 'y'} selected`}
            </span>
            {catFilterOpen ? <ChevronUp size={16} className="text-warm-400" /> : <ChevronDown size={16} className="text-warm-400" />}
          </button>
          {catFilterOpen && (
            <div className="card mt-1 p-3 grid grid-cols-2 gap-1.5">
              {allCatNames.map(cat => {
                const chip = getCategoryChipClasses(cat)
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCat(cat)}
                    className={`flex items-center gap-2 text-xs rounded-xl px-2.5 py-2 border transition-all text-left
                      ${selectedCats.includes(cat)
                        ? `${chip.bg} ${chip.text} ${chip.border}`
                        : 'bg-white text-warm-500 border-warm-200'}`}
                  >
                    {selectedCats.includes(cat)
                      ? <CheckSquare size={13} />
                      : <Square size={13} />}
                    <span>{chip.icon} {cat}</span>
                  </button>
                )
              })}
              {selectedCats.length > 0 && (
                <button
                  onClick={() => setSelectedCats([])}
                  className="col-span-2 text-xs text-rose-600 font-medium py-1.5 hover:bg-rose-50 rounded-xl transition-colors"
                >
                  Reset — show all
                </button>
              )}
            </div>
          )}
        </div>

        {/* Log activity dashboard — Stock categories (from intake/give logs) */}
        <div className="px-4 pt-3 pb-2 print:hidden space-y-4">
          <div>
            <h2 className="font-serif text-xl text-warm-900 mb-1">Activity dashboard</h2>
            <p className="text-xs text-warm-400 leading-relaxed">
              Categories match the <strong>Stock</strong> page ({REPORT_CATEGORIES.length} groups including Miscellaneous).
              Figures use <strong>Log / Give</strong> entries for the period and category selection above — hover charts for details.
            </p>
          </div>

          {!hasActivityCharts ? (
            <div className="card px-4 py-8 text-center text-sm text-warm-400">
              No log activity in this range yet — record donations and distributions to populate these charts.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card p-4">
                  <h3 className="text-sm font-semibold text-warm-800 mb-2">Items added by category</h3>
                  <div className="w-full" style={{ height: 220 }}>
                    {activityPieAdded.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={activityPieAdded}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={72}
                            labelLine={false}
                            label={({ name, percent }) =>
                              `${String(name).length > 12 ? `${String(name).slice(0, 11)}…` : name} ${((percent ?? 0) * 100).toFixed(0)}%`
                            }
                          >
                            {activityPieAdded.map((_, i) => (
                              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-xs text-warm-400 text-center py-12">No items added in this selection</p>
                    )}
                  </div>
                </div>
                <div className="card p-4">
                  <h3 className="text-sm font-semibold text-warm-800 mb-2">Items given by category</h3>
                  <div className="w-full" style={{ height: 220 }}>
                    {activityPieGiven.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={activityPieGiven}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={72}
                            labelLine={false}
                            label={({ name, percent }) =>
                              `${String(name).length > 12 ? `${String(name).slice(0, 11)}…` : name} ${((percent ?? 0) * 100).toFixed(0)}%`
                            }
                          >
                            {activityPieGiven.map((_, i) => (
                              <Cell key={i} fill={PALETTE[(i + 2) % PALETTE.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-xs text-warm-400 text-center py-12">No items given in this selection</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="card p-4">
                <h3 className="text-sm font-semibold text-warm-800 mb-2">Added vs given (by category)</h3>
                <div className="w-full" style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activityBarData} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#9e8278' }} />
                      <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                      <Tooltip
                        contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                        labelFormatter={(_, payload) =>
                          (payload?.[0]?.payload as { fullName?: string })?.fullName ?? ''
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="added" name="Added" fill="#c9624a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="given" name="Given" fill="#6b8f71" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Key stats */}
        <div className="grid grid-cols-2 gap-3 px-4 pt-3 pb-2">
          {[
            { label: 'In Stock', value: filteredTotal, color: '' },
            { label: 'Distributed', value: report?.totalDistributed ?? 0, color: '' },
            { label: 'Low Stock Items', value: filteredLow, color: 'text-amber-600' },
            { label: 'Out of Stock', value: filteredOut, color: 'text-red-500' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className={`stat-number ${s.color}`}>
                <AnimatedCounter target={s.value} />
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* AI Analysis */}
        <div className="px-4 pb-2 print:hidden">
          <div className="card overflow-hidden">
            <button
              onClick={handleAnalyze}
              disabled={aiLoading}
              className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-violet-50 to-rose-50 hover:from-violet-100 hover:to-rose-100 transition-colors text-left"
            >
              {aiLoading
                ? <RefreshCw size={18} className="text-violet-500 animate-spin flex-shrink-0" />
                : <Sparkles size={18} className="text-violet-500 flex-shrink-0" />}
              <div>
                <div className="text-sm font-semibold text-violet-800">AI Analysis</div>
                <div className="text-xs text-warm-400">Inventory insights + optional visitor wellbeing summary (local data)</div>
              </div>
            </button>
            {aiShown && (
              <div className="px-4 py-3 space-y-2 border-t border-warm-100">
                {aiLoading ? (
                  <div className="text-sm text-warm-400 text-center py-2">Analyzing data…</div>
                ) : (
                  aiInsights.map((insight, i) => (
                    <div key={i} className="text-xs text-warm-700 leading-relaxed bg-warm-50 rounded-xl px-3 py-2">
                      {insight}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bar chart — inventory by category */}
        {catChartData.length > 0 && (
          <div className="px-4 pb-2">
            <h2 className="section-title">Inventory by Category</h2>
            <div className="card p-4" style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                    formatter={(v: number) => [v, 'Units']}
                  />
                  <Bar dataKey="qty" fill="#c9624a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Stacked bar: low stock vs out vs ok */}
        {catChartData.length > 0 && (
          <div className="px-4 pb-2">
            <h2 className="section-title">Stock Health by Category</h2>
            <div className="card p-4" style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="qty" name="Available" fill="#6b8f71" radius={[2, 2, 0, 0]} stackId="a" />
                  <Bar dataKey="low" name="Low Stock" fill="#e8a838" stackId="a" />
                  <Bar dataKey="out" name="Out of Stock" fill="#c9624a" stackId="a" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Pie chart — distribution by category */}
        {pieData.length > 0 && (
          <div className="px-4 pb-2">
            <h2 className="section-title">Stock Distribution</h2>
            <div className="card p-4" style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                    formatter={(v: number) => [v, 'Units']}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 30-day donation trend */}
        {(report?.donationsByDay ?? []).some(d => d.quantity > 0) && (
          <div className="px-4 pb-2">
            <h2 className="section-title">30-Day Donation Trend</h2>
            <div className="card p-4" style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={report!.donationsByDay.slice(-14)}
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="donGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c9624a" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#c9624a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9e8278' }}
                    tickFormatter={d => d.slice(5)} />
                  <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                    formatter={(v: number) => [v, 'Qty']}
                  />
                  <Area type="monotone" dataKey="quantity" stroke="#c9624a"
                    strokeWidth={2} fill="url(#donGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Distribution trend */}
        {(report?.distributionsByDay ?? []).some(d => d.quantity > 0) && (
          <div className="px-4 pb-2">
            <h2 className="section-title">30-Day Distribution Trend</h2>
            <div className="card p-4" style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={report!.distributionsByDay.slice(-14)}
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="distGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6b8f71" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6b8f71" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9e8278' }}
                    tickFormatter={d => d.slice(5)} />
                  <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }}
                    formatter={(v: number) => [v, 'Qty']}
                  />
                  <Area type="monotone" dataKey="quantity" stroke="#6b8f71"
                    strokeWidth={2} fill="url(#distGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Combined trend */}
        {((report?.donationsByDay ?? []).some(d => d.quantity > 0) ||
          (report?.distributionsByDay ?? []).some(d => d.quantity > 0)) && (
          <div className="px-4 pb-2">
            <h2 className="section-title">Donations vs Distributions (14 days)</h2>
            <div className="card p-4" style={{ height: 180 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={report!.donationsByDay.slice(-14).map((d, i) => ({
                    date: d.date,
                    donations: d.quantity,
                    distributions: report!.distributionsByDay.slice(-14)[i]?.quantity ?? 0,
                  }))}
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                >
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9e8278' }} tickFormatter={d => d.slice(5)} />
                  <YAxis tick={{ fontSize: 9, fill: '#9e8278' }} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #ede0d8', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="donations" stroke="#c9624a" strokeWidth={2} dot={false} name="Donations" />
                  <Line type="monotone" dataKey="distributions" stroke="#6b8f71" strokeWidth={2} dot={false} name="Distributions" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Category breakdown table */}
        <div className="px-4 pb-2">
          <h2 className="section-title">Category Breakdown</h2>
          <div className="card divide-y divide-warm-100">
            {filteredCats.map(cat => {
              const chip = getCategoryChipClasses(cat.category)
              const maxQty = Math.max(...filteredCats.map(c => c.total_quantity), 1)
              return (
                <div key={cat.category} className="px-4 py-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{chip.icon}</span>
                      <span className="text-sm font-medium text-warm-800">{cat.category}</span>
                    </div>
                    <span className="font-serif text-lg text-warm-800">{cat.total_quantity}</span>
                  </div>
                  <div className="h-2 bg-warm-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-400 rounded-full transition-all duration-500"
                      style={{ width: `${Math.round((cat.total_quantity / maxQty) * 100)}%` }}
                    />
                  </div>
                  <div className="flex gap-3 mt-1.5">
                    {cat.low_stock_count > 0 && (
                      <span className="text-[10px] text-amber-600">{cat.low_stock_count} low stock</span>
                    )}
                    {cat.out_of_stock_count > 0 && (
                      <span className="text-[10px] text-red-500">{cat.out_of_stock_count} out of stock</span>
                    )}
                    <span className="text-[10px] text-warm-400 ml-auto">{cat.item_types} item types</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Export buttons */}
        <div className="px-4 pb-8 space-y-2 print:hidden">
          <h2 className="section-title">Export</h2>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={handleExportCSV}
              className="btn-secondary flex items-center justify-center gap-2 text-sm">
              <Download size={15} /> Export CSV
            </button>
            <button onClick={handleExportPDF}
              className="btn-secondary flex items-center justify-center gap-2 text-sm text-violet-600 border-violet-200 hover:bg-violet-50">
              <FileText size={15} /> Export PDF
            </button>
          </div>
          <button type="button" onClick={handleExportActivityLogs}
            className="btn-secondary flex items-center justify-center gap-2 text-sm border-sage-200 text-sage-800 hover:bg-sage-50">
            <Download size={15} /> Activity CSV
          </button>
          <button onClick={handleAnalyze} disabled={aiLoading}
            className="w-full flex items-center justify-center gap-2 text-sm bg-gradient-to-r from-violet-500 to-rose-500 text-white rounded-xl px-4 py-3 font-medium active:scale-95 transition-all disabled:opacity-60">
            {aiLoading
              ? <RefreshCw size={15} className="animate-spin" />
              : <Brain size={15} />}
            {aiLoading ? 'Analyzing…' : 'Analyze with AI'}
          </button>
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
