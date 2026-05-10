import { NextResponse } from 'next/server'
import { buildWellbeingChatReply } from '@/lib/wellbeing-chat'
import type { ChatMessage } from '@/lib/wellbeing-chat'
import type { GuestCheckIn } from '@/types'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const messages = (body.messages ?? []) as ChatMessage[]
    const profile = {
      nickname: typeof body.profile?.nickname === 'string' ? body.profile.nickname : undefined,
      checkins: Array.isArray(body.profile?.checkins) ? (body.profile.checkins as GuestCheckIn[]) : [],
    }
    const reply = buildWellbeingChatReply(messages, profile)
    return NextResponse.json({ reply })
  } catch {
    return NextResponse.json({ reply: 'Something went wrong. Please try again in a moment.' }, { status: 500 })
  }
}
