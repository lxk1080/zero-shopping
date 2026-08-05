# Mini Mall — 架构设计方案

> 技术栈：Next.js 16.3 (App Router) + TypeScript 5 + Prisma 5.22 + SQLite + TailwindCSS 4
> 原则：全栈单体、微型优先、Server Actions 优先、不过度设计

---

## 1. 架构总览

```
┌─────────────────────────────────────────────────────┐
│              Next.js 16 单体应用                      │
│                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │
│  │ 前台 (store)│  │ 认证 (auth) │  │ 后台 admin  │  │
│  │ Server Comp │  │ Server Comp │  │ 布局+权限    │  │
│  └──────┬──────┘  └──────┬──────┘  └─────┬──────┘  │
│         └────────────────┼────────────────┘        │
│           ┌──────────────▼──────────────┐          │
│           │  Server Actions（所有写操作）  │          │
│           │  Server Components 直接查 DB  │          │
│           └──────────────┬──────────────┘          │
│   ┌──────────────────────┼──────────────────────┐  │
│   │  middleware.ts（JWT 校验，拦截 /admin/*）      │  │
│   └──────────────────────┼──────────────────────┘  │
└───────────────────────────┼─────────────────────────┘
                            ▼
                 SQLite 单文件 (dev.db)
```

- **数据获取**：Server Component 直接 `prisma.xxx.findMany()`，不经过 API 层
- **数据写入**：全部走 Server Actions（`useActionState` + `revalidatePath`）
- **Route Handlers**：仅 2 个 → `/api/upload`（图片上传）、`/api/search/suggest`（可选）

---

## 2. 路由结构

```
app/
├── layout.tsx                     # 根布局（字体 + globals.css）
├── (store)/                       # 前台（URL 无前缀）
│   ├── layout.tsx                 # Header + Footer
│   ├── page.tsx                   # 首页商品列表 ?category=&sort=&page=
│   ├── products/[id]/page.tsx     # 商品详情
│   ├── search/page.tsx            # 搜索 ?q=&page=
│   ├── cart/page.tsx              # 购物车（游客/登录均可）
│   ├── checkout/page.tsx          # 结算页（需登录）
│   ├── orders/page.tsx            # 我的订单
│   └── orders/[id]/page.tsx       # 订单详情 + 模拟支付
├── (auth)/
│   ├── layout.tsx                 # 居中卡片式
│   ├── login/page.tsx
│   └── register/page.tsx
├── admin/
│   ├── layout.tsx                 # 侧边栏 + 角色校验
│   ├── page.tsx                   # 仪表盘
│   ├── products/page.tsx          # 商品表格（分页/搜索/状态筛选）
│   ├── products/new/page.tsx      # 新建商品
│   ├── products/[id]/edit/page.tsx
│   ├── categories/page.tsx        # 分类管理
│   ├── orders/page.tsx            # 订单表格
│   └── orders/[id]/page.tsx       # 订单详情 + 改状态
└── api/
    └── upload/route.ts            # POST multipart 图片上传
```

---

## 3. 数据库模型（Prisma Schema）

**5 个模型 + 4 个枚举：**

```
User ───┬── CartItem ─── Product ─── Category
        │
        └── Order ─── OrderItem ─── Product（快照字段）
```

### 关键设计决策

| 决策 | 结论 | 理由 |
|------|------|------|
| SKU/规格 | **不做**，单规格 | 微型项目无多规格刚需；预留 variantId 字段做升级路径 |
| 分类层级 | **平铺 + parentId 自关联** | V1 只展示一级，字段成本为零 |
| 金额 | **整数"分"存储**（Int） | 避免浮点误差 |
| 购物车 | **CartItem 直挂 User/guestToken** | 一人一车，省掉 Cart 表 |
| 订单商品 | **快照字段**（name/image/price） | 商品可改价/删除，订单必须保留下单时刻数据 |
| 收货地址 | **快照在 Order 上** | 微型项目无多地址需求 |

### 模型清单

| 模型 | 核心字段 | 备注 |
|------|----------|------|
| `User` | id, email, passwordHash, name, role(USER/ADMIN) | 管理员通过 seed 脚本创建 |
| `Category` | id, name, slug, sort, parentId? | parentId 预留二级分类 |
| `Product` | id, name, slug, description, price(分), stock, image, status, categoryId, sales | image 存路径/URL 字符串，不存 BLOB |
| `CartItem` | id, userId?, guestToken?, productId, quantity | 二选一归属；@@unique 防重复 |
| `Order` | id, orderNo, userId, status, totalAmount(分), receiverName/Phone/Addr | 收货信息快照 |
| `OrderItem` | id, orderId, productId, productName, productImage, price(分), quantity | 下单时刻快照 |

完整 schema 见实施阶段的 `prisma/schema.prisma`。

---

## 4. 认证方案：手动 JWT（jose + httpOnly cookie）

**选择手动 JWT 而非 next-auth v5 的理由：**

- 仅邮箱密码登录，next-auth 的 OAuth Provider 生态完全用不上
- 规避 next-auth v5 与 Next 16 的版本兼容风险
- JWT 认证链路完全透明，约 150 行代码
- 未来加第三方登录时可并行引入 Auth.js

**实现要点：**
- `jose` 库签发/验签 HS256，`bcryptjs`（纯 JS，Windows 兼容）密码哈希
- cookie: `httpOnly + sameSite:lax + secure(生产) + maxAge:7d`
- payload 只存 `sub(用户id) + role`，每次请求查库取最新数据
- 表单用 `useActionState`（React 19）

### 权限三层防护

