import { SessionProvider } from 'next-auth/react'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { CopilotWidget } from '@/components/copilot/CopilotWidget'
import { QueryProvider } from '@/components/providers/QueryProvider'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  return (
    <SessionProvider session={session}>
      <QueryProvider>
        <div className="min-h-screen bg-[#F3F4F6]">
          <Sidebar />
          <Header />
          <main className="ml-60 pt-16 min-h-screen">
            <div className="page-container">{children}</div>
          </main>
          <CopilotWidget />
        </div>
      </QueryProvider>
    </SessionProvider>
  )
}
