import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { SearchBar } from './SearchBar'
import { CartBadge } from './CartBadge'
import { LogoutButton } from '@/components/auth/LogoutButton'

export async function Header() {
  const session = await getSession()

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="text-lg font-bold text-zinc-900 shrink-0">
          Mini Mall
        </Link>

        {/* Search */}
        <div className="hidden sm:block flex-1 max-w-md">
          <SearchBar />
        </div>

        {/* Right */}
        <div className="flex items-center gap-3">
          <CartBadge />
          {session ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-zinc-500">{session.name}</span>
              <Link href="/orders" className="text-zinc-500 hover:text-zinc-900 transition-colors">
                我的订单
              </Link>
              {session.role === 'ADMIN' && (
                <Link href="/admin" className="text-zinc-500 hover:text-zinc-900 transition-colors">
                  后台
                </Link>
              )}
              <LogoutButton />
            </div>
          ) : (
            <Link href="/login" className="text-sm text-zinc-600 hover:text-zinc-900 transition-colors">
              登录
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
