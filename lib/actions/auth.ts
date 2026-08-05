'use server'

import bcrypt from 'bcryptjs'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { signToken, setSessionCookie, clearSessionCookie, getSession } from '@/lib/auth'
import { registerSchema, loginSchema } from '@/lib/validations'
import { mergeGuestCart } from '@/lib/actions/cart'

export async function registerAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  // 1. 校验
  const raw = {
    name: formData.get('name')?.toString() || '',
    email: formData.get('email')?.toString() || '',
    password: formData.get('password')?.toString() || '',
  }
  const parsed = registerSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { name, email, password } = parsed.data

  // 2. 查重
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return { error: '该邮箱已注册' }
  }

  // 3. 创建用户
  const passwordHash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: 'USER' },
  })

  // 4. 签发 JWT 并设置 cookie
  const token = await signToken({ id: user.id, role: user.role })
  await setSessionCookie(token)

  // 5. 合并游客购物车
  await mergeGuestCart(user.id)

  // 6. 跳转首页
  redirect('/')
}

export async function loginAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  // 1. 校验
  const raw = {
    email: formData.get('email')?.toString() || '',
    password: formData.get('password')?.toString() || '',
  }
  const parsed = loginSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { email, password } = parsed.data

  // 2. 查用户
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return { error: '邮箱或密码错误' }
  }

  // 3. 比对密码
  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    return { error: '邮箱或密码错误' }
  }

  // 4. 签发 JWT 并设置 cookie
  const token = await signToken({ id: user.id, role: user.role })
  await setSessionCookie(token)

  // 5. 合并游客购物车
  await mergeGuestCart(user.id)

  // 6. 跳转
  redirect('/')
}

export async function logoutAction() {
  await clearSessionCookie()
  redirect('/')
}
