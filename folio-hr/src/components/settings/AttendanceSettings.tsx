'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import type { Shift, Holiday, HolidayType } from '@/types/index'

interface AttendanceSettingsProps {
  shifts: Shift[]
  holidays: Holiday[]
}

interface ShiftFormState {
  name: string
  startTime: string
  endTime: string
  gracePeriodMinutes: string
  workDays: number[]
  isDefault: boolean
}

interface HolidayFormState {
  name: string
  date: string
  type: HolidayType
}

const DAY_LABELS: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  0: 'Sun',
}

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0]

const defaultShiftForm: ShiftFormState = {
  name: '',
  startTime: '09:00',
  endTime: '18:00',
  gracePeriodMinutes: '15',
  workDays: [1, 2, 3, 4, 5],
  isDefault: false,
}

const defaultHolidayForm: HolidayFormState = {
  name: '',
  date: '',
  type: 'NATIONAL',
}

export function AttendanceSettings({ shifts, holidays }: AttendanceSettingsProps) {
  const router = useRouter()

  // Shift dialog state
  const [shiftDialogOpen, setShiftDialogOpen] = useState(false)
  const [editingShift, setEditingShift] = useState<Shift | null>(null)
  const [shiftForm, setShiftForm] = useState<ShiftFormState>(defaultShiftForm)
  const [shiftSaving, setShiftSaving] = useState(false)

  const [deleteShiftTarget, setDeleteShiftTarget] = useState<Shift | null>(null)
  const [deleteHolidayTarget, setDeleteHolidayTarget] = useState<Holiday | null>(null)

  // Holiday dialog state
  const [holidayDialogOpen, setHolidayDialogOpen] = useState(false)
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null)
  const [holidayForm, setHolidayForm] = useState<HolidayFormState>(defaultHolidayForm)
  const [holidaySaving, setHolidaySaving] = useState(false)

  // ── Shift handlers ────────────────────────────────────────────────────────

  function openAddShift() {
    setEditingShift(null)
    setShiftForm(defaultShiftForm)
    setShiftDialogOpen(true)
  }

  function openEditShift(shift: Shift) {
    setEditingShift(shift)
    setShiftForm({
      name: shift.name,
      startTime: shift.startTime,
      endTime: shift.endTime,
      gracePeriodMinutes: String(shift.gracePeriodMinutes),
      workDays: shift.workDays,
      isDefault: shift.isDefault,
    })
    setShiftDialogOpen(true)
  }

  function closeShiftDialog() {
    setShiftDialogOpen(false)
    setEditingShift(null)
    setShiftForm(defaultShiftForm)
  }

  function toggleWorkDay(day: number) {
    setShiftForm((prev) => ({
      ...prev,
      workDays: prev.workDays.includes(day)
        ? prev.workDays.filter((d) => d !== day)
        : [...prev.workDays, day],
    }))
  }

  async function handleShiftSubmit(e: React.FormEvent) {
    e.preventDefault()
    setShiftSaving(true)

    const payload = {
      name: shiftForm.name,
      startTime: shiftForm.startTime,
      endTime: shiftForm.endTime,
      gracePeriodMinutes: parseInt(shiftForm.gracePeriodMinutes, 10) || 15,
      workDays: shiftForm.workDays,
      isDefault: shiftForm.isDefault,
    }

    try {
      const url = editingShift
        ? `/api/settings/shifts/${editingShift.id}`
        : '/api/settings/shifts'
      const method = editingShift ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { success: boolean; error?: string }

      if (!data.success) {
        toast.error(data.error ?? 'Failed to save shift')
      } else {
        toast.success(editingShift ? 'Shift updated' : 'Shift created')
        closeShiftDialog()
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setShiftSaving(false)
    }
  }

  async function handleDeleteShiftConfirm() {
    if (!deleteShiftTarget) return

    try {
      const res = await fetch(`/api/settings/shifts/${deleteShiftTarget.id}`, { method: 'DELETE' })
      const data = (await res.json()) as { success: boolean; error?: string }
      if (!data.success) {
        toast.error(data.error ?? 'Failed to delete shift')
      } else {
        toast.success('Shift deleted')
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setDeleteShiftTarget(null)
    }
  }

  // ── Holiday handlers ──────────────────────────────────────────────────────

  function openAddHoliday() {
    setEditingHoliday(null)
    setHolidayForm(defaultHolidayForm)
    setHolidayDialogOpen(true)
  }

  function openEditHoliday(holiday: Holiday) {
    setEditingHoliday(holiday)
    const d = new Date(holiday.date)
    const isoDate = d.toISOString().split('T')[0]
    setHolidayForm({
      name: holiday.name,
      date: isoDate ?? '',
      type: holiday.type,
    })
    setHolidayDialogOpen(true)
  }

  function closeHolidayDialog() {
    setHolidayDialogOpen(false)
    setEditingHoliday(null)
    setHolidayForm(defaultHolidayForm)
  }

  async function handleHolidaySubmit(e: React.FormEvent) {
    e.preventDefault()
    setHolidaySaving(true)

    const year = new Date(holidayForm.date).getFullYear()
    const payload = {
      name: holidayForm.name,
      date: holidayForm.date,
      type: holidayForm.type,
      year,
    }

    try {
      const url = editingHoliday
        ? `/api/settings/holidays/${editingHoliday.id}`
        : '/api/settings/holidays'
      const method = editingHoliday ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { success: boolean; error?: string }

      if (!data.success) {
        toast.error(data.error ?? 'Failed to save holiday')
      } else {
        toast.success(editingHoliday ? 'Holiday updated' : 'Holiday added')
        closeHolidayDialog()
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setHolidaySaving(false)
    }
  }

  async function handleDeleteHolidayConfirm() {
    if (!deleteHolidayTarget) return

    try {
      const res = await fetch(`/api/settings/holidays/${deleteHolidayTarget.id}`, { method: 'DELETE' })
      const data = (await res.json()) as { success: boolean; error?: string }
      if (!data.success) {
        toast.error(data.error ?? 'Failed to delete holiday')
      } else {
        toast.success('Holiday deleted')
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setDeleteHolidayTarget(null)
    }
  }

  const currentYear = new Date().getFullYear()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-content-primary tracking-tight">Attendance Settings</h1>
        <p className="text-sm text-content-tertiary mt-1">Configure shifts and holidays</p>
      </div>

      {/* ── Shifts Section ──────────────────────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-content-primary">Shifts</h2>
          <Button size="sm" onClick={openAddShift}>
            <Plus className="h-4 w-4" />
            Add Shift
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-app-border overflow-hidden">
          {shifts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-content-tertiary text-sm">No shifts configured yet.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-app-border bg-app-bg">
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Shift Name</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Hours</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Grace Period</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Work Days</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Default</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((shift) => (
                  <tr key={shift.id} className="border-b border-app-border last:border-0 hover:bg-app-bg/50">
                    <td className="px-4 py-3 font-medium text-content-primary">{shift.name}</td>
                    <td className="px-4 py-3 text-content-secondary">
                      {shift.startTime} – {shift.endTime}
                    </td>
                    <td className="px-4 py-3 text-content-secondary">{shift.gracePeriodMinutes} min</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {ALL_DAYS.filter((d) => shift.workDays.includes(d)).map((d) => (
                          <span
                            key={d}
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-brand-primary/10 text-brand-primary"
                          >
                            {DAY_LABELS[d]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {shift.isDefault ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-brand-primary text-white">
                          Default
                        </span>
                      ) : (
                        <span className="text-content-tertiary text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditShift(shift)}
                          className="h-7 w-7 p-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteShiftTarget(shift)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* ── Holidays Section ────────────────────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-content-primary">Holidays — {currentYear}</h2>
          <Button size="sm" onClick={openAddHoliday}>
            <Plus className="h-4 w-4" />
            Add Holiday
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-app-border overflow-hidden">
          {holidays.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-content-tertiary text-sm">No holidays defined for {currentYear}.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-app-border bg-app-bg">
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Holiday</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Type</th>
                  <th className="text-left px-4 py-3 text-content-secondary font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {holidays.map((holiday) => (
                  <tr key={holiday.id} className="border-b border-app-border last:border-0 hover:bg-app-bg/50">
                    <td className="px-4 py-3 font-medium text-content-primary">{holiday.name}</td>
                    <td className="px-4 py-3 text-content-secondary">
                      {new Date(holiday.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          holiday.type === 'NATIONAL'
                            ? 'bg-brand-primary/10 text-brand-primary'
                            : 'bg-brand-400/10 text-brand-400'
                        }`}
                      >
                        {holiday.type === 'NATIONAL' ? 'National' : 'Optional'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditHoliday(holiday)}
                          className="h-7 w-7 p-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteHolidayTarget(holiday)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={!!deleteShiftTarget}
        onOpenChange={(open) => { if (!open) setDeleteShiftTarget(null) }}
        title="Delete Shift"
        description={`Are you sure you want to delete "${deleteShiftTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDeleteShiftConfirm}
      />

      <ConfirmDialog
        open={!!deleteHolidayTarget}
        onOpenChange={(open) => { if (!open) setDeleteHolidayTarget(null) }}
        title="Delete Holiday"
        description={`Are you sure you want to delete "${deleteHolidayTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDeleteHolidayConfirm}
      />

      {/* ── Shift Dialog ────────────────────────────────────────────────── */}
      <Dialog open={shiftDialogOpen} onOpenChange={(open) => { if (!open) closeShiftDialog() }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingShift ? 'Edit Shift' : 'Add Shift'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleShiftSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="shift-name">Shift Name</Label>
              <Input
                id="shift-name"
                value={shiftForm.name}
                onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
                placeholder="e.g. Morning Shift"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="shift-start">Start Time</Label>
                <Input
                  id="shift-start"
                  type="time"
                  value={shiftForm.startTime}
                  onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="shift-end">End Time</Label>
                <Input
                  id="shift-end"
                  type="time"
                  value={shiftForm.endTime}
                  onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="shift-grace">Grace Period (minutes)</Label>
              <Input
                id="shift-grace"
                type="number"
                min={0}
                value={shiftForm.gracePeriodMinutes}
                onChange={(e) => setShiftForm({ ...shiftForm, gracePeriodMinutes: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Work Days</Label>
              <div className="flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => (
                  <label
                    key={day}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer text-sm transition-colors ${
                      shiftForm.workDays.includes(day)
                        ? 'bg-brand-primary border-brand-primary text-white'
                        : 'bg-white border-app-border text-content-secondary hover:bg-app-bg'
                    }`}
                  >
                    <Checkbox
                      checked={shiftForm.workDays.includes(day)}
                      onCheckedChange={() => toggleWorkDay(day)}
                      className="hidden"
                    />
                    {DAY_LABELS[day]}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="shift-default"
                checked={shiftForm.isDefault}
                onCheckedChange={(checked) =>
                  setShiftForm({ ...shiftForm, isDefault: checked === true })
                }
              />
              <Label htmlFor="shift-default" className="cursor-pointer">Set as default shift</Label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={closeShiftDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={shiftSaving}>
                {shiftSaving ? 'Saving…' : editingShift ? 'Save Changes' : 'Add Shift'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Holiday Dialog ──────────────────────────────────────────────── */}
      <Dialog open={holidayDialogOpen} onOpenChange={(open) => { if (!open) closeHolidayDialog() }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editingHoliday ? 'Edit Holiday' : 'Add Holiday'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleHolidaySubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="holiday-name">Holiday Name</Label>
              <Input
                id="holiday-name"
                value={holidayForm.name}
                onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
                placeholder="e.g. Republic Day"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="holiday-date">Date</Label>
              <Input
                id="holiday-date"
                type="date"
                value={holidayForm.date}
                onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="holiday-type">Type</Label>
              <Select
                value={holidayForm.type}
                onValueChange={(v) => setHolidayForm({ ...holidayForm, type: v as HolidayType })}
              >
                <SelectTrigger id="holiday-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NATIONAL">National</SelectItem>
                  <SelectItem value="OPTIONAL">Optional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={closeHolidayDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={holidaySaving}>
                {holidaySaving ? 'Saving…' : editingHoliday ? 'Save Changes' : 'Add Holiday'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
