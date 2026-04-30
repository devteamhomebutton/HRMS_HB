import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string, pattern = 'MMM d, yyyy'): string {
  return format(new Date(date), pattern)
}

export function formatTime(date: Date | string): string {
  return format(new Date(date), 'h:mm a')
}

export function formatDateTime(date: Date | string): string {
  return format(new Date(date), 'MMM d, yyyy h:mm a')
}

export function formatRelativeTime(date: Date | string): string {
  const d = new Date(date)
  if (isToday(d)) return `Today at ${formatTime(d)}`
  if (isYesterday(d)) return `Yesterday at ${formatTime(d)}`
  return formatDistanceToNow(d, { addSuffix: true })
}

export function generateEmployeeId(lastId: string | null): string {
  if (!lastId) return 'EMP0001'
  const num = parseInt(lastId.replace('EMP', ''), 10)
  return `EMP${String(num + 1).padStart(4, '0')}`
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase()
}

export function getAvatarUrl(person: { firstName: string; lastName: string; avatar?: string | null }): string {
  if (person.avatar) return person.avatar
  const initials = getInitials(person.firstName, person.lastName)
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(initials)}&backgroundColor=6347AE&textColor=ffffff&fontFamily=Arial&fontWeight=600`
}

export function calculateHours(checkIn: Date | string, checkOut: Date | string): number {
  const inTime = new Date(checkIn)
  const outTime = new Date(checkOut)
  return Math.round(((outTime.getTime() - inTime.getTime()) / 3600000) * 10) / 10
}

export function getOnboardingDayNumber(startDate: Date | string): number {
  const start = new Date(startDate)
  const now = new Date()
  return Math.floor((now.getTime() - start.getTime()) / 86400000) + 1
}

export function getCurrentPhase(startDate: Date | string): string {
  const day = getOnboardingDayNumber(startDate)
  if (day < 1) return 'PRE_JOINING'
  if (day <= 1) return 'DAY_1'
  if (day <= 7) return 'WEEK_1'
  return 'MONTH_1'
}

export function formatHours(hours: number): string {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function getMonthDates(year: number, month: number): Date[] {
  const dates: Date[] = []
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  for (let d = 1; d <= daysInMonth; d++) {
    dates.push(new Date(year, month, d))
  }
  return dates
}

export function isWeekend(date: Date): boolean {
  const day = date.getDay()
  return day === 0 || day === 6
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}
