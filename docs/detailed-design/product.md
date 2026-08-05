# M2 — 商品浏览模块详细设计

> 实施阶段：P2 | 依赖：M0（可与 M1 并行）

---

## 1. 功能范围

| 功能 | 路由 | 认证 |
|------|------|------|
| 商品列表（首页） | `/` | 无 |
| 分类筛选 | `/?category=:slug` | 无 |
| 排序 | `/?sort=new\|price_asc\|price_desc\|sales` | 无 |
| 分页 | `/?page=2` | 无 |
| 商品详情 | `/products/[id]` | 无 |
| 搜索 | `/search?q=关键字` | 无 |
| 加入购物车 | 详情页/列表页按钮 | 无→跳登录 |

---

## 2. 数据获取

### 2.1 首页商品列表

```
page.tsx (Server Component)
  ├── await searchParams → { category?, sort?, page? }
  ├── 白名单校验 sort 参数
  ├── prisma.product.findMany({
  │     where: { status: 'ACTIVE', category: { slug } },
  │     orderBy: { createdAt: 'desc' } | { price: 'asc' } | { sales: 'desc' },
  │     skip: (page - 1) * 12,
  │     take: 12,
  │     include: { category: true }
  │   })
  ├── prisma.product.count({ where })
  └── 渲染 ProductGrid + Pagination + CategoryFilter + SortSelect
```

### 2.2 商品详情

```
page.tsx (Server Component)
  ├── await params → { id }
  ├── prisma.product.findUnique({
  │     where: { id },
  │     include: { category: true }
  │   })
  ├── 不存在 → notFound()
  └── 渲染详情 + AddToCartButton
```

### 2.3 搜索

```
page.tsx (Server Component)
  ├── await searchParams → { q?, page? }
  ├── prisma.product.findMany({
  │     where: { status: 'ACTIVE', name: { contains: q } },
  │     skip/take...
  │   })
  └── 渲染 ProductGrid + 搜索框 + 分页
```

---

## 3. 组件设计

### 3.1 前台布局 (`app/(store)/layout.tsx`)

- **Server Component**
- 顶部 Header：Logo → SearchBar → CartBadge → 用户菜单（LoginButton / 用户信息 + LogoutButton）
- 底部 Footer：版权信息
- 中间：`{children}`

### 3.2 Header (`components/store/Header.tsx`)

- **Server Component**
- 调用 `getSession()` 决定显示登录按钮还是用户信息
- 嵌套 `CartBadge`（Server，读购物车数量）
- 嵌套 `SearchBar`（Client，URL 跳转）

### 3.3 SearchBar (`components/store/SearchBar.tsx`)

- **Client Component**
- 输入框 + 搜索图标
- `onSubmit` → `router.push('/search?q=' + keyword)`
- 支持 `defaultValue`（搜索页回填）

### 3.4 CartBadge (`components/store/CartBadge.tsx`)

- **Server Component**
- 查询当前用户的 CartItem 总数
- 游客：查 `guestToken` 同 cookie
- 渲染购物车图标 + 数字 Badge
- 点击跳转 `/cart`

### 3.5 CategoryFilter (`components/store/CategoryFilter.tsx`)

- **Server Component**
- `prisma.category.findMany({ orderBy: { sort: 'asc' } })`
- 渲染横向 Link 列表
- 当前选中 category 高亮
- "全部" 链接 → `/`

### 3.6 ProductCard (`components/store/ProductCard.tsx`)

- **Server Component**
- 接收 `Product & { category: Category }`
- 展示：图片 (`next/image`)、名称、价格（分→元转换）、分类标签、销量
- 图片处理：`next/image` 自动 WebP、懒加载
- 链接到 `/products/[id]`
- 嵌套 `AddToCartButton`（Client 叶子岛）

```tsx
// 价格转换 helper
function formatPrice(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`
}
```

### 3.7 ProductGrid (`components/store/ProductGrid.tsx`)

- **Server Component**
- 接收 `Product[]`
- 渲染 CSS Grid（3 列，移动端 1 列）
- 空态：`<Empty message="暂无商品" />`

### 3.8 AddToCartButton (`components/store/AddToCartButton.tsx`)

- **Client Component**
- 接收 `productId: string`
- 调用 `addToCartAction(productId, 1)`
- 使用 `useActionState` 或 `startTransition`
- Loading 态：按钮禁用 + 旋转图标
- 已添加反馈：短暂显示"已加入购物车"

### 3.9 SortSelect (`components/store/SortSelect.tsx`)

- **Client Component**
- 选项：最新、价格↑、价格↓、销量
- 改变时 `router.push('/?sort=xxx')`

### 3.10 Pagination (`components/ui/Pagination.tsx`)

- **Server Component**
- 接收 `totalPages, currentPage, baseUrl`
- 渲染分页链接（上一页、页码、下一页）
- 首页/尾页按钮边界禁用

---

## 4. 页面设计要点

### 4.1 首页商品列表

- 顶部：CategoryFilter 水平滚动分类列表
- 次行：SortSelect + 商品总数
- 主体：ProductGrid（3 列网格）
- 底部：Pagination

### 4.2 商品详情页

- 左侧：商品大图（`aspect-square, rounded-xl`）
- 右侧：商品名称、价格（大号红色）、库存状态、分类、描述
- 底部：AddToCartButton（大号，全宽）

### 4.3 搜索页

- 顶部：SearchBar（回填搜索词）
- 结果区域：复用 ProductGrid + Pagination
- 无结果：`<Empty message="未找到相关商品" />`

---

## 5. 排序白名单校验

```typescript
const VALID_SORTS = ['new', 'price_asc', 'price_desc', 'sales'] as const

function getOrderBy(sort?: string) {
  switch (sort) {
    case 'price_asc':  return { price: 'asc' as const }
    case 'price_desc': return { price: 'desc' as const }
    case 'sales':      return { sales: 'desc' as const }
    default:           return { createdAt: 'desc' as const }
  }
}
```

---

## 6. 部署注意

- `next/image` 远程图（picsum）需在 `next.config.ts` 配置：
```typescript
images: {
  remotePatterns: [{ protocol: 'https', hostname: 'picsum.photos' }]
}
```

---

## 7. 验收清单

- [ ] 首页展示所有 ACTIVE 商品，3 列网格
- [ ] 点击分类筛选，URL 变 `/?category=:slug`，列表过滤正确
- [ ] 排序切换正常（最新/价格↑/价格↓/销量）
- [ ] 分页切换正常，URL 变 `/?page=2`
- [ ] 商品详情页展示完整信息
- [ ] 搜索功能正确，支持中文
- [ ] 空态显示"暂无商品"/"未找到相关商品"
- [ ] ProductCard 价格显示为元（如 ¥99.00）
- [ ] AddToCartButton 有 loading 和已添加反馈
