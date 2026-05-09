'use client'

import { useState, useEffect, useRef } from 'react'
import { Bell, Search, User, Building2, Megaphone, Loader2 } from 'lucide-react'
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
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'


export function Header() {
  const { data: session } = useSession()
  const router = useRouter()
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [hasNew, setHasNew] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)


  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<{
    people: any[]
    departments: any[]
    announcements: any[]
  } | null>(null)
  const [showResults, setShowResults] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchContainerRef = useRef<HTMLDivElement>(null)

  const initials = session?.user?.name
    ? session.user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  useEffect(() => {
    fetch('/api/announcements')
      .then(r => r.json())
      .then(res => {
        if (res.success) {
          setAnnouncements(res.data)
          setHasNew(res.data.length > 0)
        }
      })
  }, [])

  // Keyboard shortcut (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Debounced search
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults(null)
      setShowResults(false)
      return
    }

    const timer = setTimeout(async () => {
      setIsSearching(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`)
        const data = await res.json()
        if (data.success) {
          setSearchResults(data.data)
          setShowResults(true)
        }
      } catch (err) {
        console.error('Search error:', err)
      } finally {
        setIsSearching(false)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // Close results when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleResultClick = (href: string) => {
    setShowResults(false)
    setSearchQuery('')
    router.push(href)
  }

  return (
    <header className="fixed top-0 left-60 right-0 h-16 bg-white border-b border-[#E5E7EB] flex items-center px-6 z-20 gap-4">
      {/* Search */}
      <div className="flex-1 max-w-md relative" ref={searchContainerRef}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" size={14} />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
            placeholder="Search people, departments..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg text-[#1A1A1A] placeholder:text-[#6B7280] focus:outline-none focus:border-[#6347AE] focus:bg-white transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {isSearching && <Loader2 className="h-3 w-3 animate-spin text-[#6347AE]" />}
            <span className="text-[10px] text-[#6B7280] bg-white px-1.5 py-0.5 rounded border border-[#E5E7EB]">
              ⌘K
            </span>
          </div>
        </div>

        {/* Search Results Dropdown */}
        {showResults && searchResults && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-[#E5E7EB] shadow-xl overflow-hidden z-50 max-h-[400px] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
            {/* People */}
            {searchResults.people.length > 0 && (
              <div className="p-2">
                <h3 className="px-3 py-1.5 text-[10px] font-bold text-[#6B7280] uppercase tracking-wider flex items-center gap-2">
                  <User size={10} /> People
                </h3>
                {searchResults.people.map((person) => (
                  <button
                    key={person.id}
                    onClick={() => handleResultClick(`/people/${person.id}`)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#F1EEFA] transition-colors text-left"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={person.avatar ?? ''} />
                      <AvatarFallback className="bg-[#6347AE] text-white text-[10px] font-bold">
                        {person.firstName[0]}{person.lastName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium text-[#1A1A1A]">
                        {person.firstName} {person.lastName}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">
                        {person.jobTitle} &middot; {person.department.name}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Departments */}
            {searchResults.departments.length > 0 && (
              <div className="p-2 border-t border-[#F3F4F6]">
                <h3 className="px-3 py-1.5 text-[10px] font-bold text-[#6B7280] uppercase tracking-wider flex items-center gap-2">
                  <Building2 size={10} /> Departments
                </h3>
                {searchResults.departments.map((dept) => (
                  <button
                    key={dept.id}
                    onClick={() => handleResultClick(`/settings/departments`)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#F1EEFA] transition-colors text-left"
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6347AE]"
                      style={{ backgroundColor: `${dept.accentColor}20` }}
                    >
                      <Building2 size={14} />
                    </div>
                    <span className="text-sm font-medium text-[#1A1A1A]">{dept.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Announcements */}
            {searchResults.announcements.length > 0 && (
              <div className="p-2 border-t border-[#F3F4F6]">
                <h3 className="px-3 py-1.5 text-[10px] font-bold text-[#6B7280] uppercase tracking-wider flex items-center gap-2">
                  <Megaphone size={10} /> Announcements
                </h3>
                {searchResults.announcements.map((ann) => (
                  <button
                    key={ann.id}
                    onClick={() => handleResultClick(`/announcements`)}
                    className="w-full flex flex-col gap-0.5 px-3 py-2 rounded-lg hover:bg-[#F1EEFA] transition-colors text-left"
                  >
                    <span className="text-sm font-medium text-[#1A1A1A] line-clamp-1">{ann.title}</span>
                    <span className="text-[10px] text-[#6B7280]">
                      {new Date(ann.createdAt).toLocaleDateString()}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* No results */}
            {searchResults.people.length === 0 &&
              searchResults.departments.length === 0 &&
              searchResults.announcements.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-sm text-[#6B7280]">No results found for &quot;{searchQuery}&quot;</p>
                </div>
              )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {/* AI Copilot badge */}
        <span className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F1EEFA] border border-[#DCD5F2] text-[11px] font-medium text-[#6347AE]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#6347AE] animate-pulse" />
          AI Copilot · 24/7
        </span>

        {/* Notification bell */}
        <DropdownMenu onOpenChange={(open) => { if (open) setHasNew(false) }}>
          <DropdownMenuTrigger asChild>
            <button className="relative p-2 rounded-lg text-[#6B7280] hover:text-[#6347AE] hover:bg-[#F1EEFA] transition-colors focus:outline-none">
              <Bell size={18} />
              {hasNew && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#6347AE] rounded-full" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Notifications</span>
              <span className="text-[10px] bg-[#6347AE]/10 text-[#6347AE] px-1.5 py-0.5 rounded-full font-medium">
                New
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="max-h-[300px] overflow-y-auto">
              {announcements.length === 0 ? (
                <div className="p-4 text-center">
                  <p className="text-xs text-[#6B7280]">No new notifications</p>
                </div>
              ) : (
                announcements.map((ann) => (
                  <DropdownMenuItem key={ann.id} className="p-3 focus:bg-[#F1EEFA] cursor-default flex flex-col items-start gap-1 border-b last:border-0 border-[#E5E7EB]">
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-semibold text-[#1A1A1A]">{ann.title}</span>
                      <span className="text-[10px] text-[#6B7280]">
                        {new Date(ann.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#3B414B] line-clamp-2">{ann.body}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <div className="w-3 h-3 rounded-full bg-[#6347AE]/20 flex items-center justify-center text-[8px] text-[#6347AE] font-bold">
                        {ann.createdBy.person?.firstName?.[0] ?? 'A'}
                      </div>
                      <span className="text-[10px] text-[#6B7280]">
                        By {ann.createdBy.person?.firstName} {ann.createdBy.person?.lastName}
                      </span>
                    </div>
                  </DropdownMenuItem>
                ))
              )}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="justify-center text-xs text-[#6347AE] font-medium cursor-pointer">
              <Link href="/announcements">View all notifications</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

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
              className="text-red-600 focus:text-red-600 cursor-pointer"
              onSelect={(e) => {
                e.preventDefault()
                setShowLogoutConfirm(true)
              }}
            >
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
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
          await signOut({ redirect: true, callbackUrl: '/login' })
        }}
      />
    </header>
  )
}
