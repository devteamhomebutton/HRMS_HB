import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { taskId } = await params

  const task = await db.onboardingTask.findUnique({
    where: { id: taskId },
    include: { record: { include: { person: true } } },
  })
  if (!task) return NextResponse.json({ success: false, error: 'Task not found' }, { status: 404 })

  const isAdminOrHR = session.user.role === 'ADMIN' || session.user.role === 'HR'
  const isOwner =
    task.record.person.managerId === session.user.personId ||
    task.record.personId === session.user.personId
  if (!isAdminOrHR && !isOwner) {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  }

  const body = (await req.json()) as { completed: boolean }
  const updatedTask = await db.onboardingTask.update({
    where: { id: taskId },
    data: {
      completedAt: body.completed ? new Date() : null,
      completedById: body.completed ? (session.user.personId ?? null) : null,
    },
  })

  // Check if all required tasks are done → mark record complete
  const allTasks = await db.onboardingTask.findMany({
    where: { recordId: task.recordId },
  })
  const requiredDone = allTasks.filter((t) => t.required).every((t) => t.completedAt !== null)
  if (requiredDone) {
    await db.onboardingRecord.update({
      where: { id: task.recordId },
      data: { status: 'COMPLETED' },
    })
  }

  return NextResponse.json({ success: true, data: updatedTask })
}
