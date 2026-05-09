import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Folio HR database...')

  // ─── Clean existing data ───────────────────────────────────────────────
  await prisma.announcement.deleteMany()
  await prisma.attendanceRecord.deleteMany()
  await prisma.onboardingTask.deleteMany()
  await prisma.onboardingRecord.deleteMany()
  await prisma.onboardingTemplate.deleteMany()
  await prisma.customFieldValue.deleteMany()
  await prisma.customField.deleteMany()
  await prisma.user.deleteMany()
  await prisma.person.deleteMany()
  await prisma.department.deleteMany()
  await prisma.shift.deleteMany()
  await prisma.holiday.deleteMany()

  // ─── Departments ───────────────────────────────────────────────────────
  const departments = await Promise.all([
    prisma.department.create({ data: { name: 'IT', accentColor: '#3B82F6' } }),
    prisma.department.create({ data: { name: 'Human Resource', accentColor: '#EC4899' } }),
    prisma.department.create({ data: { name: 'Finance', accentColor: '#10B981' } }),
    prisma.department.create({ data: { name: 'Marketing', accentColor: '#F59E0B' } }),
    prisma.department.create({ data: { name: 'Administration', accentColor: '#8B5CF6' } }),
  ])

  const [itDept, hrDept, finDept, mktDept, adminDept] = departments

  // Aliases for the rest of the seed script to remain intact
  const engDept = itDept
  const salesDept = adminDept
  const opsDept = adminDept
  const peopleDept = hrDept
  console.log('✅ Departments created')

  // ─── Shift ─────────────────────────────────────────────────────────────
  await prisma.shift.create({
    data: {
      name: 'General · 9 to 6',
      startTime: '09:00',
      endTime: '18:00',
      gracePeriodMinutes: 15,
      workDays: JSON.stringify([1, 2, 3, 4, 5]),
      isDefault: true,
    },
  })
  console.log('✅ Shift created')

  // ─── Holidays 2026 ─────────────────────────────────────────────────────
  const holidays = [
    { name: 'Republic Day', date: new Date('2026-01-26'), type: 'NATIONAL' as const, year: 2026 },
    { name: 'Holi', date: new Date('2026-03-25'), type: 'NATIONAL' as const, year: 2026 },
    { name: 'Good Friday', date: new Date('2026-04-03'), type: 'NATIONAL' as const, year: 2026 },
    { name: 'May Day', date: new Date('2026-05-01'), type: 'NATIONAL' as const, year: 2026 },
    { name: 'Independence Day', date: new Date('2026-08-15'), type: 'NATIONAL' as const, year: 2026 },
    { name: 'Gandhi Jayanti', date: new Date('2026-10-02'), type: 'NATIONAL' as const, year: 2026 },
    { name: 'Diwali', date: new Date('2026-10-20'), type: 'NATIONAL' as const, year: 2026 },
    { name: 'Christmas', date: new Date('2026-12-25'), type: 'NATIONAL' as const, year: 2026 },
  ]
  await prisma.holiday.createMany({ data: holidays })
  console.log('✅ Holidays created')

  // ─── People (managers first) ────────────────────────────────────────────
  // Row 1: Senior people (managers)
  const arjun = await prisma.person.create({
    data: {
      employeeId: 'EMP0001',
      firstName: 'Arjun',
      lastName: 'Mehta',
      email: 'arjun.mehta@folio.hr',
      phone: '+91 98765 00001',
      dateOfBirth: new Date('1988-03-15'),
      dateOfJoining: new Date('2021-01-10'),
      departmentId: engDept.id,
      jobTitle: 'Senior Engineer',
      status: 'ACTIVE',
    },
  })

  const vikram = await prisma.person.create({
    data: {
      employeeId: 'EMP0005',
      firstName: 'Vikram',
      lastName: 'Nair',
      email: 'vikram.nair@folio.hr',
      phone: '+91 98765 00005',
      dateOfBirth: new Date('1985-07-22'),
      dateOfJoining: new Date('2020-06-01'),
      departmentId: salesDept.id,
      jobTitle: 'Sales Manager',
      status: 'ACTIVE',
    },
  })

  const divya = await prisma.person.create({
    data: {
      employeeId: 'EMP0008',
      firstName: 'Divya',
      lastName: 'Iyer',
      email: 'divya.iyer@folio.hr',
      phone: '+91 98765 00008',
      dateOfBirth: new Date('1990-11-08'),
      dateOfJoining: new Date('2021-03-15'),
      departmentId: mktDept.id,
      jobTitle: 'Marketing Lead',
      status: 'ACTIVE',
    },
  })

  const meera = await prisma.person.create({
    data: {
      employeeId: 'EMP0010',
      firstName: 'Meera',
      lastName: 'Pillai',
      email: 'meera.pillai@folio.hr',
      phone: '+91 98765 00010',
      dateOfBirth: new Date('1987-05-30'),
      dateOfJoining: new Date('2020-09-01'),
      departmentId: opsDept.id,
      jobTitle: 'Operations Manager',
      status: 'ACTIVE',
    },
  })

  const kavitha = await prisma.person.create({
    data: {
      employeeId: 'EMP0012',
      firstName: 'Kavitha',
      lastName: 'Menon',
      email: 'kavitha.menon@folio.hr',
      phone: '+91 98765 00012',
      dateOfBirth: new Date('1989-09-14'),
      dateOfJoining: new Date('2021-01-04'),
      departmentId: finDept.id,
      jobTitle: 'Finance Manager',
      status: 'ACTIVE',
    },
  })

  const anjali = await prisma.person.create({
    data: {
      employeeId: 'EMP0014',
      firstName: 'Anjali',
      lastName: 'Sharma',
      email: 'admin@folio.hr',
      phone: '+91 98765 00014',
      dateOfBirth: new Date('1991-12-01'),
      dateOfJoining: new Date('2020-01-15'),
      departmentId: peopleDept.id,
      jobTitle: 'HR Manager',
      status: 'ACTIVE',
    },
  })

  // Row 2: ICs reporting to managers
  const priya = await prisma.person.create({
    data: {
      employeeId: 'EMP0002',
      firstName: 'Priya',
      lastName: 'Sharma',
      email: 'priya.sharma@folio.hr',
      phone: '+91 98765 00002',
      dateOfBirth: new Date('1995-04-20'),
      dateOfJoining: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      departmentId: engDept.id,
      managerId: arjun.id,
      jobTitle: 'Software Engineer',
      status: 'ACTIVE',
    },
  })

  const rohit = await prisma.person.create({
    data: {
      employeeId: 'EMP0003',
      firstName: 'Rohit',
      lastName: 'Verma',
      email: 'rohit.verma@folio.hr',
      phone: '+91 98765 00003',
      dateOfBirth: new Date('1993-08-12'),
      dateOfJoining: new Date('2022-07-01'),
      departmentId: engDept.id,
      managerId: arjun.id,
      jobTitle: 'Software Engineer',
      status: 'ACTIVE',
    },
  })

  const ananya = await prisma.person.create({
    data: {
      employeeId: 'EMP0004',
      firstName: 'Ananya',
      lastName: 'Krishnan',
      email: 'ananya.krishnan@folio.hr',
      phone: '+91 98765 00004',
      dateOfBirth: new Date('1998-01-25'),
      dateOfJoining: new Date('2023-02-13'),
      departmentId: engDept.id,
      managerId: arjun.id,
      jobTitle: 'Junior Engineer',
      status: 'ACTIVE',
    },
  })

  const sneha = await prisma.person.create({
    data: {
      employeeId: 'EMP0006',
      firstName: 'Sneha',
      lastName: 'Gupta',
      email: 'sneha.gupta@folio.hr',
      phone: '+91 98765 00006',
      dateOfBirth: new Date('1994-06-18'),
      dateOfJoining: new Date('2022-03-21'),
      departmentId: salesDept.id,
      managerId: vikram.id,
      jobTitle: 'Sales Executive',
      status: 'ACTIVE',
    },
  })

  const karan = await prisma.person.create({
    data: {
      employeeId: 'EMP0007',
      firstName: 'Karan',
      lastName: 'Patel',
      email: 'karan.patel@folio.hr',
      phone: '+91 98765 00007',
      dateOfBirth: new Date('1996-10-03'),
      dateOfJoining: new Date('2022-11-07'),
      departmentId: salesDept.id,
      managerId: vikram.id,
      jobTitle: 'Sales Executive',
      status: 'ACTIVE',
    },
  })

  const aditya = await prisma.person.create({
    data: {
      employeeId: 'EMP0009',
      firstName: 'Aditya',
      lastName: 'Bose',
      email: 'aditya.bose@folio.hr',
      phone: '+91 98765 00009',
      dateOfBirth: new Date('1997-02-14'),
      dateOfJoining: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000), // 12 days ago
      departmentId: mktDept.id,
      managerId: divya.id,
      jobTitle: 'Content Writer',
      status: 'ACTIVE',
    },
  })

  const suresh = await prisma.person.create({
    data: {
      employeeId: 'EMP0011',
      firstName: 'Suresh',
      lastName: 'Rao',
      email: 'suresh.rao@folio.hr',
      phone: '+91 98765 00011',
      dateOfBirth: new Date('1992-07-07'),
      dateOfJoining: new Date('2022-01-17'),
      departmentId: opsDept.id,
      managerId: meera.id,
      jobTitle: 'Analyst',
      status: 'ACTIVE',
    },
  })

  const rahul = await prisma.person.create({
    data: {
      employeeId: 'EMP0013',
      firstName: 'Rahul',
      lastName: 'Joshi',
      email: 'rahul.joshi@folio.hr',
      phone: '+91 98765 00013',
      dateOfBirth: new Date('1994-04-09'),
      dateOfJoining: new Date('2022-08-22'),
      departmentId: finDept.id,
      managerId: kavitha.id,
      jobTitle: 'Accountant',
      status: 'ACTIVE',
    },
  })

  const deepak = await prisma.person.create({
    data: {
      employeeId: 'EMP0015',
      firstName: 'Deepak',
      lastName: 'Kumar',
      email: 'deepak.kumar@folio.hr',
      phone: '+91 98765 00015',
      dateOfBirth: new Date('1996-08-28'),
      dateOfJoining: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      departmentId: peopleDept.id,
      managerId: anjali.id,
      jobTitle: 'HR Executive',
      status: 'ACTIVE',
    },
  })

  console.log('✅ People created (15)')

  // ─── Users ─────────────────────────────────────────────────────────────
  const adminPasswordHash = await bcrypt.hash('admin123', 12)
  const employeePasswordHash = await bcrypt.hash('employee123', 12)
  const defaultPasswordHash = await bcrypt.hash('password123', 12)

  await prisma.user.create({
    data: {
      email: 'admin@folio.hr',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      personId: anjali.id,
    },
  })

  await prisma.user.create({
    data: {
      email: 'employee@folio.hr',
      passwordHash: employeePasswordHash,
      role: 'EMPLOYEE',
      personId: rohit.id,
    },
  })

  // Create user accounts for managers
  for (const [person, role] of [
    [arjun, 'MANAGER'],
    [vikram, 'MANAGER'],
    [divya, 'MANAGER'],
    [meera, 'MANAGER'],
    [kavitha, 'MANAGER'],
  ] as const) {
    await prisma.user.create({
      data: {
        email: person.email,
        passwordHash: defaultPasswordHash,
        role: role as 'MANAGER',
        personId: person.id,
      },
    })
  }
  console.log('✅ Users created')

  // ─── Onboarding Templates ──────────────────────────────────────────────
  const engTasks = [
    { title: 'Sign offer letter', category: 'DOCUMENTS', required: true, phase: 'PRE_JOINING', order: 1 },
    { title: 'Submit government ID proof', category: 'DOCUMENTS', required: true, phase: 'PRE_JOINING', order: 2 },
    { title: 'Submit address proof', category: 'DOCUMENTS', required: true, phase: 'PRE_JOINING', order: 3 },
    { title: 'Laptop issued and configured', category: 'EQUIPMENT', required: true, phase: 'DAY_1', order: 4 },
    { title: 'GitHub organization access granted', category: 'EQUIPMENT', required: true, phase: 'DAY_1', order: 5 },
    { title: 'Slack and email setup', category: 'EQUIPMENT', required: true, phase: 'DAY_1', order: 6 },
    { title: 'Meet your engineering team', category: 'INTROS', required: true, phase: 'WEEK_1', order: 7 },
    { title: '1:1 with your manager', category: 'INTROS', required: true, phase: 'WEEK_1', order: 8 },
    { title: 'System architecture walkthrough', category: 'INTROS', required: false, phase: 'WEEK_1', order: 9 },
  ]

  const generalTasks = [
    { title: 'Sign offer letter', category: 'DOCUMENTS', required: true, phase: 'PRE_JOINING', order: 1 },
    { title: 'Submit government ID proof', category: 'DOCUMENTS', required: true, phase: 'PRE_JOINING', order: 2 },
    { title: 'Access badge issued', category: 'EQUIPMENT', required: true, phase: 'DAY_1', order: 3 },
    { title: 'Systems access configured', category: 'EQUIPMENT', required: true, phase: 'DAY_1', order: 4 },
    { title: 'Meet HR team', category: 'INTROS', required: true, phase: 'WEEK_1', order: 5 },
    { title: 'Office tour', category: 'INTROS', required: false, phase: 'WEEK_1', order: 6 },
    { title: 'All-hands introduction', category: 'INTROS', required: true, phase: 'WEEK_1', order: 7 },
  ]

  const engTemplate = await prisma.onboardingTemplate.create({
    data: {
      name: 'Engineering · Standard',
      departmentId: engDept.id,
      tasks: JSON.stringify(engTasks),
    },
  })

  const generalTemplate = await prisma.onboardingTemplate.create({
    data: {
      name: 'General · Default',
      tasks: JSON.stringify(generalTasks),
    },
  })
  console.log('✅ Onboarding templates created')

  // ─── Active Onboardings ────────────────────────────────────────────────
  // Priya: Engineering, Day 5, 2 tasks remaining (7 of 9 done)
  const priyaOnboarding = await prisma.onboardingRecord.create({
    data: {
      personId: priya.id,
      templateId: engTemplate.id,
      startDate: priya.dateOfJoining,
      status: 'IN_PROGRESS',
    },
  })

  for (const task of engTasks) {
    const isDone =
      task.phase === 'PRE_JOINING' ||
      (task.phase === 'DAY_1' && task.order <= 5)
    await prisma.onboardingTask.create({
      data: {
        recordId: priyaOnboarding.id,
        title: task.title,
        category: task.category as 'DOCUMENTS' | 'EQUIPMENT' | 'INTROS',
        required: task.required,
        phase: task.phase as 'PRE_JOINING' | 'DAY_1' | 'WEEK_1' | 'MONTH_1',
        order: task.order,
        completedAt: isDone ? new Date() : null,
        completedById: isDone ? anjali.id : null,
      },
    })
  }

  // Aditya: General, Day 12, 1 task remaining (6 of 7 done)
  const adityaOnboarding = await prisma.onboardingRecord.create({
    data: {
      personId: aditya.id,
      templateId: generalTemplate.id,
      startDate: aditya.dateOfJoining,
      status: 'IN_PROGRESS',
    },
  })

  for (const task of generalTasks) {
    const isDone = task.order <= 6
    await prisma.onboardingTask.create({
      data: {
        recordId: adityaOnboarding.id,
        title: task.title,
        category: task.category as 'DOCUMENTS' | 'EQUIPMENT' | 'INTROS',
        required: task.required,
        phase: task.phase as 'PRE_JOINING' | 'DAY_1' | 'WEEK_1' | 'MONTH_1',
        order: task.order,
        completedAt: isDone ? new Date() : null,
        completedById: isDone ? anjali.id : null,
      },
    })
  }

  // Deepak: General, Day 3, 4 tasks remaining (3 of 7 done)
  const deepakOnboarding = await prisma.onboardingRecord.create({
    data: {
      personId: deepak.id,
      templateId: generalTemplate.id,
      startDate: deepak.dateOfJoining,
      status: 'IN_PROGRESS',
    },
  })

  for (const task of generalTasks) {
    const isDone = task.phase === 'PRE_JOINING' || task.order === 3
    await prisma.onboardingTask.create({
      data: {
        recordId: deepakOnboarding.id,
        title: task.title,
        category: task.category as 'DOCUMENTS' | 'EQUIPMENT' | 'INTROS',
        required: task.required,
        phase: task.phase as 'PRE_JOINING' | 'DAY_1' | 'WEEK_1' | 'MONTH_1',
        order: task.order,
        completedAt: isDone ? new Date() : null,
        completedById: isDone ? anjali.id : null,
      },
    })
  }
  console.log('✅ Active onboardings created')

  // ─── Attendance Records (30 days × 5 employees) ────────────────────────
  const attendancePeople = [arjun, priya, vikram, divya, anjali]
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const nationalHolidayDates = holidays
    .filter(h => h.type === 'NATIONAL')
    .map(h => h.date.toDateString())

  for (const person of attendancePeople) {
    for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
      const date = new Date(today)
      date.setDate(today.getDate() - daysAgo)
      date.setHours(0, 0, 0, 0)

      const dayOfWeek = date.getDay()
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
      const isHoliday = nationalHolidayDates.includes(date.toDateString())

      if (isWeekend) {
        await prisma.attendanceRecord.create({
          data: {
            personId: person.id,
            date,
            type: 'WEEKEND',
          },
        })
        continue
      }

      if (isHoliday) {
        await prisma.attendanceRecord.create({
          data: {
            personId: person.id,
            date,
            type: 'HOLIDAY',
            notes: 'National Holiday',
          },
        })
        continue
      }

      // Realistic pattern: 85% PRESENT, 8% WFH, 4% ABSENT, 3% HALF_DAY
      const rand = Math.random()
      let type: 'PRESENT' | 'WFH' | 'ABSENT' | 'HALF_DAY'
      if (rand < 0.85) type = 'PRESENT'
      else if (rand < 0.93) type = 'WFH'
      else if (rand < 0.97) type = 'ABSENT'
      else type = 'HALF_DAY'

      if (type === 'ABSENT') {
        await prisma.attendanceRecord.create({
          data: { personId: person.id, date, type },
        })
        continue
      }

      // Generate check-in: 08:45–09:30
      const checkInMinutes = 8 * 60 + 45 + Math.floor(Math.random() * 45)
      const checkIn = new Date(date)
      checkIn.setHours(Math.floor(checkInMinutes / 60), checkInMinutes % 60, 0, 0)

      // Check-out: 17:30–19:30 (or 13:00 for half day)
      let checkOut: Date | null = null
      let hoursLogged: number | null = null

      if (type === 'HALF_DAY') {
        checkOut = new Date(date)
        checkOut.setHours(13, 0, 0, 0)
        hoursLogged = 4
      } else {
        const checkOutMinutes = 17 * 60 + 30 + Math.floor(Math.random() * 120)
        checkOut = new Date(date)
        checkOut.setHours(Math.floor(checkOutMinutes / 60), checkOutMinutes % 60, 0, 0)
        hoursLogged =
          Math.round(((checkOut.getTime() - checkIn.getTime()) / 3600000) * 10) / 10
      }

      await prisma.attendanceRecord.create({
        data: {
          personId: person.id,
          date,
          checkIn,
          checkOut,
          type,
          hoursLogged,
          ipAddress: '192.168.1.' + Math.floor(Math.random() * 255),
        },
      })
    }
  }
  console.log('✅ Attendance records created (30 days × 5 employees)')

  // ─── Announcements ─────────────────────────────────────────────────────
  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@folio.hr' } })

  await prisma.announcement.createMany({
    data: [
      {
        title: 'Annual Policy Update 2026',
        body: 'HR has updated the leave and WFH policies effective April 1st, 2026. Please review the updated policy document in the shared drive. Key changes include an increase in optional holiday count from 3 to 5 days.',
        createdById: adminUser!.id,
      },
      {
        title: 'New Hire Welcome — Priya Sharma',
        body: "Please join us in welcoming Priya Sharma to the Engineering team! Priya joins us as a Software Engineer and will be working on the core platform. Say hello on Slack at #engineering.",
        createdById: adminUser!.id,
      },
      {
        title: 'Office Closed: Republic Day',
        body: 'The office will be closed on Monday, 26th January 2026 on account of Republic Day. Enjoy the long weekend! Remote work is not mandatory for this day.',
        createdById: adminUser!.id,
      },
    ],
  })
  console.log('✅ Announcements created')

  // ─── Custom Fields ─────────────────────────────────────────────────────
  await prisma.customField.createMany({
    data: [
      {
        name: 'Emergency Contact Name',
        type: 'TEXT',
        required: false,
        visibility: 'HR_ONLY',
        order: 1,
        options: '[]',
      },
      {
        name: 'Emergency Contact Phone',
        type: 'TEXT',
        required: false,
        visibility: 'HR_ONLY',
        order: 2,
        options: '[]',
      },
      {
        name: 'T-Shirt Size',
        type: 'SELECT',
        required: false,
        visibility: 'ALL',
        order: 3,
        options: JSON.stringify(['XS', 'S', 'M', 'L', 'XL', 'XXL']),
      },
      {
        name: 'Work Anniversary',
        type: 'DATE',
        required: false,
        visibility: 'ALL',
        order: 4,
        options: '[]',
      },
    ],
  })
  console.log('✅ Custom fields created')

  console.log('\n🎉 Seed complete!')
  console.log('─────────────────────────────────')
  console.log('Demo credentials:')
  console.log('  Admin:    admin@folio.hr / admin123')
  console.log('  Employee: employee@folio.hr / employee123')
  console.log('─────────────────────────────────')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
