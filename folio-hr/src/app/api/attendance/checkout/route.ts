import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST() {
  const session = await auth()
  if (!session?.user?.personId) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today.getTime() + 86400000)

  // Find the active (unclosed) time entry for today
  const activeEntry = await db.timeEntry.findFirst({
    where: {
      attendanceRecord: {
        personId: session.user.personId,
        date: { gte: today, lt: tomorrow },
      },
      checkOut: null,
    },
    include: { attendanceRecord: true },
  })

  if (!activeEntry) {
    return NextResponse.json({
      success: false,
      error: 'No active check-in found',
    }, { status: 404 })
  }

  const now = new Date()
  const entryDuration = Math.round(((now.getTime() - activeEntry.checkIn.getTime()) / 3600000) * 10) / 10

  // Close the time entry
  await db.timeEntry.update({
    where: { id: activeEntry.id },
    data: {
      checkOut: now,
      duration: entryDuration,
    },
  })

  // Calculate total hours from all completed time entries for today
  const allEntries = await db.timeEntry.findMany({
    where: { attendanceRecordId: activeEntry.attendanceRecordId },
  })

  const totalHours = allEntries.reduce((sum, entry) => {
    if (entry.id === activeEntry.id) {
      return sum + entryDuration
    }
    return sum + (entry.duration ?? 0)
  }, 0)

  const roundedTotal = Math.round(totalHours * 10) / 10

  // Update the attendance record with latest checkout and total hours
  const updatedRecord = await db.attendanceRecord.update({
    where: { id: activeEntry.attendanceRecordId },
    data: {
      checkOut: now,
      hoursLogged: roundedTotal,
      type: roundedTotal < 4.5 ? 'HALF_DAY' : 'PRESENT',
    },
    include: { timeEntries: { orderBy: { checkIn: 'asc' } } },
  })

  return NextResponse.json({ success: true, data: updatedRecord })
}
