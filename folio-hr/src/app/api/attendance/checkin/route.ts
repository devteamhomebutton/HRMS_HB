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

  const body = await req.json() as { lat?: number; lng?: number }

  // Geofencing validation
  if (body.lat !== undefined && body.lat !== null && body.lng !== undefined && body.lng !== null) {
    const distance = getDistance(body.lat, body.lng, OFFICE_LAT, OFFICE_LNG)
    if (distance > MAX_DISTANCE_METERS) {
      return NextResponse.json({
        success: false,
        error: `Check-in denied: You are ${Math.round(distance)}m away from the office. You must be within ${MAX_DISTANCE_METERS}m.`,
      }, { status: 403 })
    }
  }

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
