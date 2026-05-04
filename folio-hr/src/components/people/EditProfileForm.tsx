'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'

const editSchema = z.object({
  firstName: z.string().trim().min(1, 'Required'),
  lastName: z.string().trim().min(1, 'Required'),
  email: z.string().trim().email('Valid email required'),
  phone: z.string().trim().regex(/^\+?[\d\s\-()]{7,15}$/, 'Invalid phone number').optional().or(z.literal('')),
  dateOfBirth: z.string().optional().or(z.literal('')),
  jobTitle: z.string().trim().min(1, 'Required'),
  departmentId: z.string().min(1, 'Required'),
  managerId: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE']),
})

type EditFormData = z.infer<typeof editSchema>

interface Department {
  id: string
  name: string
  accentColor: string
}

interface PersonSummary {
  id: string
  firstName: string
  lastName: string
  jobTitle: string
}

interface PersonData {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  dateOfBirth: string | null
  jobTitle: string
  departmentId: string
  managerId: string | null
  status: string
}

interface EditProfileFormProps {
  person: PersonData
}

export function EditProfileForm({ person }: EditProfileFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [departments, setDepartments] = useState<Department[]>([])
  const [managers, setManagers] = useState<PersonSummary[]>([])

  const dobString = person.dateOfBirth
    ? new Date(person.dateOfBirth).toISOString().split('T')[0]
    : ''

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<EditFormData>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      firstName: person.firstName,
      lastName: person.lastName,
      email: person.email,
      phone: person.phone ?? '',
      dateOfBirth: dobString,
      jobTitle: person.jobTitle,
      departmentId: person.departmentId,
      managerId: person.managerId ?? '',
      status: person.status as 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE',
    },
  })

  useEffect(() => {
    fetch('/api/settings/departments')
      .then((r) => r.json())
      .then((d: { data?: Department[] }) => setDepartments(d.data ?? []))
      .catch(() => toast.error('Failed to load departments'))

    fetch('/api/people?perPage=100')
      .then((r) => r.json())
      .then((d: { data?: PersonSummary[] }) =>
        setManagers((d.data ?? []).filter((p) => p.id !== person.id))
      )
      .catch(() => toast.error('Failed to load managers'))
  }, [person.id])

  const onSubmit = async (data: EditFormData) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/people/${person.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = (await res.json()) as { success: boolean; error?: string }

      if (!result.success) {
        toast.error(result.error ?? 'Failed to update profile')
        return
      }

      toast.success('Profile updated successfully')
      router.push(`/people/${person.id}`)
      router.refresh()
    } catch {
      toast.error('Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  const FormField = ({
    label,
    error,
    children,
  }: {
    label: string
    error?: string
    children: React.ReactNode
  }) => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-white rounded-xl border border-app-border p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-content-primary mb-4 pb-3 border-b border-app-border">
          Personal Information
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="First name" error={errors.firstName?.message}>
            <Input {...register('firstName')} />
          </FormField>
          <FormField label="Last name" error={errors.lastName?.message}>
            <Input {...register('lastName')} />
          </FormField>
          <div className="col-span-2">
            <FormField label="Email address" error={errors.email?.message}>
              <Input type="email" {...register('email')} />
            </FormField>
          </div>
          <FormField label="Phone" error={errors.phone?.message}>
            <Input type="tel" placeholder="+91 98765 00000" {...register('phone')} />
          </FormField>
          <FormField label="Date of birth" error={errors.dateOfBirth?.message}>
            <Input type="date" {...register('dateOfBirth')} />
          </FormField>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-app-border p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-content-primary mb-4 pb-3 border-b border-app-border">
          Employment Details
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Job title" error={errors.jobTitle?.message}>
            <Input {...register('jobTitle')} />
          </FormField>

          <FormField label="Status" error={errors.status?.message}>
            <Select
              defaultValue={person.status}
              onValueChange={(v) => setValue('status', v as 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE')}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="ON_LEAVE">On Leave</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Department" error={errors.departmentId?.message}>
            <Select
              defaultValue={person.departmentId}
              onValueChange={(v) => setValue('departmentId', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: d.accentColor }}
                      />
                      {d.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Manager" error={errors.managerId?.message}>
            <Select
              defaultValue={person.managerId ?? ''}
              onValueChange={(v) => setValue('managerId', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select manager (optional)" />
              </SelectTrigger>
              <SelectContent>
                {managers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.firstName} {m.lastName} · {m.jobTitle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </div>

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.push(`/people/${person.id}`)}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving...
            </>
          ) : (
            'Save Changes'
          )}
        </Button>
      </div>
    </form>
  )
}
