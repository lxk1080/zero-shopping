'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { registerAction } from '@/lib/actions/auth'

export function RegisterForm() {
  const [state, dispatch] = useActionState(registerAction, null)

  return (
    <form action={dispatch} className="space-y-4">
      <h1 className="text-xl font-semibold text-center text-zinc-900">注册</h1>

      {state?.error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-lg px-3 py-2">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-zinc-700 mb-1">
          昵称
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          placeholder="请输入昵称"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-zinc-700 mb-1">
          邮箱
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="请输入邮箱"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-zinc-700 mb-1">
          密码
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          placeholder="请输入密码（至少6位）"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent"
        />
      </div>

      <button
        type="submit"
        className="w-full rounded-lg bg-zinc-900 text-white py-2 text-sm font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
      >
        注册
      </button>

      <p className="text-center text-sm text-zinc-500">
        已有账号？{' '}
        <Link href="/login" className="text-zinc-900 font-medium hover:underline">
          立即登录
        </Link>
      </p>
    </form>
  )
}
