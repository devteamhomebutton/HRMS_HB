import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

// Default office coordinates (configurable via env vars)
const OFFICE_LAT = process.env.OFFICE_LAT ? parseFloat(process.env.OFFICE_LAT) : 40.7128
const OFFICE_LNG = process.env.OFFICE_LNG ? parseFloat(process.env.OFFICE_LNG) : -74.0060
const MAX_DISTANCE_METERS = 200 // 200 meters radius

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3 // metres
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.personId) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  let body: { lat?: number; lng?: number } = {}
  try {
    body = await req.json()
  } catch (e) {
    // ignore if no body is provided
  }

  // Geofencing validation
  if (body.lat !== undefined && body.lat !== null && body.lng !== undefined && body.lng !== null) {
    const distance = getDistance(body.lat, body.lng, OFFICE_LAT, OFFICE_LNG)
    if (distance > MAX_DISTANCE_METERS) {
      return NextResponse.json({
        success: false,
        error: `Check-out denied: You are ${Math.round(distance)}m away from the office. You must be within ${MAX_DISTANCE_METERS}m.`,
      }, { status: 403 })
    }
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
  const entryDuration = ((now.getTime() - activeEntry.checkIn.getTime()) / 3600000)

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

  const roundedTotal = totalHours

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
