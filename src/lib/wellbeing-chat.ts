import type { GuestCheckIn } from '@/types'

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

const CRISIS_HINTS = /suicide|kill myself|end it all|hurt myself|want to die/i

/** Rule-based supportive replies when no LLM API is configured */
export function buildWellbeingChatReply(
  messages: ChatMessage[],
  profile: { nickname?: string; checkins: GuestCheckIn[] }
): string {
  const lastUser = [...messages].reverse().find(m => m.role === 'user')
  const text = lastUser?.content?.trim() ?? ''
  const name = profile.nickname?.trim() || 'friend'

  if (CRISIS_HINTS.test(text)) {
    return (
      `I'm really glad you reached out, ${name}. What you're describing sounds serious, and you deserve real-time support. ` +
      `If you're in immediate danger, call **988** (Suicide & Crisis Lifeline) or **911**. ` +
      `You can also go to the nearest emergency room or crisis center. This chat isn't a substitute for professional help — please connect with someone who can stay with you today.`
    )
  }

  const recent = profile.checkins.slice(0, 7)
  const avgMood =
    recent.length > 0
      ? recent.reduce((s, c) => s + c.mood, 0) / recent.length
      : null
  const avgStress =
    recent.length > 0
      ? recent.reduce((s, c) => s + c.stress, 0) / recent.length
      : null

  const lower = text.toLowerCase()

  if (avgMood !== null && avgMood <= 2 && !lower.includes('thank')) {
    return (
      `Hey ${name}, your recent check-ins look heavy — thank you for tracking honestly. ` +
      `Small wins matter: try **one** steady routine today (morning water, 10-minute walk near the center, or a single chore). ` +
      `Ask staff about shelter lists, IDs, and showers — reducing chaos helps mood step by step. ` +
      `Would you like ideas for sleep, food, or staying connected to services?`
    )
  }

  if (avgStress !== null && avgStress >= 4) {
    return (
      `${name}, high stress shows up in your check-ins. Try box breathing for two minutes (in 4, hold 4, out 4), ` +
      `then pick **one** concrete task (sock change, meal, charging your phone). ` +
      `Pair with center resources: laundry, mail, housing navigator — reducing uncertainty lowers stress.`
    )
  }

  if (/sleep|tired|insomnia/i.test(text)) {
    return (
      `Sleep is brutal without a safe place. Practical tips: consistent wake time when possible, limit caffeine after noon, ` +
      `socks + layers for warmth, earplugs or brown noise on a phone if you have one. ` +
      `Ask about shelter bed lists and daytime rest rooms — resting safely matters for recovery.`
    )
  }

  if (/food|hungry|eat|meal/i.test(text)) {
    return (
      `Food stability anchors everything. Grab pantry hours here and ask about SNAP / hot meals / produce boxes. ` +
      `If blood sugar crashes (shaky, irritable), pairing protein + carbs when available helps — staff can point to meal programs.`
    )
  }

  if (/housing|shelter|street|tent/i.test(text)) {
    return (
      `Housing navigation takes persistence: photo ID, mail, waiting lists. Ask staff for coordinated entry dates and document fairs. ` +
      `Until then: dry socks, foot care, safe storage for papers — small protections reduce setbacks when a bed opens.`
    )
  }

  return (
    `Thanks for sharing, ${name}. I'm here to encourage practical next steps — not to replace medical or housing pros. ` +
    `Based on what people in transition often need: **steady meals**, **sleep routine**, **foot care**, **IDs & mail**, **one trusted staff contact**. ` +
    `Tell me what's hardest today (sleep, food, safety, paperwork, kids, health) and we'll break it into one small move.`
  )
}
