# M1 — 认证模块详细设计

> 实施阶段：P1 | 依赖：M0

---

## 1. 功能范围

| 功能 | 说明 |
|------|------|
| 注册 | 邮箱 + 密码 + 昵称，密码 bcryptjs 哈希，自动登录 |
| 登录 | 邮箱 + 密码，jose JWT 签发，httpOnly cookie |
| 登出 | 清除 session cookie |
| 权限 | 三层校验：middleware → 页面 → Server Action |
| 游客购物车合并 | 登录时自动合并 guest_cart → 用户购物车 |

---

## 2. 认证流程

### 2.1 注册流程

```
用户填写表单 → RegisterForm (useActionState)
  → registerAction(name, email, password)
    ├── zod 校验
    ├── 查重（email 唯一）
    ├── bcryptjs.hash(password, 10)
    ├── prisma.user.create
    ├── signToken(userId, role)
    ├── cookies().set('session', token, httpOnly, 7d)
    ├── 合并游客购物车（见 M3）
    └── redirect('/')
```

### 2.2 登录流程

```
用户填写表单 → LoginForm (useActionState)
  → loginAction(email, password)
    ├── zod 校验
    ├── prisma.user.findUnique(email)
    ├── bcryptjs.compare(password, user.passwordHash)
    ├── signToken(userId, role)
    ├── cookies().set('session', token, httpOnly, 7d)
    ├── 合并游客购物车（见 M3）
    └── redirect(?next=) 或 redirect('/')
```

### 2.3 JWT 签发与校验 (`lib/auth.ts`)

```typescript
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { prisma } from './prisma'

const secret = new TextEncoder().encode(process.env.JWT_SECRET!)
const COOKIE_NAME = 'session'

// 签发
export async function signToken(user: { id: string; role: string }) {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret)
}

// 校验 + 获取当前用户
export async function getSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret)
    return await prisma.user.findUnique({
      where: { id: payload.sub! },
      select: { id: true, email: true, name: true, role: true },
    })
  } catch {
    return null
  }
}

// 要求登录（页面/action 内使用）
export async function requireUser() {
  const user = await getSession()
  if (!user) {
    // 在 action 中 throw，在页面中 redirect
    const { redirect } = await import('next/navigation')
    redirect('/login')
  }
  return user
}

// 要求管理员
export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== 'ADMIN') {
    const { redirect } = await import('next/navigation')
    redirect('/')
  }
  return user as typeof user & { role: 'ADMIN' }
}
```

> **Next 16 注意**：`cookies()` 返回 Promise，必须 `await`。

---

## 3. Middleware 权限拦截 (`middleware.ts`)

```typescript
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
    } catch { /* token 无效，当作游客 */ }
  }

  // 后台路由必须 ADMIN
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!isAdmin) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('next', request.nextUrl.pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],   // 仅拦截后台路由
}
```

> **前台受保护页面**（/checkout、/orders）不在 middleware 拦截，而是在页面组件内调用 `requireUser()`，这样已登录用户访问 `/cart` 等公开页面不会被反复重定向。

---

## 4. Server Actions (`lib/actions/auth.ts`)

### 4.1 registerAction

```
输入：{ name: string, email: string, password: string }
校验：name 2~20字符, email 合法格式, password 6~50字符
逻辑：查重 → hash → 创建用户 → 签发 JWT → set cookie → 合并游客购物车
返回：redirect('/')
异常：{ success: false, error: "该邮箱已注册" }
```

### 4.2 loginAction

```
输入：{ email: string, password: string }
校验：email 非空, password 非空
逻辑：查用户 → 比对密码 → 签发 JWT → set cookie → 合并游客购物车
返回：redirect(?next= 或 '/')
异常：{ success: false, error: "邮箱或密码错误" }
```

### 4.3 logoutAction

```
逻辑：删除 session cookie
返回：redirect('/')
```

---

## 5. 表单校验 Schema (`lib/validations.ts`)

```typescript
import { z } from 'zod'

export const registerSchema = z.object({
  name: z.string().min(2, '昵称至少2个字符').max(20, '昵称最多20个字符'),
  email: z.string().email('请输入正确的邮箱'),
  password: z.string().min(6, '密码至少6个字符').max(50, '密码最多50个字符'),
})

export const loginSchema = z.object({
  email: z.string().min(1, '请输入邮箱'),
  password: z.string().min(1, '请输入密码'),
})
```

---

## 6. 页面设计

### 6.1 布局 (`app/(auth)/layout.tsx`)

- Server Component
- 居中卡片式布局（max-w-md, mx-auto, 垂直居中）
- 显示 Mini Mall Logo + 标题

### 6.2 登录页 (`app/(auth)/login/page.tsx`)

- **LoginForm** (Client Component)，使用 `useActionState(loginAction, null)`
- 字段：email (Input), password (Input type=password)
- 错误提示：红色文字显示在表单顶部
- 链接：`/register` 注册入口
- 样式：Tailwind，适度留白，与 layout 统一

### 6.3 注册页 (`app/(auth)/register/page.tsx`)

- **RegisterForm** (Client Component)
- 字段：name, email, password, confirmPassword
- 前端校验密码一致性（`z.refine` 或手动判断）
- 链接：`/login` 登录入口

### 6.4 已登录重定向

注册/登录页的 Server Component 部分先 `getSession()`，有 session 则 `redirect('/')`。

---

## 7. 验收清单

- [ ] 注册新用户 → 自动登录 → 跳转首页
- [ ] 已注册邮箱再次注册 → 显示"该邮箱已注册"
- [ ] 登录 → 跳转首页（或 ?next= 指定页面）
- [ ] 错误的邮箱/密码 → 显示"邮箱或密码错误"
- [ ] 登出 → 清 cookie → 跳转首页
- [ ] 未登录访问 /checkout → 重定向 /login?next=/checkout
- [ ] 非 ADMIN 访问 /admin → 重定向 /login
- [ ] 已登录访问 /login → 重定向首页
