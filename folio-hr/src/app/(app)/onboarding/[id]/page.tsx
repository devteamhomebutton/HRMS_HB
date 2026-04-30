import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { getAvatarUrl, getInitials, formatDate, getOnboardingDayNumber, getCurrentPhase } from '@/lib/utils'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { TaskChecklist } from '@/components/onboarding/TaskChecklist'

export const metadata = { title: 'Onboarding Checklist' }

const phases = ['PRE_JOINING', 'DAY_1', 'WEEK_1', 'MONTH_1'] as const
type Phase = (typeof phases)[number]

const phaseLabels: Record<Phase, string> = {
  PRE_JOINING: 'Pre-joining',
  DAY_1: 'Day 1',
  WEEK_1: 'Week 1',
  MONTH_1: 'Month 1',
}

const categoryLabels: Record<string, string> = {
  DOCUMENTS: 'Documents',
  EQUIPMENT: 'Equipment & Access',
  INTROS: 'Introductions',
  OTHER: 'Other',
}

export default async function OnboardingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const { id } = await params

  const record = await db.onboardingRecord.findUnique({
    where: { id },
    include: {
      person: {
        include: {
          department: true,
          manager: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      template: true,
      tasks: { orderBy: { order: 'asc' } },
    },
  })

  if (!record) notFound()

  const currentPhase = getCurrentPhase(record.startDate)
  const completedTasks = record.tasks.filter((t) => t.completedAt !== null).length
  const totalTasks = record.tasks.length
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const dayNumber = getOnboardingDayNumber(record.startDate)

  return (
    <div>
      <Link
        href="/onboarding"
        className="inline-flex items-center gap-1.5 text-sm text-[#6B7280] hover:text-[#1A1A1A] mb-6 transition-colors"
      >
        <ArrowLeft size={14} />
        Back to Onboarding
      </Link>

      {/* Person header */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm mb-6">
        <div className="flex items-center gap-5 mb-5">
          <Avatar className="h-14 w-14 shrink-0">
            <AvatarImage src={getAvatarUrl(record.person)} alt={record.person.firstName} />
            <AvatarFallback className="bg-[#6347AE] text-black text-base font-bold">
              {getInitials(record.person.firstName, record.person.lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-[#1A1A1A] tracking-tight">
                {record.person.firstName} {record.person.lastName}
              </h1>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#1A1A1A] text-white text-xs font-medium">
                Day {dayNumber} of 30
              </span>
            </div>
            <p className="text-sm text-[#3B414B]">{record.person.jobTitle}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: record.person.department.accentColor }}
              />
              <span className="text-xs text-[#6B7280]">{record.person.department.name}</span>
              {record.person.manager && (
                <>
                  <span className="text-[#E5E7EB]">·</span>
                  <span className="text-xs text-[#6B7280]">
                    {record.person.manager.firstName} {record.person.manager.lastName}
                  </span>
                </>
              )}
              <span className="text-[#E5E7EB]">·</span>
              <span className="text-xs text-[#6B7280]">Joined {formatDate(record.startDate)}</span>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-[#1A1A1A]">
            {completedTasks} of {totalTasks} tasks complete
          </span>
          <span className="text-sm font-semibold text-[#6347AE]">{progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Phase tabs */}
      <Tabs defaultValue={currentPhase}>
        <TabsList className="mb-6">
          {phases.map((phase) => {
            const phaseTasks = record.tasks.filter((t) => t.phase === phase)
            const phaseCompleted = phaseTasks.filter((t) => t.completedAt !== null).length
            const isPast =
              phases.indexOf(phase) < phases.indexOf(currentPhase as Phase)
            return (
              <TabsTrigger key={phase} value={phase} className="flex items-center gap-1.5">
                {phaseLabels[phase]}
                {isPast && phaseTasks.length > 0 && phaseCompleted === phaseTasks.length && (
                  <span className="text-[#6347AE]">&#10003;</span>
                )}
              </TabsTrigger>
            )
          })}
        </TabsList>

        {phases.map((phase) => {
          const phaseTasks = record.tasks.filter((t) => t.phase === phase)
          const categories = [...new Set(phaseTasks.map((t) => t.category))]

          return (
            <TabsContent key={phase} value={phase}>
              {phaseTasks.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#E5E7EB] p-8 text-center">
                  <p className="text-[#6B7280]">No tasks for this phase</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {categories.map((category) => {
                    const categoryTasks = phaseTasks.filter((t) => t.category === category)
                    const label = categoryLabels[category] ?? category

                    return (
                      <div
                        key={category}
                        className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-sm"
                      >
                        <h3 className="text-sm font-semibold text-[#1A1A1A] mb-4">{label}</h3>
                        <TaskChecklist
                          tasks={categoryTasks.map((t) => ({
                            id: t.id,
                            title: t.title,
                            required: t.required,
                            completedAt: t.completedAt ? t.completedAt.toISOString() : null,
                            dueDate: t.dueDate ? t.dueDate.toISOString() : null,
                          }))}
                          recordId={record.id}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </TabsContent>
          )
        })}
      </Tabs>

      {/* Template info */}
      <div className="mt-4 flex items-center justify-between text-xs text-[#6B7280]">
        <span>Template: {record.template.name}</span>
        <Badge variant={record.status === 'COMPLETED' ? 'completed' : 'in_progress'}>
          {record.status === 'COMPLETED' ? 'Completed' : 'In Progress'}
        </Badge>
      </div>
    </div>
  )
}
