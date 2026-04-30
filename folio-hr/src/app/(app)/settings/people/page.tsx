import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { CustomFieldsManager } from '@/components/settings/CustomFieldsManager'
import type { Department } from '@/types/index'

export const metadata = { title: 'People Settings' }

export default async function PeopleSettingsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    redirect('/dashboard')
  }

  const [rawFields, departments] = await Promise.all([
    db.customField.findMany({
      include: { department: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    }),
    db.department.findMany({ orderBy: { name: 'asc' } }),
  ])

  const fields = rawFields.map((f) => ({
    ...f,
    type: f.type as import('@/types/index').FieldType,
    visibility: f.visibility as import('@/types/index').FieldVisibility,
    options: (() => {
      try {
        return JSON.parse(f.options) as string[]
      } catch {
        return [] as string[]
      }
    })(),
  }))

  return (
    <div>
      <CustomFieldsManager
        fields={fields}
        departments={departments as Department[]}
      />
    </div>
  )
}
