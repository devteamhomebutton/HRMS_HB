'use client'

import { useState } from 'react'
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
  Calendar,
  Megaphone,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
}

const workspaceNav: NavItem[] = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'People', href: '/people', icon: Users },
  { label: 'Announcements', href: '/announcements', icon: Megaphone },
  { label: 'Onboarding', href: '/onboarding', icon: ClipboardList },
  { label: 'Attendance', href: '/attendance', icon: Clock },
  { label: 'AI Copilot', href: '/ai-copilot', icon: Bot },
]

const configureNav: NavItem[] = [
  { label: 'People Settings', href: '/settings/people', icon: Users },
  { label: 'Hierarchy', href: '/settings/hierarchy', icon: Network },
  { label: 'Holiday Calendar', href: '/settings/attendance', icon: Calendar },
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
          ? 'bg-[#F1EEFA] text-[#6347AE]'
          : 'text-[#3B414B] hover:bg-[#F1EEFA] hover:text-[#6347AE]'
      )}
    >
      <item.icon
        className={cn('shrink-0', isActive ? 'text-[#6347AE]' : 'text-[#9A84D6]')}
        size={16}
      />
      <span>{item.label}</span>
      {isActive && <ChevronRight className="ml-auto text-[#6347AE]" size={12} />}
    </Link>
  )
}

export function Sidebar() {
  const { data: session } = useSession()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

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
    <aside className="fixed left-0 top-0 bottom-0 w-60 bg-white border-r border-[#E5E7EB] flex flex-col z-30 overflow-y-auto">
      {/* Brand mark */}
      <div className="px-5 py-5 border-b border-[#E5E7EB]">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#6347AE] flex items-center justify-center shrink-0">
            <span
              style={{
                fontFamily: 'GuggenheimSans, sans-serif',
                fontWeight: 900,
                fontSize: '0.9rem',
                color: '#FFFFFF',
                lineHeight: 1,
              }}
            >
              F
            </span>
          </div>
          <span
            style={{
              fontFamily: 'GuggenheimSans, sans-serif',
              fontWeight: 700,
              fontSize: '1.1rem',
              letterSpacing: '-0.03em',
              color: '#1A1A1A',
            }}
          >
            Folio HR
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-6">
        {/* Workspace */}
        <div>
          <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-[#6B7280] uppercase">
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
            <p className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-[#6B7280] uppercase">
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
      <div className="px-3 py-4 border-t border-[#E5E7EB]">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#F1EEFA] transition-colors group">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarImage src={session?.user?.image ?? ''} alt={session?.user?.name ?? ''} />
            <AvatarFallback className="bg-[#6347AE] text-white text-xs font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[#1A1A1A] truncate group-hover:text-[#6347AE] transition-colors">
              {session?.user?.name ?? 'User'}
            </p>
            <p className="text-xs text-[#6B7280] truncate capitalize group-hover:text-[#6347AE]/70 transition-colors">
              {role.toLowerCase()}
            </p>
          </div>
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="opacity-0 group-hover:opacity-100 transition-opacity text-[#6B7280] hover:text-[#6347AE]"
            title="Sign out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={showLogoutConfirm}
        onOpenChange={setShowLogoutConfirm}
        title="Sign Out"
        description="Are you sure you want to sign out of your account?"
        confirmText="Sign Out"
        cancelText="Stay logged in"
        variant="default"
        isLoading={isLoggingOut}
        onConfirm={async () => {
          setIsLoggingOut(true)
          await signOut({ callbackUrl: '/login' })
        }}
      />
    </aside>
  )
}
