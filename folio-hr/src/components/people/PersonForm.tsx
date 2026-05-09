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
import Link from 'next/link'

// Reusable Schema
export const personSchema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email('Valid email required'),
  phone: z
    .string()
    .optional()
    .refine((val) => !val || /^[+0-9\s-]*$/.test(val), {
      message: 'Invalid phone number (only numbers, +, -, and spaces allowed)',
    }),
  dateOfBirth: z.string().optional(),
  dateOfJoining: z.string().min(1, 'Required'),
  departmentId: z.string().min(1, 'Required'),
  managerId: z.string().optional().nullable(),
  jobTitle: z.string().min(1, 'Required'),
  role: z.enum(['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE']).optional(),
})

export type PersonFormData = z.infer<typeof personSchema>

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

interface PersonFormProps {
  initialData?: Partial<PersonFormData> & { id?: string }
  mode: 'create' | 'edit'
}

export function PersonForm({ initialData, mode }: PersonFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [departments, setDepartments] = useState<Department[]>([])
  const [managers, setManagers] = useState<PersonSummary[]>([])

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PersonFormData>({
    resolver: zodResolver(personSchema),
    defaultValues: {
      ...initialData,
      role: initialData?.role ?? 'EMPLOYEE',
      status: initialData?.status ?? 'ACTIVE',
    },
  })

  useEffect(() => {
    // Fetch departments
    fetch('/api/settings/departments')
      .then((r) => r.json())
      .then((d: { data?: Department[] }) => setDepartments(d.data ?? []))

    // Fetch potential managers
    fetch('/api/people?perPage=100')
      .then((r) => r.json())
      .then((d: { data?: PersonSummary[] }) => {
        // Exclude self from manager list if editing
        const filtered = (d.data ?? []).filter((m) => m.id !== initialData?.id)
        setManagers(filtered)
      })
  }, [initialData?.id])

  const onSubmit = async (data: PersonFormData) => {
    setIsLoading(true)
    try {
      const url = mode === 'create' ? '/api/people' : `/api/people/${initialData?.id}`
      const method = mode === 'create' ? 'POST' : 'PATCH'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = (await res.json()) as {
        success: boolean
        error?: string
        data?: { person: { id: string }; onboardingId: string | null }
      }

      if (!result.success) {
        toast.error(result.error ?? `Failed to ${mode} person`)
        return
      }

      toast.success(`${data.firstName} ${data.lastName} ${mode === 'create' ? 'added' : 'updated'} successfully`)

      if (mode === 'create' && result.data?.onboardingId) {
        router.push(`/onboarding/${result.data.onboardingId}`)
      } else {
        router.push(`/people/${initialData?.id || result.data?.person.id}`)
        router.refresh()
      }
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
      {/* Personal section */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-[#1A1A1A] mb-4 pb-3 border-b border-[#E5E7EB]">
          Personal information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="First name" error={errors.firstName?.message}>
            <Input placeholder="Priya" {...register('firstName')} />
          </FormField>
          <FormField label="Last name" error={errors.lastName?.message}>
            <Input placeholder="Sharma" {...register('lastName')} />
          </FormField>
          <div className="md:col-span-2">
            <FormField label="Email address" error={errors.email?.message}>
              <Input
                type="email"
                placeholder="priya@company.com"
                {...register('email')}
                disabled={mode === 'edit'} // Usually email is not changeable for auth reasons
              />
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

      {/* Employment section */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-[#1A1A1A] mb-4 pb-3 border-b border-[#E5E7EB]">
          Employment details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Job title" error={errors.jobTitle?.message}>
            <Input placeholder="Software Engineer" {...register('jobTitle')} />
          </FormField>
          <FormField label="Joining date" error={errors.dateOfJoining?.message}>
            <Input type="date" {...register('dateOfJoining')} disabled={mode === 'edit'} />
          </FormField>

          <FormField label="Department" error={errors.departmentId?.message}>
            <Select 
              onValueChange={(v) => setValue('departmentId', v)}
              defaultValue={initialData?.departmentId}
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
              onValueChange={(v) => setValue('managerId', v === 'none' ? null : v)}
              defaultValue={initialData?.managerId ?? undefined}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select manager (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Manager</SelectItem>
                {managers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.firstName} {m.lastName} · {m.jobTitle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="System role" error={errors.role?.message}>
            <Select
              onValueChange={(v) =>
                setValue('role', v as 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE')
              }
              defaultValue={initialData?.role ?? 'EMPLOYEE'}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EMPLOYEE">Employee</SelectItem>
                <SelectItem value="MANAGER">Manager</SelectItem>
                <SelectItem value="HR">HR</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          {mode === 'edit' && (
            <FormField label="Status" error={errors.status?.message}>
              <Select
                onValueChange={(v) =>
                  setValue('status', v as 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE')
                }
                defaultValue={initialData?.status ?? 'ACTIVE'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="ON_LEAVE">On Leave</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {mode === 'create' ? 'Creating...' : 'Saving...'}
            </>
          ) : (
            mode === 'create' ? 'Create & start onboarding' : 'Save changes'
          )}
        </Button>
      </div>
    </form>
  )
}
