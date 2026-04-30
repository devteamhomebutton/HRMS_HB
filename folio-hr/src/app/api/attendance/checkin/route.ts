import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.personId) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json() as { lat?: number; lng?: number }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today.getTime() + 86400000)

  // Check if there's an active (unclosed) time entry today
  const activeEntry = await db.timeEntry.findFirst({
    where: {
      attendanceRecord: {
        personId: session.user.personId,
        date: { gte: today, lt: tomorrow },
      },
      checkOut: null,
    },
  })

  if (activeEntry) {
    return NextResponse.json({
      success: false,
      error: 'You have an active session. Check out first.',
    }, { status: 409 })
  }

  // Get IP address
  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0] ??
    req.headers.get('x-real-ip') ??
    '127.0.0.1'

  const now = new Date()

  // Upsert attendance record for today
  const record = await db.attendanceRecord.upsert({
    where: {
      personId_date: {
        personId: session.user.personId,
        date: today,
      },
    },
    create: {
      personId: session.user.personId,
      date: today,
      checkIn: now,
      type: 'PRESENT',
      lat: body.lat ?? null,
      lng: body.lng ?? null,
      ipAddress,
    },
    update: {
      // On subsequent check-ins, keep original checkIn, clear checkOut
      checkOut: null,
      type: 'PRESENT',
    },
  })

  // If this is the first check-in, set checkIn on the record
  if (!record.checkIn) {
    await db.attendanceRecord.update({
      where: { id: record.id },
      data: { checkIn: now },
    })
  }

  // Create a new time entry
  await db.timeEntry.create({
    data: {
      attendanceRecordId: record.id,
      checkIn: now,
      lat: body.lat ?? null,
      lng: body.lng ?? null,
      ipAddress,
    },
  })

  // Fetch the updated record with time entries
  const updated = await db.attendanceRecord.findUnique({
    where: { id: record.id },
    include: { timeEntries: { orderBy: { checkIn: 'asc' } } },
  })

  return NextResponse.json({ success: true, data: updated }, { status: 201 })
}
