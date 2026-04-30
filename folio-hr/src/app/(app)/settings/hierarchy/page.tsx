import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { DepartmentsManager } from '@/components/settings/DepartmentsManager'
import type { Department } from '@/types/index'

export const metadata = { title: 'Hierarchy Settings' }

interface PersonNode {
  id: string
  firstName: string
  lastName: string
  jobTitle: string
  managerId: string | null
  departmentId: string
  department: { name: string } | null
}

export default async function HierarchySettingsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== 'ADMIN' && session.user.role !== 'HR') {
    redirect('/dashboard')
  }

  const [rawDepartments, people] = await Promise.all([
    db.department.findMany({ orderBy: { name: 'asc' } }),
    db.person.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        jobTitle: true,
        managerId: true,
        departmentId: true,
        department: { select: { name: true } },
      },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    }),
  ])

  // Build member counts
  const memberCountMap: Record<string, number> = {}
  for (const dept of rawDepartments) {
    memberCountMap[dept.id] = 0
  }
  for (const p of people) {
    if (memberCountMap[p.departmentId] !== undefined) {
      memberCountMap[p.departmentId]! += 1
    }
  }

  const departments = rawDepartments.map((d) => ({
    ...d,
    memberCount: memberCountMap[d.id] ?? 0,
  }))

  const personBasicList = people.map((p) => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
  }))

  // Build org tree: group by managerId=null (top-level) then direct reports
  const topLevel = people.filter((p) => p.managerId === null)
  const reportsMap: Record<string, PersonNode[]> = {}
  for (const p of people) {
    if (p.managerId) {
      if (!reportsMap[p.managerId]) reportsMap[p.managerId] = []
      reportsMap[p.managerId]!.push(p as PersonNode)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Hierarchy Settings</h1>
        <p className="text-sm text-[#6B7280] mt-1">Manage departments and org structure</p>
      </div>

      {/* Section 1: Departments */}
      <DepartmentsManager
        departments={departments as (Department & { memberCount: number })[]}
        people={personBasicList}
      />

      {/* Section 2: Org Tree */}
      <section>
        <h2 className="text-lg font-semibold text-[#1A1A1A] mb-4">Organisation Tree</h2>
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-6">
          {topLevel.length === 0 ? (
            <p className="text-[#6B7280] text-sm">No active employees found.</p>
          ) : (
            <div className="space-y-4">
              {topLevel.map((manager) => (
                <div key={manager.id}>
                  {/* Top-level person */}
                  <div className="flex items-start gap-3">
                    <div
                      className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ backgroundColor: '#6347AE' }}
                    >
                      {manager.firstName[0]}{manager.lastName[0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1A1A1A]">
                        {manager.firstName} {manager.lastName}
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        {manager.jobTitle}
                        {manager.department && (
                          <span className="ml-1 text-[#6347AE]">· {manager.department.name}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Direct reports */}
                  {reportsMap[manager.id] && reportsMap[manager.id]!.length > 0 && (
                    <div className="ml-4 mt-2 border-l-2 border-[#6347AE]/30 pl-4 space-y-3">
                      {reportsMap[manager.id]!.map((report) => (
                        <div key={report.id}>
                          <div className="flex items-start gap-3">
                            <div
                              className="h-7 w-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                              style={{ backgroundColor: '#9A84D6' }}
                            >
                              {report.firstName[0]}{report.lastName[0]}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-[#1A1A1A]">
                                {report.firstName} {report.lastName}
                              </p>
                              <p className="text-xs text-[#6B7280]">
                                {report.jobTitle}
                                {report.department && (
                                  <span className="ml-1 text-[#9A84D6]">· {report.department.name}</span>
                                )}
                              </p>
                            </div>
                          </div>
                          {/* Second-level reports */}
                          {reportsMap[report.id] && reportsMap[report.id]!.length > 0 && (
                            <div className="ml-4 mt-2 border-l-2 border-[#9A84D6]/20 pl-4 space-y-2">
                              {reportsMap[report.id]!.map((sub) => (
                                <div key={sub.id} className="flex items-start gap-2">
                                  <div className="h-6 w-6 rounded-full bg-[#E5E7EB] flex items-center justify-center text-[#3B414B] text-xs font-bold flex-shrink-0">
                                    {sub.firstName[0]}{sub.lastName[0]}
                                  </div>
                                  <div>
                                    <p className="text-sm text-[#1A1A1A]">
                                      {sub.firstName} {sub.lastName}
                                    </p>
                                    <p className="text-xs text-[#6B7280]">{sub.jobTitle}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
