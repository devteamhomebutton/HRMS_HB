import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateShiftSchema = z.object({
  name: z.string().min(1).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  gracePeriodMinutes: z.number().optional(),
  workDays: z.array(z.number()).optional(),
  isDefault: z.boolean().optional(),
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
  const parsed = updateShiftSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const existing = await db.shift.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Shift not found' }, { status: 404 })
  }

  const { workDays, isDefault, ...rest } = parsed.data

  if (isDefault === true) {
    await db.shift.updateMany({ where: { id: { not: id } }, data: { isDefault: false } })
  }

  const updateData: Record<string, unknown> = { ...rest }
  if (workDays !== undefined) {
    updateData.workDays = JSON.stringify(workDays)
  }
  if (isDefault !== undefined) {
    updateData.isDefault = isDefault
  }

  const shift = await db.shift.update({
    where: { id },
    data: updateData,
  })

  return NextResponse.json({
    success: true,
    data: {
      ...shift,
      workDays: (() => {
        try {
          return JSON.parse(shift.workDays) as number[]
        } catch {
          return [1, 2, 3, 4, 5] as number[]
        }
      })(),
    },
  })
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

  const existing = await db.shift.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Shift not found' }, { status: 404 })
  }

  if (existing.isDefault) {
    const totalShifts = await db.shift.count()
    if (totalShifts <= 1) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete the only default shift' },
        { status: 400 }
      )
    }
  }

  await db.shift.delete({ where: { id } })

  return NextResponse.json({ success: true, message: 'Shift deleted' })
}
