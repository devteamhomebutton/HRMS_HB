import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getAvatarUrl, getInitials, formatDate } from '@/lib/utils'

export const metadata = { title: 'People' }

export default async function PeoplePage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'

  const [people, departments] = await Promise.all([
    db.person.findMany({
      include: {
        department: true,
        manager: { select: { id: true, firstName: true, lastName: true } },
        user: { select: { role: true } },
      },
      orderBy: { employeeId: 'asc' },
    }),
    db.department.findMany({ orderBy: { name: 'asc' } }),
  ])

  // Department counts
  const deptCounts = departments.map((d) => ({
    ...d,
    count: people.filter((p) => p.departmentId === d.id).length,
  }))

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">People</h1>
          <p className="text-[#3B414B] text-sm mt-1">
            {people.length} team members across {departments.length} departments
          </p>
        </div>
        {isAdminOrHR && (
          <Button asChild>
            <Link href="/people/new">
              <Plus className="h-4 w-4" />
              Add person
            </Link>
          </Button>
        )}
      </div>

      {/* Department filter chips */}
      <div className="flex gap-2 flex-wrap mb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#6347AE] text-white text-xs font-semibold">
          All
          <span className="bg-white/25 px-1.5 py-0.5 rounded-full text-[10px]">{people.length}</span>
        </span>
        {deptCounts.map((d) => (
          <span
            key={d.id}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E5E7EB] text-[#3B414B] text-xs font-medium hover:border-[#6347AE] hover:text-[#6347AE] transition-colors cursor-pointer"
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: d.accentColor }}
            />
            {d.name}
            <span className="text-[#6B7280]">{d.count}</span>
          </span>
        ))}
      </div>

      {/* People table */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
                ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden md:table-cell">
                Department
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden lg:table-cell">
                Manager
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden sm:table-cell">
                Joined
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {people.map((person) => {
              const statusVariant =
                person.status === 'ACTIVE'
                  ? 'active'
                  : person.status === 'ON_LEAVE'
                  ? 'on_leave'
                  : 'inactive'

              return (
                <tr key={person.id} className="hover:bg-[#F3F4F6] transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage src={getAvatarUrl(person)} alt={person.firstName} />
                        <AvatarFallback className="bg-[#6347AE] text-black text-xs font-bold">
                          {getInitials(person.firstName, person.lastName)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <Link
                          href={`/people/${person.id}`}
                          className="font-medium text-[#1A1A1A] hover:text-[#6347AE] transition-colors text-sm"
                        >
                          {person.firstName} {person.lastName}
                        </Link>
                        <p className="text-xs text-[#6B7280]">{person.jobTitle}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs text-[#3B414B]">{person.employeeId}</span>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: person.department.accentColor }}
                      />
                      <span className="text-sm text-[#3B414B]">{person.department.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden lg:table-cell">
                    {person.manager ? (
                      <span className="text-sm text-[#3B414B]">
                        {person.manager.firstName} {person.manager.lastName}
                      </span>
                    ) : (
                      <span className="text-xs text-[#6B7280]">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 hidden sm:table-cell">
                    <span className="text-sm text-[#3B414B]">
                      {formatDate(person.dateOfJoining, 'MMM d, yyyy')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={statusVariant as 'active' | 'inactive' | 'on_leave'}>
                      {person.status === 'ON_LEAVE'
                        ? 'On Leave'
                        : person.status.charAt(0) + person.status.slice(1).toLowerCase()}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/people/${person.id}`}
                        className="text-xs text-[#6347AE] hover:underline font-medium"
                      >
                        View
                      </Link>
                      {isAdminOrHR && (
                        <Link
                          href={`/people/${person.id}?edit=true`}
                          className="text-xs text-[#3B414B] hover:text-[#1A1A1A] font-medium"
                        >
                          Edit
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {people.length === 0 && (
          <div className="text-center py-16 text-[#6B7280]">
            <p className="font-medium">No people found</p>
            <p className="text-sm mt-1">Add your first team member to get started</p>
          </div>
        )}
      </div>
    </div>
  )
}
