'use client'

import { format, eachDayOfInterval, getDay, isSameDay } from 'date-fns'

interface AttendanceRecord {
  date: string
  type: string
  checkIn: string | null
  checkOut: string | null
  hoursLogged: number | null
}

interface AttendanceCalendarProps {
  records: AttendanceRecord[]
  month: number  // 0-indexed
  year: number
}

const TYPE_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  PRESENT:  { bg: 'bg-[#6347AE]/15', text: 'text-[#543C96] font-semibold', label: 'Present' },
  WFH:      { bg: 'bg-[#9A84D6]/15', text: 'text-[#9A84D6] font-semibold', label: 'WFH' },
  HALF_DAY: { bg: 'bg-amber-50', text: 'text-amber-600 font-semibold', label: 'Half Day' },
  ABSENT:   { bg: 'bg-red-50', text: 'text-red-500 font-semibold', label: 'Absent' },
  HOLIDAY:  { bg: 'bg-black/5', text: 'text-black/40', label: 'Holiday' },
  WEEKEND:  { bg: 'bg-gray-50', text: 'text-gray-300', label: 'Weekend' },
}

export function AttendanceCalendar({ records, month, year }: AttendanceCalendarProps) {
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const days = eachDayOfInterval({ start: firstDay, end: lastDay })

  // Pad start: Monday = 0
  const startPadding = (getDay(firstDay) + 6) % 7  // convert Sun=0 to Mon=0
  const emptyStart = Array<null>(startPadding).fill(null)

  const getRecord = (day: Date) =>
    records.find((r) => isSameDay(new Date(r.date), day))

  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-[#1A1A1A]">
          {format(firstDay, 'MMMM yyyy')}
        </h3>
        {/* Legend */}
        <div className="flex items-center gap-3 flex-wrap">
          {[
            { type: 'PRESENT', label: 'Present' },
            { type: 'WFH', label: 'WFH' },
            { type: 'HALF_DAY', label: 'Half Day' },
            { type: 'ABSENT', label: 'Absent' },
          ].map((item) => {
            const styles = TYPE_STYLES[item.type]
            return (
              <span key={item.type} className="flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                <span className={`w-3 h-3 rounded ${styles.bg}`} />
                {item.label}
              </span>
            )
          })}
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d} className="text-center text-[11px] font-medium text-[#6B7280] py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {emptyStart.map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}
        {days.map((day) => {
          const record = getRecord(day)
          const dayOfWeek = getDay(day)
          const type = record?.type ?? (dayOfWeek === 0 || dayOfWeek === 6 ? 'WEEKEND' : null)
          const styles = type ? TYPE_STYLES[type] : null
          const isToday = isSameDay(day, new Date())

          return (
            <div
              key={day.toISOString()}
              title={
                record
                  ? `${format(day, 'MMM d')} · ${styles?.label ?? type}${record.checkIn ? ` · In: ${new Date(record.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`
                  : format(day, 'MMM d')
              }
              className={[
                'aspect-square rounded-lg flex items-center justify-center text-sm transition-all',
                styles ? `${styles.bg} ${styles.text}` : 'text-[#1A1A1A]',
                isToday ? 'ring-2 ring-[#6347AE] ring-offset-1' : '',
              ].join(' ')}
            >
              {format(day, 'd')}
            </div>
          )
        })}
      </div>
    </div>
  )
}
