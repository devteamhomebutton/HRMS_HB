import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'

export default auth((req) => {
  const { nextUrl, auth: session } = req
  const isLoggedIn = !!session?.user

  const isAuthPage = nextUrl.pathname.startsWith('/login')
  const isApiAuth = nextUrl.pathname.startsWith('/api/auth')
  const isForcePasswordChange = nextUrl.pathname.startsWith('/force-password-change')
  const isPublic = isAuthPage || isApiAuth

  if (!isLoggedIn && !isPublic) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  if (isLoggedIn && session.user.mustChangePassword && !isForcePasswordChange && !isApiAuth) {
    // Exclude API routes other than auth? No, just /api/auth is enough since they can't browse the UI.
    // Wait, we don't want to redirect API calls to HTML pages if we can avoid it, but it's fine for simple Nextjs apps.
    if (!nextUrl.pathname.startsWith('/api/')) {
      return NextResponse.redirect(new URL('/force-password-change', req.url))
    }
  }

  if (isLoggedIn && !session.user.mustChangePassword && isForcePasswordChange) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  // Role guard: settings routes are ADMIN/HR only
  const isSettingsRoute = nextUrl.pathname.startsWith('/settings')
  if (isSettingsRoute && session?.user) {
    const role = session.user.role
    if (role !== 'ADMIN' && role !== 'HR') {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|fonts|uploads).*)'],
}
