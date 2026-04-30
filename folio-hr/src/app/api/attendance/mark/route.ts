import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

interface MarkBody {
  personId: string
  date: string
  type: string
  notes?: string
}

const VALID_TYPES = ['PRESENT', 'ABSENT', 'HALF_DAY', 'WFH', 'HOLIDAY']

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'
  if (!isAdminOrHR) {
    return NextResponse.json({ success: false, error: 'Forbidden — Admin/HR only' }, { status: 403 })
  }

  const body = await req.json() as MarkBody

  if (!body.personId || !body.date || !body.type) {
    return NextResponse.json({ success: false, error: 'personId, date, and type are required' }, { status: 400 })
  }

  if (!VALID_TYPES.includes(body.type)) {
    return NextResponse.json({ success: false, error: `Invalid type. Must be one of: ${VALID_TYPES.join(', ')}` }, { status: 400 })
  }

  // Verify the person exists
  const person = await db.person.findUnique({ where: { id: body.personId } })
  if (!person) {
    return NextResponse.json({ success: false, error: 'Person not found' }, { status: 404 })
  }

  const targetDate = new Date(body.date)
  targetDate.setHours(0, 0, 0, 0)

  const record = await db.attendanceRecord.upsert({
    where: {
      personId_date: {
        personId: body.personId,
        date: targetDate,
      },
    },
    create: {
      personId: body.personId,
      date: targetDate,
      type: body.type,
      notes: body.notes ?? null,
      markedBy: session.user.personId ?? session.user.id,
    },
    update: {
      type: body.type,
      notes: body.notes ?? null,
      markedBy: session.user.personId ?? session.user.id,
    },
    include: { timeEntries: { orderBy: { checkIn: 'asc' } } },
  })

  return NextResponse.json({ success: true, data: record })
}
