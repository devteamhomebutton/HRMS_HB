import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { CheckInWidget } from '@/components/attendance/CheckInWidget'
import { AttendanceCalendar } from '@/components/attendance/AttendanceCalendar'
import Link from 'next/link'

export const metadata = { title: 'Attendance' }

export default async function AttendancePage() {
  const session = await auth()
  if (!session?.user?.personId) redirect('/login')

  const isManagerOrHR =
    session.user.role === 'ADMIN' ||
    session.user.role === 'HR' ||
    session.user.role === 'MANAGER'

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [monthRecords, todayRecord] = await Promise.all([
    db.attendanceRecord.findMany({
      where: {
        personId: session.user.personId,
        date: { gte: startOfMonth, lte: endOfMonth },
      },
      orderBy: { date: 'asc' },
    }),
    db.attendanceRecord.findFirst({
      where: {
        personId: session.user.personId,
        date: { gte: today, lt: new Date(today.getTime() + 86400000) },
      },
      include: { timeEntries: { orderBy: { checkIn: 'asc' } } },
    }),
  ])

  const presentDays = monthRecords.filter(r => r.type === 'PRESENT' || r.type === 'WFH' || r.type === 'HALF_DAY').length
  const totalHours = monthRecords.reduce((sum, r) => sum + (r.hoursLogged ?? 0), 0)
  const onTimeDays = monthRecords.filter(r => {
    if (!r.checkIn) return false
    const checkInHour = new Date(r.checkIn).getHours()
    const checkInMin = new Date(r.checkIn).getMinutes()
    return checkInHour < 9 || (checkInHour === 9 && checkInMin <= 15)
  }).length
  const onTimePercent = presentDays > 0 ? Math.round((onTimeDays / presentDays) * 100) : 0

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Attendance</h1>
          <p className="text-[#3B414B] text-sm mt-1">Track your time and attendance</p>
        </div>
        {isManagerOrHR && (
          <Link
            href="/attendance/team"
            className="text-sm text-[#6347AE] font-medium hover:underline"
          >
            Team view &rarr;
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Check-in widget */}
        <div className="lg:col-span-1">
          <CheckInWidget todayRecord={todayRecord ? {
            id: todayRecord.id,
            checkIn: todayRecord.checkIn?.toISOString() ?? null,
            checkOut: todayRecord.checkOut?.toISOString() ?? null,
            type: todayRecord.type,
            hoursLogged: todayRecord.hoursLogged,
            timeEntries: todayRecord.timeEntries.map(e => ({
              id: e.id,
              checkIn: e.checkIn.toISOString(),
              checkOut: e.checkOut?.toISOString() ?? null,
              duration: e.duration,
            })),
          } : null} />
        </div>

        {/* Stats */}
        <div className="lg:col-span-2 grid grid-cols-3 gap-4 content-start">
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-sm">
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-2">Present</p>
            <p className="text-3xl font-bold text-[#6347AE] font-mono">{presentDays}</p>
            <p className="text-xs text-[#6B7280] mt-1">days this month</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-sm">
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-2">Hours</p>
            <p className="text-3xl font-bold text-[#1A1A1A] font-mono">{Math.floor(totalHours)}</p>
            <p className="text-xs text-[#6B7280] mt-1">logged this month</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-sm">
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-2">On Time</p>
            <p className="text-3xl font-bold text-[#9A84D6] font-mono">{onTimePercent}%</p>
            <p className="text-xs text-[#6B7280] mt-1">check-in rate</p>
          </div>
        </div>
      </div>

      {/* Monthly calendar */}
      <div className="mt-6">
        <AttendanceCalendar
          records={monthRecords.map(r => ({
            date: r.date.toISOString(),
            type: r.type,
            checkIn: r.checkIn?.toISOString() ?? null,
            checkOut: r.checkOut?.toISOString() ?? null,
            hoursLogged: r.hoursLogged,
          }))}
          month={now.getMonth()}
          year={now.getFullYear()}
        />
      </div>
    </div>
  )
}
