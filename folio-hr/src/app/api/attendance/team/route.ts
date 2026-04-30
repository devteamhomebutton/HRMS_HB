import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'
  const isManager = session.user.role === 'MANAGER'

  if (!isAdminOrHR && !isManager) {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const dateParam = searchParams.get('date')
  const targetDate = dateParam ? new Date(dateParam) : new Date()
  targetDate.setHours(0, 0, 0, 0)

  const whereClause = isAdminOrHR
    ? { status: 'ACTIVE' as const }
    : { managerId: session.user.personId ?? '', status: 'ACTIVE' as const }

  const people = await db.person.findMany({
    where: whereClause,
    include: {
      department: true,
      attendanceRecords: {
        where: {
          date: { gte: targetDate, lt: new Date(targetDate.getTime() + 86400000) },
        },
        include: {
          timeEntries: { orderBy: { checkIn: 'asc' } },
        },
      },
    },
    orderBy: { firstName: 'asc' },
  })

  return NextResponse.json({ success: true, data: people })
}
