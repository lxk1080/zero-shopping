# Mini Mall — 概要设计

> 版本：v1.0 | 日期：2026-08-05
> 依据：[architecture-design.md](../architecture-design.md)

---

## 1. 项目背景与目标

Mini Mall 是一个微型电商系统，目标是小而美、快速启动、易于学习。全栈单体架构，一个 Next.js 项目覆盖前台商城、用户认证、后台管理全部功能。

**核心原则：** 微型优先、不过度设计、Server Actions 优先。

---

## 2. 技术架构

```
浏览器
  │
  ▼
┌─────────────────────────────────────────┐
│           Next.js 16 (App Router)        │
│                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ 前台商城  │ │ 用户认证  │ │ 后台管理  │ │
│  │(store)   │ │(auth)    │ │(admin)   │ │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ │
│       └────────────┼────────────┘       │
│           ┌────────▼────────┐           │
│           │  Server Actions  │           │
│           │  (form 提交/写)   │           │
│           └────────┬────────┘           │
│           ┌────────▼────────┐           │
│           │  Prisma Client   │           │
│           └────────┬────────┘           │
│                    │                    │
│  middleware.ts     │                    │
│  (JWT /admin/*)    │                    │
└────────────────────┼────────────────────┘
                     ▼
              SQLite (dev.db)
```

| 层 | 技术 | 说明 |
|----|------|------|
| 前端框架 | Next.js 16 (App Router) | React 19, RSC, Server Actions |
| 语言 | TypeScript 5 | 全栈类型安全 |
| ORM | Prisma 5.22 | Schema-first, 自动迁移，内置 SQLite 引擎 |
| 数据库 | SQLite | 单文件，零配置 |
| CSS | TailwindCSS 4 | 原子化样式 |
| 认证 | jose (JWT) + bcryptjs | httpOnly cookie |
| 校验 | zod | 所有 Server Action 入参 |
| 图片存储 | public/uploads/ | 本地文件系统 |

---

## 3. 系统模块划分

```
Mini Mall
├── 基础设施模块    # Prisma schema, seed, 项目脚手架, 公共工具
├── 认证模块        # 注册/登录/登出, JWT, middleware 权限
├── 商品浏览模块    # 列表, 详情, 搜索, 分类筛选, 分页排序
├── 购物车模块      # 加购/改数量/删除, 游客车, 登录合并
├── 订单模块        # 下单事务, 订单列表/详情, 模拟支付, 取消
└── 后台管理模块    # 商品CRUD, 分类管理, 订单管理, 仪表盘
```

**模块依赖关系：**

```
基础设施 ──→ 认证 ──→ 购物车 ──→ 订单
   │           │
   └───────────┼──→ 商品浏览（独立）
               │
               └──→ 后台管理 ──→ 订单模块
```

- 商品浏览模块**独立**于认证（游客可浏览，加购时才触发认证流）
- 购物车依赖认证（区分游客/登录态）
- 订单依赖购物车（下单后清空购物车）
- 后台管理依赖认证（ADMIN 角色）

---

## 4. 数据流设计

### 4.1 读数据（Server Components 直查）

```
用户请求 → Next.js 路由 → Server Component
                              │
                              ├── getSession()  # cookie → JWT 验签 → 查库
                              ├── prisma.xxx.findMany/findUnique()
                              └── 渲染 HTML → 返回浏览器
```

**无 API 层，无网络开销。** 后台页面、前台列表/详情/购物车均走此路径。

### 4.2 写数据（Server Actions）

```
用户操作 → Client Component 调用 Server Action
                              │
                              ├── zod 校验入参
                              ├── 权限检查 (requireUser/requireAdmin)
                              ├── prisma.$transaction (业务逻辑)
                              ├── revalidatePath (刷新页面缓存)
                              └── 返回 { success: true } | { error: "..." }
```

### 4.3 文件上传（唯一 Route Handler）

```
用户选图 → FormData → POST /api/upload
                         │
                         ├── 校验文件类型/大小
                         ├── 写入 public/uploads/
                         └── 返回 { url: "/uploads/xxx.webp" }
```

---

## 5. 路由设计

### 5.1 前台路由（URL 无前缀）

| 路由 | 页面 | 认证 |
|------|------|------|
| `/` | 商品列表（分类/排序/分页） | 无 |
| `/products/[id]` | 商品详情 | 无 |
| `/search` | 搜索结果 | 无 |
| `/cart` | 购物车 | 无（游客/登录均可） |
| `/checkout` | 结算下单 | 必须登录 |
| `/orders` | 我的订单列表 | 必须登录 |
| `/orders/[id]` | 订单详情 | 必须登录 |

### 5.2 认证路由

| 路由 | 页面 | 说明 |
|------|------|------|
| `/login` | 登录 | 已登录用户访问跳转首页 |
| `/register` | 注册 | 已登录用户访问跳转首页 |

### 5.3 后台路由

