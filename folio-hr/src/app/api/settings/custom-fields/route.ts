import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const createCustomFieldSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['TEXT', 'NUMBER', 'DATE', 'SELECT', 'BOOLEAN']),
  required: z.boolean().default(false),
  visibility: z.enum(['ALL', 'HR_ONLY', 'MANAGER_ONLY']).default('ALL'),
  departmentId: z.string().nullable().optional(),
  options: z.array(z.string()).default([]),
  order: z.number().default(0),
})

export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const fields = await db.customField.findMany({
    include: { department: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  })

  const fieldsWithParsedOptions = fields.map((f) => ({
    ...f,
    options: (() => {
      try {
        return JSON.parse(f.options) as string[]
      } catch {
        return [] as string[]
      }
    })(),
  }))

  return NextResponse.json({ success: true, data: fieldsWithParsedOptions })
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
  const parsed = createCustomFieldSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const { options, departmentId, ...rest } = parsed.data

  const field = await db.customField.create({
    data: {
      ...rest,
      options: JSON.stringify(options),
      departmentId: departmentId ?? null,
    },
    include: { department: true },
  })

  return NextResponse.json(
    {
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
    },
    { status: 201 }
  )
}
