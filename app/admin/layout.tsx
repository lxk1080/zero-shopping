import { requireAdmin } from '@/lib/auth'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { LogoutButton } from '@/components/auth/LogoutButton'
import Link from 'next/link'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <div className="flex-1 flex flex-col">
        {/* Top bar */}
        <header className="h-12 border-b border-zinc-200 bg-white flex items-center justify-end px-4 gap-4 shrink-0">
          <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-900">← 返回前台</Link>
          <LogoutButton className="text-xs text-zinc-500 hover:text-zinc-900" />
        </header>
        {/* Content */}
        <main className="flex-1 p-6 bg-zinc-50">{children}</main>
      </div>
    </div>
  )
}
