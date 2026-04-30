import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { AttendanceSettings } from '@/components/settings/AttendanceSettings'
import type { Shift, Holiday } from '@/types/index'

export const metadata = { title: 'Attendance Settings' }

export default async function AttendanceSettingsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    redirect('/dashboard')
  }

  const currentYear = new Date().getFullYear()

  const [rawShifts, rawHolidays] = await Promise.all([
    db.shift.findMany({ orderBy: { createdAt: 'asc' } }),
    db.holiday.findMany({
      where: { year: currentYear },
      orderBy: { date: 'asc' },
    }),
  ])

  const shifts: Shift[] = rawShifts.map((s) => ({
    ...s,
    workDays: (() => {
      try {
        return JSON.parse(s.workDays) as number[]
      } catch {
        return [1, 2, 3, 4, 5]
      }
    })(),
  }))

  const holidays: Holiday[] = rawHolidays.map((h) => ({
    ...h,
    type: h.type as Holiday['type'],
  }))

  return (
    <div>
      <AttendanceSettings shifts={shifts} holidays={holidays} />
    </div>
  )
}
