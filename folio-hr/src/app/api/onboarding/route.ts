import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'
  const isManager = session.user.role === 'MANAGER'

  let whereClause = {}
  if (!isAdminOrHR && isManager && session.user.personId) {
    // Manager sees onboardings of their direct reports
    whereClause = {
      person: { managerId: session.user.personId },
    }
  } else if (!isAdminOrHR && !isManager && session.user.personId) {
    // Employee sees only their own
    whereClause = { personId: session.user.personId }
  }

  const records = await db.onboardingRecord.findMany({
    where: { status: 'IN_PROGRESS', ...whereClause },
    include: {
      person: {
        include: {
          department: true,
          manager: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      template: true,
      tasks: true,
    },
    orderBy: { startDate: 'desc' },
  })

  return NextResponse.json({ success: true, data: records })
}
