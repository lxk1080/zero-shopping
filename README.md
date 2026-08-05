# Mini Mall

微型电商全栈应用 — Next.js 16 单体项目。

## 功能

- **商品浏览**：列表、详情、搜索、分类筛选、排序、分页
- **用户认证**：注册、登录、JWT + httpOnly cookie
- **购物车**：游客 / 登录用户购物车，登录自动合并
- **订单系统**：下单、模拟支付、取消（库存回补）
- **后台管理**：商品 CRUD、分类管理、订单管理、图片上传

## 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Next.js 16.3 (App Router + Turbopack) |
| 语言 | TypeScript 5 |
| ORM | Prisma 5.22 |
| 数据库 | SQLite |
| CSS | TailwindCSS 4 |
| 认证 | jose (JWT) + bcryptjs |
| 校验 | zod |

## 快速开始

```bash
# 安装依赖
npm install

# 初始化数据库
npx prisma migrate dev --name init

# 填充种子数据
npx prisma db seed

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000

## 种子账号

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@mini-mall.dev | admin123 |
| 用户 | user@mini-mall.dev | user123 |

## 项目结构

```
app/                 # Next.js App Router
├── (store)/         # 前台（首页/商品/购物车/订单/搜索）
├── (auth)/          # 认证（登录/注册）
├── admin/           # 后台管理
└── api/upload/      # 图片上传
lib/                 # 工具库
├── prisma.ts        # PrismaClient 单例
├── auth.ts          # JWT + session
├── validations.ts   # zod schema
└── actions/         # Server Actions
components/          # 公共组件
├── ui/              # Button, Input, Badge...
├── store/           # Header, ProductCard, CartBadge...
├── admin/           # AdminSidebar, ProductForm...
└── auth/            # LoginForm, RegisterForm
```

## 常用命令

```bash
npm run dev           # 开发服务器 (Turbopack)
npm run build         # 生产构建
npx prisma studio     # 数据库面板
npx prisma db seed    # 填充种子数据
```

## 设计文档

详见 `docs/` 目录，包括架构设计、概要设计、详细设计。
