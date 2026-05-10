import type { Visitor } from '@/types'

/** Short bullets for staff Reports — anonymized aggregates only */
export function summarizeVisitorsForReports(visitors: Visitor[]): string[] {
  const consented = visitors.filter(v => v.consentGiven)
  if (consented.length === 0) {
    return visitors.length > 0
      ? [`👥 ${visitors.length} visit log(s) — most without detailed wellbeing fields (anonymous counts only).`]
      : ['No visitor wellbeing records in local storage yet.']
  }

  const lines: string[] = []
  const n = consented.length
  const housing = consented.filter(v => v.housingStatus === 'unhoused').length
  const transitional = consented.filter(v => v.housingStatus === 'transitional').length
  const follow = consented.filter(v => v.needsFollowUp).length
  const withHealth = consented.filter(v => v.healthRating).length
  const avgHealth =
    withHealth > 0
      ? Math.round(
          (consented.reduce((s, v) => s + (v.healthRating ?? 0), 0) / withHealth) * 10
        ) / 10
      : null
  const withBmi = consented.filter(v => v.bmi).length
  const avgBmi =
    withBmi > 0
      ? Math.round((consented.reduce((s, v) => s + (v.bmi ?? 0), 0) / withBmi) * 10) / 10
      : null

  lines.push(
    `👥 ${n} visit record(s) include optional wellbeing fields (stored locally; honor privacy when sharing).`
  )

  if (housing > 0 || transitional > 0) {
    lines.push(
      `🏠 Housing snapshot: ${housing} marked unhoused, ${transitional} transitional — prioritize shelter referrals & hygiene kits where counts are high.`
    )
  }

  if (avgHealth !== null) {
    lines.push(
      avgHealth < 3
        ? `💚 Average self-rated health is ${avgHealth}/5 — consider promoting on-site nursing hours, rest areas, and nutrition education.`
        : `💚 Average self-rated health is ${avgHealth}/5 — reinforce strengths (routine, sleep, connection to care).`
    )
  }

  if (avgBmi !== null) {
    lines.push(
      `📊 Average BMI among entries with height/weight: ${avgBmi} — pair with food programs and gentle movement resources (not clinical advice).`
    )
  }

  if (follow > 0) {
    lines.push(`📌 ${follow} visit(s) flagged for follow-up — ensure case management outreach is scheduled.`)
  }

  return lines
}
