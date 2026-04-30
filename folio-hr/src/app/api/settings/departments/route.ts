import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const createDepartmentSchema = z.object({
  name: z.string().min(1),
  accentColor: z.string().min(1),
  headId: z.string().optional(),
})

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const departments = await db.department.findMany({ orderBy: { name: 'asc' } })
  return NextResponse.json({ success: true, data: departments })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = createDepartmentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const { name, accentColor, headId } = parsed.data

  const existing = await db.department.findFirst({ where: { name } })
  if (existing) {
    return NextResponse.json({ success: false, error: 'Department name already exists' }, { status: 409 })
  }

  const department = await db.department.create({
    data: { name, accentColor, headId: headId ?? null },
  })

  return NextResponse.json({ success: true, data: department }, { status: 201 })
}
