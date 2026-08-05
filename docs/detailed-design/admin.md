# M5 — 后台管理模块详细设计

> 实施阶段：P5 | 依赖：M1（认证）、M4（订单管理）

---

## 1. 功能范围

| 功能 | 路由 | 说明 |
|------|------|------|
| 仪表盘 | `/admin` | 核心数据概览 |
| 商品管理（列表） | `/admin/products` | 分页、搜索、状态筛选、快速操作 |
| 新建商品 | `/admin/products/new` | 表单：名称/分类/价格/库存/图片/描述 |
| 编辑商品 | `/admin/products/[id]/edit` | 同新建表单，预填数据 |
| 分类管理 | `/admin/categories` | 列表 + 行内增删改 |
| 订单管理（列表） | `/admin/orders` | 状态筛选、分页 |
| 订单详情 | `/admin/orders/[id]` | 查看 + 状态变更 |

---

## 2. 后台布局 (`app/admin/layout.tsx`)

```
┌────────────────────────────────────────┐
│  Admin Header（用户信息 + 返回前台）      │
├──────────┬─────────────────────────────┤
│ 侧边栏    │                             │
│          │        内容区                 │
│ 仪表盘    │       {children}             │
│ 商品管理  │                             │
│ 分类管理  │                             │
│ 订单管理  │                             │
│          │                             │
└──────────┴─────────────────────────────┘
```

- **Server Component**，`requireAdmin()` 二次校验
- 侧边栏：`AdminSidebar` 组件，当前路由高亮
- 顶部：当前用户姓名 + [返回前台] 链接 + [退出] 按钮

---

## 3. 仪表盘 (`app/admin/page.tsx`)

### 3.1 数据查询

```typescript
const [productCount, orderCount, pendingOrders, recentOrders] = await Promise.all([
  prisma.product.count(),
  prisma.order.count(),
  prisma.order.count({ where: { status: 'PENDING' } }),
  prisma.order.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true } } },
  }),
])
```

### 3.2 展示内容

| 卡片 | 内容 |
|------|------|
| 统计卡片 | 商品总数、订单总数、待处理订单（PENDING 数） |
| 最新订单 | 表格：订单号、用户、金额、状态、时间 |

---

## 4. 商品管理

### 4.1 商品列表 (`app/admin/products/page.tsx`)

- **Server Component**，fetch `searchParams` → `{ page?, q?, status? }`

**表格列：**

| 图片 | 名称 | 分类 | 价格(元) | 库存 | 状态 | 销量 | 操作 |
|------|------|------|----------|------|------|------|------|
| 缩略图 | 产品名 | 分类名 | ¥xx.xx | N | 上架/下架 | N | 编辑 / 下架/上架 |

**功能：**
- 搜索框：按商品名模糊搜索
- 状态筛选：全部 / 上架 / 下架
- 分页：pageSize=20
- 操作：
  - [编辑] → `/admin/products/[id]/edit`
  - [下架/上架] → toggle 状态（`updateProductAction`）

### 4.2 新建/编辑商品 (`app/admin/products/new/page.tsx` / `edit/page.tsx`)

**ProductForm** (Client Component)：

| 字段 | 类型 | 校验 |
|------|------|------|
| 商品名称 | Input | 必填，2~50 字符 |
| 分类 | Select | 必选（从 Category 列表加载） |
| 价格(元) | Input type=number | 必填，>0，小数最多 2 位 |
| 库存 | Input type=number | 必填，>=0，整数 |
| 主图 | URL 输入 + 本地上传按钮 | 必填 |
| 描述 | Textarea | 可选，最多 1000 字符 |
| 状态 | Switch (上架/下架) | 默认上架 |

**图片上传 (`POST /api/upload`)**：

```typescript
// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { writeFile } from 'fs/promises'
import path from 'path'

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const file = formData.get('file') as File

  // 校验
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!file || !allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: '仅支持 JPG/PNG/WebP' }, { status: 400 })
  }
  if (file.size > 2 * 1024 * 1024) {
    return NextResponse.json({ error: '图片不能超过 2MB' }, { status: 400 })
  }

  // 保存
  const ext = file.name.split('.').pop()
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(path.join(process.cwd(), 'public', 'uploads', filename), buffer)

  return NextResponse.json({ url: `/uploads/${filename}` })
}
```

**slug 自动生成：** 从商品名称用 `slugify` 或手写替换（中文→拼音可后续优化，v1 手动输入 slug）。

