import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateCustomFieldSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.enum(['TEXT', 'NUMBER', 'DATE', 'SELECT', 'BOOLEAN']).optional(),
  required: z.boolean().optional(),
  visibility: z.enum(['ALL', 'HR_ONLY', 'MANAGER_ONLY']).optional(),
  departmentId: z.string().nullable().optional(),
  options: z.array(z.string()).optional(),
  order: z.number().optional(),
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
  const parsed = updateCustomFieldSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const existing = await db.customField.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Custom field not found' }, { status: 404 })
  }

  const { options, departmentId, ...rest } = parsed.data

  const updateData: Record<string, unknown> = { ...rest }
  if (options !== undefined) {
    updateData.options = JSON.stringify(options)
  }
  if (departmentId !== undefined) {
    updateData.departmentId = departmentId
  }

  const field = await db.customField.update({
    where: { id },
    data: updateData,
    include: { department: true },
  })

  return NextResponse.json({
    success: true,
    data: {
      ...field,
      options: (() => {
        try {
          return JSON.parse(field.options) as string[]
        } catch {
          return [] as string[]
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

  const existing = await db.customField.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Custom field not found' }, { status: 404 })
  }

  await db.customField.delete({ where: { id } })

  return NextResponse.json({ success: true, message: 'Custom field deleted' })
}
