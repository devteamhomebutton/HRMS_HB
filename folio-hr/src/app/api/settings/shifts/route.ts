import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const createShiftSchema = z.object({
  name: z.string().min(1),
  startTime: z.string(),
  endTime: z.string(),
  gracePeriodMinutes: z.number().default(15),
  workDays: z.array(z.number()).default([1, 2, 3, 4, 5]),
  isDefault: z.boolean().default(false),
})

export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const shifts = await db.shift.findMany({ orderBy: { createdAt: 'asc' } })

  const shiftsWithParsedDays = shifts.map((s) => ({
    ...s,
    workDays: (() => {
      try {
        return JSON.parse(s.workDays) as number[]
      } catch {
        return [1, 2, 3, 4, 5] as number[]
      }
    })(),
  }))

  return NextResponse.json({ success: true, data: shiftsWithParsedDays })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = createShiftSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const { workDays, isDefault, ...rest } = parsed.data

  if (isDefault) {
    await db.shift.updateMany({ data: { isDefault: false } })
  }

  const shift = await db.shift.create({
    data: {
      ...rest,
      workDays: JSON.stringify(workDays),
      isDefault,
    },
  })

  return NextResponse.json(
    {
      success: true,
      data: {
        ...shift,
        workDays: (() => {
          try {
            return JSON.parse(shift.workDays) as number[]
          } catch {
            return [1, 2, 3, 4, 5] as number[]
          }
        })(),
      },
    },
    { status: 201 }
  )
}
