import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#0F6E56] text-white',
        secondary: 'border-transparent bg-gray-100 text-gray-700',
        active: 'border-transparent bg-emerald-50 text-emerald-700',
        inactive: 'border-transparent bg-gray-100 text-gray-600',
        on_leave: 'border-transparent bg-amber-50 text-amber-700',
        present: 'border-transparent bg-emerald-50 text-emerald-700',
        absent: 'border-transparent bg-red-50 text-red-700',
        half_day: 'border-transparent bg-amber-50 text-amber-700',
        wfh: 'border-transparent bg-blue-50 text-blue-700',
        holiday: 'border-transparent bg-purple-50 text-purple-700',
        in_progress: 'border-transparent bg-blue-50 text-blue-700',
        completed: 'border-transparent bg-emerald-50 text-emerald-700',
        paused: 'border-transparent bg-gray-100 text-gray-600',
        destructive: 'border-transparent bg-red-50 text-red-700',
        outline: 'text-[#0E1413]',
      },
    },
    defaultVariants: { variant: 'default' },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
