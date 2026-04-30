import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const createHolidaySchema = z.object({
  name: z.string().min(1),
  date: z.string(),
  type: z.enum(['NATIONAL', 'OPTIONAL']),
  year: z.number(),
})

export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const currentYear = new Date().getFullYear()

  const holidays = await db.holiday.findMany({
    where: { year: currentYear },
    orderBy: { date: 'asc' },
  })

  return NextResponse.json({ success: true, data: holidays })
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
  const parsed = createHolidaySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const { name, date, type, year } = parsed.data

  const parsedDate = new Date(date)

  // Check duplicate date+year
  const duplicate = await db.holiday.findFirst({
    where: {
      year,
      date: parsedDate,
    },
  })
  if (duplicate) {
    return NextResponse.json(
      { success: false, error: 'A holiday already exists on this date' },
      { status: 409 }
    )
  }

  const holiday = await db.holiday.create({
    data: { name, date: parsedDate, type, year },
  })

  return NextResponse.json({ success: true, data: holiday }, { status: 201 })
}
