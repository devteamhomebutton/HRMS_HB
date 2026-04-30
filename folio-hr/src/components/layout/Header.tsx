'use client'

import { Bell, Search } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { signOut } from 'next-auth/react'
import Link from 'next/link'

export function Header() {
  const { data: session } = useSession()
  const initials = session?.user?.name
    ? session.user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  return (
    <header className="fixed top-0 left-60 right-0 h-16 bg-white border-b border-[#E5E7EB] flex items-center px-6 z-20 gap-4">
      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" size={14} />
          <input
            type="text"
            placeholder="Search people, documents..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg text-[#1A1A1A] placeholder:text-[#6B7280] focus:outline-none focus:border-[#6347AE] focus:bg-white transition-all"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#6B7280] bg-white px-1.5 py-0.5 rounded border border-[#E5E7EB]">
            ⌘K
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {/* AI Copilot badge */}
        <span className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F1EEFA] border border-[#DCD5F2] text-[11px] font-medium text-[#6347AE]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#6347AE] animate-pulse" />
          AI Copilot · 24/7
        </span>

        {/* Notification bell */}
        <button className="relative p-2 rounded-lg text-[#6B7280] hover:text-[#6347AE] hover:bg-[#F1EEFA] transition-colors">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#6347AE] rounded-full" />
        </button>

        {/* Avatar dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-[#F1EEFA] transition-colors focus:outline-none">
              <Avatar className="h-7 w-7">
                <AvatarImage src={session?.user?.image ?? ''} alt={session?.user?.name ?? ''} />
                <AvatarFallback className="bg-[#6347AE] text-white text-xs font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:block text-sm font-medium text-[#1A1A1A] max-w-[120px] truncate">
                {session?.user?.name?.split(' ')[0] ?? 'User'}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-0.5">
                <p className="font-semibold text-[#1A1A1A]">{session?.user?.name}</p>
                <p className="text-xs text-[#6B7280]">{session?.user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {session?.user?.personId && (
              <DropdownMenuItem asChild>
                <Link href={`/people/${session.user.personId}`}>My Profile</Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href="/attendance">My Attendance</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-600 focus:text-red-600"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
