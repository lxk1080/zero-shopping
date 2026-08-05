# Mini Mall — 详细设计（总索引）

> 版本：v1.0 | 日期：2026-08-05
> 依据：[architecture-design.md](../architecture-design.md) → [概要设计](../high-level-design/index.md)

---

## 1. 模块索引

| 编号 | 模块 | 文档 | 功能范围 | 实施阶段 |
|------|------|------|----------|----------|
| M0 | 基础设施与数据库 | [infrastructure.md](infrastructure.md) | 项目脚手架、Prisma schema、seed 脚本、公共工具 | P0 |
| M1 | 认证模块 | [auth.md](auth.md) | 注册/登录/登出、JWT 签发/验签、middleware 权限拦截 | P1 |
| M2 | 商品浏览模块 | [product.md](product.md) | 商品列表/详情/搜索、分类筛选、分页排序、ProductCard/Grid 组件 | P2 |
| M3 | 购物车模块 | [cart.md](cart.md) | 加购/改数量/删除、guestToken 游客车、登录合并、购物车页面 | P3 |
| M4 | 订单模块 | [order.md](order.md) | 下单事务、订单列表/详情、模拟支付、取消回补库存 | P4 |
| M5 | 后台管理模块 | [admin.md](admin.md) | 商品 CRUD、分类管理、订单管理、仪表盘、后台布局 | P5 |

---

## 2. 全局约定

### 2.1 编码规范

| 项目 | 约定 |
|------|------|
| 语言 | TypeScript，禁用 `any`（除非 Prisma 类型推断需要） |
| 格式化 | Biome，单引号，无分号，缩进 2 空格 |
| 命名 | 文件/目录：kebab-case；组件：PascalCase；函数/变量：camelCase |
| 导入 | 相对路径，server 文件禁止导入 client 组件 |

### 2.2 Server Actions 规范

所有 Server Action 遵守统一签名：

```typescript
// 文件顶部标记
'use server'

// 返回类型
type ActionResult = { success: true; data?: T } | { success: false; error: string }

// 标准流程
export async function someAction(input: SomeInput) {
  // 1. zod 校验
  const parsed = someSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: '参数错误' }

  // 2. 权限检查
  const user = await requireUser()  // 或 requireAdmin()

  // 3. 业务逻辑
  await prisma.$transaction(async (tx) => { ... })

  // 4. 刷新缓存
  revalidatePath('/xxx')

  // 5. 返回
  return { success: true }
}
```

### 2.3 Client Component 标记

只有以下场景才标记 `'use client'`：
- 使用 `onClick` / `onChange` 等事件处理器
- 使用 `useState` / `useEffect` / `useRouter` / `useSearchParams`
- 使用浏览器 API（localStorage、window）

**默认所有组件都是 Server Component。**

### 2.4 价格单位约定

| 位置 | 格式 |
|------|------|
| DB 存储 | 整数，单位"分" |
| 表单输入 | 字符串，单位"元"（如 "19.90"） |
| 页面展示 | 字符串，单位"元"（如 "¥19.90"） |
| 转换位置 | Server Action 内，表单元 → DB 分；页面展示时，DB 分 → 显示元 |

### 2.5 错误处理

| 层级 | 处理方式 |
|------|----------|
| zod 校验失败 | 返回 `{ success: false, error: "具体错误" }`，表单内展示 |
| 权限不足 | `redirect('/login')` 或返回 `{ success: false, error: "无权限" }` |
| 数据库异常 | Server Action try/catch，返回 `{ success: false, error: "操作失败" }` |
| 404 | Next.js `notFound()` |

### 2.6 Prisma 使用约定

```typescript
// lib/prisma.ts — 全局单例
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }
export const prisma = globalForPrisma.prisma ?? new PrismaClient()
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

---

## 3. 通用组件清单

### 3.1 UI 基础组件 (`components/ui/`)

| 组件 | 类型 | 功能 |
|------|------|------|
| `Button` | Client | 统一样式的按钮，支持 variant/loading/disabled |
| `Input` | Client | 统一样式的输入框 |
| `Badge` | Server | 状态标签（颜色映射） |
| `Card` | Server | 卡片容器 |
| `Pagination` | Server | 分页导航，接收 totalPages + href 模板 |
| `Modal` | Client | 弹窗确认 |
| `Empty` | Server | 空态占位（"暂无数据"） |
| `Spinner` | Client | 加载中指示器 |

### 3.2 类型定义 (`lib/types.ts`)

```typescript
// 与 Prisma 枚举同步
export type Role = 'USER' | 'ADMIN'
export type ProductStatus = 'ACTIVE' | 'INACTIVE'
export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

// 页面查询参数
export type ProductQuery = {
  category?: string
  sort?: 'new' | 'price_asc' | 'price_desc' | 'sales'
  page?: number
}

// 分页响应
export type PaginatedResult<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
```

---

## 4. 技术约束

| 约束 | 说明 |
|------|------|
| **Prisma 锁定 5.x** | 7.x 移除内置 SQLite 引擎，需 libsql 适配器，不必要。安装时指定 `prisma@^5 @prisma/client@^5` |
| **SQLite `mode: 'insensitive'` 不可用** | 仅 MySQL/PostgreSQL 支持。中文搜索无影响，英文搜索用 contains |
| **Next 16 `params`/`searchParams` 是 Promise** | 页面组件必须 `await params` / `await searchParams` |
| **bcrypt 用 `bcryptjs`** | 原生 bcrypt 在 Windows + Turbopack 下可能编译失败 |
| **next/image 远程图需配 `remotePatterns`** | seed 用 picsum 占位图时需在 next.config.ts 添加 |
| **public/uploads 无状态部署只读** | Vercel 等平台需换对象存储；接口层已隔离，仅改 upload/route.ts |
