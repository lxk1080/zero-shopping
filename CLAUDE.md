<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## 项目概述

Mini Mall — 微型电商全栈应用，Next.js 16 单体项目。前台商城 + 后台管理 + 用户认证全部在一个项目中。

## 常用命令

```bash
npm run dev          # 启动开发服务器 (Turbopack, port 3000)
npm run build        # 生产构建
npm run lint         # ESLint 检查

# 数据库
npx prisma studio         # 数据库可视化面板
npx prisma migrate dev    # 生成并应用迁移
npx prisma db seed        # 填充种子数据（1管理员+1用户+6分类+30商品）
npx prisma generate       # 重新生成 Prisma Client

# 种子账号
# Admin: admin@mini-mall.dev / admin123
# User:  user@mini-mall.dev  / user123
```

## 技术栈

| 层 | 技术 | 版本 |
|----|------|------|
| 框架 | Next.js (App Router + Turbopack) | 16.3 |
| 语言 | TypeScript | 5.x |
| ORM | Prisma（**锁定 5.x，勿升 7.x**） | 5.22 |
| 数据库 | SQLite | `prisma/dev.db` |
| CSS | Tailwind CSS | 4.x |
| 认证 | jose (JWT) + bcryptjs | — |
| 校验 | zod | 4.x |

**Prisma 版本警告**：7.x 移除了内置 SQLite 引擎，需要额外安装 libsql 驱动适配器。保持 5.x，安装时指定 `prisma@^5 @prisma/client@^5`。

## 架构原则

### 数据流

- **读数据**：Server Component 直接 `import { prisma } from '@/lib/prisma'` 查数据库，不经过 API 层
- **写数据**：全部走 Server Actions（`'use server'` 标记的文件），放在 `lib/actions/` 下
- **仅有 2 个 Route Handlers**：`/api/upload`（图片上传）、`/api/search/suggest`（可选）

### Server / Client 组件划分

- **默认 Server Component**，直接在组件内 `await prisma.xxx.findMany()`
- **Client Component** 仅用于：`onClick`/`useState`/`useRouter`/浏览器 API
- 无全局状态库（Zustand/Redux）：购物车数据在 DB 中，Server Component 直查

### 关键库用法

```ts
// lib/prisma.ts — 已创建，直接 import
import { prisma } from '@/lib/prisma'

// 认证（lib/auth.ts 待创建）
// getSession() → 从 cookie 中校验 JWT，返回当前用户

// Server Action 签名（lib/types.ts 中已定义）
// ActionResult<T> = { success: true; data?: T } | { success: false; error: string }

// 价格：DB 存储整数"分"，显示时 / 100 转"元"
```

### 目录结构

```
app/                    # Next.js App Router
├── (store)/            # 前台路由组（/、/products/[id]、/cart、/checkout、/orders、/search）
├── (auth)/             # 认证路由组（/login、/register）
├── admin/              # 后台路由组（/admin/*）
└── api/upload/         # 图片上传 Route Handler
lib/
├── prisma.ts           # PrismaClient 单例（已创建）
├── types.ts            # 公共类型（已创建）
├── auth.ts             # JWT + session（待创建）
├── validations.ts      # zod schema 集中定义
└── actions/            # Server Actions（待创建）
    ├── auth.ts
    ├── cart.ts
    ├── order.ts
    └── admin.ts
components/
├── ui/                 # Button, Input, Pagination, Empty...
├── store/              # Header, ProductCard, CartBadge...
├── admin/              # AdminSidebar, ProductForm, DataTable...
└── auth/               # LoginForm, RegisterForm
```

## 开发阶段

| 阶段 | 状态 | 内容 |
|------|------|------|
| P0 基础设施 | ✅ 完成 | 项目脚手架、Prisma schema、seed |
| P1 认证 | ⏳ 待开始 | JWT、middleware、login/register |
| P2 商品浏览 | ⏳ 待开始 | 列表/详情/搜索/分类筛选 |
| P3 购物车 | ⏳ 待开始 | guestToken、CRUD、登录合并 |
| P4 订单 | ⏳ 待开始 | 下单事务、模拟支付、取消 |
| P5 后台 | ⏳ 待开始 | CRUD、分类/订单管理、仪表盘 |
| P6 收尾 | ⏳ 待开始 | 404、空态、README |

详细任务清单见 `docs/todo.md`，每个任务完成后打勾并更新状态。

## 设计文档索引

| 文档 | 路径 |
|------|------|
| 架构总纲 | `docs/architecture-design.md` |
| 概要设计 | `docs/high-level-design/index.md` |
| 详细设计索引+全局约定 | `docs/detailed-design/index.md` |
| M0 基础设施 | `docs/detailed-design/infrastructure.md` |
| M1 认证 | `docs/detailed-design/auth.md` |
| M2 商品浏览 | `docs/detailed-design/product.md` |
| M3 购物车 | `docs/detailed-design/cart.md` |
| M4 订单 | `docs/detailed-design/order.md` |
| M5 后台管理 | `docs/detailed-design/admin.md` |
| 开发 TODO | `docs/todo.md` |
| GitHub 调研（过时） | `docs/github-projects-analysis.md` |
| 技术选型（过时） | `docs/tech-selection.md` |

## 核心注意事项

- **Next 16**：`params` 和 `searchParams` 是 Promise，页面中必须 `await`
- **bcrypt**：用 `bcryptjs`（纯 JS），不用 `bcrypt`（Windows + Turbopack 可能编译失败）
- **SQLite**：不支持 Prisma `mode: 'insensitive'`，中文 contains 搜索无影响
- **全局单例**：PrismaClient 用 `globalThis` 缓存，防止 dev 热重载连接泄漏