### 4.3 Admin Actions (`lib/actions/admin.ts`)

```typescript
// createProductAction
// updateProductAction
// deleteProductAction: 有订单引用 → 提示改为下架（onDelete: Restrict 兜底）
```

---

## 5. 分类管理 (`app/admin/categories/page.tsx`)

- **Server Component**，读取全部分类（数量少，无需分页）

**表格列：**

| 排序 | 名称 | Slug | 操作 |
|------|------|------|------|
| 拖拽排序号 | 分类名 | 分类英文标识 | 编辑 / 删除 |

**交互（全部走 Server Actions）：**
- 新增：表格顶部一行空表单 → 填写保存 → `createCategoryAction`
- 编辑：行内直接编辑 → `updateCategoryAction`
- 删除：`deleteCategoryAction`，检查是否有商品挂载（有则提示）
- 排序：修改 sort 数值后保存

---

## 6. 订单管理

### 6.1 订单列表 (`app/admin/orders/page.tsx`)

- **Server Component**

**表格列：**

| 订单号 | 用户 | 金额 | 状态 | 时间 | 操作 |
|--------|------|------|------|------|------|
| MM260805... | 用户名 | ¥xx.xx | Badge | 2026-08-05 | 详情 / 发货 / 完成 |

- 状态筛选：全部 / PENDING / PAID / SHIPPED / COMPLETED / CANCELLED
- 分页：pageSize=20

### 6.2 订单详情 (`app/admin/orders/[id]/page.tsx`)

- **Server Component**，与前台订单详情类似，额外提供状态管理

**管理员操作：**
| 当前状态 | 可操作 |
|----------|--------|
| PENDING | → 标记为已支付（特殊场景） |
| PAID | → [发货] → SHIPPED |
| SHIPPED | → [完成] → COMPLETED |
| 任意 | 无删除（订单不可删除，保留审计） |

**`updateOrderStatusAction`**：
```
输入：orderId, newStatus
权限：requireAdmin()
逻辑：
  ├── PENDING→PAID：记录 paidAt
  ├── PAID→SHIPPED：仅改状态
  └── SHIPPED→COMPLETED：仅改状态
注意：不能跨状态跳转（如 PENDING→SHIPPED 不允许）
```

### 6.3 状态流转图

```
PENDING ──→ PAID ──→ SHIPPED ──→ COMPLETED
   │          │
   └──────────┴──→ CANCELLED
```

---

## 7. 组件清单

| 组件 | 类型 | 功能 |
|------|------|------|
| `AdminSidebar` | Server | 侧边栏导航，高亮当前路由 |
| `DataTable` | Client | 后台通用表格（分页、搜索、筛选） |
| `ProductForm` | Client | 新建/编辑商品表单（含图片上传） |
| `CategoryForm` | Client | 分类行内编辑 |
| `StatusSelect` | Client | 订单状态下拉变更 |

---

## 8. 校验 Schema（admin）

```typescript
export const productSchema = z.object({
  name: z.string().min(2).max(50, '商品名称最多50个字符'),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Slug 只能包含小写字母、数字和连字符'),
  categoryId: z.string().min(1, '请选择分类'),
  price: z.number().positive('价格必须大于0'),
  stock: z.number().int().nonnegative('库存不能为负数'),
  image: z.string().min(1, '请上传商品图片'),
  description: z.string().max(1000).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

export const categorySchema = z.object({
  name: z.string().min(1, '分类名称不能为空').max(20),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Slug 只能包含小写字母、数字和连字符'),
  sort: z.number().int().nonnegative(),
})
```

---

## 9. 验收清单

- [ ] ADMIN 登录 → 访问 /admin → 仪表盘数据正确
- [ ] 侧边栏导航切换正常，高亮当前路由
- [ ] 新建商品 → 填写所有字段 → 上传图片 → 创建成功
- [ ] 编辑商品 → 修改价格/库存 → 前台即时生效
- [ ] 删除有订单的商品 → 提示改为下架
- [ ] 新增分类 → 前台分类筛选可见
- [ ] 删除有商品的分类 → 提示无法删除
- [ ] 订单列表状态筛选正常
- [ ] 管理员发货：PAID → SHIPPED
- [ ] 管理员完成：SHIPPED → COMPLETED
- [ ] 权限：非 ADMIN 无法访问任何 /admin/* 路由
- [ ] 图片上传：JPG/PNG/WebP 正常，类型/大小限制生效
- [ ] 价格输入元 → 存储分 → 编辑回显元 转换正确
