'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Clock,
  Bot,
  Network,
  LogOut,
  ChevronRight,
  KeyRound,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
}

const workspaceNav: NavItem[] = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'People', href: '/people', icon: Users },
  { label: 'Onboarding', href: '/onboarding', icon: ClipboardList },
  { label: 'Attendance', href: '/attendance', icon: Clock },
  { label: 'AI Copilot', href: '/ai-copilot', icon: Bot },
]

const configureNav: NavItem[] = [
  { label: 'People Settings', href: '/settings/people', icon: Users },
  { label: 'Hierarchy', href: '/settings/hierarchy', icon: Network },
  { label: 'Attendance Settings', href: '/settings/attendance', icon: Clock },
]

function NavLink({ item }: { item: NavItem }) {
  const pathname = usePathname()
  const isActive =
    item.href === '/dashboard'
      ? pathname === '/dashboard'
      : pathname.startsWith(item.href)

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all',
        isActive
          ? 'bg-brand-100 text-brand-primary'
          : 'text-content-secondary hover:bg-brand-100 hover:text-brand-primary'
      )}
    >
      <item.icon
        className={cn('shrink-0', isActive ? 'text-brand-primary' : 'text-brand-400')}
        size={16}
      />
      <span>{item.label}</span>
      {isActive && <ChevronRight className="ml-auto text-brand-primary" size={12} />}
    </Link>
  )
}

export function Sidebar() {
  const { data: session } = useSession()
  const role = session?.user?.role ?? 'EMPLOYEE'
  const isAdminOrHR = role === 'ADMIN' || role === 'HR'
  const initials = session?.user?.name
    ? session.user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-60 bg-white border-r border-app-border flex flex-col z-30 overflow-y-auto">
      {/* Brand mark */}
      <div className="px-5 py-5 border-b border-app-border">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-primary flex items-center justify-center shrink-0">
            <span className="font-brand font-black text-sm text-brand-white leading-none">
              F
            </span>
          </div>
          <span className="brand-mark-dark">Folio HR</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-6">
        {/* Workspace */}
        <div>
          <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-content-tertiary uppercase">
            Workspace
          </p>
          <div className="space-y-0.5">
            {workspaceNav.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </div>
        </div>

        {/* Configure — admin/HR only */}
        {isAdminOrHR && (
          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-content-tertiary uppercase">
              Configure
            </p>
            <div className="space-y-0.5">
              {configureNav.map((item) => (
                <NavLink key={item.href} item={item} />
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* User section at bottom */}
      <div className="px-3 py-4 border-t border-app-border">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-brand-100 transition-colors group">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarImage src={session?.user?.image ?? ''} alt={session?.user?.name ?? ''} />
            <AvatarFallback className="bg-brand-primary text-white text-xs font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-content-primary truncate">
              {session?.user?.name ?? 'User'}
            </p>
            <p className="text-xs text-content-tertiary truncate capitalize">
              {role.toLowerCase()}
            </p>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Link
              href="/settings/change-password"
              className="text-content-tertiary hover:text-brand-primary"
              title="Change password"
            >
              <KeyRound size={14} />
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="text-content-tertiary hover:text-brand-primary"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
