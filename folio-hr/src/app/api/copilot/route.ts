import Anthropic from '@anthropic-ai/sdk'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { NextRequest } from 'next/server'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return new Response('Unauthorized', { status: 401 })

  const { capability, context } = (await req.json()) as {
    capability: string
    context?: Record<string, unknown>
  }

  // Build system prompt based on capability
  let systemPrompt = ''
  let userMessage = ''

  if (capability === 'onboarding_insight') {
    // Fetch real data
    const records = await db.onboardingRecord.findMany({
      where: { status: 'IN_PROGRESS' },
      include: {
        person: {
          select: {
            firstName: true,
            lastName: true,
            jobTitle: true,
            department: { select: { name: true } },
          },
        },
        tasks: {
          select: {
            title: true,
            completedAt: true,
            required: true,
            phase: true,
            dueDate: true,
          },
        },
      },
      take: 10,
    })

    const summary = records
      .map(r => {
        const total = r.tasks.length
        const done = r.tasks.filter(t => t.completedAt).length
        const overdue = r.tasks.filter(
          t => t.dueDate && !t.completedAt && new Date(t.dueDate) < new Date()
        ).length
        return `${r.person.firstName} ${r.person.lastName} (${r.person.jobTitle}, ${r.person.department?.name ?? 'N/A'}): ${done}/${total} tasks done, ${overdue} overdue`
      })
      .join('\n')

    systemPrompt =
      'You are an HR onboarding analyst. Be concise and actionable. Use bullet points. Max 200 words.'
    userMessage = `Analyze these onboarding records and identify who needs attention:\n${summary || 'No active onboarding records found.'}`
  } else if (capability === 'draft_announcement') {
    const topic = (context?.topic as string) || 'company update'
    systemPrompt =
      'You are an HR communications specialist. Write professional, warm, and concise company announcements. Use a friendly tone. Max 150 words.'
    userMessage = `Draft a company announcement about: ${topic}`
  } else if (capability === 'attendance_insight') {
    // Fetch last 7 days team attendance
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const records = await db.attendanceRecord.groupBy({
      by: ['type'],
      where: { date: { gte: sevenDaysAgo } },
      _count: { type: true },
    })

    const totalPeople = await db.person.count({ where: { status: 'ACTIVE' } })
    const summary = records.map(r => `${r.type}: ${r._count.type}`).join(', ')

    systemPrompt =
      'You are an HR analytics expert. Be concise. Use bullet points. Highlight concerns and positive trends. Max 200 words.'
    userMessage = `Analyze this 7-day attendance data for a team of ${totalPeople} people: ${summary || 'No attendance data found'}. Identify trends and any concerns.`
  } else {
    // Generic chat
    systemPrompt =
      'You are Folio, an intelligent HR assistant for Folio HR. Help with HR questions, policies, and data insights. Be concise and professional.'
    userMessage = (context?.message as string) || 'Hello'
  }

  // Stream the response
  const stream = await anthropic.messages.stream({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 500,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  })

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        if (
          chunk.type === 'content_block_delta' &&
          chunk.delta.type === 'text_delta'
        ) {
          controller.enqueue(encoder.encode(chunk.delta.text))
        }
      }
      controller.close()
    },
  })

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
