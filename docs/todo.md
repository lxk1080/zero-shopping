# Mini Mall — 开发 TODO 列表

> 状态：⏳ 待开始 | 最后更新：2026-08-05

---

## P0 — 基础设施与数据库

- [ ] **P0.1** 创建 Next.js 16 项目（`create-next-app`，TS + Tailwind + App Router + Turbopack）
- [ ] **P0.2** 安装依赖：prisma, @prisma/client, jose, bcryptjs, zod, slugify
- [ ] **P0.3** 配置 `.env`（DATABASE_URL, JWT_SECRET）
- [ ] **P0.4** 编写 `prisma/schema.prisma`（6 个模型 + 4 个枚举）
- [ ] **P0.5** 执行 `prisma migrate dev --name init`
- [ ] **P0.6** 编写 `prisma/seed.ts`（1 管理员 + 1 用户 + 6 分类 + 30 商品）
- [ ] **P0.7** 配置 seed 执行方式，运行 `npx prisma db seed`
- [ ] **P0.8** 创建 `lib/prisma.ts`（PrismaClient 单例）
- [ ] **P0.9** 创建 `lib/types.ts`（公共类型定义）
- [ ] **P0.10** 配置 `next.config.ts`（picsum remotePatterns）
- [ ] **P0.11** 验证：`npm run dev` 正常启动，`npx prisma studio` 可查看数据

---

## P1 — 认证模块

- [ ] **P1.1** 创建 `lib/auth.ts`（signToken, getSession, requireUser, requireAdmin）
- [ ] **P1.2** 创建 `lib/validations.ts`（registerSchema, loginSchema, checkoutSchema 等）
- [ ] **P1.3** 创建 `lib/actions/auth.ts`（registerAction, loginAction, logoutAction）
- [ ] **P1.4** 创建 `middleware.ts`（/admin/* 拦截，JWT 验签）
- [ ] **P1.5** 创建 `app/(auth)/layout.tsx`（居中卡片式布局）
- [ ] **P1.6** 创建 `app/(auth)/login/page.tsx` + LoginForm 组件
- [ ] **P1.7** 创建 `app/(auth)/register/page.tsx` + RegisterForm 组件
- [ ] **P1.8** 创建 LogoutButton 组件
- [ ] **P1.9** seed 添加管理员（admin@mini-mall.dev / admin123）
- [ ] **P1.10** 验证：注册→登录→访问 /admin→登出 全流程

---

## P2 — 商品浏览模块

- [ ] **P2.1** 创建 `app/(store)/layout.tsx`（Header + Footer）
- [ ] **P2.2** 创建 UI 基础组件（Button, Input, Badge, Card, Empty, Spinner）
- [ ] **P2.3** 创建 Pagination 组件
- [ ] **P2.4** 创建 SearchBar 组件（Client）
- [ ] **P2.5** 创建 CartBadge 组件（Server）
- [ ] **P2.6** 创建 Header 组件（整合 SearchBar + CartBadge + 用户菜单）
- [ ] **P2.7** 创建 CategoryFilter 组件（Server）
- [ ] **P2.8** 创建 ProductCard 组件（Server，含 AddToCartButton 叶子岛）
- [ ] **P2.9** 创建 ProductGrid 组件（Server）
- [ ] **P2.10** 创建 SortSelect 组件（Client）
- [ ] **P2.11** 创建 AddToCartButton 组件（Client）
- [ ] **P2.12** 创建 `app/(store)/page.tsx`（首页：分类筛选 + 排序 + 分页 + 商品网格）
- [ ] **P2.13** 创建 `app/(store)/products/[id]/page.tsx`（商品详情）
- [ ] **P2.14** 创建 `app/(store)/search/page.tsx`（搜索结果）
- [ ] **P2.15** 创建 `app/globals.css`（Tailwind 4，全局样式）
- [ ] **P2.16** 创建 `app/layout.tsx`（根布局，字体）
- [ ] **P2.17** 验证：首页列表、分类筛选、排序、分页、搜索、商品详情 全流程

---

## P3 — 购物车模块

- [ ] **P3.1** 创建 `lib/guest.ts`（getGuestToken, getCartOwner, removeGuestToken）
- [ ] **P3.2** 创建 `lib/actions/cart.ts`（addToCart, updateCartItem, removeCartItem, clearCart）
- [ ] **P3.3** 实现 `getCartItems()` 和 `getCartCount()` helper（lib/cart.ts 或 auth.ts 内）
- [ ] **P3.4** 实现登录合并逻辑（在 loginAction 内调用 mergeGuestCart）
- [ ] **P3.5** 创建 `app/(store)/cart/page.tsx`（购物车页面）
- [ ] **P3.6** 创建 CartItemRow 组件（Client：数量增减 + 删除）
- [ ] **P3.7** 更新 CartBadge 组件（显示实时购物车数量）
- [ ] **P3.8** 验证：游客加购→刷新数据仍在→登录合并→用户购物车正确

---

## P4 — 订单模块

- [ ] **P4.1** 创建 `lib/actions/order.ts`（createOrderAction, payOrderAction, cancelOrderAction）
- [ ] **P4.2** 创建 `app/(store)/checkout/page.tsx`（结算页 + CheckoutForm）
- [ ] **P4.3** 创建 `app/(store)/orders/page.tsx`（订单列表）
- [ ] **P4.4** 创建 `app/(store)/orders/[id]/page.tsx`（订单详情 + 操作按钮）
- [ ] **P4.5** 创建 OrderStatusBadge 组件
- [ ] **P4.6** 创建 PayButton 组件（Client：模拟支付）
- [ ] **P4.7** 验证：下单→库存扣减→支付→取消→库存回补 全流程

---

## P5 — 后台管理模块

- [ ] **P5.1** 创建 `app/admin/layout.tsx`（侧边栏 + 角色校验）
- [ ] **P5.2** 创建 AdminSidebar 组件
- [ ] **P5.3** 创建 `app/admin/page.tsx`（仪表盘）
- [ ] **P5.4** 创建 `lib/actions/admin.ts`（商品/分类/订单 管理 actions）
- [ ] **P5.5** 创建 `app/admin/products/page.tsx`（商品列表 + DataTable）
- [ ] **P5.6** 创建 ProductForm 组件（新建/编辑共用，含图片上传）
- [ ] **P5.7** 创建 `app/admin/products/new/page.tsx`
- [ ] **P5.8** 创建 `app/admin/products/[id]/edit/page.tsx`
- [ ] **P5.9** 创建 `app/api/upload/route.ts`（图片上传 Route Handler）
- [ ] **P5.10** 创建 `app/admin/categories/page.tsx`（分类管理 + CategoryForm）
- [ ] **P5.11** 创建 `app/admin/orders/page.tsx`（订单列表）
- [ ] **P5.12** 创建 `app/admin/orders/[id]/page.tsx`（订单详情 + StatusSelect）
- [ ] **P5.13** 创建 DataTable 和 StatusSelect 组件
- [ ] **P5.14** 验证：后台全流程（商品 CRUD/分类管理/订单管理/图片上传）

---

## P6 — 收尾

- [ ] **P6.1** 添加全局 404 页面（`app/not-found.tsx`）
- [ ] **P6.2** 各页面空态处理（购物车空、订单空、搜索无结果）
- [ ] **P6.3** 表单错误提示完善（友好的中文错误信息）
- [ ] **P6.4** 编写 README.md（项目说明、启动方式、技术栈、功能列表）
- [ ] **P6.5** 整体回归验证（按验收清单逐条过）
