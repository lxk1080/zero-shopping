import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const secret = new TextEncoder().encode(process.env.JWT_SECRET!)

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('session')?.value
  let isAdmin = false

  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret)
      isAdmin = payload.role === 'ADMIN'
    } catch {
      // token 无效，当作游客
    }
  }

  // 后台路由必须 ADMIN
  if (!isAdmin) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
