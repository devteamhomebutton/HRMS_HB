import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateHolidaySchema = z.object({
  name: z.string().min(1).optional(),
  date: z.string().optional(),
  type: z.enum(['NATIONAL', 'OPTIONAL']).optional(),
  year: z.number().optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const parsed = updateHolidaySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const existing = await db.holiday.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Holiday not found' }, { status: 404 })
  }

  const { date, ...rest } = parsed.data
  const updateData: Record<string, unknown> = { ...rest }
  if (date !== undefined) {
    updateData.date = new Date(date)
  }

  const holiday = await db.holiday.update({ where: { id }, data: updateData })

  return NextResponse.json({ success: true, data: holiday })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params

  const existing = await db.holiday.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Holiday not found' }, { status: 404 })
  }

  await db.holiday.delete({ where: { id } })

  return NextResponse.json({ success: true, message: 'Holiday deleted' })
}
