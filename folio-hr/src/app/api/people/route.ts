import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { generateEmployeeId } from '@/lib/utils'

const createPersonSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Valid email required'),
  phone: z.string().trim().regex(/^\+?[\d\s\-()]{7,15}$/, 'Invalid phone number').optional().or(z.literal('')),
  dateOfBirth: z.string().refine((v) => !v || !isNaN(Date.parse(v)), 'Invalid date').optional().or(z.literal('')),
  dateOfJoining: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date'),
  departmentId: z.string().min(1),
  managerId: z.string().optional(),
  jobTitle: z.string().trim().min(1, 'Job title is required'),
  role: z.enum(['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE']).default('EMPLOYEE'),
})

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? ''
  const departmentId = searchParams.get('departmentId')
  const page = parseInt(searchParams.get('page') ?? '1')
  const perPage = parseInt(searchParams.get('perPage') ?? '20')

  // Role-based filtering
  let whereClause: Record<string, unknown> = {}
  if (session.user.role === 'EMPLOYEE' && session.user.personId) {
    whereClause = { id: session.user.personId }
  } else if (session.user.role === 'MANAGER' && session.user.personId) {
    // Manager sees self + direct reports
    whereClause = {
      OR: [{ id: session.user.personId }, { managerId: session.user.personId }],
    }
  }

  if (search) {
    whereClause = {
      ...whereClause,
      OR: [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { employeeId: { contains: search } },
      ],
    }
  }

  if (departmentId) {
    whereClause = { ...whereClause, departmentId }
  }

  const [people, total] = await Promise.all([
    db.person.findMany({
      where: whereClause,
      include: {
        department: true,
        manager: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        user: { select: { role: true } },
      },
      skip: (page - 1) * perPage,
      take: perPage,
      orderBy: { createdAt: 'asc' },
    }),
    db.person.count({ where: whereClause }),
  ])

  return NextResponse.json({
    success: true,
    data: people,
    meta: { page, perPage, total },
  })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = createPersonSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.message }, { status: 400 })
  }

  const data = parsed.data

  // Check email uniqueness
  const existing = await db.person.findUnique({ where: { email: data.email } })
  if (existing) {
    return NextResponse.json({ success: false, error: 'Email already exists' }, { status: 409 })
  }

  // Generate employee ID
  const lastPerson = await db.person.findFirst({ orderBy: { employeeId: 'desc' } })
  const employeeId = generateEmployeeId(lastPerson?.employeeId ?? null)

  // Create person
  const person = await db.person.create({
    data: {
      employeeId,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      dateOfJoining: new Date(data.dateOfJoining),
      departmentId: data.departmentId,
      managerId: data.managerId ?? null,
      jobTitle: data.jobTitle,
      status: 'ACTIVE',
    },
    include: { department: true },
  })

  // Create user account
  const tempPassword = `${data.firstName.toLowerCase()}${Math.floor(1000 + Math.random() * 9000)}`
  const passwordHash = await bcrypt.hash(tempPassword, 12)

  await db.user.create({
    data: {
      email: data.email,
      passwordHash,
      role: data.role,
      personId: person.id,
    },
  })

  // Kick off onboarding: find matching template
  const template = await db.onboardingTemplate.findFirst({
    where: {
      OR: [
        { departmentId: data.departmentId },
        { departmentId: null },
      ],
    },
    orderBy: { departmentId: 'desc' }, // prefer dept-specific
  })

  let onboardingId: string | null = null
  if (template) {
    const tasks = JSON.parse(template.tasks) as Array<{
      title: string
      category: string
      required: boolean
      phase: string
      order: number
    }>

    const record = await db.onboardingRecord.create({
      data: {
        personId: person.id,
        templateId: template.id,
        startDate: new Date(data.dateOfJoining),
        status: 'IN_PROGRESS',
        tasks: {
          create: tasks.map((t) => ({
            title: t.title,
            category: t.category,
            required: t.required,
            phase: t.phase,
            order: t.order,
          })),
        },
      },
    })
    onboardingId = record.id
  }

  return NextResponse.json(
    { success: true, data: { person, onboardingId } },
    { status: 201 }
  )
}
