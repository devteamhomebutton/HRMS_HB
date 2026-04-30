import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { getAvatarUrl, getInitials, formatTime, formatDate } from '@/lib/utils'
import { MarkAttendanceButton } from '@/components/attendance/MarkAttendanceButton'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata = { title: 'Team Attendance' }

export default async function TeamAttendancePage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'
  const isManager = session.user.role === 'MANAGER'

  if (!isAdminOrHR && !isManager) redirect('/attendance')

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today.getTime() + 86400000)

  const people = await db.person.findMany({
    where: isAdminOrHR
      ? { status: 'ACTIVE' }
      : { managerId: session.user.personId ?? '', status: 'ACTIVE' },
    include: {
      department: true,
      attendanceRecords: {
        where: { date: { gte: today, lt: tomorrow } },
        include: { timeEntries: { orderBy: { checkIn: 'asc' } } },
      },
    },
    orderBy: { firstName: 'asc' },
  })

  const presentCount = people.filter(p => {
    const record = p.attendanceRecords[0]
    return record && (record.type === 'PRESENT' || record.type === 'WFH' || record.type === 'HALF_DAY')
  }).length

  const TYPE_BADGES: Record<string, { label: string; variant: 'present' | 'wfh' | 'half_day' | 'absent' | 'holiday' }> = {
    PRESENT:  { label: 'Present', variant: 'present' },
    WFH:      { label: 'WFH', variant: 'wfh' },
    HALF_DAY: { label: 'Half Day', variant: 'half_day' },
    ABSENT:   { label: 'Absent', variant: 'absent' },
    HOLIDAY:  { label: 'Holiday', variant: 'holiday' },
  }

  const todayISO = today.toISOString().split('T')[0]

  return (
    <div>
      <Link href="/attendance" className="inline-flex items-center gap-1.5 text-sm text-[#6B7280] hover:text-[#1A1A1A] mb-6 transition-colors">
        <ArrowLeft size={14} />
        Back to Attendance
      </Link>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Team Attendance</h1>
          <p className="text-[#3B414B] text-sm mt-1">
            {formatDate(new Date(), 'EEEE, MMMM d yyyy')} &middot;{' '}
            <span className="text-[#6347AE] font-medium">{presentCount} of {people.length} present</span>
          </p>
        </div>
      </div>

      {/* Summary pills */}
      <div className="flex gap-3 mb-6 flex-wrap">
        {[
          { label: 'Present', type: 'PRESENT', color: '#6347AE' },
          { label: 'WFH', type: 'WFH', color: '#9A84D6' },
          { label: 'Absent', type: 'ABSENT', color: '#C44A2A' },
          { label: 'Not checked in', type: null, color: '#6B7280' },
        ].map((item) => {
          const count = people.filter(p => {
            const r = p.attendanceRecords[0]
            return item.type ? r?.type === item.type : !r?.checkIn
          }).length
          return (
            <div key={item.label} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E5E7EB] text-sm">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-[#3B414B]">{item.label}</span>
              <span className="font-mono text-xs font-semibold text-[#1A1A1A]">{count}</span>
            </div>
          )
        })}
      </div>

      {/* Team table */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
                Employee
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden md:table-cell">
                Department
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden sm:table-cell">
                Sessions
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden lg:table-cell">
                Hours
              </th>
              {isAdminOrHR && (
                <th className="px-6 py-3 text-center text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
                  Mark
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {people.map((person) => {
              const record = person.attendanceRecords[0]
              const typeInfo = record?.type ? TYPE_BADGES[record.type] : null
              const timeEntries = record?.timeEntries ?? []

              return (
                <tr key={person.id} className="hover:bg-[#F3F4F6] transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage src={getAvatarUrl(person)} alt={person.firstName} />
                        <AvatarFallback className="bg-[#6347AE] text-black text-xs font-bold">
                          {getInitials(person.firstName, person.lastName)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <Link
                          href={`/people/${person.id}`}
                          className="font-medium text-[#1A1A1A] hover:text-[#6347AE] text-sm"
                        >
                          {person.firstName} {person.lastName}
                        </Link>
                        <p className="text-xs text-[#6B7280]">{person.jobTitle}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: person.department.accentColor ?? '#E5E7EB' }}
                      />
                      <span className="text-sm text-[#3B414B]">{person.department.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {typeInfo ? (
                      <div className="flex items-center gap-1.5">
                        <Badge variant={typeInfo.variant}>
                          {typeInfo.label}
                        </Badge>
                        {record?.markedBy && (
                          <span className="text-[10px] text-[#6B7280]" title="Marked by admin">
                            (marked)
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-[#6B7280]">Not checked in</span>
                    )}
                  </td>
                  <td className="px-6 py-4 hidden sm:table-cell">
                    {timeEntries.length > 0 ? (
                      <div className="space-y-0.5">
                        {timeEntries.map((entry, i) => (
                          <div key={entry.id} className="flex items-center gap-1 text-xs">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${!entry.checkOut ? 'bg-[#6347AE] animate-pulse' : 'bg-[#9A84D6]'}`} />
                            <span className="font-mono text-[#1A1A1A]">
                              {formatTime(entry.checkIn)}
                            </span>
                            <span className="text-[#6B7280]">—</span>
                            <span className="font-mono text-[#1A1A1A]">
                              {entry.checkOut ? formatTime(entry.checkOut) : '...'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-[#6B7280]">&mdash;</span>
                    )}
                  </td>
                  <td className="px-6 py-4 hidden lg:table-cell">
                    {record?.hoursLogged ? (
                      <span className="font-mono text-sm text-[#1A1A1A]">{record.hoursLogged}h</span>
                    ) : (
                      <span className="text-xs text-[#6B7280]">&mdash;</span>
                    )}
                  </td>
                  {isAdminOrHR && (
                    <td className="px-6 py-4 text-center">
                      <MarkAttendanceButton
                        personId={person.id}
                        personName={`${person.firstName} ${person.lastName}`}
                        date={todayISO}
                        currentType={record?.type ?? null}
                      />
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
        {people.length === 0 && (
          <div className="text-center py-12 text-[#6B7280]">
            <p>No team members found</p>
          </div>
        )}
      </div>
    </div>
  )
}
