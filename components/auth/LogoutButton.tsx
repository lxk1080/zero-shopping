'use client'

import { logoutAction } from '@/lib/actions/auth'

export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className={className || 'text-sm text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer'}
      >
        退出
      </button>
    </form>
  )
}
