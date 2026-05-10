import TopBar from '@/components/layout/TopBar'
import BottomNav from '@/components/layout/BottomNav'
import DonationForm from '@/components/forms/DonationForm'
import AdmissionLogWidget from '@/components/activity/AdmissionLogWidget'

export default function DonatePage() {
  return (
    <div className="page-container">
      <TopBar />
      <div className="page-content flex flex-col">
        {/* Page header */}
        <div className="bg-rose-50 border-b border-rose-100 px-4 py-4 shrink-0">
          <h1 className="font-serif text-2xl text-rose-800">Log intake</h1>
          <p className="text-xs text-rose-400 mt-1">SoGo · quick intake · under 30 seconds</p>
        </div>
        <DonationForm />
        <AdmissionLogWidget />
      </div>
      <BottomNav />
    </div>
  )
}
