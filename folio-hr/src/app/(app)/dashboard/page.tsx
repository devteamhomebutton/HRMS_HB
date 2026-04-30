import type { ComponentType } from 'react'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { cn } from '@/lib/utils'
import {
  Users,
  Clock,
  BookOpen,
  CheckSquare,
  Calendar,
  Bell,
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export const metadata = { title: 'Dashboard' }

// ── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(date: Date): string {
  const diff = Date.now() - date.getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days} days ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase()
}

function formatHolidayDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// ── Stat Card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string | number
  subtitle: string
  icon: ComponentType<{ className?: string }>
}

function StatCard({ label, value, subtitle, icon: Icon }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
          {label}
        </p>
        <div className="w-8 h-8 rounded-lg bg-[#6347AE]/10 flex items-center justify-center">
          <Icon className="h-4 w-4 text-[#6347AE]" />
        </div>
      </div>
      <p className="text-3xl font-bold text-[#1A1A1A] tabular-nums">{value}</p>
      <p className="text-xs text-[#6B7280] mt-1">{subtitle}</p>
    </div>
  )
}

// ── Attendance type config ────────────────────────────────────────────────────

type AttendanceType = 'PRESENT' | 'WFH' | 'ABSENT' | 'HALF_DAY' | 'HOLIDAY' | 'WEEKEND' | 'NOT_MARKED'

const ATTENDANCE_CONFIG: Record<
  AttendanceType,
  { label: string; color: string; bg: string; pill: string }
