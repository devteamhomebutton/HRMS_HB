'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { Calendar, CheckCircle2 } from 'lucide-react'

interface Task {
  id: string
  title: string
  required: boolean
  completedAt: string | null
  dueDate: string | null
}

interface TaskChecklistProps {
  tasks: Task[]
  recordId: string
}

export function TaskChecklist({ tasks, recordId }: TaskChecklistProps) {
  const router = useRouter()
  const [optimisticTasks, setOptimisticTasks] = useState<Task[]>(tasks)
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set())

  const toggleTask = async (taskId: string, currentlyCompleted: boolean) => {
    // Optimistic update
    setOptimisticTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, completedAt: currentlyCompleted ? null : new Date().toISOString() }
          : t
      )
    )
    setLoadingIds((prev) => new Set(prev).add(taskId))

    try {
      const res = await fetch(`/api/onboarding/${recordId}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !currentlyCompleted }),
      })

      if (!res.ok) throw new Error('Failed to update task')

      router.refresh()
    } catch {
      // Revert optimistic update
      setOptimisticTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, completedAt: currentlyCompleted ? new Date().toISOString() : null }
            : t
        )
      )
      toast.error('Failed to update task')
    } finally {
      setLoadingIds((prev) => {
        const next = new Set(prev)
        next.delete(taskId)
        return next
      })
    }
  }

  return (
    <div className="space-y-3">
      {optimisticTasks.map((task) => {
        const isCompleted = task.completedAt !== null
        const isLoading = loadingIds.has(task.id)

        return (
          <div
            key={task.id}
            className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
              isCompleted ? 'bg-[#6347AE]/5' : 'hover:bg-[#F3F4F6]'
            }`}
          >
            <Checkbox
              id={task.id}
              checked={isCompleted}
              onCheckedChange={() => !isLoading && toggleTask(task.id, isCompleted)}
              disabled={isLoading}
              className="mt-0.5"
            />
            <div className="flex-1 min-w-0">
              <label
                htmlFor={task.id}
                className={`text-sm font-medium cursor-pointer flex items-center gap-2 ${
                  isCompleted ? 'line-through text-[#6B7280]' : 'text-[#1A1A1A]'
                }`}
              >
                {task.title}
                {isCompleted && <CheckCircle2 size={14} className="text-[#6347AE] shrink-0" />}
              </label>
              {task.dueDate && !isCompleted && (
                <div className="flex items-center gap-1 mt-0.5">
                  <Calendar size={11} className="text-[#9A84D6]" />
                  <span className="text-xs text-[#6B7280]">Due {formatDate(task.dueDate)}</span>
                </div>
              )}
            </div>
            <Badge variant={task.required ? 'default' : 'secondary'} className="shrink-0 text-[10px]">
              {task.required ? 'Required' : 'Optional'}
            </Badge>
          </div>
        )
      })}
    </div>
  )
}
