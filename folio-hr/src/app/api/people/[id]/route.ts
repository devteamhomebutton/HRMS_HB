import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const updatePersonSchema = z.object({
  firstName: z.string().trim().min(1).optional(),
  lastName: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().regex(/^\+?[\d\s\-()]{7,15}$/, 'Invalid phone number').optional().or(z.literal('')),
  dateOfBirth: z.string().refine((v) => !v || !isNaN(Date.parse(v)), 'Invalid date').optional().or(z.literal('')),
  jobTitle: z.string().trim().optional(),
  departmentId: z.string().optional(),
  managerId: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE']).optional(),
  avatar: z.string().optional(),
})

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  const person = await db.person.findUnique({
    where: { id },
    include: {
      department: true,
      manager: { select: { id: true, firstName: true, lastName: true, avatar: true, jobTitle: true } },
      reports: { select: { id: true, firstName: true, lastName: true, avatar: true, jobTitle: true } },
      user: { select: { role: true, email: true } },
      customFieldValues: { include: { field: true } },
      onboardingRecords: {
        include: {
          template: true,
          tasks: { orderBy: { order: 'asc' } },
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  })

  if (!person) {
    return NextResponse.json({ success: false, error: 'Person not found' }, { status: 404 })
  }

  return NextResponse.json({ success: true, data: person })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  // Can edit self, or HR/Admin can edit anyone
  if (
    session.user.personId !== id &&
    session.user.role !== 'ADMIN' &&
    session.user.role !== 'HR'
  ) {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = updatePersonSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const { dateOfBirth, ...rest } = parsed.data
  const updateData: Record<string, unknown> = { ...rest }
  if (dateOfBirth !== undefined) {
    updateData.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null
  }

  const person = await db.person.update({
    where: { id },
    data: updateData,
    include: { department: true },
  })

  return NextResponse.json({ success: true, data: person })
}