| 路由 | 页面 | 认证 |
|------|------|------|
| `/admin` | 仪表盘 | ADMIN |
| `/admin/products` | 商品列表管理 | ADMIN |
| `/admin/products/new` | 新建商品 | ADMIN |
| `/admin/products/[id]/edit` | 编辑商品 | ADMIN |
| `/admin/categories` | 分类管理 | ADMIN |
| `/admin/orders` | 订单管理列表 | ADMIN |
| `/admin/orders/[id]` | 订单详情管理 | ADMIN |

### 5.4 API 路由

| 路由 | 方法 | 说明 |
|------|------|------|
| `/api/upload` | POST | 图片上传，返回文件路径 |

---

## 6. 数据库概要设计

### 6.1 ER 图

```
┌──────┐       ┌──────────┐       ┌─────────┐
│ User │───┬───│ CartItem │───────│ Product │───┐
└──────┘   │   └──────────┘       └─────────┘   │
           │                                     │
           │   ┌───────┐    ┌───────────┐        │
           └───│ Order │────│ OrderItem │────────┘
               └───────┘    └───────────┘

┌──────────┐
│ Category │────── Product
└──────────┘
```

### 6.2 核心设计决策

| 决策 | 结论 | 理由 |
|------|------|------|
| 金额存储 | 整数"分"（Int） | 避免浮点误差 |
| 购物车 | CartItem 直挂 User/guestToken | 省掉 Cart 表，一人一车 |
| 订单商品 | 快照字段（name/image/price） | 商品可变，订单数据不可变 |
| 收货地址 | 快照在 Order 上 | 无多地址需求 |
| SKU | 不做 | 微型项目不需要 |
| 分类 | 平铺 + parentId | V1 一级分类 |

### 6.3 数据量预估

| 表 | 预估量级 | 说明 |
|----|----------|------|
| User | < 1000 | 微型项目 |
| Category | < 50 | 一级分类 |
| Product | < 500 | 种子数据 30+ |
| CartItem | < 5000 | 随用户增长 |
| Order | < 10000 | 订单累积 |
| OrderItem | < 50000 | 平均每单 3-5 件 |

---

## 7. 非功能性设计

### 7.1 性能

| 指标 | 目标 | 策略 |
|------|------|------|
| 首屏加载 | < 2s | Server Component SSR，无客户端瀑布请求 |
| 页面切换 | < 500ms | RSC 增量渲染 |
| 图片加载 | < 1s | next/image 优化 + WebP 格式 |

### 7.2 安全

| 措施 | 实现 |
|------|------|
| 密码存储 | bcryptjs 10 轮哈希 |
| Session | JWT httpOnly + sameSite:lax cookie |
| CSRF | SameSite cookie + Server Actions 内置 Origin 校验 |
| 权限 | middleware + 页面内 + Action 内三层校验 |
| 文件上传 | 类型白名单 + 大小限制 |
| SQL 注入 | Prisma 参数化查询，天然防注入 |

### 7.3 可维护性

| 措施 | 实现 |
|------|------|
| 类型安全 | TypeScript 全栈 + Prisma 自动类型生成 |
| 校验集中 | `lib/validations.ts` 统一 zod schema |
| 错误处理 | Server Action 统一返回 `{ error?: string }` |
| 代码规范 | Biome（lint + format） |

---

## 8. 目录结构

```
mini-mall/
├── app/                        # Next.js App Router
│   ├── layout.tsx              # 根布局
│   ├── globals.css             # Tailwind 4
│   ├── (store)/                # 前台路由组
│   ├── (auth)/                 # 认证路由组
│   ├── admin/                  # 后台路由
│   └── api/                    # Route Handlers
├── components/                 # 公共组件
│   ├── ui/                     # Button, Input, Pagination...
│   ├── store/                  # Header, ProductCard, CartBadge...
│   ├── admin/                  # AdminSidebar, ProductForm, DataTable...
│   └── auth/                   # LoginForm, RegisterForm
├── lib/                        # 工具库
│   ├── prisma.ts               # PrismaClient 单例
│   ├── auth.ts                 # JWT + getSession + requireUser/Admin
│   ├── validations.ts          # zod schema 集中定义
│   └── actions/                # Server Actions
│       ├── auth.ts
│       ├── cart.ts
│       ├── order.ts
│       └── admin.ts
├── prisma/
│   ├── schema.prisma           # 数据模型
│   └── seed.ts                 # 种子数据
├── public/
│   └── uploads/                # 上传图片
├── docs/                       # 项目文档
├── .env                        # 环境变量（JWT_SECRET, DATABASE_URL）
├── package.json
└── tsconfig.json
```

---

## 9. 部署方案

| 环境 | 方案 |
|------|------|
| 本地开发 | `npm run dev` (Turbopack) + SQLite |
| 生产部署 | Vercel / Docker + SQLite（或迁移到 PostgreSQL） |

> SQLite 用于本地开发和微型部署。需要时可换 PostgreSQL（仅改 Prisma datasource provider 和连接字符串）。
