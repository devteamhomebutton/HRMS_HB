'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { MapPin, Clock, LogIn, LogOut, Loader2 } from 'lucide-react'
import { formatTime, formatDate } from '@/lib/utils'

interface TimeEntryData {
  id: string
  checkIn: string
  checkOut: string | null
  duration: number | null
}

interface TodayRecord {
  id: string
  checkIn: string | null
  checkOut: string | null
  type: string
  hoursLogged: number | null
  timeEntries?: TimeEntryData[]
}

interface CheckInWidgetProps {
  todayRecord: TodayRecord | null
}

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':')
}

function formatDuration(hours: number): string {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return `${h}h ${m}m`
}

export function CheckInWidget({ todayRecord }: CheckInWidgetProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [record, setRecord] = useState(todayRecord)
  const [elapsed, setElapsed] = useState(0)
  const [today] = useState(new Date())

  const entries = record?.timeEntries ?? []
  const activeEntry = entries.find((e) => !e.checkOut)
  const completedEntries = entries.filter((e) => e.checkOut)
  const completedHours = completedEntries.reduce((sum, e) => sum + (e.duration ?? 0), 0)

  const isCheckedIn = !!activeEntry
  const hasAnySession = entries.length > 0

  // Session timer — only runs while there's an active (unclosed) entry
  useEffect(() => {
    if (!activeEntry) {
      setElapsed(0)
      return
    }

    const inTime = new Date(activeEntry.checkIn).getTime()
    const tick = () => setElapsed(Math.floor((Date.now() - inTime) / 1000))
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [activeEntry?.id, activeEntry?.checkOut])

  // Total elapsed = completed hours (in seconds) + current session elapsed
  const totalSeconds = Math.round(completedHours * 3600) + (isCheckedIn ? elapsed : 0)

  const handleCheckIn = async () => {
    setIsLoading(true)
    try {
      let lat: number | undefined
      let lng: number | undefined
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation?.getCurrentPosition(resolve, reject, { timeout: 5000 })
        )
        lat = pos.coords.latitude
        lng = pos.coords.longitude
      } catch {
        // GPS unavailable — proceed without
      }

      const res = await fetch('/api/attendance/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      })
      const data = await res.json() as { success: boolean; data?: TodayRecord; error?: string }

      if (data.success) {
        setRecord(data.data ?? null)
        toast.success(completedEntries.length > 0 ? 'Checked in — new session started' : 'Checked in — timer started')
        router.refresh()
      } else {
        toast.error(data.error ?? 'Check-in failed')
      }
    } catch {
      toast.error('Check-in failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckOut = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/attendance/checkout', { method: 'POST' })
      const data = await res.json() as { success: boolean; data?: TodayRecord; error?: string }

      if (data.success) {
        setRecord(data.data ?? null)
        toast.success('Checked out — session saved')
        router.refresh()
      } else {
        toast.error(data.error ?? 'Check-out failed')
      }
    } catch {
      toast.error('Check-out failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm h-full">
      {/* Date */}
      <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-1">Today</p>
      <p className="text-sm font-medium text-[#1A1A1A] mb-6">
        {formatDate(today, 'EEEE, MMMM d')}
      </p>

      {/* Total timer */}
      <div className="text-center mb-2">
        <p
          className="text-4xl font-bold font-mono tracking-tight"
          style={{ color: isCheckedIn ? '#6347AE' : hasAnySession ? '#1A1A1A' : '#D1D5DB' }}
        >
          {formatElapsed(totalSeconds)}
        </p>
        <p className="text-xs text-[#6B7280] mt-1">
          {isCheckedIn
            ? `Session ${entries.length} in progress`
            : hasAnySession
              ? `${completedEntries.length} session${completedEntries.length !== 1 ? 's' : ''} completed`
              : 'Not started'}
        </p>
      </div>

      {/* Session history */}
      <div className="mb-4 mt-4 space-y-2">
        {entries.length === 0 && (
          <div className="text-center">
            <p className="text-[#6B7280] text-sm">Check in to start your session timer</p>
          </div>
        )}

        {entries.map((entry, i) => (
          <div key={entry.id} className="flex items-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full shrink-0 ${!entry.checkOut ? 'bg-[#6347AE] animate-pulse' : 'bg-[#9A84D6]'}`} />
            <span className="text-[#3B414B] flex-1">
              <span className="text-[#6B7280] text-xs mr-1">#{i + 1}</span>
              <span className="font-semibold text-[#1A1A1A]">{formatTime(entry.checkIn)}</span>
              {entry.checkOut ? (
                <>
                  <span className="text-[#6B7280]"> — </span>
                  <span className="font-semibold text-[#1A1A1A]">{formatTime(entry.checkOut)}</span>
                  {entry.duration != null && (
                    <span className="text-[#6B7280] text-xs ml-1">({formatDuration(entry.duration)})</span>
                  )}
                </>
              ) : (
                <span className="text-[#6347AE] text-xs ml-1">(active)</span>
              )}
            </span>
          </div>
        ))}
      </div>

      {/* Total hours summary */}
      {completedEntries.length > 0 && (
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F3F4F6] mb-4">
          <span className="text-xs font-medium text-[#6B7280]">Total logged</span>
          <span className="font-mono text-sm font-semibold text-[#1A1A1A]">
            {formatDuration(record?.hoursLogged ?? completedHours)}
          </span>
        </div>
      )}

      {/* Action button — always available for check-in (after checkout) or check-out */}
      <Button
        onClick={isCheckedIn ? handleCheckOut : handleCheckIn}
        disabled={isLoading}
        variant={isCheckedIn ? 'outline' : 'default'}
        className="w-full"
        size="lg"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isCheckedIn ? (
          <><LogOut className="h-4 w-4" /> Check out</>
        ) : (
          <><LogIn className="h-4 w-4" /> {hasAnySession ? 'Check in again' : 'Check in'}</>
        )}
      </Button>

      {/* GPS indicator */}
      <div className="mt-4 flex items-center justify-center gap-1 text-[10px] text-[#6B7280]">
        <MapPin size={10} className="text-[#9A84D6]" />
        <span>Location captured if permitted</span>
      </div>
    </div>
  )
}
