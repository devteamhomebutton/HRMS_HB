'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, AlertTriangle } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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

  // Holiday dialog state
  const [holidayDialogOpen, setHolidayDialogOpen] = useState(false)
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null)
  const [holidayForm, setHolidayForm] = useState<HolidayFormState>(defaultHolidayForm)
  const [holidaySaving, setHolidaySaving] = useState(false)

  // Unified delete state
  const [deleteConfig, setDeleteConfig] = useState<{
    open: boolean
    type: 'SHIFT' | 'HOLIDAY' | null
    item: any | null
    isLoading: boolean
  }>({ open: false, type: null, item: null, isLoading: false })

  async function onConfirmDelete() {
    if (!deleteConfig.item || !deleteConfig.type) return
    setDeleteConfig((prev) => ({ ...prev, isLoading: true }))
    try {
      const endpoint = deleteConfig.type === 'SHIFT' ? 'shifts' : 'holidays'
      const res = await fetch(`/api/settings/${endpoint}/${deleteConfig.item.id}`, {
        method: 'DELETE',
      })
      const data = (await res.json()) as { success: boolean; error?: string }
      if (!data.success) {
        toast.error(data.error ?? `Failed to delete ${deleteConfig.type.toLowerCase()}`)
      } else {
        toast.success(`${deleteConfig.type === 'SHIFT' ? 'Shift' : 'Holiday'} deleted`)
        setDeleteConfig({ open: false, type: null, item: null, isLoading: false })
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setDeleteConfig((prev) => ({ ...prev, isLoading: false }))
    }
  }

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

  function handleDeleteShift(shift: Shift) {
    setDeleteConfig({ open: true, type: 'SHIFT', item: shift, isLoading: false })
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

  function handleDeleteHoliday(holiday: Holiday) {
    setDeleteConfig({ open: true, type: 'HOLIDAY', item: holiday, isLoading: false })
  }

  const currentYear = new Date().getFullYear()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Holiday Calendar</h1>
        <p className="text-sm text-[#6B7280] mt-1">Configure holidays and work shifts</p>
      </div>

      {/* ── Shifts Section ──────────────────────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[#1A1A1A]">Shifts</h2>
          <Button size="sm" onClick={openAddShift}>
            <Plus className="h-4 w-4" />
            Add Shift
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          {shifts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-[#6B7280] text-sm">No shifts configured yet.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Shift Name</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Hours</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Grace Period</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Work Days</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Default</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((shift) => (
                  <tr key={shift.id} className="border-b border-[#E5E7EB] last:border-0 hover:bg-[#F3F4F6]/50">
                    <td className="px-4 py-3 font-medium text-[#1A1A1A]">{shift.name}</td>
                    <td className="px-4 py-3 text-[#3B414B]">
                      {shift.startTime} – {shift.endTime}
                    </td>
                    <td className="px-4 py-3 text-[#3B414B]">{shift.gracePeriodMinutes} min</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {ALL_DAYS.filter((d) => shift.workDays.includes(d)).map((d) => (
                          <span
                            key={d}
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-[#6347AE]/10 text-[#6347AE]"
                          >
                            {DAY_LABELS[d]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {shift.isDefault ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#6347AE] text-white">
                          Default
                        </span>
                      ) : (
                        <span className="text-[#6B7280] text-xs">—</span>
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
                          onClick={() => handleDeleteShift(shift)}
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
          <h2 className="text-lg font-semibold text-[#1A1A1A]">Holidays — {currentYear}</h2>
          <Button size="sm" onClick={openAddHoliday}>
            <Plus className="h-4 w-4" />
            Add Holiday
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          {holidays.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-[#6B7280] text-sm">No holidays defined for {currentYear}.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Holiday</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Type</th>
                  <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {holidays.map((holiday) => (
                  <tr key={holiday.id} className="border-b border-[#E5E7EB] last:border-0 hover:bg-[#F3F4F6]/50">
                    <td className="px-4 py-3 font-medium text-[#1A1A1A]">{holiday.name}</td>
                    <td className="px-4 py-3 text-[#3B414B]">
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
                            ? 'bg-[#6347AE]/10 text-[#6347AE]'
                            : 'bg-[#9A84D6]/10 text-[#9A84D6]'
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
                          onClick={() => handleDeleteHoliday(holiday)}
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

      {/* ── Shift Dialog ────────────────────────────────────────────────── */}
      <Dialog open={shiftDialogOpen} onOpenChange={(open) => { if (!open) closeShiftDialog() }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingShift ? 'Edit Shift' : 'Add Shift'}</DialogTitle>
            <p className="sr-only">Configure shift timing and work days</p>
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
                        ? 'bg-[#6347AE] border-[#6347AE] text-white'
                        : 'bg-white border-[#E5E7EB] text-[#3B414B] hover:bg-[#F3F4F6]'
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
            <p className="sr-only">Set holiday name, date and type</p>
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

      <ConfirmDialog
        open={deleteConfig.open}
        onOpenChange={(open) => setDeleteConfig((prev) => ({ ...prev, open }))}
        onConfirm={onConfirmDelete}
        isLoading={deleteConfig.isLoading}
        title={deleteConfig.type === 'SHIFT' ? 'Delete Shift' : 'Delete Holiday'}
        description={`Are you sure you want to delete "${deleteConfig.item?.name}"? This action cannot be undone.`}
      />
    </div>
  )
}