> = {
  PRESENT:    { label: 'Present',    color: '#1D9E75', bg: 'bg-[#1D9E75]',  pill: 'bg-[#1D9E75]/10 text-[#1D9E75]' },
  WFH:        { label: 'WFH',        color: '#9A84D6', bg: 'bg-[#9A84D6]',  pill: 'bg-[#9A84D6]/10 text-[#9A84D6]' },
  ABSENT:     { label: 'Absent',     color: '#C44A2A', bg: 'bg-[#C44A2A]',  pill: 'bg-[#C44A2A]/10 text-[#C44A2A]' },
  HALF_DAY:   { label: 'Half Day',   color: '#E8A020', bg: 'bg-[#E8A020]',  pill: 'bg-[#E8A020]/10 text-[#E8A020]' },
  HOLIDAY:    { label: 'Holiday',    color: '#6347AE', bg: 'bg-[#6347AE]',  pill: 'bg-[#6347AE]/10 text-[#6347AE]' },
  WEEKEND:    { label: 'Weekend',    color: '#B0B0B0', bg: 'bg-[#B0B0B0]',  pill: 'bg-[#B0B0B0]/10 text-[#B0B0B0]' },
  NOT_MARKED: { label: 'Not Marked', color: '#D1D5DB', bg: 'bg-[#D1D5DB]',  pill: 'bg-[#D1D5DB]/10 text-[#6B7280]' },
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const role = session.user.role as 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE'
  const isAdminOrHR = role === 'ADMIN' || role === 'HR'

  // Date boundaries for today
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date(todayStart.getTime() + 86400000)

  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000)

  // ── Parallel data fetching ──────────────────────────────────────────────────

  const [
    activeCount,
    presentTodayCount,
    inOnboardingCount,
    openTasksCount,
    recentJoiners,
    upcomingHolidays,
    announcements,
    teamAttendanceRaw,
    personalWeekAttendance,
  ] = await Promise.all([
    // 1. Active employees
    db.person.count({ where: { status: 'ACTIVE' } }),

    // 2. Present or WFH today
    db.attendanceRecord.count({
      where: {
        date: { gte: todayStart, lt: todayEnd },
        type: { in: ['PRESENT', 'WFH'] },
      },
    }),

    // 3. In-progress onboarding
    db.onboardingRecord.count({ where: { status: 'IN_PROGRESS' } }),

    // 4. Open tasks
    db.onboardingTask.count({ where: { completedAt: null } }),

    // 5. Recent joiners (last 30 days)
    db.person.findMany({
      where: {
        dateOfJoining: { gte: thirtyDaysAgo },
        status: 'ACTIVE',
      },
      include: {
        department: { select: { name: true, accentColor: true } },
      },
      orderBy: { dateOfJoining: 'desc' },
      take: 5,
    }),

    // 6. Upcoming holidays
    db.holiday.findMany({
      where: { date: { gte: todayStart } },
      orderBy: { date: 'asc' },
      take: 3,
    }),

    // 7. Announcements
    db.announcement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: { createdBy: { select: { email: true } } },
    }),

    // 8. Team attendance breakdown for today (ADMIN/HR)
    isAdminOrHR
      ? db.attendanceRecord.groupBy({
          by: ['type'],
          where: { date: { gte: todayStart, lt: todayEnd } },
          _count: { type: true },
        })
      : Promise.resolve([]),

    // 9. Personal week attendance (EMPLOYEE/MANAGER)
    !isAdminOrHR && session.user.personId
      ? (() => {
          // Build Mon-Fri of current week
          const now = new Date()
          const dayOfWeek = now.getDay() // 0=Sun
          const monday = new Date(now)
          monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
          monday.setHours(0, 0, 0, 0)
          const friday = new Date(monday)
          friday.setDate(monday.getDate() + 5)
          return db.attendanceRecord.findMany({
            where: {
              personId: session.user.personId,
              date: { gte: monday, lt: friday },
            },
            orderBy: { date: 'asc' },
          })
        })()
      : Promise.resolve([]),
  ])

  // Attendance percentage
  const attendancePct = activeCount > 0 ? Math.round((presentTodayCount / activeCount) * 100) : 0

  // Build team breakdown map
  type BreakdownItem = { type: string; _count: { type: number } }
  const teamBreakdown = (teamAttendanceRaw as BreakdownItem[]).reduce<Record<string, number>>(
    (acc, row) => {
      acc[row.type] = row._count.type
      return acc
    },
    {}
  )
  const markedTotal = Object.values(teamBreakdown).reduce((a, b) => a + b, 0)
  const notMarked = Math.max(0, activeCount - markedTotal)
  const breakdownEntries: Array<{ type: AttendanceType; count: number }> = [
    { type: 'PRESENT',    count: teamBreakdown['PRESENT']  ?? 0 },
    { type: 'WFH',        count: teamBreakdown['WFH']      ?? 0 },
    { type: 'ABSENT',     count: teamBreakdown['ABSENT']   ?? 0 },
    { type: 'NOT_MARKED', count: notMarked },
  ]

  // Build personal week pills
  const weekDayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  type PersonalDay = { label: string; type: AttendanceType; date: Date }
  const personalWeekDays: PersonalDay[] = weekDayLabels.map((label, i) => {
    const now = new Date()
    const dow = now.getDay()
    const monday = new Date(now)
    monday.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1))
    monday.setHours(0, 0, 0, 0)
    const day = new Date(monday)
    day.setDate(monday.getDate() + i)

    type AttendanceRecord = { date: Date; type: string }
    const record = (personalWeekAttendance as AttendanceRecord[]).find((r) => {
      const rd = new Date(r.date)
      return (
        rd.getFullYear() === day.getFullYear() &&
        rd.getMonth() === day.getMonth() &&
        rd.getDate() === day.getDate()
      )
    })
    return {
      label,
      date: day,
      type: record ? (record.type as AttendanceType) : 'NOT_MARKED',
    }
  })

  const firstName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">
          Welcome back, {firstName}
        </h1>
        <p className="text-[#3B414B] text-sm mt-1">
          Here&apos;s what&apos;s happening at your workspace today.
        </p>
      </div>

      {/* ROW 1: Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Employees"
          value={activeCount}
          subtitle="Currently employed"
          icon={Users}
        />
        <StatCard
          label="Today's Attendance"
          value={`${attendancePct}%`}
          subtitle={`${presentTodayCount} of ${activeCount} present or WFH`}
          icon={Clock}
        />
        <StatCard
          label="In Onboarding"
          value={inOnboardingCount}
          subtitle="Records in progress"
          icon={BookOpen}
        />
        <StatCard
          label="Open Tasks"
          value={openTasksCount}
          subtitle="Tasks pending completion"
          icon={CheckSquare}
        />
      </div>

      {/* ROW 2: Today at a Glance + Upcoming Holidays */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Today at a Glance — 60% */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <Clock className="h-4 w-4 text-[#6347AE]" />
            <h2 className="text-base font-semibold text-[#1A1A1A]">Today at a Glance</h2>
          </div>

          {isAdminOrHR ? (
            /* Admin / HR: horizontal bar breakdown */
            <div className="space-y-4">
              {/* Segmented bar */}
              <div className="flex h-3 rounded-full overflow-hidden gap-px">
                {breakdownEntries.map(({ type, count }) => {
                  const pct = activeCount > 0 ? (count / activeCount) * 100 : 0
                  if (pct === 0) return null
                  const cfg = ATTENDANCE_CONFIG[type]
                  return (
                    <div
                      key={type}
                      className={cn('h-full transition-all', cfg.bg)}
                      style={{ width: `${pct}%` }}
                      title={`${cfg.label}: ${count}`}
                    />
                  )
                })}
              </div>

              {/* Legend counts */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {breakdownEntries.map(({ type, count }) => {
                  const cfg = ATTENDANCE_CONFIG[type]
                  return (
                    <div key={type} className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                          style={{ backgroundColor: cfg.color }}
                        />
                        <span className="text-xs text-[#6B7280]">{cfg.label}</span>
                      </div>
                      <p className="text-xl font-bold text-[#1A1A1A] tabular-nums pl-4">
                        {count}
                      </p>
                    </div>
                  )
                })}
              </div>

              <p className="text-xs text-[#6B7280]">
                {markedTotal} of {activeCount} employees marked attendance today
              </p>
            </div>
          ) : session.user.personId ? (
            /* Employee / Manager: personal week pills */
            <div className="space-y-3">
              <p className="text-xs text-[#6B7280]">Your attendance this week</p>
              <div className="flex gap-2 flex-wrap">
                {personalWeekDays.map(({ label, type, date }) => {
                  const cfg = ATTENDANCE_CONFIG[type]
                  const isToday =
                    date.toDateString() === new Date().toDateString()
                  return (
                    <div
                      key={label}
                      className={cn(
                        'flex flex-col items-center gap-1 px-3 py-2 rounded-lg border transition-all min-w-[56px]',
                        isToday
                          ? 'border-[#6347AE] ring-1 ring-[#6347AE]/30'
                          : 'border-[#E5E7EB]'
                      )}
                    >
                      <span className="text-xs font-medium text-[#6B7280]">{label}</span>
                      <span
                        className={cn(
                          'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                          cfg.pill
                        )}
                      >
                        {cfg.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#6B7280]">
              No attendance data available for your account.
            </p>
          )}
        </div>

        {/* Upcoming Holidays — 40% */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <Calendar className="h-4 w-4 text-[#6347AE]" />
            <h2 className="text-base font-semibold text-[#1A1A1A]">Upcoming Holidays</h2>
          </div>

          {upcomingHolidays.length === 0 ? (
            <p className="text-sm text-[#6B7280]">No upcoming holidays.</p>
          ) : (
            <div className="space-y-3">
              {upcomingHolidays.map((holiday) => {
                const isNational = holiday.type === 'NATIONAL'
                return (
                  <div
                    key={holiday.id}
                    className="flex items-center justify-between py-2 border-b border-[#F0F0F0] last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#6347AE]/10 flex items-center justify-center flex-shrink-0">
                        <Calendar className="h-4 w-4 text-[#6347AE]" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#1A1A1A]">{holiday.name}</p>
                        <p className="text-xs text-[#6B7280]">
                          {formatHolidayDate(new Date(holiday.date))}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full',
                        isNational
                          ? 'bg-[#6347AE]/10 text-[#6347AE]'
                          : 'bg-[#9A84D6]/10 text-[#9A84D6]'
                      )}
                    >
                      {isNational ? 'National' : 'Optional'}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* ROW 3: Recent Joiners + Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Recent Joiners — 60% */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <Users className="h-4 w-4 text-[#6347AE]" />
            <h2 className="text-base font-semibold text-[#1A1A1A]">Recent Joiners</h2>
            <span className="ml-auto text-xs text-[#6B7280]">Last 30 days</span>
          </div>

          {recentJoiners.length === 0 ? (
            <p className="text-sm text-[#6B7280]">No new joiners in the last 30 days.</p>
          ) : (
            <div className="space-y-3">
              {recentJoiners.map((person) => {
                const initials = getInitials(person.firstName, person.lastName)
                const accentBg = person.department.accentColor
                const joined = timeAgo(new Date(person.dateOfJoining))

                return (
                  <div key={person.id} className="flex items-center gap-3">
                    <Avatar className="h-9 w-9 flex-shrink-0">
                      {person.avatar && <AvatarImage src={person.avatar} alt={`${person.firstName} ${person.lastName}`} />}
                      <AvatarFallback
                        className="text-white text-xs font-semibold"
                        style={{ backgroundColor: accentBg }}
                      >
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#1A1A1A] truncate">
                        {person.firstName} {person.lastName}
                      </p>
                      <p className="text-xs text-[#6B7280] truncate">
                        {person.jobTitle} &middot; {person.department.name}
                      </p>
                    </div>
                    <span className="text-xs text-[#6B7280] flex-shrink-0">{joined}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Announcements — 40% */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <Bell className="h-4 w-4 text-[#6347AE]" />
            <h2 className="text-base font-semibold text-[#1A1A1A]">Announcements</h2>
          </div>

          {announcements.length === 0 ? (
            <p className="text-sm text-[#6B7280]">No announcements yet.</p>
          ) : (
            <div className="space-y-4">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="pl-3 border-l-2 border-[#6347AE]"
                >
                  <p className="text-sm font-semibold text-[#1A1A1A] leading-snug">
                    {a.title}
                  </p>
                  <p className="text-xs text-[#3B414B] mt-0.5 line-clamp-2 leading-relaxed">
                    {a.body}
                  </p>
                  <p className="text-[10px] text-[#6B7280] mt-1.5">
                    by {a.createdBy.email} &middot; {timeAgo(new Date(a.createdAt))}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
