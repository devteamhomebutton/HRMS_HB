'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Check, AlertTriangle } from 'lucide-react'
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
import type { FieldType, FieldVisibility, Department } from '@/types/index'

interface CustomFieldWithDepartment {
  id: string
  name: string
  type: FieldType
  required: boolean
  visibility: FieldVisibility
  departmentId: string | null
  options: string[]
  order: number
  createdAt: Date
  department: Department | null
}

interface CustomFieldsManagerProps {
  fields: CustomFieldWithDepartment[]
  departments: Department[]
}

interface FieldFormState {
  name: string
  type: FieldType
  visibility: FieldVisibility
  required: boolean
  departmentId: string
  optionsText: string
}

const defaultForm: FieldFormState = {
  name: '',
  type: 'TEXT',
  visibility: 'ALL',
  required: false,
  departmentId: '__all__',
  optionsText: '',
}

const TYPE_COLORS: Record<FieldType, string> = {
  TEXT: 'bg-blue-100 text-blue-700',
  NUMBER: 'bg-orange-100 text-orange-700',
  DATE: 'bg-purple-100 text-purple-700',
  SELECT: 'bg-teal-100 text-teal-700',
  BOOLEAN: 'bg-gray-100 text-gray-700',
}

const VISIBILITY_COLORS: Record<FieldVisibility, string> = {
  ALL: 'bg-green-100 text-green-700',
  HR_ONLY: 'bg-[#6347AE]/10 text-[#6347AE]',
  MANAGER_ONLY: 'bg-[#9A84D6]/10 text-[#9A84D6]',
}

const VISIBILITY_LABELS: Record<FieldVisibility, string> = {
  ALL: 'All',
  HR_ONLY: 'HR Only',
  MANAGER_ONLY: 'Manager Only',
}

export function CustomFieldsManager({ fields, departments }: CustomFieldsManagerProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingField, setEditingField] = useState<CustomFieldWithDepartment | null>(null)
  const [form, setForm] = useState<FieldFormState>(defaultForm)
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldToDelete, setFieldToDelete] = useState<CustomFieldWithDepartment | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  function openAddDialog() {
    setEditingField(null)
    setForm(defaultForm)
    setDialogOpen(true)
  }

  function openEditDialog(field: CustomFieldWithDepartment) {
    setEditingField(field)
    setForm({
      name: field.name,
      type: field.type,
      visibility: field.visibility,
      required: field.required,
      departmentId: field.departmentId ?? '__all__',
      optionsText: field.options.join(', '),
    })
    setDialogOpen(true)
  }

  function closeDialog() {
    setDialogOpen(false)
    setEditingField(null)
    setForm(defaultForm)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const options = form.optionsText
      ? form.optionsText.split(',').map((o) => o.trim()).filter(Boolean)
      : []

    const payload = {
      name: form.name,
      type: form.type,
      visibility: form.visibility,
      required: form.required,
      departmentId: form.departmentId === '__all__' ? null : form.departmentId,
      options,
    }

    try {
      const url = editingField
        ? `/api/settings/custom-fields/${editingField.id}`
        : '/api/settings/custom-fields'
      const method = editingField ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { success: boolean; error?: string }

      if (!data.success) {
        toast.error(data.error ?? 'Failed to save field')
      } else {
        toast.success(editingField ? 'Field updated' : 'Field created')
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
    if (!fieldToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/settings/custom-fields/${fieldToDelete.id}`, { method: 'DELETE' })
      const data = (await res.json()) as { success: boolean; error?: string }
      if (!data.success) {
        toast.error(data.error ?? 'Failed to delete field')
      } else {
        toast.success('Field deleted')
        setConfirmOpen(false)
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setIsDeleting(false)
    }
  }

  function handleDelete(field: CustomFieldWithDepartment) {
    setFieldToDelete(field)
    setConfirmOpen(true)
  }

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">People Settings</h1>
          <p className="text-sm text-[#6B7280] mt-1">Manage custom fields for employee profiles</p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="h-4 w-4" />
          Add Field
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        {fields.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-[#6B7280] text-sm">No custom fields yet. Add one to get started.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Field Name</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Type</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Department</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Visibility</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Required</th>
                <th className="text-left px-4 py-3 text-[#3B414B] font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field) => (
                <tr key={field.id} className="border-b border-[#E5E7EB] last:border-0 hover:bg-[#F3F4F6]/50">
                  <td className="px-4 py-3 text-[#1A1A1A] font-medium">{field.name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLORS[field.type]}`}>
                      {field.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#3B414B]">
                    {field.department ? field.department.name : 'All departments'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${VISIBILITY_COLORS[field.visibility]}`}>
                      {VISIBILITY_LABELS[field.visibility]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {field.required ? (
                      <span className="flex items-center gap-1 text-[#6347AE]">
                        <Check className="h-4 w-4" />
                        <span className="text-xs">Yes</span>
                      </span>
                    ) : (
                      <span className="text-[#6B7280] text-xs">No</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(field)}
                        className="h-7 w-7 p-0"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(field)}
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
            <DialogTitle>{editingField ? 'Edit Custom Field' : 'Add Custom Field'}</DialogTitle>
            <p className="sr-only">Form to {editingField ? 'edit' : 'add'} a custom field</p>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="cf-name">Field Name</Label>
              <Input
                id="cf-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Blood Type"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cf-type">Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as FieldType })}>
                  <SelectTrigger id="cf-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TEXT">Text</SelectItem>
                    <SelectItem value="NUMBER">Number</SelectItem>
                    <SelectItem value="DATE">Date</SelectItem>
                    <SelectItem value="SELECT">Select</SelectItem>
                    <SelectItem value="BOOLEAN">Boolean</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cf-visibility">Visibility</Label>
                <Select value={form.visibility} onValueChange={(v) => setForm({ ...form, visibility: v as FieldVisibility })}>
                  <SelectTrigger id="cf-visibility">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All</SelectItem>
                    <SelectItem value="HR_ONLY">HR Only</SelectItem>
                    <SelectItem value="MANAGER_ONLY">Manager Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cf-department">Department</Label>
              <Select value={form.departmentId} onValueChange={(v) => setForm({ ...form, departmentId: v })}>
                <SelectTrigger id="cf-department">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {form.type === 'SELECT' && (
              <div className="space-y-1.5">
                <Label htmlFor="cf-options">Options (comma-separated)</Label>
                <textarea
                  id="cf-options"
                  value={form.optionsText}
                  onChange={(e) => setForm({ ...form, optionsText: e.target.value })}
                  placeholder="Option 1, Option 2, Option 3"
                  rows={3}
                  className="flex w-full rounded-lg border border-[#ECEEED] bg-white px-3 py-2 text-sm text-[#0E1413] shadow-sm placeholder:text-[#8A918F] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#6347AE] resize-none"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <Checkbox
                id="cf-required"
                checked={form.required}
                onCheckedChange={(checked) => setForm({ ...form, required: checked === true })}
              />
              <Label htmlFor="cf-required" className="cursor-pointer">Required field</Label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : editingField ? 'Save Changes' : 'Add Field'}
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
        title="Delete Field"
        description={`Are you sure you want to delete the "${fieldToDelete?.name}" field? This action cannot be undone.`}
      />
    </div>
  )
}
