'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Pencil, Trash2, Plus, AlertTriangle } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import type { Department } from '@/types/index'

interface PersonBasic {
  id: string
  firstName: string
  lastName: string
}

interface DepartmentWithCount extends Department {
  memberCount: number
}

interface DepartmentsManagerProps {
  departments: DepartmentWithCount[]
  people: PersonBasic[]
}

interface DeptFormState {
  name: string
  accentColor: string
  headId: string
}

const defaultForm: DeptFormState = {
  name: '',
  accentColor: '#3B82F6',
  headId: '__none__',
}

const PRESET_COLORS = [
  '#3B82F6', // IT Blue
  '#EC4899', // HR Pink
  '#10B981', // Finance Emerald
  '#F59E0B', // Marketing Amber
  '#8B5CF6', // Administration Violet
  '#6347AE', // Brand Purple
  '#06B6D4', // Cyan
  '#EF4444', // Red
  '#84CC16', // Lime
]

export function DepartmentsManager({ departments, people }: DepartmentsManagerProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingDept, setEditingDept] = useState<DepartmentWithCount | null>(null)
  const [form, setForm] = useState<DeptFormState>(defaultForm)
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deptToDelete, setDeptToDelete] = useState<DepartmentWithCount | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  function openAddDialog() {
    setEditingDept(null)
    setForm(defaultForm)
    setDialogOpen(true)
  }

  function openEditDialog(dept: DepartmentWithCount) {
    setEditingDept(dept)
    setForm({
      name: dept.name,
      accentColor: dept.accentColor,
      headId: dept.headId ?? '__none__',
    })
    setDialogOpen(true)
  }

  function closeDialog() {
    setDialogOpen(false)
    setEditingDept(null)
    setForm(defaultForm)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const payload = {
      name: form.name,
      accentColor: form.accentColor,
      headId: form.headId === '__none__' ? undefined : form.headId,
    }

    try {
      const url = editingDept
        ? `/api/settings/departments/${editingDept.id}`
        : '/api/settings/departments'
      const method = editingDept ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { success: boolean; error?: string }

      if (!data.success) {
        toast.error(data.error ?? 'Failed to save department')
      } else {
        toast.success(editingDept ? 'Department updated' : 'Department created')
        closeDialog()
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  async function onConfirmDelete() {
    if (!deptToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/settings/departments/${deptToDelete.id}`, { method: 'DELETE' })
      const data = (await res.json()) as { success: boolean; error?: string }
      if (!data.success) {
        toast.error(data.error ?? 'Failed to delete')
      } else {
        toast.success('Department deleted')
        setConfirmOpen(false)
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setIsDeleting(false)
    }
  }

  function handleDelete(dept: DepartmentWithCount) {
    if (dept.memberCount > 0) {
      toast.error(`Cannot delete — department has ${dept.memberCount} member(s)`)
      return
    }
    setDeptToDelete(dept)
    setConfirmOpen(true)
  }

  function getHeadName(headId: string | null): string {
    if (!headId) return '—'
    const person = people.find((p) => p.id === headId)
    return person ? `${person.firstName} ${person.lastName}` : '—'
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-[#1A1A1A]">Departments</h2>
        <Button size="sm" onClick={openAddDialog}>
          <Plus className="h-4 w-4" />
          Add Department
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        {departments.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-[#6B7280] text-sm">No departments yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Department</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Color</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Head</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Members</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((dept) => (
                <tr key={dept.id} className="border-b border-[#E5E7EB] last:border-0 hover:bg-[#F3F4F6]/50">
                  <td className="px-4 py-3 font-medium text-[#1A1A1A]">{dept.name}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-5 w-5 rounded-full border border-[#E5E7EB] flex-shrink-0"
                        style={{ backgroundColor: dept.accentColor }}
                      />
                      <span className="text-[#6B7280] text-xs font-mono">{dept.accentColor}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#3B414B]">{getHeadName(dept.headId)}</td>
                  <td className="px-4 py-3 text-[#3B414B]">{dept.memberCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(dept)}
                        className="h-7 w-7 p-0"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(dept)}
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

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog() }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingDept ? 'Edit Department' : 'Add Department'}</DialogTitle>
            <p className="sr-only">Form to {editingDept ? 'edit' : 'add'} a department</p>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {!editingDept && (
              <div className="space-y-1.5">
                <Label htmlFor="dept-name">Department Name</Label>
                <Input
                  id="dept-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Engineering"
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Accent Color</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm({ ...form, accentColor: color })}
                    className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ${
                      form.accentColor === color ? 'border-[#1A1A1A] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#6B7280]">Custom:</span>
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="h-7 w-12 rounded cursor-pointer border border-[#E5E7EB]"
                />
                <span className="text-xs font-mono text-[#3B414B]">{form.accentColor}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dept-head">Department Head</Label>
              <Select value={form.headId} onValueChange={(v) => setForm({ ...form, headId: v })}>
                <SelectTrigger id="dept-head">
                  <SelectValue placeholder="Select head..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No head assigned</SelectItem>
                  {people.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : editingDept ? 'Save Changes' : 'Add Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={onConfirmDelete}
        isLoading={isDeleting}
        title="Delete Department"
        description={`Are you sure you want to delete the "${deptToDelete?.name}" department? This action cannot be undone.`}
      />
    </section>
  )
}
