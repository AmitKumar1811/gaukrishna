import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const host = (request.headers.get('host') || '').toLowerCase()

  // Redirect malformed root crawl URLs (/$, /&) cleanly to canonical homepage
  if (pathname === '/$' || pathname === '/&') {
    const targetUrl = new URL(`/${search}`, 'https://www.gaukrishna.in')
    return NextResponse.redirect(targetUrl, 301)
  }

  // Enforce canonical www host on production domain
  if (host === 'gaukrishna.in' || host === 'gaukrishna.in:80' || host === 'gaukrishna.in:443') {
    const targetUrl = new URL(`${pathname}${search}`, 'https://www.gaukrishna.in')
    return NextResponse.redirect(targetUrl, 301)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
