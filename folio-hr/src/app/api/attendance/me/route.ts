import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.personId) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const monthParam = searchParams.get('month') // "YYYY-MM"

  let startDate: Date
  let endDate: Date

  if (monthParam) {
    const [year, month] = monthParam.split('-').map(Number)
    startDate = new Date(year, month - 1, 1)
    endDate = new Date(year, month, 0, 23, 59, 59)
  } else {
    const now = new Date()
    startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
  }

  const records = await db.attendanceRecord.findMany({
    where: {
      personId: session.user.personId,
      date: { gte: startDate, lte: endDate },
    },
    include: { timeEntries: { orderBy: { checkIn: 'asc' } } },
    orderBy: { date: 'asc' },
  })

  return NextResponse.json({ success: true, data: records })
}