| 层级 | 机制 | 拦截范围 |
|------|------|----------|
| 中间件 | `middleware.ts` → 读 cookie → jose 验签 | `/admin/*` 重定向 |
| 页面/布局 | `requireUser()` / `requireAdmin()` | 结算/订单页、admin layout |
| Server Action | action 内二次校验 | 防绕过中间件直调 |

---

## 5. 购物车流程

**guestToken 方案**（游客购物车也存 DB）：

```
游客加购 → 生成 guest_cart cookie (30天) → CartItem.guestToken 写入
登录用户加购 → CartItem.userId 写入

登录合并（loginAction 内 $transaction）：
  游客行.userId 写入 → 同名商品合并数量 → 删除游客行 → 清除 guest_cart cookie
```

**优势**：购物车页、Header 角标全是 Server Component 直接查库渲染，零客户端状态同步，**整个项目不需要 Zustand/Redux**。

---

## 6. Server Actions 清单（`lib/actions/`）

| 文件 | Action | 权限 |
|------|--------|------|
| `auth.ts` | `loginAction`, `registerAction`, `logoutAction` | 公开/登录 |
| `cart.ts` | `addToCartAction`, `updateCartItemAction`, `removeCartItemAction`, `clearCartAction` | 游客或登录 |
| `order.ts` | `createOrderAction`（事务：扣库存→建单→清购物车）, `payOrderAction`, `cancelOrderAction`（回补库存） | 登录 |
| `admin.ts` | `createProductAction`, `updateProductAction`, `deleteProductAction`, `createCategoryAction`, `updateCategoryAction`, `deleteCategoryAction`, `updateOrderStatusAction` | ADMIN |

---

## 7. 组件拆分（`components/`）

```
components/
├── ui/              # 基础组件：Button, Input, Badge, Card, Pagination, Modal, Empty, Spinner
├── store/           # 前台业务：Header, SearchBar, CartBadge, CategoryFilter, ProductCard, ProductGrid,
│                    #   AddToCartButton, SortSelect, CartItemRow, OrderStatusBadge, PayButton
├── admin/           # 后台：AdminSidebar, ProductForm, CategoryForm, DataTable, StatusSelect
└── auth/            # 认证：LoginForm, RegisterForm, LogoutButton
```

**Server/Client 划分原则：**

| 判断 | 结论 |
|------|------|
| 默认 | **Server Component**，直接 `await prisma.xxx.findMany()` |
| onClick / useState / useRouter / 浏览器 API | Client Component |
| 纯展示，子组件已 client | 保持 Server，client 组件当"叶子岛"嵌套 |

---

## 8. 其他决策

| 决策 | 结论 |
|------|------|
| **图片** | 存字符串（URL 或 /uploads/xxx），不存 BLOB；上传到 public/uploads/ |
| **分页** | offset-based（skip/take + count），pageSize=12（前台）/20（后台） |
| **搜索** | `contains` LIKE 匹配（v1 足够），中文天然可用 |
| **PrismaClient** | `lib/prisma.ts` 用 `globalThis` 缓存单例 |
| **事务** | 下单、购物车合并 走 `$transaction` |
| **zod 校验** | 所有 Server Action 入参校验集中在 `lib/validations.ts` |
| **模拟支付** | `payOrderAction` 直接置 PAID + 记 paidAt |

---

## 9. 实施顺序（6 个阶段）

| 阶段 | 内容 | 验收标准 |
|------|------|----------|
| **P0 脚手架** | create-next-app → Prisma + SQLite → schema → seed → prisma 单例 | `npm run dev` 能查看到 seed 商品 |
| **P1 认证** | JWT 签发/校验 + middleware + login/register 页 + seed 管理员 | 注册/登录/登出；/admin 未登录被拦 |
| **P2 商品浏览** | 首页列表 + 分类筛选 + 分页 + 排序 + 详情 + 搜索 + ProductCard/Grid | 所有浏览入口可用 |
| **P3 购物车** | guestToken + cart actions + 购物车页 + Header 角标 + 登录合并 | 游客加购→登录后合并无重复 |
| **P4 订单** | checkout + 下单事务 + 订单列表/详情 + 模拟支付 + 取消回补库存 | 下单后库存减少、购物车清空、快照正确 |
| **P5 后台** | admin 布局 + 商品 CRUD + 分类管理 + 订单管理 + 仪表盘 | 管理闭环 |
| **P6 收尾** | 空态/404、错误提示、README | 体验完整 |

**依赖**：P1→P3→P4；P5 订单管理→P4；P2 可与 P1 并行。

---

## 10. 核心文件清单

| 文件 | 作用 |
|------|------|
| `prisma/schema.prisma` | 全部数据模型（P0 第一步） |
| `lib/prisma.ts` | PrismaClient 单例 |
| `lib/auth.ts` | JWT 签发/校验/getSession/requireUser/requireAdmin |
| `middleware.ts` | /admin/* 拦截 |
| `lib/actions/order.ts` | 下单事务（业务最复杂） |
| `lib/actions/cart.ts` | 购物车增删改 |
| `lib/actions/auth.ts` | 登录注册登出 |
| `lib/actions/admin.ts` | 后台 CRUD |
| `lib/validations.ts` | zod schema 集中定义 |

---

## 11. 验证方式

1. `npm run dev` → 首页加载 seed 商品列表
2. 注册新用户 → 登录 → 加购 → 下单 → 模拟支付 → 订单列表可查
3. 游客加购 → 登录 → 购物车合并正确
4. admin@mini-mall.dev 登录 → 后台 CRUD 商品/分类 → 前台即时可见
5. 取消订单 → 库存回补验证
6. 中间件拦截：未登录访问 /admin 和 /checkout 被重定向
