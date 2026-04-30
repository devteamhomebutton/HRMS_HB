import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateDepartmentSchema = z.object({
  name: z.string().min(1).optional(),
  accentColor: z.string().min(1).optional(),
  headId: z.string().nullable().optional(),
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
  const parsed = updateDepartmentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const existing = await db.department.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Department not found' }, { status: 404 })
  }

  if (parsed.data.name && parsed.data.name !== existing.name) {
    const nameConflict = await db.department.findFirst({ where: { name: parsed.data.name } })
    if (nameConflict) {
      return NextResponse.json({ success: false, error: 'Department name already exists' }, { status: 409 })
    }
  }

  const department = await db.department.update({
    where: { id },
    data: parsed.data,
  })

  return NextResponse.json({ success: true, data: department })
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

  const existing = await db.department.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Department not found' }, { status: 404 })
  }

  const memberCount = await db.person.count({ where: { departmentId: id } })
  if (memberCount > 0) {
    return NextResponse.json(
      { success: false, error: `Cannot delete department with ${memberCount} member(s)` },
      { status: 400 }
    )
  }

  await db.department.delete({ where: { id } })

  return NextResponse.json({ success: true, message: 'Department deleted' })
}
