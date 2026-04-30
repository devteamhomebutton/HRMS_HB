'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { ClipboardCheck, Loader2 } from 'lucide-react'

interface MarkAttendanceButtonProps {
  personId: string
  personName: string
  date: string
  currentType: string | null
}

const ATTENDANCE_TYPES = [
  { value: 'PRESENT', label: 'Present', color: '#6347AE' },
  { value: 'WFH', label: 'Work from Home', color: '#9A84D6' },
  { value: 'HALF_DAY', label: 'Half Day', color: '#F59E0B' },
  { value: 'ABSENT', label: 'Absent', color: '#C44A2A' },
  { value: 'HOLIDAY', label: 'Holiday', color: '#6B7280' },
]

export function MarkAttendanceButton({ personId, personName, date, currentType }: MarkAttendanceButtonProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedType, setSelectedType] = useState(currentType ?? '')
  const [notes, setNotes] = useState('')

  const handleMark = async () => {
    if (!selectedType) {
      toast.error('Please select an attendance type')
      return
    }

    setIsLoading(true)
    try {
      const res = await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personId, date, type: selectedType, notes: notes || undefined }),
      })
      const data = await res.json() as { success: boolean; error?: string }

      if (data.success) {
        toast.success(`Marked ${personName} as ${ATTENDANCE_TYPES.find(t => t.value === selectedType)?.label}`)
        setOpen(false)
        setNotes('')
        router.refresh()
      } else {
        toast.error(data.error ?? 'Failed to mark attendance')
      }
    } catch {
      toast.error('Failed to mark attendance')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-[#6B7280] hover:text-[#6347AE]">
          <ClipboardCheck size={14} />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-[#1A1A1A]">
            Mark Attendance
          </DialogTitle>
          <p className="text-sm text-[#6B7280]">{personName}</p>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div>
            <Label className="text-sm font-medium text-[#3B414B] mb-2 block">Status</Label>
            <div className="grid grid-cols-2 gap-2">
              {ATTENDANCE_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setSelectedType(type.value)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                    selectedType === type.value
                      ? 'border-[#6347AE] bg-[#6347AE]/5 text-[#6347AE]'
                      : 'border-[#E5E7EB] text-[#3B414B] hover:border-[#D1D5DB]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: type.color }}
                  />
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="notes" className="text-sm font-medium text-[#3B414B] mb-1.5 block">
              Notes <span className="text-[#6B7280] font-normal">(optional)</span>
            </Label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add a note..."
              rows={2}
              className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#D1D5DB] focus:outline-none focus:ring-2 focus:ring-[#6347AE]/20 focus:border-[#6347AE] resize-none"
            />
          </div>

          <Button
            onClick={handleMark}
            disabled={isLoading || !selectedType}
            className="w-full"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Save'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
