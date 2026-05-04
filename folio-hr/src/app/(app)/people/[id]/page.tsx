import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getAvatarUrl, getInitials, formatDate } from '@/lib/utils'
import Link from 'next/link'
import { ArrowLeft, Mail, Phone, Calendar, User } from 'lucide-react'
import { EditProfileForm } from '@/components/people/EditProfileForm'

export const metadata = { title: 'Person Profile' }

export default async function PersonProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ edit?: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const { id } = await params
  const { edit } = await searchParams
  const isEditMode = edit === 'true'

  const person = await db.person.findUnique({
    where: { id },
    include: {
      department: true,
      manager: {
        select: { id: true, firstName: true, lastName: true, jobTitle: true, avatar: true },
      },
      reports: {
        select: { id: true, firstName: true, lastName: true, jobTitle: true, avatar: true },
      },
      user: { select: { role: true, email: true } },
      onboardingRecords: {
        include: {
          template: true,
          tasks: { orderBy: { order: 'asc' } },
        },
        where: { status: 'IN_PROGRESS' },
        take: 1,
      },
      attendanceRecords: {
        where: {
          date: {
            gte: new Date(new Date().setDate(new Date().getDate() - 30)),
          },
        },
        orderBy: { date: 'desc' },
        take: 30,
      },
    },
  })

  if (!person) notFound()

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'

  if (isEditMode && isAdminOrHR) {
    return (
      <div className="max-w-2xl">
        <Link
          href={`/people/${person.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-content-tertiary hover:text-content-primary mb-6 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to Profile
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-content-primary tracking-tight">
            Edit Profile — {person.firstName} {person.lastName}
          </h1>
          <p className="text-content-secondary text-sm mt-1">
            Update employee information
          </p>
        </div>

        <EditProfileForm
          person={{
            id: person.id,
            firstName: person.firstName,
            lastName: person.lastName,
            email: person.email,
            phone: person.phone,
            dateOfBirth: person.dateOfBirth?.toISOString() ?? null,
            jobTitle: person.jobTitle,
            departmentId: person.departmentId,
            managerId: person.managerId,
            status: person.status,
          }}
        />
      </div>
    )
  }
  const activeOnboarding = person.onboardingRecords[0] ?? null
  const statusVariant =
    person.status === 'ACTIVE' ? 'active' : person.status === 'ON_LEAVE' ? 'on_leave' : 'inactive'

  const presentDays = person.attendanceRecords.filter(
    (r) => r.type === 'PRESENT' || r.type === 'WFH'
  ).length

  return (
    <div>
      <Link
        href="/people"
        className="inline-flex items-center gap-1.5 text-sm text-content-tertiary hover:text-content-primary mb-6 transition-colors"
      >
        <ArrowLeft size={14} />
        Back to People
      </Link>

      {/* Profile header */}
      <div className="bg-white rounded-xl border border-app-border p-6 shadow-sm mb-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-5">
            <Avatar className="h-16 w-16 shrink-0">
              <AvatarImage src={getAvatarUrl(person)} alt={person.firstName} />
              <AvatarFallback className="bg-brand-primary text-black text-lg font-bold">
                {getInitials(person.firstName, person.lastName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-xl font-bold text-content-primary tracking-tight">
                  {person.firstName} {person.lastName}
                </h1>
                <Badge variant={statusVariant as 'active' | 'inactive' | 'on_leave'}>
                  {person.status === 'ON_LEAVE'
                    ? 'On Leave'
                    : person.status.charAt(0) + person.status.slice(1).toLowerCase()}
                </Badge>
              </div>
              <p className="text-content-secondary text-sm">{person.jobTitle}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: person.department.accentColor }}
                />
                <span className="text-xs text-content-tertiary">{person.department.name}</span>
                <span className="text-app-border">·</span>
                <span className="text-xs text-content-tertiary font-mono">{person.employeeId}</span>
              </div>
            </div>
          </div>
          {isAdminOrHR && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/people/${person.id}?edit=true`}>Edit profile</Link>
            </Button>
          )}
        </div>

        {/* Info row */}
        <div className="mt-6 pt-5 border-t border-app-border grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Mail size={14} className="text-brand-400" />
            <a
              href={`mailto:${person.email}`}
              className="text-content-secondary hover:text-brand-primary truncate"
            >
              {person.email}
            </a>
          </div>
          {person.phone && (
            <div className="flex items-center gap-2 text-sm">
              <Phone size={14} className="text-brand-400" />
              <span className="text-content-secondary">{person.phone}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-sm">
            <Calendar size={14} className="text-brand-400" />
            <span className="text-content-secondary">Joined {formatDate(person.dateOfJoining)}</span>
          </div>
          {person.manager && (
            <div className="flex items-center gap-2 text-sm">
              <User size={14} className="text-brand-400" />
              <Link
                href={`/people/${person.manager.id}`}
                className="text-content-secondary hover:text-brand-primary"
              >
                {person.manager.firstName} {person.manager.lastName}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          {activeOnboarding && (
            <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
          )}
        </TabsList>

        {/* Overview tab */}
        <TabsContent value="overview">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {/* Stats */}
            <div className="bg-white rounded-xl border border-app-border p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-content-primary mb-3">Last 30 days</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-2xl font-bold text-brand-primary font-mono">{presentDays}</p>
                  <p className="text-xs text-content-tertiary">Days present</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-content-primary font-mono">
                    {person.attendanceRecords.filter((r) => r.type === 'WFH').length}
                  </p>
                  <p className="text-xs text-content-tertiary">WFH days</p>
                </div>
              </div>
            </div>

            {/* Department info */}
            <div className="bg-white rounded-xl border border-app-border p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-content-primary mb-3">Department</h3>
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: person.department.accentColor }}
                />
                <span className="text-sm font-medium text-content-primary">
                  {person.department.name}
                </span>
              </div>
              {person.user && (
                <p className="text-xs text-content-tertiary mt-2">
                  System role:{' '}
                  <span className="font-medium text-content-secondary">
                    {person.user.role.charAt(0) + person.user.role.slice(1).toLowerCase()}
                  </span>
                </p>
              )}
            </div>

            {/* Reports */}
            {person.reports.length > 0 && (
              <div className="bg-white rounded-xl border border-app-border p-5 shadow-sm md:col-span-2">
                <h3 className="text-sm font-semibold text-content-primary mb-3">
                  Direct reports ({person.reports.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {person.reports.map((r) => (
                    <Link
                      key={r.id}
                      href={`/people/${r.id}`}
                      className="flex items-center gap-2 hover:text-brand-primary transition-colors p-2 rounded-lg hover:bg-app-bg"
                    >
                      <Avatar className="h-6 w-6 shrink-0">
                        <AvatarFallback className="bg-brand-400 text-white text-[10px] font-bold">
                          {getInitials(r.firstName, r.lastName)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium text-content-primary">
                          {r.firstName} {r.lastName}
                        </p>
                        <p className="text-xs text-content-tertiary">{r.jobTitle}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Attendance tab */}
        <TabsContent value="attendance">
          <div className="bg-white rounded-xl border border-app-border p-5 shadow-sm mt-4">
            <h3 className="text-sm font-semibold text-content-primary mb-4">
              Attendance — Last 30 days
            </h3>
            {person.attendanceRecords.length === 0 ? (
              <p className="text-sm text-content-tertiary">No attendance records in the last 30 days.</p>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div
                    key={d}
                    className="text-center text-[10px] text-content-tertiary font-medium pb-1"
                  >
                    {d}
                  </div>
                ))}
                {person.attendanceRecords
                  .slice()
                  .reverse()
                  .map((record) => {
                    const cellClass =
                      record.type === 'PRESENT'
                        ? 'att-present'
                        : record.type === 'WFH'
                        ? 'att-wfh'
                        : record.type === 'HALF_DAY'
                        ? 'att-half-day'
                        : record.type === 'ABSENT'
                        ? 'att-absent'
                        : record.type === 'HOLIDAY'
                        ? 'att-holiday'
                        : 'att-weekend'

                    return (
                      <div
                        key={record.id}
                        title={`${formatDate(record.date)} · ${record.type}`}
                        className={`aspect-square rounded flex items-center justify-center text-[10px] font-medium ${cellClass}`}
                      >
                        {new Date(record.date).getDate()}
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Onboarding tab */}
        {activeOnboarding && (
          <TabsContent value="onboarding">
            <div className="bg-white rounded-xl border border-app-border p-5 shadow-sm mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-content-primary">
                  {activeOnboarding.template.name}
                </h3>
                <Link
                  href={`/onboarding/${activeOnboarding.id}`}
                  className="text-xs text-brand-primary font-medium hover:underline"
                >
                  View full checklist →
                </Link>
              </div>
              <div className="space-y-2">
                {activeOnboarding.tasks.slice(0, 5).map((task) => (
                  <div key={task.id} className="flex items-center gap-2">
                    <div
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${
                        task.completedAt
                          ? 'bg-brand-primary border-brand-primary'
                          : 'border-app-border bg-white'
                      }`}
                    >
                      {task.completedAt && (
                        <svg
                          className="w-2.5 h-2.5 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                    <span
                      className={`text-sm ${
                        task.completedAt ? 'line-through text-content-tertiary' : 'text-content-primary'
                      }`}
                    >
                      {task.title}
                    </span>
                  </div>
                ))}
                {activeOnboarding.tasks.length > 5 && (
                  <p className="text-xs text-content-tertiary pt-1">
                    +{activeOnboarding.tasks.length - 5} more tasks
                  </p>
                )}
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
