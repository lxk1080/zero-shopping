# M0 — 基础设施与数据库详细设计

> 实施阶段：P0 | 依赖：无

---

## 1. 项目初始化

### 1.1 创建项目

```bash
npx create-next-app@latest mini-mall --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --turbopack
```

### 1.2 安装依赖

```bash
# 数据库
npm install prisma@^5 @prisma/client@^5
npx prisma init --datasource-provider sqlite

# 认证
npm install jose bcryptjs
npm install -D @types/bcryptjs

# 校验
npm install zod

# seed 运行器
npm install -D tsx
```

> **注意**：必须安装 Prisma 5.x（`prisma@^5 @prisma/client@^5`）。Prisma 7.x 移除了内置 SQLite 引擎，需要独立安装 libsql 驱动适配器，增加不必要的复杂度。

### 1.3 环境变量 (.env)

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-random-secret-at-least-32-chars"
```

---

## 2. Prisma Schema

### 2.1 完整定义 (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

// ================= 枚举 =================

model User {
  id           String     @id @default(cuid())
  email        String     @unique
  passwordHash String
  name         String
  role         String     @default("USER")   // USER | ADMIN
  cartItems    CartItem[]
  orders       Order[]
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
}

model Category {
  id        String    @id @default(cuid())
  name      String
  slug      String    @unique
  sort      Int       @default(0)
  parentId  String?
  parent    Category? @relation("CategoryTree", fields: [parentId], references: [id])
  children  Category[] @relation("CategoryTree")
  products  Product[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}

model Product {
  id          String   @id @default(cuid())
  name        String
  slug        String   @unique
  description String   @default("")
  price       Int                    // 单位：分
  stock       Int      @default(0)
  image       String                // 主图 URL 或 /uploads/xxx.webp
  images      String   @default("[]") // JSON 数组：附加图 URL
  status      String   @default("ACTIVE") // ACTIVE | INACTIVE
  sales       Int      @default(0)  // 累计销量
  categoryId  String
  category    Category @relation(fields: [categoryId], references: [id])
  cartItems   CartItem[]
  orderItems  OrderItem[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([categoryId, status])
  @@index([status, price])
}

model CartItem {
  id         String   @id @default(cuid())
  userId     String?
  guestToken String?
  productId  String
  quantity   Int      @default(1)
  product    Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  user       User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@unique([userId, productId])
  @@unique([guestToken, productId])
}

model Order {
  id            String      @id @default(cuid())
  orderNo       String      @unique
  userId        String
  user          User        @relation(fields: [userId], references: [id])
  status        String      @default("PENDING") // PENDING|PAID|SHIPPED|COMPLETED|CANCELLED
  totalAmount   Int
  receiverName  String
  receiverPhone String
  receiverAddr  String
  remark        String      @default("")
  paidAt        DateTime?
  items         OrderItem[]
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  @@index([userId, createdAt])
  @@index([status])
}

model OrderItem {
  id           String  @id @default(cuid())
  orderId      String
  order        Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId    String
  product      Product @relation(fields: [productId], references: [id], onDelete: Restrict)
  productName  String    // 快照
  productImage String    // 快照
  price        Int       // 快照，成交单价（分）
  quantity     Int

  @@index([orderId])
}
```

### 2.2 数据库迁移

```bash
npx prisma migrate dev --name init
```

---

## 3. 种子数据 (`prisma/seed.ts`)

### 3.1 种子内容

| 数据类型 | 数量 | 说明 |
|----------|------|------|
| 管理员 | 1 | admin@mini-mall.dev / admin123 |
| 分类 | 6 | 手机、电脑、耳机、配件、家居、运动 |
| 商品 | 30 | 每分类 5 个，状态 ACTIVE |
| 演示用户 | 1 | user@mini-mall.dev / user123 |

### 3.2 关键逻辑

```typescript
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // 1. 创建管理员
  const adminHash = await bcrypt.hash('admin123', 10)
  await prisma.user.upsert({
    where: { email: 'admin@mini-mall.dev' },
    update: {},
    create: { email: 'admin@mini-mall.dev', passwordHash: adminHash, name: 'Admin', role: 'ADMIN' },
  })

  // 2. 创建演示用户
  const userHash = await bcrypt.hash('user123', 10)
  await prisma.user.upsert({
    where: { email: 'user@mini-mall.dev' },
    update: {},
    create: { email: 'user@mini-mall.dev', passwordHash: userHash, name: 'Demo User', role: 'USER' },
  })

  // 3. 创建分类
  const categories = ['手机', '电脑', '耳机', '配件', '家居', '运动']
  for (const [i, name] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug: name.toLowerCase() },
      update: {},
      create: { name, slug: name.toLowerCase(), sort: i },
    })
  }

  // 4. 创建商品（每分类 5 个）
  const allCategories = await prisma.category.findMany()
  for (const cat of allCategories) {
    for (let i = 1; i <= 5; i++) {
      const name = `${cat.name}商品${i}`
      const slug = `${cat.slug}-${i}`
      await prisma.product.upsert({
        where: { slug },
        update: {},
        create: {
          name,
          slug,
          description: `${name}的详细描述`,
          price: Math.floor(Math.random() * 50000) + 1000, // 10 ~ 510 元
          stock: Math.floor(Math.random() * 200) + 10,
          image: `https://picsum.photos/seed/${slug}/600/600`,
          categoryId: cat.id,
          sales: Math.floor(Math.random() * 100),
        },
      })
    }
  }
}

main()
  .then(async () => { await prisma.$disconnect() })
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1) })
```

### 3.3 执行种子

```bash
# package.json 添加
"prisma": { "seed": "tsx prisma/seed.ts" }

# 执行
npx prisma db seed
```

---

## 4. PrismaClient 单例 (`lib/prisma.ts`)

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

---

## 5. 公共类型 (`lib/types.ts`)

```typescript
// ===== 枚举类型（与 Prisma schema 同步） =====
export type Role = 'USER' | 'ADMIN'
export type ProductStatus = 'ACTIVE' | 'INACTIVE'
export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

// ===== 查询参数 =====
export type ProductQuery = {
  category?: string
  sort?: 'new' | 'price_asc' | 'price_desc' | 'sales'
  page?: number
  q?: string
}

// ===== 分页 =====
export type PaginatedResult<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// ===== Server Action 返回 =====
export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }
```

---

## 6. 文件校验

### 6.1 验收清单

- [ ] `npm run dev` 正常启动（Turbopack）
- [ ] `npx prisma studio` 可查看数据库
- [ ] `npx prisma db seed` 生成 1 管理员 + 1 用户 + 6 分类 + 30 商品
- [ ] `prisma.ts` 单例，dev 热重载无连接泄漏
