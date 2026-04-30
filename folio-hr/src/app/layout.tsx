// GuggenheimSans is served from /public/fonts via @font-face in globals.css
// No next/font/google imports needed — all weights are local TTF files
import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: {
    default: 'Folio HR — by HomeButton',
    template: '%s | Folio HR',
  },
  description: 'Modern HRMS — People, Onboarding, Attendance. Built by HomeButton.',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-[#F3F4F6] text-[#1A1A1A]">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              fontFamily: 'GuggenheimSans, system-ui, sans-serif',
              background: 'white',
              border: '1px solid #E5E7EB',
              color: '#1A1A1A',
              borderRadius: '0.75rem',
            },
          }}
        />
      </body>
    </html>
  )
}
