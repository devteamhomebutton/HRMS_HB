import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Megaphone, Calendar, User } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getAvatarUrl, getInitials } from '@/lib/utils'

export const metadata = { title: 'Announcements' }

export default async function AnnouncementsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const announcements = await db.announcement.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      createdBy: {
        include: {
          person: true
        }
      }
    }
  })

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Company Announcements</h1>
        <p className="text-[#3B414B] text-sm mt-1">Stay updated with the latest news and updates from the team</p>
      </div>

      <div className="space-y-6">
        {announcements.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-12 text-center">
            <Megaphone className="h-12 w-12 text-[#9A84D6] mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-[#1A1A1A]">No announcements yet</h3>
            <p className="text-[#6B7280] text-sm mt-1">Check back later for important company updates.</p>
          </div>
        ) : (
          announcements.map((ann) => (
            <div key={ann.id} className="bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4">
                <Avatar className="h-10 w-10 shrink-0">
                  <AvatarImage src={ann.createdBy.person ? getAvatarUrl(ann.createdBy.person) : undefined} />
                  <AvatarFallback className="bg-[#6347AE] text-white text-xs font-bold">
                    {getInitials(ann.createdBy.person?.firstName ?? 'A', ann.createdBy.person?.lastName ?? 'U')}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-lg font-bold text-[#1A1A1A]">{ann.title}</h2>
                    <div className="flex items-center gap-2 text-[#6B7280] text-xs">
                      <Calendar size={12} />
                      {formatDate(ann.createdAt, 'MMM d, yyyy')}
                    </div>
                  </div>
                  
                  <div className="prose prose-sm max-w-none text-[#3B414B] whitespace-pre-wrap">
                    {ann.body}
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-[#F3F4F6] flex items-center gap-2 text-xs text-[#6B7280]">
                    <User size={12} />
                    <span>Posted by <span className="font-medium text-[#1A1A1A]">{ann.createdBy.person?.firstName} {ann.createdBy.person?.lastName}</span></span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
