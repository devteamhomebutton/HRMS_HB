import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { getAvatarUrl, getInitials, getOnboardingDayNumber } from '@/lib/utils'

export const metadata = { title: 'Onboarding' }

export default async function OnboardingPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'

  const records = await db.onboardingRecord.findMany({
    where: { status: 'IN_PROGRESS' },
    include: {
      person: {
        include: {
          department: true,
          manager: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      template: true,
      tasks: true,
    },
    orderBy: { startDate: 'desc' },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Onboarding</h1>
          <p className="text-[#3B414B] text-sm mt-1">
            {records.length} active onboarding{records.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-12 text-center">
          <p className="text-[#6B7280] font-medium">No active onboardings</p>
          <p className="text-sm text-[#6B7280] mt-1">
            New onboardings start automatically when you add a person
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {records.map((record) => {
            const completedTasks = record.tasks.filter((t) => t.completedAt !== null).length
            const totalTasks = record.tasks.length
            const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
            const dayNumber = getOnboardingDayNumber(record.startDate)

            return (
              <Link
                key={record.id}
                href={`/onboarding/${record.id}`}
                className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-sm hover:shadow-md hover:border-[#6347AE]/30 transition-all flex items-center gap-5"
              >
                {/* Avatar */}
                <Avatar className="h-12 w-12 shrink-0">
                  <AvatarImage src={getAvatarUrl(record.person)} alt={record.person.firstName} />
                  <AvatarFallback className="bg-[#6347AE] text-black font-bold">
                    {getInitials(record.person.firstName, record.person.lastName)}
                  </AvatarFallback>
                </Avatar>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-semibold text-[#1A1A1A]">
                      {record.person.firstName} {record.person.lastName}
                    </p>
                    <Badge variant="in_progress">In Progress</Badge>
                  </div>
                  <p className="text-sm text-[#3B414B]">{record.person.jobTitle}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: record.person.department.accentColor }}
                    />
                    <span className="text-xs text-[#6B7280]">{record.person.department.name}</span>
                    {record.person.manager && (
                      <>
                        <span className="text-[#E5E7EB]">·</span>
                        <span className="text-xs text-[#6B7280]">
                          Manager: {record.person.manager.firstName} {record.person.manager.lastName}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Progress */}
                <div className="w-36 shrink-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-[#6B7280]">
                      {completedTasks}/{totalTasks} tasks
                    </span>
                    <span className="text-xs font-medium text-[#6347AE]">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-1.5" />
                </div>

                {/* Day pill */}
                <div className="shrink-0">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#1A1A1A] text-white text-xs font-medium">
                    Day {dayNumber}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
