import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const updatePersonSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z
    .string()
    .optional()
    .refine((val) => !val || /^[+0-9\s-]*$/.test(val), {
      message: 'Invalid phone number format',
    }),
  jobTitle: z.string().optional(),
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

  // Role-based visibility filtering for custom fields
  let filteredCustomFields = person.customFieldValues
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    const isManager = session.user.role === 'MANAGER' && person.managerId === session.user.personId
    const isSelf = session.user.personId === id
    
    filteredCustomFields = filteredCustomFields.filter((cfv) => {
      if (cfv.field.visibility === 'ALL') return true
      if (isManager && cfv.field.visibility === 'MANAGER_ONLY') return true
      if (isSelf) return true // User can see their own custom fields
      return false
    })
  }

  const responsePerson = {
    ...person,
    customFieldValues: filteredCustomFields,
  }

  return NextResponse.json({ success: true, data: responsePerson })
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

  let updateData = parsed.data

  // If standard employee editing themselves, restrict fields
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    updateData = {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      avatar: parsed.data.avatar,
    }
  }

  const person = await db.person.update({
    where: { id },
    data: updateData,
    include: { department: true },
  })

  return NextResponse.json({ success: true, data: person })
}
