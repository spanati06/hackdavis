export default function AppLoading() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-warm-50 gap-3">
      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 via-amber-600 to-violet-700 animate-pulse shadow-lg" />
      <p className="text-sm text-warm-400">Loading SoGo…</p>
    </div>
  )
}
