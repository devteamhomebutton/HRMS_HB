import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  const record = await db.onboardingRecord.findUnique({
    where: { id },
    include: {
      person: {
        include: {
          department: true,
          manager: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      template: true,
      tasks: { orderBy: { order: 'asc' } },
    },
  })

  if (!record) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 })

  return NextResponse.json({ success: true, data: record })
}
